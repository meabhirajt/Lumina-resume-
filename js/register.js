(function () {
  "use strict";
  window.LuminaAuth.ready.then(init).catch((error) => showMessage(error.message || "Authentication could not be initialized.", "error"));

  function init() {
    if (window.LuminaAuth.isAuthenticated()) {
      location.replace("dashboard.html");
      return;
    }
    const form = document.getElementById("registerForm");
    document.getElementById("showPassword").addEventListener("change", (event) => {
      form.elements.password.type = event.target.checked ? "text" : "password";
      form.elements.confirmPassword.type = event.target.checked ? "text" : "password";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (form.elements.password.value !== form.elements.confirmPassword.value) {
        showMessage("Your passwords do not match.", "error");
        form.elements.confirmPassword.focus();
        return;
      }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = "Creating account…";
      try {
        const user = await window.LuminaAuth.registerUser({
          name: form.elements.name.value,
          email: form.elements.email.value,
          password: form.elements.password.value
        });
        showMessage("Account created. Taking you to sign in…", "success");
        window.setTimeout(() => { location.replace(`login.html?registered=${encodeURIComponent(user.email)}`); }, 650);
      } catch (error) {
        showMessage(error.message || "Could not create your account.", "error");
      } finally {
        button.disabled = false;
        button.textContent = "Create Account";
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
