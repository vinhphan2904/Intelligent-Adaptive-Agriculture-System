const {
  query_postEnvironmentData,
  query_postWeatherData,
  query_postSensorData,
  query_postEndSeason,
  query_postStartSeason,
  query_syncSeasonWeeks,
  query_postWeeklyReport,
} = require("../services/backendModules");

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