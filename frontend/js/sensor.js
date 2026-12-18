import {
  sensorData,
  timeLabels,
  history_dataSensor,
  chartColors,
} from "../data/sensorData.js";

let sensor_card = document.querySelectorAll(".sensor-card");
let detail_panel_card = document.querySelector(".details-layout");

let selectedSensorKey = "temperature";
const charts = {};

// =====================================================
// SENSOR CARD (4 thẻ trên cùng)
// =====================================================
function updateSensorCard() {
  sensor_card.forEach((element) => {
    Object.entries(sensorData).forEach(([keys, values]) => {
      if (element.dataset.sensor !== keys) return;

      const condition = element.querySelector(".status-badge");
      if (condition) {
        condition.textContent = values.condition || "--";
      }

      const value = element.querySelector(".sensor-value");
      if (value) {
        const displayValue =
          values.value === null || values.value === undefined
            ? "--"
            : values.value;
        value.innerHTML = `
          <strong>${displayValue}</strong>
          <span>${values.unit}</span>
        `;
      }
    });
  });
}

// =====================================================
// DETAIL PANEL (bên trái)
// =====================================================
function updateBadge(data) {
  if (!data) return;

  const name = detail_panel_card.querySelector("#detail-name");
  const status = detail_panel_card.querySelector("#detail-status");
  const value = detail_panel_card.querySelector(".detail-value");
  const description = detail_panel_card.querySelector("#detail-description");
  const min = detail_panel_card.querySelector("#detail-min");
  const max = detail_panel_card.querySelector("#detail-max");
  const target = detail_panel_card.querySelector("#detail-target");
  const connect = detail_panel_card.querySelector("#detail-connection");
  const sensor_id = detail_panel_card.querySelector("#detail-id");

  name.textContent = data.sensor || "--";
  status.textContent = data.condition || "--";

  const displayValue =
    data.value === null || data.value === undefined ? "--" : data.value;

  value.innerHTML = `
    <strong id="detail-value">${displayValue}</strong>
    <span id="detail-unit">${data.unit || ""}</span>
  `;

  description.textContent = data.description || "Điều kiện môi trường trong nhà kính";

  min.textContent =
    data.min === null || data.min === undefined ? "--" : data.min;
  max.textContent =
    data.max === null || data.max === undefined ? "--" : data.max;

  if (
    data.target &&
    (data.target.min !== null || data.target.max !== null)
  ) {
    const tMin = data.target.min === null ? "--" : data.target.min;
    const tMax = data.target.max === null ? "--" : data.target.max;
    target.textContent = `${tMin} - ${tMax}`;
  } else {
    target.textContent = "--";
  }

  connect.textContent = data.connection ? "Online" : "Offline";
  sensor_id.textContent = data.sensor_ID || "--";
}

// =====================================================
// GROW CONDITION (range bar + evaluation)
// =====================================================
function updateGrow_condition(data) {
  if (!data) return;

  const range_marker = detail_panel_card.querySelector("#range-marker");
  const range_bar = detail_panel_card.querySelector(".range-bar");
  const evaluation = detail_panel_card.querySelector("#condition-result");

  // Guard: chưa có data hoặc target chưa set
  const hasData =
    data.value !== null &&
    data.value !== undefined &&
    data.min !== null &&
    data.min !== undefined &&
    data.max !== null &&
    data.max !== undefined &&
    data.target &&
    data.target.min !== null &&
    data.target.min !== undefined &&
    data.target.max !== null &&
    data.target.max !== undefined &&
    data.max > data.min;

  if (!hasData) {
    range_marker.style.display = "none";
    evaluation.innerHTML = `
      <i class="fa-solid fa-circle-info" style="color:#89938c"></i>
      <div>
        <strong>Đánh giá</strong>
        <p id="evaluation-condition" style="color:#89938c">Chưa có dữ liệu để đánh giá</p>
      </div>
    `;
    return;
  }

  range_marker.style.display = "block";

  const current = Math.max(
    0,
    Math.min(
      100,
      parseInt(((data.value - data.min) / (data.max - data.min)) * 100),
    ),
  );
  range_marker.style.left = `${current}%`;

  const total = data.max - data.min;
  const low = ((data.target.min - data.min) / total) * 100;
  const high = ((data.max - data.target.max) / total) * 100;
  const target = 100 - low - high;

  range_bar.style.background = `linear-gradient(
    90deg,
    #f1c46d 0 ${low}%,
    #69c98a ${low}% ${low + target}%,
    #e98c83 ${target + low}%
  )`;

  if (data.value <= data.target.max && data.value >= data.target.min) {
    evaluation.innerHTML = `
      <i class="fa-solid fa-check"></i>
      <div>
        <strong>Đánh giá</strong>
        <p id="evaluation-condition">Dữ liệu hiện tại nằm trong mục tiêu</p>
      </div>
    `;
  } else if (
    (data.value < data.target.min && data.value > data.min) ||
    (data.value > data.target.max && data.value < data.max)
  ) {
    evaluation.innerHTML = `
      <i class="fa-solid fa-exclamation" style="color:#d49b40"></i>
      <div>
        <strong>Đánh giá</strong>
        <p id="evaluation-condition" style="color:#d49b40">Dữ liệu hiện tại đang nằm ngoài mục tiêu</p>
      </div>
    `;
  } else {
    evaluation.innerHTML = `
      <i class="fa-solid fa-triangle-exclamation" style="color:red"></i>
      <div>
        <strong>Đánh giá</strong>
        <p id="evaluation-condition" style="color:red">Dữ liệu đáng báo động</p>
      </div>
    `;
  }
}

// =====================================================
// SELECT CARD
// =====================================================
function selectCard() {
  sensor_card.forEach((sensor) => {
    sensor.addEventListener("click", () => {
      sensor_card.forEach((s) => s.classList.remove("selected"));
      sensor.classList.add("selected");

      const key = sensor.dataset.sensor;
      selectedSensorKey = key;

      const data = sensorData[key];
      if (!data) return;

      updateBadge(data);
      updateGrow_condition(data);
    });
  });
}

// =====================================================
// CHART — create or update
// =====================================================
function createOrUpdateChart(name, data, timeLabels, color, unit) {
  const element = document.querySelector(`#chart-${name}`);
  if (!element) return;

  if (charts[name]) {
    // Update existing chart
    charts[name].data.labels = timeLabels;
    charts[name].data.datasets[0].data = data;
    charts[name].update();
    return;
  }

  charts[name] = new Chart(element, {
    type: "line",
    data: {
      labels: timeLabels,
      datasets: [
        {
          label: name,
          data: data,
          borderColor: color,
          backgroundColor: color + "20",
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (context) {
              return context.parsed.y + unit;
            },
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: "Thời gian" },
        },
        y: {
          title: { display: true, text: unit },
          beginAtZero: false,
        },
      },
    },
  });
}

function updateChart() {
  Object.entries(history_dataSensor).forEach(([keys, values]) => {
    // Guard: chưa có data → hiển thị "Chưa có dữ liệu"
    if (!values.value || values.value.length === 0) {
      const canvas = document.querySelector(`#chart-${keys}`);
      if (!canvas) return;

      const container = canvas.parentElement;
      if (!container) return;

      // Nếu chưa thay placeholder
      if (!container.querySelector(".chart-empty")) {
        // Ẩn canvas
        canvas.style.display = "none";
        // Thêm placeholder
        const placeholder = document.createElement("p");
        placeholder.className = "chart-empty";
        placeholder.style.cssText =
          "text-align:center; color:#89938c; padding:70px 0; font-size:13px;";
        placeholder.textContent = "Chưa có dữ liệu";
        container.appendChild(placeholder);
      }
      return;
    }

    // Có data → xóa placeholder (nếu có), hiện canvas
    const canvas = document.querySelector(`#chart-${keys}`);
    if (!canvas) return;

    const container = canvas.parentElement;
    const placeholder = container?.querySelector(".chart-empty");
    if (placeholder) placeholder.remove();
    canvas.style.display = "block";

    createOrUpdateChart(
      keys,
      values.value,
      timeLabels,
      chartColors[keys],
      values.unit,
    );
  });
}

// =====================================================
// INITIALIZATION
// =====================================================
function initialization() {
  updateBadge(sensorData["temperature"]);
  updateGrow_condition(sensorData["temperature"]);
  updateSensorCard();
  selectCard();
  updateChart();
}

initialization();

// Re-render mỗi 2s để cập nhật khi có data mới
setInterval(() => {
  updateSensorCard();

  // Update detail panel cho sensor đang chọn
  const data = sensorData[selectedSensorKey];
  if (data) {
    updateBadge(data);
    updateGrow_condition(data);
  }
}, 2000);

// Chart update mỗi 5s (data history ít đổi)
setInterval(() => {
  updateChart();
}, 5000);