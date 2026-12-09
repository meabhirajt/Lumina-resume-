(function () {
  "use strict";
  const data = window.LuminaAdminData;
  const root = document.getElementById("adminContent");
  function render() {
    const users = data.users();
    const resumes = data.resumes();
    const analyses = data.analyses();
    const courses = data.courses();
    const enrollments = data.enrollments();
    const currentMonth = new Date();
    const newUsers = users.filter((user) => {
      if (!user.createdAt) return false;
      const date = new Date(user.createdAt);
      return date.getMonth() === currentMonth.getMonth() && date.getFullYear() === currentMonth.getFullYear();
    }).length;
    root.innerHTML = `
      <div class="admin-content-heading"><div><h1>Overview</h1><p>Live totals from the records stored in this browser. Empty states mean no data has been recorded.</p></div><div class="admin-heading-actions"><a class="admin-button admin-button-secondary" href="../index.html">Open user website ↗</a></div></div>
      <section class="admin-stat-grid" id="adminStats"></section>
      <section class="admin-chart-grid">
        <article class="admin-panel"><div class="admin-panel-header"><div><h2>User registration growth</h2><p>Recorded registrations by month</p></div><span class="admin-badge">6 months</span></div><div class="admin-chart-wrap" id="userGrowthChart"></div></article>
        <article class="admin-panel"><div class="admin-panel-header"><div><h2>Resume creation</h2><p>Saved resumes by creation month</p></div><span class="admin-badge">6 months</span></div><div class="admin-chart-wrap" id="resumeChart"></div></article>
        <article class="admin-panel"><div class="admin-panel-header"><div><h2>Monthly ATS analysis</h2><p>Analysis records by month</p></div><span class="admin-badge">6 months</span></div><div class="admin-chart-wrap" id="atsChart"></div></article>
        <article class="admin-panel"><div class="admin-panel-header"><div><h2>Course enrollments</h2><p>Currently enrolled users by course</p></div><span class="admin-badge">${enrollments.length} records</span></div><div class="admin-chart-wrap" id="courseChart"></div></article>
      </section>
      <section class="admin-panel"><div class="admin-panel-header"><div><h2>Recent activity</h2><p>Latest recorded user and admin events</p></div><a class="admin-button admin-button-secondary" href="activity-logs.html">View activity log</a></div><div class="admin-recent-list" id="recentActivity"></div></section>`;
    const stats = [
      ["Registered users", users.length, "♙"],
      ["Resumes created", resumes.length, "▤"],
      ["ATS analyses", analyses.length, "◒"],
      ["Available courses", courses.length, "◆"],
      ["Course enrollments", enrollments.length, "↗"],
      ["New users this month", newUsers, "＋"]
    ];
    document.getElementById("adminStats").innerHTML = stats.map(([label, value, icon]) => `<article class="admin-stat-card"><span class="admin-stat-icon">${icon}</span><span class="admin-stat-label">${label}</span><strong class="admin-stat-value">${value}</strong></article>`).join("");
    data.drawLineChart(document.getElementById("userGrowthChart"), data.monthSeries(users, "createdAt"), "User registrations over six months");
    data.drawBarChart(document.getElementById("resumeChart"), data.monthSeries(resumes, "createdAt"), "Resume creation over six months");
    data.drawBarChart(document.getElementById("atsChart"), data.monthSeries(analyses, "at"), "Monthly ATS analyses");
    const courseCounts = new Map(courses.map((course) => [course.id, 0]));
    enrollments.forEach((enrollment) => courseCounts.set(enrollment.courseId, (courseCounts.get(enrollment.courseId) || 0) + 1));
    data.drawBarChart(document.getElementById("courseChart"), courses.map((course) => ({ label: course.title.length > 18 ? `${course.title.slice(0, 17)}…` : course.title, value: courseCounts.get(course.id) || 0 })), "Current enrollments by course");
    const logs = data.activityLogs().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 7);
    const recent = document.getElementById("recentActivity");
    if (!logs.length) recent.innerHTML = '<div class="admin-empty">No activity has been recorded yet.</div>';
    else recent.innerHTML = logs.map((item) => `<div class="admin-recent-item"><div><strong>${data.escapeHtml(item.description)}</strong><small>${data.escapeHtml(item.userName)} · ${data.formatDate(item.at)}</small></div><span class="admin-badge">${data.escapeHtml(item.type.replace(/_/g, " "))}</span></div>`).join("");
  }
  render();
}());
