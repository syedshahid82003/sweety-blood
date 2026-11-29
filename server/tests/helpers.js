const request = require("supertest");
const app = require("../index");

async function makeUser(name) {
  const email = `${name.toLowerCase()}_${Date.now()}_${Math.floor(Math.random() * 10000)}@test.com`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name, email, password: "secret123" });
  return { id: res.body.user.id, email, password: "secret123" };
}

async function login(email, password) {
  const res = await request(app).post("/api/auth/login").send({ email, password });
  return res.body.token;
}

async function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function daysAgo(n) {
  const now = new Date();
  return iso(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - n)));
}

async function addReading(token, body) {
  return request(app).post("/api/readings").set(await auth(token)).send(body);
}

module.exports = { makeUser, login, auth, addReading, iso, daysAgo };
