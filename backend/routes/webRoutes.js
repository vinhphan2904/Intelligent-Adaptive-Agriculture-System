const express = require("express");
const Route = express.Router();
const {
  getSensorData,
  getEnvironmentData,
  getWeatherData,
  getDeviceStatus,
  getAi_Analysis,
  getHistoryDataSensor,
  getHistoryCropComparision,
  getWeeklyReports,
  getserverActive
} = require("../controllers/moduleController");

Route.get("/sensorData", getSensorData);
Route.get("/environmentData", getEnvironmentData);
Route.get("/weatherData", getWeatherData);
Route.get("/deviceStatus", getDeviceStatus);
Route.get("/ai_Analysis", getAi_Analysis);
Route.get("/historyDataSensor", getHistoryDataSensor);
Route.get("/historyCropComparision", getHistoryCropComparision);
Route.get("/weeklyReports",getWeeklyReports);
Route.get("/serverActive",getserverActive);
module.exports = Route;
