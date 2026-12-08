const express = require("express");
const Route = express.Router();

const {
  postEnvironmentData,
  postWeatherData,
  postSensorData,
  postEndSeason,
  postStartSeason
} = require("../controllers/backendModuleController");

Route.post("/postEnvironmentData", postEnvironmentData);
Route.post("/postWeatherData", postWeatherData);
Route.post("/postSensorData", postSensorData);
Route.post("/postEndSeason", postEndSeason);
Route.post("/postStartSeason",postStartSeason);

module.exports = Route;
