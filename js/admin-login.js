(function () {
  "use strict";
  const form = document.getElementById("adminLoginForm");
  const account = window.LuminaAdminAuth.getAdminAccount();
  let setup = !account;
  const nameField = document.getElementById("adminNameField");
  const confirmField = document.getElementById("adminConfirmField");
  const title = document.getElementById("adminLoginTitle");
  const subtitle = document.getElementById("adminLoginSubtitle");
  const submit = document.getElementById("adminSubmit");
  const caption = document.querySelector(".admin-login-caption");
  if (setup) {
    nameField.hidden = false; nameField.querySelector("input").required = true;
    confirmField.hidden = false; confirmField.querySelector("input").required = true;
    form.elements.password.autocomplete = "new-password";
    title.textContent = "Set up demo admin";
    subtitle.textContent = "Create the separate admin account for this browser. You’ll then sign in with those details.";
    submit.textContent = "Create Admin Account";
    caption.textContent = "One-time setup: choose a unique demo email and a 12+ character password.";
  } else if (window.LuminaAdminAuth.isAuthenticated()) {
    location.replace(window.LuminaAdminAuth.getRedirect());
  }
  document.getElementById("showAdminPassword").addEventListener("change", (event) => {
    form.elements.password.type = event.target.checked ? "text" : "password";
    if (form.elements.confirmPassword) form.elements.confirmPassword.type = event.target.checked ? "text" : "password";
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (setup && form.elements.password.value !== form.elements.confirmPassword.value) {
      showMessage("Passwords do not match.", "error"); return;
    }
    submit.disabled = true;
    try {
      if (setup) {
        await window.LuminaAdminAuth.setupAdmin({ name: form.elements.name.value, email: form.elements.email.value, password: form.elements.password.value });
        showMessage("Admin account created. Sign in with the details you just entered.", "success");
        form.reset();
        nameField.hidden = true; nameField.querySelector("input").required = false;
        confirmField.hidden = true; confirmField.querySelector("input").required = false;
        form.elements.password.autocomplete = "current-password";
        setup = false;
        title.textContent = "Admin sign in";
        subtitle.textContent = "Sign in to manage this browser’s Lumina demo data.";
        submit.textContent = "Sign in";
        caption.textContent = "Admin credentials are saved in this browser only.";
        return;
      }
      await window.LuminaAdminAuth.loginAdmin({ email: form.elements.email.value, password: form.elements.password.value });
      location.replace(window.LuminaAdminAuth.getRedirect());
    } catch (error) {
      showMessage(error.message || "Could not authenticate admin.", "error");
    } finally {
      submit.disabled = false;
    }
  });
  function showMessage(message, type) {
    const root = document.getElementById("adminAuthMessage");
    root.replaceChildren();
    const notice = document.createElement("div");
    notice.className = `admin-notice ${type}`;
    notice.textContent = message;
    root.append(notice);
  }
}());
