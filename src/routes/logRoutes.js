const express = require("express");
const router = express.Router();
const logController = require("../controllers/logController");

// ESP32 -> MongoDB (Process daily delta statistics)
router.post("/update", logController.postUpdate);

// Frontend -> MongoDB (Fetch driver history & details)
router.post("/log", logController.postLog);

module.exports = router;
