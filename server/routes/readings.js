const router = require("express").Router();
const auth = require("../middleware/auth");
const ctrl = require("../controllers/readingController");

router.use(auth);
router.get("/", ctrl.list);
router.post("/", ctrl.create);
router.get("/:id", ctrl.get);
router.put("/:id", ctrl.update);
router.delete("/:id", ctrl.remove);

module.exports = router;
