require("dotenv").config();
const { setup, teardown } = require("./setup");
const { makeUser, login, addReading, daysAgo } = require("./helpers");
const request = require("supertest");
const app = require("../index");

let token;

beforeAll(async () => {
  await setup();
  const user = await makeUser("Editor");
  token = await login(user.email, user.password);
});

afterAll(teardown);

it("edits a reading: same date and slot, new value returns 200", async () => {
  const date = daysAgo(2);
  const created = await addReading(token, { date, slot: "Morning (fasting)", value: 100 });
  expect(created.status).toBe(201);
  const id = created.body.id;

  const res = await request(app)
    .put(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${token}`)
    .send({ date, slot: "Morning (fasting)", value: 115 });

  expect(res.status).toBe(200);
  expect(res.body.value).toBe(115);
  // reading_date comes back as YYYY-MM-DD string (not a JS Date) thanks to the type parser
  expect(res.body.reading_date).toBe(date);
});

it("edits a reading: change slot on same day returns 200", async () => {
  const date = daysAgo(3);
  const created = await addReading(token, { date, slot: "After lunch", value: 130 });
  const id = created.body.id;

  const res = await request(app)
    .put(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${token}`)
    .send({ date, slot: "After dinner", value: 130 });

  expect(res.status).toBe(200);
  expect(res.body.slot).toBe("After dinner");
});

it("edit with invalid value returns 400 with correct message", async () => {
  const date = daysAgo(4);
  const created = await addReading(token, { date, slot: "After breakfast", value: 90 });
  const id = created.body.id;

  const res = await request(app)
    .put(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${token}`)
    .send({ date, slot: "After breakfast", value: 39 });

  expect(res.status).toBe(400);
  expect(res.body.error).toBe("Value must be between 40 and 600 mg/dl.");
});
