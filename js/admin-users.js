(function () {
  "use strict";
  const data = window.LuminaAdminData;
  const root = document.getElementById("adminContent");
  let sortKey = "createdAt";
  let sortDirection = -1;
  root.innerHTML = `
    <div class="admin-content-heading"><div><h1>User Management</h1><p>Account records and per-user activity summaries. Credential fields are excluded.</p></div><div class="admin-heading-actions"><button class="admin-button admin-button-secondary" id="exportUsers">Export CSV</button></div></div>
    <div class="admin-toolbar"><input class="admin-control search" id="tableSearch" type="search" placeholder="Search name or email"><select class="admin-control" id="statusFilter" aria-label="Filter by status"><option value="">All statuses</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select><span class="admin-count" id="userCount"></span></div>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th><button data-sort="id">User ID ↕</button></th><th><button data-sort="name">Name ↕</button></th><th><button data-sort="email">Email ↕</button></th><th><button data-sort="createdAt">Registered ↕</button></th><th>Resumes</th><th>ATS</th><th>Courses</th><th>Status</th><th>Actions</th></tr></thead><tbody id="usersBody"></tbody></table><div class="admin-empty" id="usersEmpty" hidden>No matching users found.</div></div>
    <div class="admin-modal-backdrop" id="userModal" hidden><section class="admin-modal" role="dialog" aria-modal="true" aria-labelledby="userModalTitle"><div class="admin-modal-head"><h2 id="userModalTitle">User details</h2><button class="admin-modal-close" data-close-modal aria-label="Close dialog">×</button></div><div id="userDetails"></div></section></div>`;
  const body = document.getElementById("usersBody");
  function render() {
    const term = document.getElementById("tableSearch").value.trim().toLowerCase();
    const status = document.getElementById("statusFilter").value;
    const rows = data.users().filter((user) =>
      (!term || `${user.name} ${user.email} ${user.id}`.toLowerCase().includes(term)) && (!status || user.status === status)
    ).sort((a, b) => {
      const left = a[sortKey] || "";
      const right = b[sortKey] || "";
      return (typeof left === "number" ? left - right : String(left).localeCompare(String(right))) * sortDirection;
    });
    document.getElementById("userCount").textContent = `${rows.length} of ${data.users().length} users`;
    body.replaceChildren();
    document.getElementById("usersEmpty").hidden = rows.length > 0;
    rows.forEach((user) => {
      const row = document.createElement("tr");
      row.innerHTML = `<td><small>${data.escapeHtml(user.id)}</small></td><td><strong>${data.escapeHtml(user.name)}</strong></td><td>${data.escapeHtml(user.email)}</td><td>${data.escapeHtml(data.formatDate(user.createdAt))}</td><td>${user.resumeCount}</td><td>${user.atsCount}</td><td>${user.courseCount}</td><td><span class="admin-badge">${data.escapeHtml(user.status)}</span></td><td><div class="admin-table-actions"><button class="admin-button admin-button-secondary" data-view-user="${data.escapeHtml(user.id)}">View</button><button class="admin-button admin-button-danger" data-delete-user="${data.escapeHtml(user.id)}">Delete</button></div></td>`;
      body.append(row);
    });
  }
  root.addEventListener("click", (event) => {
    const sort = event.target.closest("[data-sort]");
    if (sort) { if (sort.dataset.sort === sortKey) sortDirection *= -1; else { sortKey = sort.dataset.sort; sortDirection = 1; } render(); return; }
    const view = event.target.closest("[data-view-user]");
    if (view) { showUser(view.dataset.viewUser); return; }
    const remove = event.target.closest("[data-delete-user]");
    if (remove) {
      const user = data.users().find((item) => item.id === remove.dataset.deleteUser);
      if (!user || !confirm(`Delete ${user.name} (${user.email}) and all associated resumes, ATS history, enrollments, profile data, and sessions? This cannot be undone.`)) return;
      if (!data.deleteUser(user.id)) { window.AdminUI.toast("Could not save the updated user list.", "error"); return; }
      window.AdminUI.toast("Demo user and associated data deleted."); render();
    }
    if (event.target.closest("[data-close-modal]") || event.target === document.getElementById("userModal")) document.getElementById("userModal").hidden = true;
  });
  document.getElementById("tableSearch").addEventListener("input", render);
  document.getElementById("statusFilter").addEventListener("change", render);
  document.getElementById("exportUsers").addEventListener("click", () => {
    data.exportCSV("lumina-users.csv", data.users(), [
      { label: "User ID", value: (row) => row.id }, { label: "Full Name", value: (row) => row.name },
      { label: "Email", value: (row) => row.email }, { label: "Registration Date", value: (row) => row.createdAt },
      { label: "Resumes", value: (row) => row.resumeCount }, { label: "ATS Analyses", value: (row) => row.atsCount },
      { label: "Enrolled Courses", value: (row) => row.courseCount }, { label: "Status", value: (row) => row.status }
    ]);
  });
  function showUser(userId) {
    const user = data.users().find((item) => item.id === userId);
    if (!user) return;
    const resumes = window.LuminaStore.getUserData("resumes", [], userId);
    const analyses = window.LuminaStore.getUserData("atsHistory", [], userId);
    const enrolled = window.LuminaStore.getUserData("enrolledCourses", [], userId);
    const courses = data.courses();
    document.getElementById("userModalTitle").textContent = user.name || "User details";
    document.getElementById("userDetails").innerHTML = `
      <div class="admin-detail-grid">
        <div class="admin-detail"><span>User ID</span><strong>${data.escapeHtml(user.id)}</strong></div><div class="admin-detail"><span>Email</span><strong>${data.escapeHtml(user.email)}</strong></div>
        <div class="admin-detail"><span>Registered</span><strong>${data.escapeHtml(data.formatDate(user.createdAt))}</strong></div><div class="admin-detail"><span>Status</span><strong>${data.escapeHtml(user.status)}</strong></div>
      </div>
      <h3 class="admin-subheading">Saved resumes (${resumes.length})</h3>${resumes.length ? `<ul>${resumes.map((item) => `<li>${data.escapeHtml(item.title || item.data?.name || "Untitled")} · ${data.escapeHtml(item.data?.template || "classic")}</li>`).join("")}</ul>` : '<p class="admin-muted">No saved resumes.</p>'}
      <h3 class="admin-subheading">ATS history (${analyses.length})</h3>${analyses.length ? `<ul>${analyses.map((item) => `<li>${data.escapeHtml(item.resumeTitle || "Resume title unavailable")} · ${Number(item.score) || 0}% · ${data.escapeHtml(data.formatDate(item.at))}</li>`).join("")}</ul>` : '<p class="admin-muted">No ATS analyses.</p>'}
      <h3 class="admin-subheading">Enrolled courses (${enrolled.length})</h3>${enrolled.length ? `<ul>${enrolled.map((id) => `<li>${data.escapeHtml(courses.find((course) => course.id === id)?.title || id)}</li>`).join("")}</ul>` : '<p class="admin-muted">No course enrollments.</p>'}`;
    document.getElementById("userModal").hidden = false;
  }
  render();
}());
