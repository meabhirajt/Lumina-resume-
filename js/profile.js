(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
    const root = document.getElementById("moduleRoot");
    const user = window.LuminaAuth.getCurrentUser();
    const profile = window.LuminaAuth.getUserData("profile", { name: user.name, email: user.email });
    root.innerHTML = `
      <div class="module-heading"><span class="eyebrow">YOUR ACCOUNT</span><h1>My <span>profile.</span></h1><p>Manage the name and email shown across your Lumina workspace.</p></div>
      <section class="content-card auth-card stack">
        <div class="notice notice-demo">This profile is saved locally and belongs to your signed-in demo account.</div>
        <form class="stack" id="profileForm" novalidate>
          <label class="field">Full Name<input name="name" required minlength="2" autocomplete="name"></label>
          <label class="field">Email Address<input name="email" type="email" required autocomplete="email"></label>
          <button class="button button-gradient" type="submit">Save Profile</button><div id="profileMessage" aria-live="polite"></div>
        </form>
        <a class="text-link" href="settings.html">Account settings →</a>
      </section>`;
    const form = document.getElementById("profileForm");
    form.elements.name.value = profile.name || user.name;
    form.elements.email.value = profile.email || user.email;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      try {
        await window.LuminaAuth.updateProfile({ name: form.elements.name.value, email: form.elements.email.value });
        window.LuminaStore.addActivity("Updated profile details", "account");
        showMessage("Profile updated.", "success");
        window.setTimeout(() => location.reload(), 500);
      } catch (error) {
        showMessage(error.message || "Could not update your profile.", "error");
      }
    });
  });

  function showMessage(message, type) {
    const target = document.getElementById("profileMessage");
    if (!target) return;
    target.replaceChildren();
    const notice = document.createElement("div");
    notice.className = `notice notice-${type}`;
    notice.textContent = message;
    target.append(notice);
  }
}());
