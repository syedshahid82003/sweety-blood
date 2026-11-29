require("dotenv").config();
const { setup, teardown } = require("./setup");
const { makeUser, login, addReading, iso, daysAgo } = require("./helpers");
const request = require("supertest");
const app = require("../index");

// each test gets a fresh user so counts don't leak between tests
async function fresh() {
  const user = await makeUser("Reporter" + Math.floor(Math.random() * 1e9));
  const token = await login(user.email, user.password);
  return { user, token };
}

function firstOfMonth(dateStr) {
  return dateStr.slice(0, 7) + "-01";
}

function reportReq(token, date) {
  return request(app)
    .get(`/api/reports?date=${date}`)
    .set("Authorization", `Bearer ${token}`);
}

beforeAll(setup);
afterAll(teardown);

it("daily report shows readings by slot and stats", async () => {
  const { token } = await fresh();
  const date = daysAgo(3);
  await addReading(token, { date, slot: "Morning (fasting)", value: 90 });
  await addReading(token, { date, slot: "After breakfast", value: 140 });
  await addReading(token, { date, slot: "After dinner", value: 120 });

  const res = await reportReq(token, date);
  expect(res.status).toBe(200);

  const d = res.body.daily;
  expect(d.count).toBe(3);
  expect(d.highest).toBe(140);
  expect(d.lowest).toBe(90);
  expect(d.avg).toBe(116.7); // (90+140+120)/3 = 116.66 -> 116.7
  expect(d.readings.map((r) => r.slot)).toEqual([
    "Morning (fasting)",
    "After breakfast",
    "After dinner",
  ]);
});

it("month-to-date only counts readings from the 1st of the month", async () => {
  const { token } = await fresh();
  const today = daysAgo(0);
  const dates = [daysAgo(0), daysAgo(1), daysAgo(2), daysAgo(40)];
  for (const [i, d] of dates.entries()) {
    await addReading(token, { date: d, slot: "After lunch", value: 100 + i });
  }
  // expected: readings in current month up to today
  const expected = dates.filter((d) => d >= firstOfMonth(today) && d <= today).length;

  const res = await reportReq(token, today);
  expect(res.body.monthToDate.count).toBe(expected);
});

it("monthly report covers the whole previous calendar month", async () => {
  const { token } = await fresh();
  const today = daysAgo(0);
  const now = new Date();
  const prevMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const day1 = iso(prevMonth);
  const dayEnd = iso(new Date(Date.UTC(prevMonth.getUTCFullYear(), prevMonth.getUTCMonth() + 1, 0)));

  if (day1 > today) return; // can't test near Jan 1 without future readings

  await addReading(token, { date: day1, slot: "Morning (fasting)", value: 80 });
  await addReading(token, { date: dayEnd, slot: "After dinner", value: 160 });
  await addReading(token, { date: today, slot: "After lunch", value: 300 }); // this month, must be excluded

  const res = await reportReq(token, today);
  const m = res.body.monthly;
  expect(m.count).toBe(2);
  expect(m.highest).toBe(160);
  expect(m.lowest).toBe(80);
  expect(m.avg).toBe(120);
});

it("empty ranges return null, not a crash", async () => {
  const { token } = await fresh();
  const res = await reportReq(token, "2020-01-15");
  expect(res.status).toBe(200);
  expect(res.body.monthly).toBeNull();
  expect(res.body.monthToDate).toBeNull();
  expect(res.body.daily).toBeNull();
});

it("chart endpoint returns one row per day with avg", async () => {
  const { token } = await fresh();
  const today = daysAgo(0);
  // add two readings on the same day and one on a different day this month
  await addReading(token, { date: today, slot: "Morning (fasting)", value: 80 });
  await addReading(token, { date: today, slot: "After breakfast", value: 120 });
  const yesterday = daysAgo(1);
  // only add if yesterday is in same month
  if (yesterday >= firstOfMonth(today)) {
    await addReading(token, { date: yesterday, slot: "Morning (fasting)", value: 100 });
  }

  const res = await request(app)
    .get(`/api/reports/chart?date=${today}`)
    .set("Authorization", `Bearer ${token}`);

  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);

  const todayRow = res.body.find((r) => r.date === today);
  expect(todayRow).toBeDefined();
  expect(todayRow.avg).toBe(100); // (80+120)/2
});
