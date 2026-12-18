const {
  query_postEnvironmentData,
  query_postWeatherData,
  query_postSensorData,
  query_postEndSeason,
  query_postStartSeason,
  query_syncSeasonWeeks,
  query_postWeeklyReport,
} = require("../services/backendModules");

// =====================================================
// ENVIRONMENT DATA
// =====================================================
const postEnvironmentData = async (req, res) => {
  try {
    await query_postEnvironmentData();
    res.status(201).json({
      message: "Update Environment Data success",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// =====================================================
// WEATHER DATA
// =====================================================
const postWeatherData = async (req, res) => {
  try {
    await query_postWeatherData();
    res.status(201).json({
      message: "Update weather success",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// =====================================================
// SENSOR DATA
// =====================================================
const postSensorData = async (req, res) => {
  try {
    await query_postSensorData();
    res.status(201).json({
      message: "Insert sensorData success",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// =====================================================
// END SEASON
// =====================================================
const postEndSeason = async (req, res) => {
  try {
    await query_postEndSeason(Number(req.body));
    res.status(201).json({
      message: "Success",
    });
  } catch (err) {
    console.log(err.message);
    res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

// =====================================================
// START SEASON
// =====================================================
const postStartSeason = async (req, res) => {
  try {
    const seasonId = await query_postStartSeason();

    res.status(201).json({
      message: "Start season success",
      seasonId,
    });
  } catch (err) {
    console.log(err.message);

    res.status(400).json({
      message: err.message,
    });
  }
};

// =====================================================
// WEEKLY REPORT + AI EVALUATION
// =====================================================
const postWeeklyReport = async (req, res) => {
  try {
    const { height, leaves, condition, notes } = req.body;

    if (
      typeof height !== "number" ||
      typeof leaves !== "number" ||
      !condition
    ) {
      return res.status(400).json({
        message: "Dữ liệu báo cáo không hợp lệ",
      });
    }

    await query_postWeeklyReport({
      height,
      leaves,
      condition,
      notes: notes || "",
    });

    res.status(201).json({
      message: "Nộp báo cáo thành công",
    });
  } catch (err) {
    console.log(err.message);
    res.status(400).json({
      message: err.message,
    });
  }
};

module.exports = {
  postEnvironmentData,
  postWeatherData,
  postSensorData,
  postEndSeason,
  postStartSeason,
  postWeeklyReport,
};