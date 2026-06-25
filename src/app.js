const express = require("express");
const cors = require("cors");
const liveRoutes = require("./routes/liveRoutes");
const logRoutes = require("./routes/logRoutes");

// Factory for Live Server Application (Port 3000)
const createLiveApp = () => {
  const app = express();
  
  app.use(cors());
  app.use(express.json());
  
  // Basic middleware logger
  app.use((req, res, next) => {
    console.log(`[Live Server 3000] ${req.method} ${req.url}`);
    next();
  });

  app.use("/", liveRoutes);

  app.get("/", (req, res) => {
    res.json({ status: "ok", service: "Live Telemetry Redis Server" });
  });

  // Global Error Handler
  app.use((err, req, res, next) => {
    console.error("🔥 Live Server Error:", err.stack);
    res.status(500).json({ error: "Internal Server Error" });
  });

  return app;
};

// Factory for Main Log & History Server Application (Port 8000)
const createMainApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Basic middleware logger
  app.use((req, res, next) => {
    console.log(`[Main Server 8000] ${req.method} ${req.url}`);
    next();
  });

  app.use("/", logRoutes);

  app.get("/", (req, res) => {
    res.json({ status: "ok", service: "History & Update MongoDB Server" });
  });

  // Global Error Handler
  app.use((err, req, res, next) => {
    console.error("🔥 Main Server Error:", err.stack);
    res.status(500).json({ error: "Internal Server Error" });
  });

  return app;
};

module.exports = {
  createLiveApp,
  createMainApp,
};
