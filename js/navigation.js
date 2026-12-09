(function () {
  "use strict";

  window.LuminaAuth.ready.then(renderNavigation).catch((error) => {
    console.error("Could not initialize authentication navigation.", error);
    renderNavigation();
  });

  function renderNavigation() {
  const page = document.body.dataset.page || "";
  const user = window.LuminaAuth.getCurrentUser();
  const navItems = user
    ? [["Home", "index.html", "home"], ["Resume Builder", "resume-builder.html", "builder"], ["ATS Checker", "ats-checker.html", "ats"], ["Courses", "courses.html", "courses"], ["Dashboard", "dashboard.html", "dashboard"]]
    : [["Home", "index.html", "home"]];
  const header = document.querySelector("[data-site-header]");
  if (header) {
    const initials = user ? user.name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") : "";
    header.innerHTML = `
      <header class="site-header">
        <a class="brand" href="index.html" aria-label="Lumina Resume home">Lumina <span>Resume</span></a>
        <button class="menu-toggle" id="menuToggle" aria-label="Toggle navigation" aria-expanded="false">☰</button>
        <nav class="main-nav" id="mainNav" aria-label="Main navigation">
          ${navItems.map(([label, href, id]) => `<a class="nav-link${page === id ? " active" : ""}" href="${href}">${label}</a>`).join("")}
          ${user
            ? '<a class="nav-link mobile-account-link" href="profile.html">Profile</a><a class="nav-link mobile-account-link" href="settings.html">Settings</a><button class="nav-link mobile-account-link nav-signout" type="button" data-action="signout">Sign Out</button>'
            : '<a class="nav-link mobile-account-link" href="login.html">Sign In</a><a class="nav-link mobile-account-link" href="register.html">Get Started</a>'}
        </nav>
        <div class="header-actions">
          ${user
            ? `<div class="user-menu"><button class="user-menu-toggle" id="userMenuToggle" aria-expanded="false" aria-label="Open profile menu"><span class="user-avatar">${initials}</span><span class="user-menu-name">${escapeHtml(user.name)}</span><span aria-hidden="true">⌄</span></button><div class="user-menu-panel" id="userMenuPanel" hidden><a href="profile.html">My profile</a><a href="settings.html">Settings</a><button type="button" data-action="signout">Log out</button></div></div>`
            : '<a class="sign-in" href="login.html">Sign In</a><a class="button button-small button-gradient" href="register.html">Get Started</a>'}
        </div>
      </header>`;
  }

  const footer = document.querySelector("[data-site-footer]");
  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="footer-top page-width">
          <div><a class="brand footer-brand" href="index.html">Lumina <span>Resume</span></a><p>Empowering professionals with practical<br>career tools and thoughtful guidance.</p></div>
          <nav class="footer-links" aria-label="Footer navigation">
            <a href="privacy-policy.html">Privacy Policy</a><a href="terms.html">Terms of Service</a><a href="help.html">Help Center</a><a href="contact.html">Contact Us</a>
          </nav>
        </div>
        <div class="copyright">© 2026 LUMINA RESUME. THE DIGITAL TAILOR.</div>
      </footer>`;
  }

  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const expanded = mainNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(expanded));
    });
    mainNav.addEventListener("click", (event) => {
      if (event.target.closest("a") || event.target.closest("[data-action]")) {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  const menuButton = document.getElementById("userMenuToggle");
  const menuPanel = document.getElementById("userMenuPanel");
  if (menuButton && menuPanel) {
    menuButton.addEventListener("click", () => {
      const expanded = menuButton.getAttribute("aria-expanded") !== "true";
      menuButton.setAttribute("aria-expanded", String(expanded));
      menuPanel.hidden = !expanded;
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".user-menu")) {
        menuButton.setAttribute("aria-expanded", "false");
        menuPanel.hidden = true;
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        menuButton.setAttribute("aria-expanded", "false");
        menuPanel.hidden = true;
      }
    });
  }

  if (!document.documentElement.dataset.luminaLogoutHandlerBound) {
    document.documentElement.dataset.luminaLogoutHandlerBound = "true";
    document.addEventListener("click", async (event) => {
      const action = event.target.closest('[data-action="signout"]');
      if (!action) return;
      action.disabled = true;
      try {
        const loggedOut = await window.LuminaAuth.logoutUser();
        if (loggedOut) window.location.replace(window.LuminaAuth.getLoginUrl());
      } catch (error) {
        console.error("Could not sign out of Lumina Resume.", error);
        if (window.LuminaApp && window.LuminaApp.toast) {
          window.LuminaApp.toast(error.message || "Could not sign out. Please try again.", "error");
        }
      } finally {
        if (action.isConnected) action.disabled = false;
      }
    });
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  }
}());
