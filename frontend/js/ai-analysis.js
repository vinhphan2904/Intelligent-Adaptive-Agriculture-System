import {
  weeklyReports,
  history_crop_comparision,
  sensorData,
} from "../data/sensorData.js";

const analysis_card = document.querySelector(".analysis-grid");
const recommendation_card = document.querySelector(".target-list");
const form_card = document.querySelector("#report-form");
const report_history_card = document.querySelector("#report-history-card");
const comparison_card = document.querySelector(".chart-card.comparison");
const chart_drawing_card = comparison_card
  .querySelector(".chart-container")
  .querySelector("#season-chart");

let currentSeason = 1;
let currentWeek = 1;
let dataComparison = [null, null, null];

// =====================================================
// LẤY SEASON/WEEK HIỆN TẠI TỪ DATA
// =====================================================
function getCurrentSeasonWeek() {
  const seasons = Object.keys(weeklyReports).map(Number);
  if (seasons.length === 0) return { season: 1, week: 1 };

  const latestSeason = Math.max(...seasons);
  if (!weeklyReports[latestSeason]) return { season: 1, week: 1 };

  const weeks = Object.keys(weeklyReports[latestSeason]).map(Number);
  if (weeks.length === 0) return { season: latestSeason, week: 1 };

  const latestWeek = Math.max(...weeks);
  return { season: latestSeason, week: latestWeek };
}

// =====================================================
// CHART
// =====================================================
const chart = new Chart(chart_drawing_card, {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "",
        data: [],
        borderColor: "blue",
        backgroundColor: "#0000ff20",
        fill: true,
        tension: 0.4,
      },
      {
        label: "",
        data: [],
        borderColor: "green",
        backgroundColor: "#00ff0020",
        fill: true,
        tension: 0.4,
      },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        position: "top",
      },
    },
    scales: {
      x: {},
      y: {
        beginAtZero: false,
        title: {
          display: true,
          text: "Giá trị",
        },
      },
    },
  },
});

comparison_card.querySelector(".chart-heading").hidden = true;
comparison_card.querySelector(".chart-container").hidden = true;
comparison_card.querySelector(".empty-state").hidden = false;

// =====================================================
// SUBMIT WEEKLY REPORT
// =====================================================
form_card.addEventListener("submit", async (event) => {
  event.preventDefault();

  const reports = {
    height: Number(form_card.querySelector("#report-height").value),
    leaves: Number(form_card.querySelector("#report-leaves").value),
    condition: form_card.querySelector("#report-condition").value,
    notes: form_card.querySelector("#report-notes").value,
  };

  try {
    const res = await fetch("http://127.0.0.1:8080/postWeeklyReport", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reports),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.message || "Nộp báo cáo thất bại");
    }

    alert("Nộp báo cáo thành công");
    form_card.reset();
  } catch (err) {
    alert(`Lỗi: ${err.message}`);
  }
});

// =====================================================
// RENDER EVALUATION CARD
// =====================================================
function updateGrowEvaluation(status, statusClass, message, height, leaves) {
  const status_card = analysis_card.querySelector("#growth-status");
  const description_card = analysis_card.querySelector("#growth-description");
  const info_card = analysis_card.querySelector(".evaluation-info");

  status_card.textContent = status;
  status_card.classList.remove("good", "normal", "bad");
  status_card.classList.add(statusClass);

  description_card.textContent = message;

  info_card.querySelector("#latest-height").textContent = `${height} cm`;
  info_card.querySelector("#latest-leaves").textContent = leaves;
}

// =====================================================
// UPDATE TARGET LIST — đọc từ sensorData (target tuần hiện tại)
// =====================================================
function updateGrowRecommendation() {
  const sensorMap = {
    temperature: "temperature",
    humidity: "humidity",
    soil: "soil",
    light: "light",
  };

  Object.entries(sensorMap).forEach(([targetKey, sensorKey]) => {
    const element = recommendation_card.querySelector(
      `.target-item.${targetKey}-target strong`,
    );
    if (!element) return;

    const sensor = sensorData[sensorKey];
    if (!sensor) {
      element.textContent = "--";
      return;
    }

    const min = sensor.target?.min;
    const max = sensor.target?.max;
    const unit = sensor.unit || "";

    if (
      min === null ||
      min === undefined ||
      max === null ||
      max === undefined
    ) {
      element.textContent = "--";
      return;
    }

    element.textContent = `${min} - ${max} ${unit}`;
  });
}

// =====================================================
// UPDATE WEEKLY EVALUATION + RECOMMENDATION
// =====================================================
function updateGrowWeeklys() {
  const { season, week } = getCurrentSeasonWeek();
  currentSeason = season;
  currentWeek = week;

  const evaluation = weeklyReports?.[currentSeason]?.[currentWeek] || {};

  // Luôn cập nhật target list từ sensorData (không phụ thuộc weeklyReports)
  updateGrowRecommendation();

  // Nếu chưa có weekly report → placeholder
  if (Object.keys(evaluation).length === 0) {
    const status_card = analysis_card.querySelector("#growth-status");
    const description_card = analysis_card.querySelector("#growth-description");
    const info_card = analysis_card.querySelector(".evaluation-info");

    status_card.textContent = "Chưa có dữ liệu";
    status_card.classList.remove("good", "normal", "bad");
    status_card.classList.add("normal");

    description_card.textContent =
      "Vui lòng bắt đầu mùa vụ và nộp báo cáo tuần để xem đánh giá.";

    info_card.querySelector("#latest-height").textContent = "--";
    info_card.querySelector("#latest-leaves").textContent = "--";
    return;
  }

  // Có weekly report → hiển thị đánh giá
  const statusMap = {
    good: "Tốt",
    normal: "Bình thường",
    bad: "Chậm",
  };

  const aiStatus = evaluation.ai_status || evaluation.statusClass || "normal";
  const aiMessage = evaluation.ai_message || evaluation.notes || "";
  const aiLabel = statusMap[aiStatus] || evaluation.status || "Bình thường";

  updateGrowEvaluation(
    aiLabel,
    aiStatus,
    aiMessage,
    evaluation.height,
    evaluation.leaves,
  );
}

// =====================================================
// REPORT HISTORY
// =====================================================
function countReports() {
  return Object.values(weeklyReports).reduce((accumulator, currentValue) => {
    return accumulator + Object.values(currentValue).length;
  }, 0);
}

function renderHtmlReport(
  season,
  week,
  height,
  leaves,
  status,
  statusClass,
  message,
) {
  return `
  <div class="report-item">
    <div>
      <h4>Vụ ${String(season).padStart(2, "0")} - Tuần ${String(week).padStart(2, "0")}</h4>
      <p>${height} cm - ${leaves} lá - ${message}</p>
    </div>
    <div class="report-status ${statusClass}">${status}</div>
  </div>
  `;
}

function createHistoryReport() {
  let reports = [];
  Object.entries(weeklyReports)
    .reverse()
    .forEach(([keys, values]) => {
      reports.push(
        Object.entries(values)
          .reverse()
          .map(([week, element]) => {
            const message = element.ai_message || element.notes || "";
            return renderHtmlReport(
              keys,
              week,
              element.height,
              element.leaves,
              element.status,
              element.statusClass,
              message,
            );
          })
          .join(""),
      );
    });

  if (reports.length === 0) {
    return `<p style="text-align:center; color:#829087; padding:40px 0; font-size:13px;">Chưa có báo cáo nào</p>`;
  }

  return reports.join("");
}

function updateHistoryReport() {
  const countReport_card = report_history_card.querySelector("#report-count");
  const historyReport_card = report_history_card.querySelector("#report-list");
  const cnt = countReports();
  countReport_card.textContent = `${cnt} báo cáo`;
  historyReport_card.innerHTML = createHistoryReport();
}

// =====================================================
// CHARTS
// =====================================================
function createLabelWeekly(Season) {
  if (!weeklyReports[Season]) return [];
  return Object.keys(weeklyReports[Season]).map((week) => `Tuần ${week}`);
}

function createLabelSeason(Season) {
  if (!weeklyReports[Season]) return [];
  return Object.keys(weeklyReports[Season]).map((week) => `Tuần ${week}`);
}

function getDataWeekly(Season) {
  const height = [];
  const leaves = [];
  if (!weeklyReports[Season]) return [height, leaves];

  Object.values(weeklyReports[Season]).forEach((week) => {
    height.push(week.height);
    leaves.push(week.leaves);
  });
  return [height, leaves];
}

function getDataSeason(Season) {
  const height = [];
  const leaves = [];
  if (!weeklyReports[Season]) return [height, leaves];

  Object.values(weeklyReports[Season]).forEach((week) => {
    height.push(week.height);
    leaves.push(week.leaves);
  });
  return [height, leaves];
}

let weeklyChartInstance = null;

function createWeeklyChart() {
  const element = document.getElementById("growth-chart");
  const [height, leaves] = getDataWeekly(currentSeason);

  if (weeklyChartInstance) {
    weeklyChartInstance.data.labels = createLabelWeekly(currentSeason);
    weeklyChartInstance.data.datasets[0].data = height;
    weeklyChartInstance.data.datasets[1].data = leaves;
    weeklyChartInstance.update();
    return;
  }

  weeklyChartInstance = new Chart(element, {
    type: "line",
    data: {
      labels: createLabelWeekly(currentSeason),
      datasets: [
        {
          label: "Chiều cao (cm)",
          data: height,
          borderColor: "blue",
          tension: 0.4,
          backgroundColor: "#0000FF20",
          fill: true,
        },
        {
          label: "Số lá (chiếc)",
          data: leaves,
          borderColor: "green",
          tension: 0.4,
          backgroundColor: "#00ff0020",
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: {
          position: "top",
        },
      },
      scales: {
        x: {},
        y: {
          beginAtZero: false,
          title: {
            display: true,
            text: "Giá trị",
          },
        },
      },
    },
  });
}

function createLabelDataSeason() {
  const firstSeason = createLabelSeason(dataComparison[0]);
  const secondSeason = createLabelSeason(dataComparison[1]);
  return firstSeason.length > secondSeason.length ? firstSeason : secondSeason;
}

function createComparisonChart() {
  const chart_heading_card = comparison_card.querySelector(".chart-heading");
  const labels = createLabelDataSeason();
  const attributes = dataComparison[2] == "height" ? 0 : 1;
  const data = [
    getDataSeason(dataComparison[0]),
    getDataSeason(dataComparison[1]),
  ];

  chart.data.datasets[0].label = `Vụ ${String(dataComparison[0]).padStart(2, "0")}`;
  chart.data.datasets[1].label = `Vụ ${String(dataComparison[1]).padStart(2, "0")}`;
  chart.data.datasets[0].data = data[0][attributes];
  chart.data.datasets[1].data = data[1][attributes];
  chart.data.labels = labels;

  comparison_card.querySelector(".chart-heading").hidden = false;
  comparison_card.querySelector(".chart-container").hidden = false;
  comparison_card.querySelector(".empty-state").hidden = true;

  chart.update();

  const property = dataComparison[2] == "height" ? "chiều cao" : "số lượng lá";
  const unit = dataComparison[2] == "height" ? "cm" : "";

  chart_heading_card.querySelector(".comparison-title").textContent =
    `So sánh ${property} của cây`;
  chart_heading_card.querySelector(".chart-unit").textContent = unit;
}

function getSeasonComparison() {
  const card = comparison_card.querySelectorAll(".form-group");

  card.forEach((element, index) => {
    element.addEventListener("change", (event) => {
      if (!event.target.value) {
        dataComparison[index] = null;
      } else {
        dataComparison[index] = String(event.target.value);
      }

      const cnt = dataComparison.filter((d) => d != null).length;

      if (cnt == 3) {
        createComparisonChart();
      } else {
        comparison_card.querySelector(".chart-heading").hidden = true;
        comparison_card.querySelector(".chart-container").hidden = true;
        comparison_card.querySelector(".empty-state").hidden = false;
      }
    });
  });
}

function createSelectSeason() {
  const keys = Object.keys(history_crop_comparision);

  if (keys.length === 0) {
    return `<option value="">Chưa có dữ liệu</option>`;
  }

  const element = keys.map((cur) => {
    return `<option value="${cur}">Vụ ${cur}</option>`;
  });
  return `<option value="">Chọn vụ</option>` + element.join("");
}

function initSelectForm() {
  const form = comparison_card.querySelectorAll(".form-group");
  form.forEach((select) => {
    const element = select.querySelector("select");
    if (element.id.startsWith("season")) {
      element.innerHTML = createSelectSeason();
    }
  });
}

// =====================================================
// INITIALIZATION
// =====================================================
function initialization() {
  initSelectForm();
  updateGrowWeeklys();
  updateHistoryReport();
  createWeeklyChart();
  getSeasonComparison();
}

initialization();

document.addEventListener("history_crop_comparision_changed", initSelectForm);

// Polling để cập nhật khi có data mới
setInterval(() => {
  updateGrowWeeklys();
  updateHistoryReport();
  createWeeklyChart();
}, 5000);