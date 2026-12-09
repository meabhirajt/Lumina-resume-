(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
    const root = document.getElementById("moduleRoot");
    root.innerHTML = `
      <div class="module-heading"><span class="eyebrow">ACCOUNT PREFERENCES</span><h1>Your <span>settings.</span></h1><p>Manage your demo password and personal data stored in this browser.</p></div>
      <div class="module-grid">
        <section class="content-card stack"><h2>Change password</h2><div class="notice notice-demo">Your password is PBKDF2-hashed in Local Storage. This frontend demo is not production-secure.</div>
          <form id="passwordForm" class="stack" novalidate>
            <label class="field">Current password<input name="currentPassword" type="password" required autocomplete="current-password"></label>
            <label class="field">New password<input name="newPassword" type="password" required minlength="8" autocomplete="new-password"></label>
            <label class="field">Confirm new password<input name="confirmPassword" type="password" required minlength="8" autocomplete="new-password"></label>
            <label class="check-option"><input id="showSettingsPassword" type="checkbox"> Show passwords</label>
            <button class="button button-gradient" type="submit">Update Password</button><div id="passwordMessage" aria-live="polite"></div>
          </form>
        </section>
        <section class="content-card stack"><h2>Your local data</h2><p>Export a copy of your account-specific data or clear saved resumes, ATS analyses, course enrollments, and drafts. Clearing data does not delete your account.</p>
          <div class="form-actions"><button class="button button-secondary" id="exportData" type="button">Export My Data</button><button class="button button-danger" id="clearData" type="button">Clear My Saved Data</button></div><div id="dataMessage" aria-live="polite"></div>
        </section>
      </div>`;
    const form = document.getElementById("passwordForm");
    document.getElementById("showSettingsPassword").addEventListener("change", (event) => {
      ["currentPassword", "newPassword", "confirmPassword"].forEach((name) => {
        form.elements[name].type = event.target.checked ? "text" : "password";
      });
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (form.elements.newPassword.value !== form.elements.confirmPassword.value) {
        show("passwordMessage", "New passwords do not match.", "error"); return;
      }
      try {
        await window.LuminaAuth.changePassword({ currentPassword: form.elements.currentPassword.value, newPassword: form.elements.newPassword.value });
        form.reset(); show("passwordMessage", "Password updated.", "success");
      } catch (error) {
        show("passwordMessage", error.message || "Could not change your password.", "error");
      }
    });
    document.getElementById("exportData").addEventListener("click", () => {
      const keys = ["profile", "resumes", "atsHistory", "enrolledCourses", "activities", "selectedTemplate", "resumeDraft"];
      const data = Object.fromEntries(keys.map((key) => [key, window.LuminaAuth.getUserData(key, null)]));
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      const objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl; link.download = "lumina-my-data.json"; link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    });
    document.getElementById("clearData").addEventListener("click", () => {
      if (!confirm("Clear all saved resumes, ATS history, course enrollments, profile data, and drafts for this account? This cannot be undone.")) return;
      const current = window.LuminaAuth.getCurrentUser();
      ["profile", "resumes", "atsHistory", "enrolledCourses", "activities", "selectedTemplate", "resumeDraft"].forEach((key) => {
        const emptyValue = ["resumes", "atsHistory", "enrolledCourses", "activities"].includes(key) ? [] : key === "profile" ? { name: current.name, email: current.email } : null;
        window.LuminaAuth.saveUserData(key, emptyValue);
      });
      show("dataMessage", "Your saved account data has been cleared. Your account is still active.", "success");
    });
  });

  function show(id, message, type) {
    const target = document.getElementById(id);
    target.replaceChildren();
    const notice = document.createElement("div");
    notice.className = `notice notice-${type}`;
    notice.textContent = message;
    target.append(notice);
  }
}());
