require("dotenv").config();
const express = require("express");
const cors = require("cors");
const errorHandler = require("./middleware/error");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/readings", require("./routes/readings"));
app.use("/api/reports", require("./routes/reports"));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => console.log(`server running on port ${PORT}`));
}

module.exports = app;
