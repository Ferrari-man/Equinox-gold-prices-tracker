const DATA_URL = "gold-data.json";
const rates = {};
let activePurity = 24;
let activeRange = 30;

Chart.defaults.font.family = "DM Sans";
const chart = new Chart(document.getElementById("goldChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      data: [],
      borderColor: "#c79b35",
      backgroundColor: (context) => {
        const { ctx, chartArea } = context.chart;
        if (!chartArea) return "rgba(199,155,53,.12)";
        const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
        gradient.addColorStop(0, "rgba(199,155,53,.22)");
        gradient.addColorStop(1, "rgba(199,155,53,0)");
        return gradient;
      },
      fill: true,
      tension: .38,
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 5
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    plugins: {
      legend: { display: false },
      tooltip: {
        displayColors: false,
        backgroundColor: "#171813",
        padding: 10,
        cornerRadius: 8,
        callbacks: { label: (item) => `${item.parsed.y.toLocaleString()} EGP` }
      }
    },
    scales: {
      x: { grid: { display: false }, border: { display: false }, ticks: { color: "#92958a", font: { size: 10 }, maxTicksLimit: 6, maxRotation: 0 } },
      y: { position: "right", border: { display: false }, grid: { color: "rgba(130,132,120,.12)", drawTicks: false }, ticks: { color: "#92958a", font: { size: 10 }, padding: 8, callback: (value) => `${(value / 1000).toFixed(1)}k` } }
    }
  }
});

function loadHistory() {
  try { return JSON.parse(localStorage.getItem("equinox-gold-history") || "{}"); }
  catch { return {}; }
}

function saveSnapshot(data) {
  const history = loadHistory();
  const today = new Date().toISOString().slice(0, 10);
  history[today] = data;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 365);
  for (const date of Object.keys(history)) {
    if (new Date(date) < cutoff) delete history[date];
  }
  localStorage.setItem("equinox-gold-history", JSON.stringify(history));
}

function updateChart() {
  const history = window.goldHistory || [];
  const entries = history.slice(-activeRange);
  const labels = [];
  const values = [];

  entries.forEach((entry) => {
    const item = entry.data?.[`${activePurity}_karat`];
    if (item?.price != null) {
      labels.push(new Date(`${entry.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }));
      values.push(Number(item.price));
    }
  });

  chart.data.labels = labels;
  chart.data.datasets[0].data = values;
  chart.update();

  const current = rates[activePurity];
  document.getElementById("currentPrice").textContent = Number.isFinite(current) ? current.toLocaleString("en-US") : "—";
  document.getElementById("chartTitle").textContent = `${activePurity} Karat`;
  document.querySelector(".live-label").textContent = `${activePurity}K GOLD · GRAM`;

  const previous = values.length > 1 ? values[values.length - 2] : null;
  const changeEl = document.getElementById("priceChange");
  if (Number.isFinite(current) && previous) {
    const change = ((current - previous) / previous) * 100;
    changeEl.textContent = `${change >= 0 ? "▲" : "▼"} ${Math.abs(change).toFixed(2)}%`;
    changeEl.className = `change ${change >= 0 ? "positive" : "negative"}`;
  } else {
    changeEl.textContent = "Live";
    changeEl.className = "change positive";
  }
}

async function fetchPrices() {
  try {
    const response = await fetch(`${DATA_URL}?v=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Could not load ${response.status}`);
    const payload = await response.json();
    if (!payload.success || !payload.data) throw new Error("No gold price snapshot is available");

    window.goldHistory = Array.isArray(payload.history) ? payload.history : [];

    Object.keys(rates).forEach((key) => delete rates[key]);
    [24, 22, 21, 18, 14].forEach((karat) => {
      const item = payload.data[`${karat}_karat`];
      if (item?.price != null) {
        rates[karat] = Number(item.price);
        const row = document.querySelector(`.rate-row[data-purity="${karat}"]`);
        if (row) row.querySelector("strong").textContent = Number(item.price).toLocaleString("en-US");
      }
    });

    document.querySelector(".market-status").lastChild.textContent = " Data updated";
    if (payload.timestamp) {
      document.getElementById("updatedTime").textContent = new Date(payload.timestamp).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    }
    updateChart();
  } catch (error) {
    document.querySelector(".market-status").lastChild.textContent = " Data unavailable";
    document.getElementById("updatedTime").textContent = "waiting for update";
    console.error(error);
  }
}

 document.querySelectorAll(".range-tabs button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".range-tabs button.active").classList.remove("active");
    button.classList.add("active");
    activeRange = Number(button.dataset.range);
    updateChart();
  });
});

document.querySelectorAll(".rate-row").forEach((row) => {
  row.addEventListener("click", () => {
    document.querySelector(".rate-row.active")?.classList.remove("active");
    row.classList.add("active");
    activePurity = Number(row.dataset.purity);
    updateChart();
  });
});

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  chart.update();
});

fetchPrices();
setInterval(fetchPrices, 15 * 60 * 1000);
updateChart();
