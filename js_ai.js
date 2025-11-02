// ===============================
// ⚡ FastShip AI Engine — Stable Build
// ===============================

document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ FastShip AI Engine Initialized");

  const insightsBox = document.getElementById("insightsBox");
  const refreshBtn = document.getElementById("refreshBtn");

  const renderAI = (data) => {
    const avg = data.avgDays || 0;
    const best = data.bestStore || "—";
    const label = getLabel(avg);

    insightsBox.innerHTML = `
      <div class="insight ${label.class}">Overall avg: <b>${avg.toFixed(1)}</b> days</div>
      <div class="insight ${label.class}">Best store: <b>${best}</b></div>
      <div class="insight ${label.class}">${label.text}</div>
    `;
  };

  const getLabel = (avg) => {
    if (avg === 0) return { text: "No data yet", class: "neutral-glow" };
    if (avg <= 3) return { text: "🚀 Excellent delivery performance", class: "green-glow" };
    if (avg <= 6) return { text: "⚡ Stable but improvable", class: "yellow-glow" };
    if (avg <= 8) return { text: "📉 Noticeable slowdown", class: "orange-glow" };
    return { text: "❌ Critical delays detected", class: "red-glow" };
  };

  const refreshAI = () => {
    const days = Math.floor(Math.random() * 9) + 1;
    const stores = ["TikTokShop", "AliExpress", "Temu", "Amazon"];
    const best = stores[Math.floor(Math.random() * stores.length)];
    renderAI({ avgDays: days, bestStore: best });
  };

  refreshAI();
  if (refreshBtn) refreshBtn.addEventListener("click", refreshAI);
});
