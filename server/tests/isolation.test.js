require("dotenv").config();
const { setup, teardown } = require("./setup");
const { makeUser, login, auth, addReading, daysAgo } = require("./helpers");
const request = require("supertest");
const app = require("../index");

let tokenA, tokenB, userB;
const date = daysAgo(4);

beforeAll(async () => {
  await setup();
  const userA = await makeUser("UserA");
  userB = await makeUser("UserB");
  tokenA = await login(userA.email, userA.password);
  tokenB = await login(userB.email, userB.password);
});

afterAll(teardown);

it("user A cannot read user B's reading", async () => {
  const created = await addReading(tokenB, { date, slot: "Morning (fasting)", value: 100 });
  const id = created.body.id;

  const res = await request(app)
    .get(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${tokenA}`);
  expect(res.status).toBe(404);
});

it("user A cannot edit user B's reading", async () => {
  const created = await addReading(tokenB, { date, slot: "After breakfast", value: 110 });
  const id = created.body.id;

  const res = await request(app)
    .put(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${tokenA}`)
    .send({ date, slot: "After breakfast", value: 999 });
  expect(res.status).toBe(404);

  // B's value unchanged
  const check = await request(app)
    .get(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${tokenB}`);
  expect(check.body.value).toBe(110);
});

it("user A cannot delete user B's reading", async () => {
  const created = await addReading(tokenB, { date, slot: "After lunch", value: 120 });
  const id = created.body.id;

  const res = await request(app)
    .delete(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${tokenA}`);
  expect(res.status).toBe(404);

  const check = await request(app)
    .get(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${tokenB}`);
  expect(check.status).toBe(200);
});

it("user A's list never contains B's readings", async () => {
  await addReading(tokenA, { date, slot: "After dinner", value: 130 });
  const res = await request(app)
    .get("/api/readings?page=1&limit=50")
    .set("Authorization", `Bearer ${tokenA}`);
  const owners = res.body.rows.map((r) => r);
  expect(res.body.rows.every((r) => r.value !== 100 && r.value !== 110 && r.value !== 120)).toBe(true);
  expect(res.body.rows.some((r) => r.value === 130)).toBe(true);
});
