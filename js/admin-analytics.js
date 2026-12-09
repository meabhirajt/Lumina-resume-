(function () {
  "use strict";
  const data = window.LuminaAdminData;
  const root = document.getElementById("adminContent");
  const records = data.analyses().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const scores = records.map((item) => item.score);
  const average = scores.length ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1) : "—";
  const highest = scores.length ? Math.max(...scores) : "—";
  const lowest = scores.length ? Math.min(...scores) : "—";
  root.innerHTML = `
    <div class="admin-content-heading"><div><h1>ATS Analytics</h1><p>Metrics are calculated from saved keyword-analysis results; this demo score is not a real ATS verdict.</p></div><div class="admin-heading-actions"><button class="admin-button admin-button-secondary" id="exportAnalyses">Export CSV</button></div></div>
    <section class="admin-metric-row">
      <article class="admin-metric"><span>Total ATS analyses</span><strong>${records.length}</strong></article>
      <article class="admin-metric"><span>Average score</span><strong>${average}${average === "—" ? "" : "%"}</strong></article>
      <article class="admin-metric"><span>Highest score</span><strong>${highest}${highest === "—" ? "" : "%"}</strong></article>
      <article class="admin-metric"><span>Lowest score</span><strong>${lowest}${lowest === "—" ? "" : "%"}</strong></article>
    </section>
    <section class="admin-chart-grid">
      <article class="admin-panel"><div class="admin-panel-header"><div><h2>ATS score distribution</h2><p>Saved scores by score range</p></div></div><div class="admin-chart-wrap" id="scoreDistribution"></div></article>
      <article class="admin-panel"><div class="admin-panel-header"><div><h2>Monthly analysis trends</h2><p>Recorded analyses over the last six months</p></div></div><div class="admin-chart-wrap" id="analysisTrend"></div></article>
    </section>
    <div class="admin-toolbar"><input class="admin-control search" id="tableSearch" type="search" placeholder="Search user or resume title"><span class="admin-count" id="analysisCount"></span></div>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>User</th><th>Resume title</th><th>ATS score</th><th>Matched terms</th><th>Analysis date</th></tr></thead><tbody id="analysisBody"></tbody></table><div class="admin-empty" id="analysisEmpty" hidden>No analysis records found.</div></div>`;
  const ranges = [
    { label: "0–40", value: scores.filter((score) => score >= 0 && score <= 40).length },
    { label: "41–60", value: scores.filter((score) => score > 40 && score <= 60).length },
    { label: "61–80", value: scores.filter((score) => score > 60 && score <= 80).length },
    { label: "81–100", value: scores.filter((score) => score > 80 && score <= 100).length }
  ];
  data.drawBarChart(document.getElementById("scoreDistribution"), ranges, "ATS score distribution");
  data.drawLineChart(document.getElementById("analysisTrend"), data.monthSeries(records, "at"), "Monthly ATS analyses");
  function render() {
    const term = document.getElementById("tableSearch").value.trim().toLowerCase();
    const rows = records.filter((item) => `${item.userName} ${item.resumeTitle}`.toLowerCase().includes(term));
    document.getElementById("analysisCount").textContent = `${rows.length} analyses`;
    const body = document.getElementById("analysisBody"); body.replaceChildren();
    document.getElementById("analysisEmpty").hidden = rows.length > 0;
    rows.forEach((item) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td><strong>${data.escapeHtml(item.userName)}</strong><small>${data.escapeHtml(item.userId)}</small></td><td>${data.escapeHtml(item.resumeTitle)}</td><td><span class="admin-badge">${item.score}%</span></td><td>${Number(item.matched) || 0}</td><td>${data.escapeHtml(data.formatDate(item.at))}</td>`;
      body.append(tr);
    });
  }
  document.getElementById("tableSearch").addEventListener("input", render);
  document.getElementById("exportAnalyses").addEventListener("click", () => data.exportCSV("lumina-ats-analyses.csv", records, [
    { label: "Analysis ID", value: (row) => row.id }, { label: "User ID", value: (row) => row.userId },
    { label: "User Name", value: (row) => row.userName }, { label: "Resume Title", value: (row) => row.resumeTitle },
    { label: "ATS Score", value: (row) => row.score }, { label: "Matched Terms", value: (row) => row.matched },
    { label: "Missing Terms", value: (row) => row.missing }, { label: "Analysis Date", value: (row) => row.at }
  ]));
  render();
}());
