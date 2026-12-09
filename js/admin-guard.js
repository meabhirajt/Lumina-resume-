(function () {
  "use strict";
  const page = document.body.dataset.adminPage || "";
  if (page === "login") {
    document.documentElement.classList.remove("admin-check-pending");
    return;
  }
  document.documentElement.classList.add("admin-check-pending");
  if (!window.LuminaAdminAuth.isAuthenticated()) {
    const requested = location.pathname.substring(location.pathname.lastIndexOf("/") + 1);
    location.replace(`admin-login.html?redirect=${encodeURIComponent(requested || "admin-dashboard.html")}`);
    return;
  }
  document.documentElement.classList.remove("admin-check-pending");
  window.addEventListener("pagehide", () => document.documentElement.classList.add("admin-check-pending"));
  window.addEventListener("pageshow", () => {
    if (!window.LuminaAdminAuth.isAuthenticated()) {
      location.replace("admin-login.html?redirect=admin-dashboard.html");
    } else document.documentElement.classList.remove("admin-check-pending");
  });
}());
