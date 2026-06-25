const mqtt = require("mqtt");

// We require services lazily or inside the message callback to avoid circular dependencies
// if any service references the database configs.
const getTelemetryService = () => require("../services/telemetryService");
const getLogService = () => require("../services/logService");

const connectMQTT = () => {
  const brokerUrl = process.env.MQTT_BROKER_URL || "mqtt://broker.hivemq.com:1883";
  console.log(`🔌 Connecting to MQTT Broker at ${brokerUrl}...`);

  const client = mqtt.connect(brokerUrl);

  client.on("connect", () => {
    console.log("✅ MQTT Client connected successfully");
    
    // Subscribe to topics
    const telemetryTopic = process.env.MQTT_TELEMETRY_TOPIC || "driver/+/telemetry";
    const logsTopic = process.env.MQTT_LOGS_TOPIC || "driver/+/logs";

    client.subscribe([telemetryTopic, logsTopic], (err) => {
      if (err) {
        console.error("🔥 MQTT Subscription Failed:", err);
      } else {
        console.log(`📡 Subscribed to MQTT topics: [${telemetryTopic}], [${logsTopic}]`);
      }
    });
  });

  client.on("message", async (topic, message) => {
    try {
      console.log(`📥 MQTT Msg | Topic: ${topic}`);
      const payloadString = message.toString();
      
      let payload;
      try {
        payload = JSON.parse(payloadString);
      } catch (e) {
        console.warn("⚠️ Non-JSON payload received. Processing as raw string.");
        payload = { raw: payloadString };
      }

      // Parse driverID from topic driver/:driverID/telemetry or driver/:driverID/logs
      const parts = topic.split("/");
      if (parts.length >= 3) {
        const driverIDFromTopic = parseInt(parts[1], 10);
        const action = parts[2]; // 'telemetry' or 'logs'

        if (!isNaN(driverIDFromTopic)) {
          payload.driverID = payload.driverID || driverIDFromTopic;
        }

        if (action === "telemetry") {
          const telemetryService = getTelemetryService();
          await telemetryService.saveTelemetry(payload);
          console.log(`✅ Redis telemetry updated via MQTT for driver: ${payload.driverID}`);
        } else if (action === "logs") {
          const logService = getLogService();
          await logService.updateDriverLog(payload);
          console.log(`✅ MongoDB logs updated via MQTT for driver: ${payload.driverID}`);
        }
      }
    } catch (err) {
      console.error("🔥 MQTT Message Handler Error:", err.message);
    }
  });

  client.on("error", (err) => {
    console.error("🔥 MQTT Connection Error:", err.message);
  });

  client.on("offline", () => {
    console.warn("⚠️ MQTT Client is offline");
  });

  return client;
};

module.exports = { connectMQTT };
