const router = require("express").Router();
const auth = require("../middleware/auth");
const { reports } = require("../controllers/reportController");

router.use(auth);
router.get("/", reports);

module.exports = router;
