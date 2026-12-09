(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
    const form = document.getElementById("resetForm");
    document.getElementById("showPassword").addEventListener("change", (event) => {
      form.elements.password.type = event.target.checked ? "text" : "password";
      form.elements.confirmPassword.type = event.target.checked ? "text" : "password";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (form.elements.password.value !== form.elements.confirmPassword.value) {
        showMessage("Your passwords do not match.", "error");
        return;
      }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = "Updating password…";
      try {
        await window.LuminaAuth.resetPassword({ email: form.elements.email.value, password: form.elements.password.value });
        showMessage("Password updated for this browser demo. Sign in with your new password.", "success");
        form.reset();
      } catch (error) {
        showMessage(error.message || "Could not update the password.", "error");
      } finally {
        button.disabled = false;
        button.textContent = "Set New Password";
      }
    });
  }).catch((error) => showMessage(error.message || "Authentication could not be initialized.", "error"));

  function showMessage(message, type) {
    const root = document.getElementById("resetMessage");
    if (!root) return;
    root.replaceChildren();
    const notice = document.createElement("div");
    notice.className = `notice notice-${type}`;
    notice.textContent = message;
    root.append(notice);
  }
}());
