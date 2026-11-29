require("dotenv").config();
const { setup, teardown } = require("./setup");
const { makeUser, login, auth, addReading, daysAgo } = require("./helpers");
const request = require("supertest");
const app = require("../index");

let token;
const today = daysAgo(0);
const yesterday = daysAgo(1);
const slot = "Morning (fasting)";

beforeAll(async () => {
  await setup();
  const user = await makeUser("Validator");
  token = await login(user.email, user.password);
});

afterAll(teardown);

it("rejects missing value", async () => {
  const res = await addReading(token, { date: today, slot, value: "" });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("Please enter a glucose value.");
});

it("rejects value 39", async () => {
  const res = await addReading(token, { date: today, slot, value: 39 });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("Value must be between 40 and 600 mg/dl.");
});

it("rejects value 601", async () => {
  const res = await addReading(token, { date: today, slot, value: 601 });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("Value must be between 40 and 600 mg/dl.");
});

it("rejects a decimal value", async () => {
  const res = await addReading(token, { date: today, slot, value: 95.5 });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("Value must be between 40 and 600 mg/dl.");
});

it("accepts tomorrow's UTC date (one-day tolerance for timezones ahead of UTC)", async () => {
  const tomorrow = daysAgo(-1);
  const res = await addReading(token, { date: tomorrow, slot: "After lunch", value: 100 });
  expect(res.status).toBe(201);
});

it("rejects a date two days in the future", async () => {
  const dayAfterTomorrow = daysAgo(-2);
  const res = await addReading(token, { date: dayAfterTomorrow, slot: "After dinner", value: 100 });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("Date cannot be in the future.");
});

it("rejects a 5th reading in the same day", async () => {
  const slots = ["Morning (fasting)", "After breakfast", "After lunch", "After dinner"];
  for (const s of slots) {
    await addReading(token, { date: yesterday, slot: s, value: 100 });
  }
  const res = await addReading(token, { date: yesterday, slot: "Morning (fasting)", value: 110 });
  expect(res.status).toBe(400);
  // could be either the max or the duplicate message
  expect([
    "You can add only 4 readings per day.",
    `You already have a Morning (fasting) reading for this date.`,
  ]).toContain(res.body.error);
});

it("rejects duplicate slot same day", async () => {
  const date = daysAgo(2);
  await addReading(token, { date, slot: "After lunch", value: 120 });
  const res = await addReading(token, { date, slot: "After lunch", value: 130 });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("You already have an After lunch reading for this date.");
});

it("accepts a valid reading", async () => {
  const res = await addReading(token, { date: daysAgo(5), slot: "After dinner", value: 110 });
  expect(res.status).toBe(201);
  expect(res.body.value).toBe(110);
});

it("accepts boundary values 40 and 600", async () => {
  const r1 = await addReading(token, { date: daysAgo(6), slot: "Morning (fasting)", value: 40 });
  const r2 = await addReading(token, { date: daysAgo(6), slot: "After breakfast", value: 600 });
  expect(r1.status).toBe(201);
  expect(r2.status).toBe(201);
});

it("excludes edited row from day-rule checks", async () => {
  const date = daysAgo(7);
  const res = await addReading(token, { date, slot: "Morning (fasting)", value: 100 });
  const id = res.body.id;
  // updating same date+slot should not hit the duplicate error
  const up = await request(app)
    .put(`/api/readings/${id}`)
    .set("Authorization", `Bearer ${token}`)
    .send({ date, slot: "Morning (fasting)", value: 105 });
  expect(up.status).toBe(200);
  expect(up.body.value).toBe(105);
});
