require("dotenv").config();
const { setup, teardown } = require("./setup");
const { makeUser, login, addReading, daysAgo } = require("./helpers");
const request = require("supertest");
const app = require("../index");

let token;

beforeAll(async () => {
  await setup();
  const user = await makeUser("Pager");
  token = await login(user.email, user.password);

  // 25 readings across 7 days (4/day limit)
  const slots = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];
  let n = 0;
  for (let day = 1; day <= 7; day++) {
    for (const slot of slots) {
      if (n >= 25) break;
      const res = await addReading(token, { date: daysAgo(day), slot, value: 100 + n });
      if (res.status !== 201) throw new Error(`seed failed: ${JSON.stringify(res.body)}`);
      n++;
    }
  }
});

afterAll(teardown);

it("returns 20 rows on page 1 with metadata", async () => {
  const res = await request(app)
    .get("/api/readings?page=1&limit=20")
    .set("Authorization", `Bearer ${token}`);
  expect(res.status).toBe(200);
  expect(res.body.rows.length).toBe(20);
  expect(res.body.total).toBe(25);
  expect(res.body.totalPages).toBe(2);
  expect(res.body.page).toBe(1);
});

it("returns 5 rows on page 2", async () => {
  const res = await request(app)
    .get("/api/readings?page=2&limit=20")
    .set("Authorization", `Bearer ${token}`);
  expect(res.status).toBe(200);
  expect(res.body.rows.length).toBe(5);
});

it("defaults to page 1 limit 20", async () => {
  const res = await request(app)
    .get("/api/readings")
    .set("Authorization", `Bearer ${token}`);
  expect(res.body.rows.length).toBe(20);
  expect(res.body.page).toBe(1);
  expect(res.body.limit).toBe(20);
});
