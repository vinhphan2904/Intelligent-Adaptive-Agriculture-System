// =====================================================
// BASELINE từ lettuce_dataset.csv
// Trung bình height_growth (cm/tuần), leaves_growth (lá/tuần)
// =====================================================
const BASELINE = {
  1: { height: 2.66, leaves: 2.02 },
  2: { height: 2.51, leaves: 1.85 },
  3: { height: 2.49, leaves: 1.77 },
  4: { height: 2.34, leaves: 1.75 },
  5: { height: 2.41, leaves: 1.88 },
  6: { height: 2.46, leaves: 1.90 },
  7: { height: 2.45, leaves: 1.81 },
  8: { height: 2.89, leaves: 2.00 },
};

// =====================================================
// ĐÁNH GIÁ 1 TUẦN
// @param weekTime: 1..8
// @param current:  {height, leaves}
// @param previous: {height, leaves} | null
// @param userStatus: "Good" | "Normal" | "Poor"
// @returns {message, status, accuracy}
// =====================================================
function evaluateWeek(weekTime, current, previous, userStatus) {
  const baseline = BASELINE[Math.min(weekTime, 8)] || BASELINE[8];

  // Tuần 1 — không có tuần trước
  if (!previous) {
    const statusMap = { Good: "good", Normal: "normal", Poor: "bad" };
    const status = statusMap[userStatus] || "normal";
    const accuracy = status === "good" ? 70 : status === "normal" ? 50 : 30;

    return {
      message: `Tuần đầu tiên: cây cao ${current.height} cm, có ${current.leaves} lá`,
      status,
      accuracy,
    };
  }

  const heightDelta = current.height - previous.height;
  const leavesDelta = current.leaves - previous.leaves;

  const heightRatio = heightDelta / baseline.height;
  const leavesRatio = leavesDelta / baseline.leaves;

  let status;
  if (heightDelta < 0 || leavesDelta < 0) {
    status = "bad";
  } else if (heightRatio >= 0.8 && leavesRatio >= 0.8) {
    status = "good";
  } else {
    status = "normal";
  }

  const avgRatio = ((heightRatio + leavesRatio) / 2) * 100;
  const accuracy = Math.max(0, Math.min(100, Math.round(avgRatio)));

  let message;
  if (status === "good") {
    message = `Cây tăng ${heightDelta} cm và ${leavesDelta} lá so với tuần trước — phát triển tốt`;
  } else if (status === "bad") {
    if (heightDelta < 0 && leavesDelta < 0) {
      message = `Cây giảm ${Math.abs(heightDelta)} cm và ${Math.abs(leavesDelta)} lá — cần chú ý`;
    } else if (heightDelta < 0) {
      const leafStr = leavesDelta >= 0
        ? `lá tăng ${leavesDelta}`
        : `lá giảm ${Math.abs(leavesDelta)}`;
      message = `Chiều cao giảm ${Math.abs(heightDelta)} cm, ${leafStr} — cần chú ý`;
    } else {
      message = `Chiều cao tăng ${heightDelta} cm, lá giảm ${Math.abs(leavesDelta)} — cần chú ý`;
    }
  } else {
    message = `Cây tăng ${heightDelta} cm và ${leavesDelta} lá — phát triển bình thường`;
  }

  return { message, status, accuracy };
}

module.exports = { evaluateWeek, BASELINE };