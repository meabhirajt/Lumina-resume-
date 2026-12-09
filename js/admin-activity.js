(function () {
  "use strict";
  const data = window.LuminaAdminData;
  const root = document.getElementById("adminContent");
  const pageSize = 12;
  let page = 1;
  root.innerHTML = `
    <div class="admin-content-heading"><div><h1>Activity Logs</h1><p>Recorded account, resume, ATS, course, and admin events. Earlier prototype actions may not have log records.</p></div><div class="admin-heading-actions"><button class="admin-button admin-button-secondary" id="exportLogs">Export CSV</button></div></div>
    <div class="admin-toolbar"><input class="admin-control search" id="tableSearch" type="search" placeholder="Search descriptions, users, IDs"><select class="admin-control" id="typeFilter"><option value="">All activity types</option></select><label class="admin-field admin-date-filter">From<input class="admin-control" id="fromDate" type="date"></label><label class="admin-field admin-date-filter">To<input class="admin-control" id="toDate" type="date"></label><span class="admin-count" id="logCount"></span></div>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Activity ID</th><th>User</th><th>Type</th><th>Description</th><th>Timestamp</th></tr></thead><tbody id="logsBody"></tbody></table><div class="admin-empty" id="logsEmpty" hidden>No activity matches your filters.</div></div>
    <div class="admin-pagination"><span id="pageLabel"></span><div class="admin-pagination-actions"><button class="admin-button admin-button-secondary" id="prevPage">← Previous</button><button class="admin-button admin-button-secondary" id="nextPage">Next →</button></div></div>`;
  const types = [...new Set(data.activityLogs().map((item) => item.type))].sort();
  const typeFilter = document.getElementById("typeFilter");
  types.forEach((type) => { const option = document.createElement("option"); option.value = type; option.textContent = type.replace(/_/g, " "); typeFilter.append(option); });
  function filteredRows() {
    const term = document.getElementById("tableSearch").value.trim().toLowerCase();
    const type = typeFilter.value;
    const from = document.getElementById("fromDate").value;
    const to = document.getElementById("toDate").value;
    return data.activityLogs().filter((item) => {
      const date = item.at ? new Date(item.at) : null;
      const matchDate = date && Number.isFinite(date.getTime());
      return (!term || `${item.id} ${item.userId} ${item.userName} ${item.type} ${item.description}`.toLowerCase().includes(term))
        && (!type || item.type === type)
        && (!from || (matchDate && date >= new Date(`${from}T00:00:00`)))
        && (!to || (matchDate && date <= new Date(`${to}T23:59:59.999`)));
    }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  function render() {
    const rows = filteredRows();
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    page = Math.min(page, pageCount);
    const visible = rows.slice((page - 1) * pageSize, page * pageSize);
    document.getElementById("logCount").textContent = `${rows.length} records`;
    document.getElementById("pageLabel").textContent = rows.length ? `Page ${page} of ${pageCount}` : "No records";
    document.getElementById("prevPage").disabled = page <= 1;
    document.getElementById("nextPage").disabled = page >= pageCount;
    const body = document.getElementById("logsBody"); body.replaceChildren();
    document.getElementById("logsEmpty").hidden = rows.length > 0;
    visible.forEach((item) => {
      const row = document.createElement("tr");
      row.innerHTML = `<td><small>${data.escapeHtml(item.id)}</small></td><td>${data.escapeHtml(item.userName)}<small>${data.escapeHtml(item.userId || "Admin action")}</small></td><td><span class="admin-badge">${data.escapeHtml(item.type.replace(/_/g, " "))}</span></td><td>${data.escapeHtml(item.description)}</td><td>${data.escapeHtml(data.formatDate(item.at))}</td>`;
      body.append(row);
    });
  }
  ["tableSearch", "fromDate", "toDate"].forEach((id) => document.getElementById(id).addEventListener("input", () => { page = 1; render(); }));
  typeFilter.addEventListener("change", () => { page = 1; render(); });
  document.getElementById("prevPage").addEventListener("click", () => { page--; render(); });
  document.getElementById("nextPage").addEventListener("click", () => { page++; render(); });
  document.getElementById("exportLogs").addEventListener("click", () => data.exportCSV("lumina-activity-logs.csv", filteredRows(), [
    { label: "Activity ID", value: (row) => row.id }, { label: "User ID", value: (row) => row.userId },
    { label: "User", value: (row) => row.userName }, { label: "Activity Type", value: (row) => row.type },
    { label: "Description", value: (row) => row.description }, { label: "Timestamp", value: (row) => row.at }
  ]));
  render();
}());
