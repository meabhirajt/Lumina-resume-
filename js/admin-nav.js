(function () {
  "use strict";
  const account = window.LuminaAdminAuth.getCurrentAdmin();
  const page = document.body.dataset.adminPage;
  const links = [
    ["Overview", "admin-dashboard.html", "dashboard", "◫"],
    ["User Management", "users.html", "users", "♙"],
    ["Resume Management", "resumes.html", "resumes", "▤"],
    ["ATS Analytics", "ats-analytics.html", "analytics", "◒"],
    ["Course Management", "courses.html", "courses", "◆"],
    ["Activity Logs", "activity-logs.html", "activity", "◷"],
    ["Settings", "settings.html", "settings", "⚙"]
  ];
  document.querySelector("[data-admin-sidebar]").innerHTML = `
    <aside class="admin-sidebar" id="adminSidebar">
      <a class="admin-brand" href="admin-dashboard.html"><span class="admin-brand-icon">✦</span><span>Lumina <span>Resume</span></span></a>
      <div class="admin-label">Workspace</div>
      <nav class="admin-nav" aria-label="Admin navigation">${links.map(([label, href, id, icon]) => `<a class="admin-nav-link${page === id ? " active" : ""}" href="${href}"><span class="admin-nav-icon">${icon}</span>${label}</a>`).join("")}</nav>
      <div class="admin-sidebar-bottom"><div class="admin-demo-tag">Frontend demo admin · Stored in this browser only.</div><button class="admin-button admin-logout" type="button" data-admin-logout>↪ &nbsp; Log out</button></div>
    </aside>`;
  const title = links.find((item) => item[2] === page)?.[0] || "Admin";
  const initials = account.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0].toUpperCase()).join("");
  document.querySelector("[data-admin-topbar]").innerHTML = `
    <header class="admin-topbar">
      <div class="admin-topbar-left"><button class="admin-mobile-menu" id="adminMenuToggle" aria-label="Open admin menu" aria-expanded="false">☰</button><div><h1 class="admin-page-title">${title}</h1><p class="admin-topbar-subtitle">Lumina Resume management workspace</p></div></div>
      <div class="admin-topbar-actions">
        <input class="admin-global-search" type="search" id="adminGlobalSearch" placeholder="Search this page…" aria-label="Search current page">
        <a class="admin-icon-button admin-notification" href="activity-logs.html" aria-label="View activity logs" title="Activity logs">♧</a>
        <span class="admin-date">${new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
        <div class="admin-profile-top"><span class="admin-profile-avatar">${initials}</span><div><strong>${escapeHtml(account.name)}</strong><small>Administrator</small></div></div>
      </div>
    </header>`;

  const settings = window.LuminaStore.getGlobal("admin_settings", {});
  document.body.classList.toggle("admin-theme-dark", settings.theme === "dark");
  const menu = document.getElementById("adminMenuToggle");
  menu.addEventListener("click", () => {
    const sidebar = document.getElementById("adminSidebar");
    const open = sidebar.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll("[data-admin-logout]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!window.LuminaAdminAuth.logoutAdmin({ confirm: true })) return;
      location.replace("admin-login.html");
    });
  });
  document.getElementById("adminGlobalSearch").addEventListener("input", (event) => {
    const target = document.getElementById("tableSearch");
    if (!target) return;
    target.value = event.target.value;
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });
  window.AdminUI = {
    toast(message, type) {
      const toast = document.createElement("div");
      toast.className = "admin-toast";
      if (type === "error") toast.style.background = "#a9364e";
      toast.textContent = message;
      document.body.append(toast);
      setTimeout(() => toast.remove(), 3500);
    },
    saveSetting(key, value) {
      const current = window.LuminaStore.getGlobal("admin_settings", {});
      return window.LuminaStore.setGlobal("admin_settings", { ...current, [key]: value });
    }
  };
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
}());
