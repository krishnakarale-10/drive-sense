const telemetryService = require("../services/telemetryService");

/**
 * Handles POST /live
 * Receives real-time telemetry from ESP32 and saves it to Redis.
 */
const postLive = async (req, res) => {
  try {
    console.log("\n📥 HTTP POST /live hit");
    console.log("📦 Payload:", req.body);

    const { driverID } = req.body;
    if (!driverID) {
      console.warn("⚠️ Telemetry skipped: Missing driverID");
      return res.status(400).send("missing driverID");
    }

    await telemetryService.saveTelemetry(req.body);
    console.log("✅ Redis stored telemetry for driver:", driverID);
    
    res.send("good");
  } catch (err) {
    console.error("🔥 /live endpoint error:", err.message);
    res.status(500).send("error");
  }
};

/**
 * Handles POST /live/api
 * Retrieves Redis real-time telemetry data for frontend dashboard.
 */
const postLiveApi = async (req, res) => {
  try {
    const { driverID } = req.body;
    console.log(`📡 HTTP POST /live/api hit | driverID: ${driverID}`);

    if (!driverID) {
      return res.status(400).json({ error: "Missing driverID" });
    }

    const data = await telemetryService.getTelemetry(driverID);

    if (!data) {
      console.log(`❌ Telemetry for driverID ${driverID} not found in Redis`);
      return res.status(404).json({ mssg: "User Not Found" });
    }

    console.log("📤 Sending Redis telemetry to frontend");
    res.json(data);
  } catch (err) {
    console.error("🔥 /live/api endpoint error:", err.message);
    res.status(500).json({ error: "server error" });
  }
};

module.exports = {
  postLive,
  postLiveApi,
};
