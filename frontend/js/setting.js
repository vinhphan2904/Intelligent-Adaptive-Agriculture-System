
const seasonPopup = document.querySelector("#seasonPopup");

const seasonHeader = document.querySelector(".season-header");
const seasonDuration = document.querySelector("#seasonDuration");
const startDate = document.querySelector("#startDate");

const closePopupBtn = document.querySelector("#closePopupBtn");
const seasonButton = document.querySelector("#endSeasonBtn");

const API = "http://localhost:8080";

let active = null;


// =====================================================
// GET ACTIVE SEASON
// =====================================================

async function serverActive() {
    try {
        const response = await fetch(`${API}/serverActive`);

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        return result[0] ?? null;

    } catch (err) {

        console.error("Lỗi lấy mùa vụ:", err.message);

        return null;
    }
}


// =====================================================
// START SEASON
// =====================================================

async function startSeason() {

    try {

        const response = await fetch(`${API}/postStartSeason`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        console.log("Đã bắt đầu mùa vụ:", result.seasonId);

        return true;

    } catch (err) {

        console.error("Lỗi bắt đầu mùa vụ:", err.message);

        alert(err.message);

        return false;
    }
}


// =====================================================
// END SEASON
// =====================================================

async function endSeason() {

    if (!active) return false;

    try {

        const response = await fetch(`${API}/postEndSeason`, {
            method: "POST",

            headers: {
                "Content-Type": "text/plain",
                "Accept": "application/json"
            },

            body: String(active.id)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        console.log("Đã kết thúc mùa vụ");

        return true;

    } catch (err) {

        console.error("Lỗi kết thúc mùa vụ:", err.message);

        return false;
    }
}


// =====================================================
// POPUP
// =====================================================

function showPopup() {
    seasonPopup.classList.add("show");
}

function hidePopup() {
    seasonPopup.classList.remove("show");
}


// =====================================================
// FORMAT DATE
// =====================================================

function formatDate(date) {

    return new Date(date).toLocaleString("vi-VN", {

        timeZone: "Asia/Ho_Chi_Minh",

        second: "2-digit",
        minute: "2-digit",
        hour: "2-digit",

        day: "2-digit",
        month: "2-digit",
        year: "numeric",

        hour12: false
    });
}


// =====================================================
// CALCULATE DURATION
// =====================================================

function calculateTime(time) {
    if (!Number.isFinite(time)) {
        seasonDuration.textContent = "Đang cập nhật...";
        return;
    }

    const day = Math.floor(time / 86400000);
    const hour = Math.floor((time % 86400000) / 3600000);
    const minute = Math.floor((time % 3600000) / 60000);

    seasonDuration.textContent =
        `${day} Ngày ${hour} giờ ${minute} phút`;
}

// =====================================================
// UPDATE SEASON INFORMATION
// =====================================================
function parseMySQLDate(value) {
    if (!value) return null;

    // Chuỗi MySQL DATETIME đang lưu UTC
    const date = new Date(
        value.replace(" ", "T") + "Z"
    );

    return Number.isNaN(date.getTime()) ? null : date;
}

function updateTime() {
    if (!active || !active.started_at) return;

    const start = parseMySQLDate(active.started_at);

    if (!start) {
        console.error("Invalid started_at:", active.started_at);
        return;
    }

    startDate.textContent = start.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour12: false
    });

    const elapsedTime = Date.now() - start.getTime();

    console.log({
        databaseTime: active.started_at,
        startTimestamp: start.getTime(),
        currentTimestamp: Date.now(),
        elapsedMilliseconds: elapsedTime
    });

    calculateTime(Math.max(0, elapsedTime));
}
// =====================================================
// CHECK SEASON STATUS
// =====================================================

function checkSeason() {

    const statusDot = seasonHeader.querySelector(".status-dot");

    const statusText = seasonHeader.querySelector(".status-text");

    const seasonLabel = seasonHeader.querySelector(".season-label");


    if (!active || active.ended_at !== null) {

        showPopup();

        statusDot.classList.remove("active");

        statusText.classList.remove("active");

        statusText.textContent = "Mùa vụ đã kết thúc";

        seasonLabel.textContent = "VUI LÒNG BẮT ĐẦU VỤ MỚI";

        seasonButton.classList.remove("end");

        seasonButton.classList.add("begin");

        seasonButton.textContent = "Bắt đầu mùa vụ";

        seasonDuration.textContent = "Chưa có mùa vụ";

        startDate.textContent = "--";

    } else {

        hidePopup();

        statusDot.classList.add("active");

        statusText.classList.add("active");

        statusText.textContent = "Mùa vụ đang hoạt động";

        seasonLabel.textContent = `MÙA ${active.id}`;

        seasonButton.classList.remove("begin");

        seasonButton.classList.add("end");

        seasonButton.textContent = "Kết thúc mùa vụ";

        updateTime();
    }
}


// =====================================================
// BUTTON EVENT
// =====================================================

async function initSeason() {

    seasonButton.disabled = true;

    try {

        if (seasonButton.classList.contains("end")) {

            const success = await endSeason();

            if (success) {
                window.location.reload();
            }

        } else if (seasonButton.classList.contains("begin")) {

            const success = await startSeason();

            if (success) {
                window.location.reload();
            }
        }

    } finally {

        seasonButton.disabled = false;
    }
}


// =====================================================
// INITIALIZATION
// =====================================================

async function init() {

    active = await serverActive();

    checkSeason();

    if (active && active.ended_at === null) {

        // Cập nhật thời gian hiển thị mỗi giây
        setInterval(updateTime, 1000);

        // Kiểm tra trạng thái mùa vụ mỗi phút
        setInterval(async () => {

            active = await serverActive();

            checkSeason();

        }, 60 * 1000);
    }
}


closePopupBtn.addEventListener("click", hidePopup);

seasonButton.addEventListener("click", initSeason);

init();
