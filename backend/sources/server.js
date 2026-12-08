const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "..", ".env"),
});
const express = require("express");
const route_web = require("../routes/webRoutes");
const route_server = require("../routes/backendRoutes");
const cors = require("cors");
const app = express();
const mqttConnection = require("../config/configMqtt_Connection");

mqttConnection();
app.use(express.text());
app.use(express.json());
app.use(
  cors({
    origin: "http://127.0.0.1:5500",
  }),
);
app.use("/", route_server);
app.use("/", route_web);
const HOST = process.env.HOST || "127.0.0.1";
const PORT = process.env.PORT || 8000;
app.listen(PORT, HOST, () => {
  console.log(`Server is running at http://${HOST}:${PORT}`);
});
