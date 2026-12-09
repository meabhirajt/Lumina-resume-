(function () {
  "use strict";
  const data = window.LuminaAdminData;
  const root = document.getElementById("adminContent");
  let sortDirection = -1;
  root.innerHTML = `
    <div class="admin-content-heading"><div><h1>Resume Management</h1><p>Saved resume records with account ownership and available timestamps.</p></div><div class="admin-heading-actions"><button class="admin-button admin-button-secondary" id="exportResumes">Export CSV</button></div></div>
    <div class="admin-toolbar"><input class="admin-control search" id="tableSearch" type="search" placeholder="Search resume or owner"><select class="admin-control" id="ownerFilter" aria-label="Filter by owner"><option value="">All users</option></select><button class="admin-button admin-button-secondary" id="sortCreated">Sort by creation date ↕</button><span class="admin-count" id="resumeCount"></span></div>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Resume ID</th><th>Title</th><th>Owner</th><th>Created</th><th>Last updated</th><th>Template</th><th>Actions</th></tr></thead><tbody id="resumesBody"></tbody></table><div class="admin-empty" id="resumesEmpty" hidden>No matching resumes found.</div></div>
    <div class="admin-modal-backdrop" id="resumeModal" hidden><section class="admin-modal" role="dialog" aria-modal="true"><div class="admin-modal-head"><h2 id="resumeModalTitle">Resume details</h2><button class="admin-modal-close" data-close-modal aria-label="Close dialog">×</button></div><div id="resumeDetails"></div></section></div>`;
  const ownerFilter = document.getElementById("ownerFilter");
  data.users().forEach((user) => { const option = document.createElement("option"); option.value = user.id; option.textContent = `${user.name} · ${user.email}`; ownerFilter.append(option); });
  function render() {
    const term = document.getElementById("tableSearch").value.trim().toLowerCase();
    const owner = ownerFilter.value;
    const rows = data.resumes().filter((item) =>
      (!owner || item.userId === owner) && (!term || `${item.id} ${item.title} ${item.ownerName} ${item.ownerEmail}`.toLowerCase().includes(term))
    ).sort((a, b) => ((Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0)) * sortDirection);
    document.getElementById("resumeCount").textContent = `${rows.length} resume${rows.length === 1 ? "" : "s"}`;
    const body = document.getElementById("resumesBody"); body.replaceChildren();
    document.getElementById("resumesEmpty").hidden = rows.length > 0;
    rows.forEach((item) => {
      const row = document.createElement("tr");
      row.innerHTML = `<td><small>${data.escapeHtml(item.id)}</small></td><td><strong>${data.escapeHtml(item.title || item.data?.name || "Untitled")}</strong></td><td>${data.escapeHtml(item.ownerName)}<small>${data.escapeHtml(item.ownerEmail)}</small></td><td>${data.escapeHtml(data.formatDate(item.createdAt))}</td><td>${data.escapeHtml(data.formatDate(item.updatedAt))}</td><td><span class="admin-badge">${data.escapeHtml(item.template)}</span></td><td><div class="admin-table-actions"><button class="admin-button admin-button-secondary" data-view-resume="${data.escapeHtml(item.id)}" data-owner="${data.escapeHtml(item.userId)}">View</button><button class="admin-button admin-button-danger" data-delete-resume="${data.escapeHtml(item.id)}" data-owner="${data.escapeHtml(item.userId)}">Delete</button></div></td>`;
      body.append(row);
    });
  }
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-modal]") || event.target === document.getElementById("resumeModal")) { document.getElementById("resumeModal").hidden = true; return; }
    const sort = event.target.closest("#sortCreated");
    if (sort) { sortDirection *= -1; render(); return; }
    const view = event.target.closest("[data-view-resume]");
    if (view) showResume(view.dataset.owner, view.dataset.viewResume);
    const remove = event.target.closest("[data-delete-resume]");
    if (remove) {
      const resume = data.resumes().find((item) => item.id === remove.dataset.deleteResume && item.userId === remove.dataset.owner);
      if (!resume || !confirm(`Delete “${resume.title || "Untitled resume"}” for ${resume.ownerName}? This cannot be undone.`)) return;
      data.deleteResume(resume.userId, resume.id); window.AdminUI.toast("Resume deleted."); render();
    }
  });
  document.getElementById("tableSearch").addEventListener("input", render);
  ownerFilter.addEventListener("change", render);
  document.getElementById("exportResumes").addEventListener("click", () => {
    const rows = data.resumes();
    data.exportCSV("lumina-resumes.csv", rows, [
      { label: "Resume ID", value: (row) => row.id }, { label: "Title", value: (row) => row.title },
      { label: "Owner ID", value: (row) => row.userId }, { label: "Owner", value: (row) => row.ownerName },
      { label: "Owner Email", value: (row) => row.ownerEmail }, { label: "Created", value: (row) => row.createdAt },
      { label: "Updated", value: (row) => row.updatedAt }, { label: "Template", value: (row) => row.template }
    ]);
  });
  function showResume(userId, resumeId) {
    const item = data.resumes().find((resume) => resume.userId === userId && resume.id === resumeId);
    if (!item) return;
    document.getElementById("resumeModalTitle").textContent = item.title || item.data?.name || "Resume details";
    const profile = item.data || {};
    const entries = [
      ["Owner", `${item.ownerName} · ${item.ownerEmail}`], ["Resume ID", item.id], ["Template", item.template],
      ["Created", data.formatDate(item.createdAt)], ["Last updated", data.formatDate(item.updatedAt)],
      ["Professional summary", profile.summary || "Not provided"],
      ["Experience entries", Array.isArray(profile.experience) ? profile.experience.length : 0],
      ["Education entries", Array.isArray(profile.education) ? profile.education.length : 0],
      ["Technical skills", (profile.technicalSkills || []).join(", ") || "Not provided"]
    ];
    document.getElementById("resumeDetails").innerHTML = `<div class="admin-detail-grid">${entries.map(([label, value]) => `<div class="admin-detail"><span>${data.escapeHtml(label)}</span><strong>${data.escapeHtml(value)}</strong></div>`).join("")}</div>`;
    document.getElementById("resumeModal").hidden = false;
  }
  render();
}());
