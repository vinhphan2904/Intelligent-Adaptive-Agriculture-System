const seasonPopup = document.querySelector("#seasonPopup");
const contentPopup = document.querySelector(".season-popup-content");

const seasonHeader = document.querySelector(".season-header");
const content = document.querySelector(".season-content");

const seasonDuration = document.querySelector("#seasonDuration");
const startDate = document.querySelector("#startDate");
const closePopupBtn = document.querySelector("#closePopupBtn");

const seasonButton = document.querySelector("#endSeasonBtn");

async function serverActive() {
  const url = "http://localhost:8080/serverActive";
  try {
    const response = await fetch(url);
    const res = await response.json();

    if (!response.ok) {
      throw new Error(res.message);
    }

    return res[0] ?? null;
  } catch (err) {
    console.error("Lỗi lấy mùa vụ:", err.message);
    return null;
  }
}

async function endSeason() {
  const url = "http://localhost:8080/postEndSeason";
  const id = active.id;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain",
        Accept: "application/json",
      },
      body: String(id),
    });
    const res = await response.json();
    if (!response.ok) throw new Error(res.message);
    return true;
  } catch (err) {
    console.log(err);
  }
}

async function startSeason() {
  const url = "http://localhost:8080/postStartSeason";
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "text/plain",
      },
    });
    const res = await response.text();
    if (!response.ok) throw new Error(res.message);
  } catch (err) {
    console.log(err);
  }
}

function checkSeason(elememt) {
  if (active.ended_at == null) {
    elememt.classList.remove("begin");
    elememt.classList.add("end");
  } else if (active.ended_at != null) {
    elememt.classList.add("begin");
    elememt.classList.remove("end");
    elememt.textContent = "Bắt đầu mùa vụ";
  } else return;
}

async function initSeason() {
  if (this.classList.contains("end")) {
    this.classList.remove("end");
    this.classList.add("begin");
    await endSeason();
    window.location.reload();
  } else if (this.classList.contains("begin")) {
    this.classList.remove("begin");
    this.classList.add("end");
    this.textContent = "Bắt đầu mùa vụ";
    await startSeason();
    window.location.reload();
  } else return;
}
function showPopup() {
  seasonPopup.classList.add("show");
}

function hidePopup() {
  seasonPopup.classList.remove("show");
}

function calculateTime(time) {
  const day = Math.floor(time / 86400000);

  const hour = Math.floor((time - day * 86400000) / 3600000);

  seasonDuration.textContent = `${day} Ngày ${hour} giờ`;
}

function formatDate(date) {
  return new Date(date).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    second: "2-digit",
    minute: "2-digit",
    hour: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour12: false,
  });
}

function updateTime() {
  if (!active || !active.started_at) return;
  console.log(active.started_at);
  startDate.textContent = formatDate(active.started_at);

  const elapsedTime = Date.now() - new Date(active.started_at).getTime();

  calculateTime(elapsedTime);
}

const active = await serverActive();

if (!active || active.ended_at !== null) {
  showPopup();
  seasonHeader.querySelector(".status-dot").classList.remove("active");
  seasonHeader.querySelector(".status-text").classList.remove("active");
  seasonHeader.querySelector(".status-text").textContent = "Mùa vụ đã kết thúc";
  seasonHeader.querySelector(".season-label").textContent =
    "VUI LÒNG BẮT ĐẦU VỤ MỚI";
} else {
  hidePopup();
  seasonHeader.querySelector(".status-dot").classList.add("active");
  seasonHeader.querySelector(".status-text").classList.add("active");

  seasonHeader.querySelector(".season-label").textContent = `MÙA ${active.id}`;

  updateTime();

  setInterval(updateTime, 1000);
}

checkSeason(seasonButton);
closePopupBtn.addEventListener("click", hidePopup);
seasonButton.addEventListener("click", initSeason);
