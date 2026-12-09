(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
  const root = document.getElementById("moduleRoot");
  const store = window.LuminaStore;
  const user = store.sessionUser();
  if (!user) { location.replace(window.LuminaAuth.getLoginRedirect()); return; }
  const profile = store.get("profile", { name: user.name, email: user.email }) || { name: user.name, email: user.email };
  root.innerHTML = `
    <div class="module-heading"><span class="eyebrow">YOUR CAREER SPACE</span><h1>Welcome, <span id="welcomeName"></span></h1><p>Your resumes, learning, and recent career activity in one place.</p></div>
    <div class="dashboard-stats" id="stats"></div>
    <div class="module-grid dashboard-grid">
      <section class="content-card stack"><div class="toolbar"><h2>Saved resumes</h2><a class="button button-gradient" href="resume-builder.html">+ New resume</a></div><div class="resume-list" id="resumeList"></div></section>
      <section class="content-card stack"><div class="toolbar"><h2>Profile</h2><button class="text-button" type="button" id="editProfile">Edit profile</button></div><div id="profileView"></div><form id="profileForm" class="stack" hidden><label class="field">Full name<input name="name" required minlength="2"></label><label class="field">Email<input name="email" type="email" required></label><div class="form-actions"><button class="button button-gradient" type="submit">Save profile</button><button type="button" class="text-button" id="cancelProfile">Cancel</button></div></form></section>
      <section class="content-card stack"><div class="toolbar"><h2>ATS analysis history</h2><a class="text-link" href="ats-checker.html">Analyze a resume →</a></div><div id="atsHistory"></div></section>
      <section class="content-card stack"><div class="toolbar"><h2>My courses</h2><a class="text-link" href="courses.html">Browse courses →</a></div><div id="enrolledList"></div></section>
      <section class="content-card stack"><h2>Recent activity</h2><div class="activity-list" id="activityList"></div></section>
    </div>`;
  const esc = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const resumes = store.get("resumes", []);
  const analyses = store.get("atsHistory", []);
  const enrolled = store.get("enrolledCourses", []);
  const activities = store.get("activities", []);
  document.getElementById("welcomeName").textContent = profile.name || "there";
  document.getElementById("stats").innerHTML = `<div class="stat-card"><span>Saved resumes</span><strong>${resumes.length}</strong></div><div class="stat-card"><span>ATS analyses</span><strong>${analyses.length}</strong></div><div class="stat-card"><span>Enrolled courses</span><strong>${enrolled.length}</strong></div>`;

  const resumeList = document.getElementById("resumeList");
  if (!resumes.length) resumeList.innerHTML = '<div class="empty-state"><strong>No saved resumes yet</strong>Create a resume to keep a draft here.</div>';
  resumes.forEach((resume) => {
    const row = document.createElement("div"); row.className = "resume-row";
    const info = document.createElement("div"); info.innerHTML = `<strong>${esc(resume.title || resume.data.name || "Untitled resume")}</strong><small>Updated ${new Date(resume.updatedAt).toLocaleDateString()}</small>`;
    const actions = document.createElement("div"); actions.className = "row-actions";
    const edit = document.createElement("a"); edit.className = "button button-secondary"; edit.href = `resume-builder.html?id=${encodeURIComponent(resume.id)}`; edit.textContent = "Edit";
    const del = document.createElement("button"); del.className = "button button-danger"; del.type = "button"; del.textContent = "Delete";
    del.addEventListener("click", () => {
      if (!confirm(`Delete the resume for "${resume.title || resume.data.name || "Untitled"}"? This cannot be undone.`)) return;
      const current = store.get("resumes", []).filter((item) => item.id !== resume.id);
      store.set("resumes", current); store.addActivity(`Deleted resume for ${resume.title || "Untitled"}`, "resume"); location.reload();
    });
    actions.append(edit, del); row.append(info, actions); resumeList.append(row);
  });

  const profileView = document.getElementById("profileView");
  function drawProfile() { profileView.innerHTML = `<p><strong>${esc(profile.name)}</strong></p><p>${esc(profile.email)}</p><p class="field-help">Profile details are stored in this browser.</p>`; }
  const profileForm = document.getElementById("profileForm");
  document.getElementById("editProfile").addEventListener("click", () => {
    profileForm.hidden = false; profileForm.elements.name.value = profile.name || ""; profileForm.elements.email.value = profile.email || "";
  });
  document.getElementById("cancelProfile").addEventListener("click", () => { profileForm.hidden = true; });
  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault(); if (!profileForm.reportValidity()) return;
    try {
      const updated = await window.LuminaAuth.updateProfile({ name: profileForm.elements.name.value, email: profileForm.elements.email.value });
      profile.name = updated.name; profile.email = updated.email;
      store.addActivity("Updated profile details", "account");
      profileForm.hidden = true; document.getElementById("welcomeName").textContent = profile.name; drawProfile(); window.LuminaApp.toast("Profile updated.", "success");
    } catch (error) {
      window.LuminaApp.toast(error.message || "Could not update your profile.", "error");
    }
  });
  drawProfile();

  const historyRoot = document.getElementById("atsHistory");
  if (!analyses.length) historyRoot.innerHTML = '<div class="empty-state">No ATS analyses saved yet.</div>';
  analyses.slice(0, 5).forEach((analysis) => {
    const row = document.createElement("div"); row.className = "activity-row"; row.innerHTML = `<strong>${analysis.score}% keyword coverage</strong><small>${new Date(analysis.at).toLocaleString()}</small>`; historyRoot.append(row);
  });
  const courseTitles = {
    "resume-story": "Write a Resume That Tells Your Story", "interview-ready": "Interview with Confidence", "salary-talk": "Navigate Salary Conversations",
    "data-basics": "Data Skills for Everyday Work", "clear-communication": "Communicate with Clarity", portfolio: "Build a Career-Ready Portfolio",
    "resume-keywords": "ATS Keywords, Explained", "technical-interviews": "Technical Interview Practice"
  };
  const enrolledRoot = document.getElementById("enrolledList");
  if (!enrolled.length) enrolledRoot.innerHTML = '<div class="empty-state">You haven’t enrolled in a course yet.</div>';
  enrolled.forEach((id) => { const row = document.createElement("div"); row.className = "activity-row"; row.innerHTML = `<strong>${esc(courseTitles[id] || "Career course")}</strong><a class="text-link" href="courses.html">View courses →</a>`; enrolledRoot.append(row); });
  const activityRoot = document.getElementById("activityList");
  if (!activities.length) activityRoot.innerHTML = '<div class="empty-state">Your recent activity will show here.</div>';
  activities.slice(0, 8).forEach((item) => {
    const row = document.createElement("div"); row.className = "activity-row"; row.innerHTML = `<strong>${esc(item.label)}</strong><small>${new Date(item.at).toLocaleString()}</small>`; activityRoot.append(row);
  });
  });
}());
