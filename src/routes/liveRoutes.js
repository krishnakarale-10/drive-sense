const express = require("express");
const router = express.Router();
const liveController = require("../controllers/liveController");

// ESP32 -> Redis (Store live telemetry)
router.post("/live", liveController.postLive);

// Frontend -> Redis (Fetch live telemetry)
router.post("/live/api", liveController.postLiveApi);

module.exports = router;
