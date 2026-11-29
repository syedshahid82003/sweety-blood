const router = require("express").Router();
const auth = require("../middleware/auth");
const { reports, chart } = require("../controllers/reportController");

router.use(auth);
router.get("/", reports);
router.get("/chart", chart);

module.exports = router;
