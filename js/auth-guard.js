(function () {
  "use strict";
  const page = document.body.dataset.page || "";
  const protectedPages = new Set(["dashboard", "builder", "ats", "courses", "templates", "profile", "settings"]);
  if (!protectedPages.has(page)) {
    document.documentElement.classList.remove("auth-check-pending");
    return;
  }
  function verifyProtectedPage() {
    window.LuminaAuth.protectPage().catch((error) => {
      console.error("Could not validate the current account session.", error);
      window.location.replace(window.LuminaAuth.getLoginRedirect());
    });
  }

  verifyProtectedPage();
  window.addEventListener("pagehide", () => {
    document.documentElement.classList.add("auth-check-pending");
  });
  window.addEventListener("pageshow", () => {
    if (window.LuminaAuth.isAuthenticated()) {
      document.documentElement.classList.remove("auth-check-pending");
      return;
    }
    verifyProtectedPage();
  });
}());
