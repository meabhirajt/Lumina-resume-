(function () {
  "use strict";
  const root = document.getElementById("adminContent");
  const auth = window.LuminaAdminAuth;
  const data = window.LuminaAdminData;
  const account = auth.getAdminAccount();
  const settings = window.LuminaStore.getGlobal("admin_settings", {});
  root.innerHTML = `
    <div class="admin-content-heading"><div><h1>Admin Settings</h1><p>Preferences for this local admin workspace and demo data controls.</p></div></div>
    <div class="admin-settings-grid">
      <section class="admin-panel admin-settings-panel"><div class="admin-panel-header"><div><h2>Admin profile</h2><p>Separate from normal Lumina user accounts.</p></div></div>
        <form class="admin-form admin-settings-form" id="adminProfileForm"><label class="admin-field">Display name<input name="name" required minlength="2"></label><label class="admin-field">Admin email<input name="email" type="email" required></label><button class="admin-button admin-button-primary" type="submit">Save profile</button><div id="profileMessage"></div></form>
      </section>
      <section class="admin-panel admin-settings-panel"><div class="admin-panel-header"><div><h2>Appearance &amp; notifications</h2><p>Stored in this browser.</p></div></div>
        <div class="admin-settings-form"><label class="admin-field">Dashboard theme<select class="admin-control" id="themeSelect"><option value="light">Light</option><option value="dark">Dark</option></select></label><label class="admin-check"><input id="notificationsEnabled" type="checkbox"> Enable admin notification reminders</label><p class="admin-muted">Notification preferences are saved locally; no push or email notifications are sent.</p></div>
      </section>
      <section class="admin-panel admin-settings-panel"><div class="admin-panel-header"><div><h2>Export demo data</h2><p>Exports user data and analytics without authentication credentials.</p></div></div><div class="admin-settings-form"><button class="admin-button admin-button-secondary" id="exportAllData" type="button">Export JSON backup</button></div></section>
      <section class="admin-panel admin-settings-panel admin-settings-danger"><div class="admin-panel-header"><div><h2>Reset website demo data</h2><p>This removes registered demo users and their associated data, sessions, and logs. Admin credentials are preserved.</p></div></div><div class="admin-settings-form"><div class="admin-notice">Resetting data cannot be undone. This action will not remove the admin account.</div><button class="admin-button admin-button-danger" id="resetDemoData" type="button">Reset user demo data</button></div></section>
      <section class="admin-notice admin-security-note"><strong>Security boundary</strong><br>This static frontend cannot establish a trusted administrator. Admin credentials are separate from regular users and passwords are PBKDF2-hashed, but Local Storage and client-side checks can be edited or bypassed. Do not use this as a production admin system.</section>
    </div>`;
  const profileForm = document.getElementById("adminProfileForm");
  profileForm.elements.name.value = account.name;
  profileForm.elements.email.value = account.email;
  document.getElementById("themeSelect").value = settings.theme || "light";
  document.getElementById("notificationsEnabled").checked = settings.notifications !== false;
  profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;
    try {
      auth.updateAdminProfile({ name: profileForm.elements.name.value, email: profileForm.elements.email.value });
      data.logAdminActivity("admin_profile_update", "Updated admin profile");
      showMessage("profileMessage", "Admin profile saved.", "success");
      window.setTimeout(() => location.reload(), 450);
    } catch (error) {
      showMessage("profileMessage", error.message, "error");
    }
  });
  document.getElementById("themeSelect").addEventListener("change", (event) => {
    if (!window.AdminUI.saveSetting("theme", event.target.value)) {
      event.target.value = window.LuminaStore.getGlobal("admin_settings", {}).theme || "light";
      window.AdminUI.toast("Could not save the theme preference.", "error"); return;
    }
    document.body.classList.toggle("admin-theme-dark", event.target.value === "dark");
    data.logAdminActivity("admin_setting_update", `Changed dashboard theme to ${event.target.value}`);
  });
  document.getElementById("notificationsEnabled").addEventListener("change", (event) => {
    if (!window.AdminUI.saveSetting("notifications", event.target.checked)) {
      event.target.checked = !event.target.checked;
      window.AdminUI.toast("Could not save the notification preference.", "error"); return;
    }
    data.logAdminActivity("admin_setting_update", `Admin notification reminders ${event.target.checked ? "enabled" : "disabled"}`);
  });
  document.getElementById("exportAllData").addEventListener("click", () => {
    const users = window.LuminaStore.getUsers().map((user) => {
      const userData = window.LuminaStore.getAllUserData(user.id);
      const dataKeys = ["profile", "resumes", "atsHistory", "enrolledCourses", "enrollments", "activities"];
      const userDetails = {};
      dataKeys.forEach((key) => { if (Object.prototype.hasOwnProperty.call(userData, key)) userDetails[key] = userData[key]; });
      return { user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt }, data: userDetails };
    });
    const backup = {
      exportedAt: new Date().toISOString(),
      users,
      courses: data.courses(),
      activityLogs: data.activityLogs(),
      adminSettings: window.LuminaStore.getGlobal("admin_settings", {})
    };
    downloadJSON("lumina-admin-backup.json", backup);
    data.logAdminActivity("admin_data_export", "Exported website demo data");
  });
  document.getElementById("resetDemoData").addEventListener("click", () => {
    const users = window.LuminaStore.getUsers();
    const count = users.length;
    if (!confirm(`Reset all website demo data for ${count} registered user(s), remove their sessions and activity history, and restore the sample course catalog? Admin credentials and settings will be kept.`)) return;
    if (!window.LuminaStore.saveUsers([])) { window.AdminUI.toast("Could not reset registered users; no user data was removed.", "error"); return; }
    users.forEach((user) => window.LuminaStore.removeAllUserData(user.id));
    const sessionsSaved = window.LuminaStore.setGlobal("user_sessions", []);
    localStorage.removeItem("lumina_current_user");
    sessionStorage.removeItem("lumina_current_user");
    localStorage.removeItem("lumina_remember_user");
    const logsSaved = window.LuminaStore.setGlobal("activity_logs", []);
    const coursesSaved = window.LuminaCourses.save(window.LuminaCourses.defaults.map((course) => ({ ...course })));
    if (!sessionsSaved || !logsSaved || !coursesSaved) {
      window.AdminUI.toast("Some demo data could not be reset. Review the browser storage error and retry.", "error");
      return;
    }
    data.logAdminActivity("admin_demo_reset", `Reset website demo data; removed ${count} user account(s).`);
    window.AdminUI.toast("Demo user data reset. Admin account preserved.");
  });
  function showMessage(id, message, type) {
    const target = document.getElementById(id);
    target.replaceChildren();
    const notice = document.createElement("div");
    notice.className = `admin-notice ${type}`;
    notice.textContent = message;
    target.append(notice);
  }
  function downloadJSON(filename, value) {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}());
