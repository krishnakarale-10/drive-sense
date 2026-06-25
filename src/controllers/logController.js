const logService = require("../services/logService");

/**
 * Handles POST /update
 * Receives cumulative log counts from ESP32, processes daily counts, and upserts today's log in MongoDB.
 */
const postUpdate = async (req, res) => {
  try {
    console.log("\n📥 HTTP POST /update hit");
    console.log("📦 Payload:", req.body);

    const { driverID } = req.body;
    if (!driverID) {
      return res.status(400).json({ error: "Missing driverID in request body" });
    }

    const data = await logService.updateDriverLog(req.body);
    console.log(`✅ MongoDB log updated for driverID: ${driverID}`);
    
    res.status(200).json({
      message: "Log updated successfully",
      data,
    });
  } catch (err) {
    console.error("🔥 /update endpoint error:", err.message);
    if (err.message.includes("not found in database")) {
      return res.status(404).json({ error: err.message });
    }
    res.status(500).json({ error: "server error" });
  }
};

/**
 * Handles POST /log
 * Returns driver information (populated with vehicle) and the last 10 days of logs for frontend charts.
 */
const postLog = async (req, res) => {
  try {
    const { driverID } = req.body;
    console.log(`📡 HTTP POST /log hit | driverID: ${driverID}`);

    if (!driverID) {
      return res.status(400).json({ error: "Missing driverID in request body" });
    }

    const logData = await logService.getDriverLogs(driverID);
    console.log(`📤 Transferring driver logs for driver: ${driverID}`);
    
    res.json(logData);
  } catch (err) {
    console.error("🔥 /log endpoint error:", err.message);
    if (err.message.includes("not found")) {
      return res.status(404).json({ error: err.message });
    }
    res.status(500).json({ error: "Server Error" });
  }
};

module.exports = {
  postUpdate,
  postLog,
};
