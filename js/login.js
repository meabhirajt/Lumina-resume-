(function () {
  "use strict";
  window.LuminaAuth.ready.then(init).catch((error) => {
    showMessage(error.message || "Authentication could not be initialized.", "error");
  });

  function init() {
    if (window.LuminaAuth.isAuthenticated()) {
      location.replace(window.LuminaAuth.getRedirect());
      return;
    }
    const form = document.getElementById("loginForm");
    const remembered = window.LuminaAuth.getRememberedUser();
    if (remembered && remembered.email) {
      form.elements.email.value = remembered.email;
      form.elements.remember.checked = true;
    }
    const registered = new URLSearchParams(location.search).get("registered");
    if (registered) {
      form.elements.email.value = registered;
      showMessage("Your account is ready. Sign in to continue.", "success");
    }
    document.getElementById("showPassword").addEventListener("change", (event) => {
      form.elements.password.type = event.target.checked ? "text" : "password";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = "Signing in…";
      try {
        await window.LuminaAuth.loginUser({
          email: form.elements.email.value,
          password: form.elements.password.value,
          remember: form.elements.remember.checked
        });
        showMessage("Signed in. Redirecting…", "success");
        window.setTimeout(() => { location.replace(window.LuminaAuth.getRedirect()); }, 350);
      } catch (error) {
        showMessage(error.message || "Sign in failed. Please try again.", "error");
      } finally {
        button.disabled = false;
        button.textContent = "Sign In";
      }
    });
  }

  function showMessage(message, type) {
    const root = document.getElementById("authMessage");
    if (!root) return;
    root.replaceChildren();
    const notice = document.createElement("div");
    notice.className = `notice notice-${type}`;
    notice.textContent = message;
    root.append(notice);
  }
}());
