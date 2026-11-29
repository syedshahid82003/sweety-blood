const { register, login } = require("../services/authService");

async function registerUser(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }
    const user = await register(name, email, password);
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already in use." });
    }
    next(err);
  }
}

async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const result = await login(email, password);
    if (!result) {
      return res.status(401).json({ error: "Invalid email or password." });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { registerUser, loginUser };
