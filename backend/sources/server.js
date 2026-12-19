const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "..", ".env"),
});
const express = require("express");
const route_web = require("../routes/webRoutes");
const route_server = require("../routes/backendRoutes");
const cors = require("cors");
const app = express();
const {
    createMqtt_Connection
} = require("../config/configMqtt_Connection");

createMqtt_Connection();

app.use(express.text());
app.use(express.json());
app.use(
  cors({
    origin: "http://127.0.0.1:5500",
    credentials: true,
  }),
);
app.use("/", route_server);
app.use("/", route_web);

const {
  query_syncSeasonWeeks
} = require("../services/backendModules");

// Đồng bộ mùa vụ mỗi 60 giây
setInterval(async () => {
  try {
    await query_syncSeasonWeeks();
  } catch (err) {
    console.error(err.message);
  }
}, 60 * 1000);

// Đồng bộ ngay khi Backend khởi động
query_syncSeasonWeeks().catch(console.error);

const HOST = process.env.HOST || "127.0.0.1";
const PORT = process.env.PORT || 8000;
app.listen(PORT, HOST, () => {
  console.log(`Server is running at http://${HOST}:${PORT}`);
});
