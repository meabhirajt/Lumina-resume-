(function () {
  "use strict";
  const store = window.LuminaStore;

  function users() {
    return store.getUsers().map((user) => {
      const data = store.getAllUserData(user.id);
      return {
        id: user.id,
        name: user.name || "",
        email: user.email || "",
        createdAt: user.createdAt || null,
        status: user.status || "Active",
        resumeCount: Array.isArray(data.resumes) ? data.resumes.length : 0,
        atsCount: Array.isArray(data.atsHistory) ? data.atsHistory.length : 0,
        courseCount: Array.isArray(data.enrolledCourses) ? data.enrolledCourses.length : 0
      };
    });
  }
  function userMap() { return new Map(users().map((user) => [user.id, user])); }
  function resumes() {
    const ownerMap = userMap();
    return store.getUsers().flatMap((user) => {
      const list = store.getUserData("resumes", [], user.id);
      return (Array.isArray(list) ? list : []).map((item) => ({
        ...item,
        userId: user.id,
        ownerName: ownerMap.get(user.id)?.name || "Unknown user",
        ownerEmail: user.email,
        createdAt: item.createdAt || null,
        updatedAt: item.updatedAt || null,
        template: item.data?.template || "classic"
      }));
    });
  }
  function analyses() {
    const ownerMap = userMap();
    return store.getUsers().flatMap((user) => {
      const list = store.getUserData("atsHistory", [], user.id);
      return (Array.isArray(list) ? list : []).map((item) => ({
        ...item,
        userId: user.id,
        userName: ownerMap.get(user.id)?.name || "Unknown user",
        score: Number(item.score),
        resumeTitle: item.resumeTitle || "Resume title unavailable",
        at: item.at || null
      })).filter((item) => Number.isFinite(item.score));
    });
  }
  function courses() { return window.LuminaCourses.getAll(); }
  function enrollments() {
    const result = [];
    store.getUsers().forEach((user) => {
      const ids = store.getUserData("enrolledCourses", [], user.id);
      const records = store.getUserData("enrollments", [], user.id);
      (Array.isArray(ids) ? ids : []).forEach((courseId) => {
        const detail = (Array.isArray(records) ? records : []).find((item) => item.courseId === courseId);
        result.push({
          id: detail?.id || `${user.id}:${courseId}`,
          userId: user.id,
          userName: user.name,
          courseId,
          enrolledAt: detail?.enrolledAt || null
        });
      });
    });
    return result;
  }
  function activityLogs() {
    const logs = store.getGlobal("activity_logs", []);
    const records = Array.isArray(logs) ? logs : [];
    const knownIds = new Set(records.map((item) => item.id).filter(Boolean));
    store.getUsers().forEach((user) => {
      const activities = store.getUserData("activities", [], user.id);
      (Array.isArray(activities) ? activities : []).forEach((item) => {
        if (item.id && knownIds.has(item.id)) return;
        if (item.id) knownIds.add(item.id);
        records.push({
          id: item.id || `${user.id}:${item.at || ""}:${item.label || ""}`,
          userId: user.id,
          type: legacyActivityType(item.kind, item.label),
          description: item.label || "",
          at: item.at || null
        });
      });
    });
    const ownerMap = new Map(users().map((user) => [user.id, user]));
    return records.map((item) => ({
      id: item.id,
      userId: item.userId || "",
      userName: ownerMap.get(item.userId)?.name || (item.actorType === "admin" ? "Admin" : item.userId ? "Deleted user" : "Admin"),
      type: item.type || "update",
      description: item.description || "",
      at: item.at || null,
      actorType: item.actorType || "user"
    }));
  }
  function legacyActivityType(kind, label) {
    const message = String(label || "").toLowerCase();
    if (kind === "account" && message.includes("created an account")) return "user_registration";
    if (kind === "account" && message.includes("signed in")) return "user_login";
    if (kind === "account" && message.includes("signed out")) return "user_logout";
    if (kind === "account" && message.includes("profile")) return "profile_update";
    if (kind === "resume" && message.includes("deleted")) return "resume_deletion";
    if (kind === "resume" && message.includes("updated")) return "resume_update";
    if (kind === "resume") return "resume_creation";
    if (kind === "ats") return "ats_analysis";
    if (kind === "course" && message.includes("unenrolled")) return "course_unenrollment";
    if (kind === "course") return "course_enrollment";
    return kind || "update";
  }
  function logAdminActivity(type, description, userId) {
    const logs = store.getGlobal("activity_logs", []);
    const admin = window.LuminaAdminAuth.getCurrentAdmin();
    const record = {
      id: store.uid(),
      userId: userId || "",
      actorId: admin ? admin.id : "",
      actorType: "admin",
      type,
      description,
      at: new Date().toISOString()
    };
    store.setGlobal("activity_logs", [record, ...(Array.isArray(logs) ? logs : [])].slice(0, 2000));
  }
  function deleteUser(userId) {
    const user = store.getUsers().find((item) => item.id === userId);
    if (!user) return false;
    const remainingUsers = store.getUsers().filter((item) => item.id !== userId);
    if (!store.saveUsers(remainingUsers)) return false;
    store.removeAllUserData(userId);
    const sessions = store.getGlobal("user_sessions", []);
    store.setGlobal("user_sessions", (Array.isArray(sessions) ? sessions : []).filter((item) => item.userId !== userId));
    [localStorage, sessionStorage].forEach((storage) => {
      try {
        const active = JSON.parse(storage.getItem("lumina_current_user"));
        if (active && active.userId === userId) storage.removeItem("lumina_current_user");
      } catch (error) {
        console.warn("Could not inspect a saved user session during account deletion.", error);
      }
    });
    const remembered = store.getGlobal("remember_user", null);
    if (remembered && remembered.userId === userId) {
      localStorage.removeItem("lumina_remember_user");
      localStorage.removeItem("lumina_current_user");
      sessionStorage.removeItem("lumina_current_user");
    }
    logAdminActivity("admin_user_deletion", `Deleted demo user account: ${user.email}`, userId);
    return true;
  }
  function deleteResume(userId, resumeId) {
    const list = store.getUserData("resumes", [], userId);
    const target = (Array.isArray(list) ? list : []).find((item) => item.id === resumeId);
    if (!target) return false;
    store.saveUserData("resumes", list.filter((item) => item.id !== resumeId), userId);
    logAdminActivity("admin_resume_deletion", `Deleted resume: ${target.title || target.data?.name || "Untitled"}`, userId);
    return true;
  }
  function exportCSV(filename, rows, columns) {
    const quote = (value) => `"${String(value == null ? "" : value).replace(/"/g, '""')}"`;
    const csv = [columns.map((column) => quote(column.label)).join(","), ...rows.map((row) => columns.map((column) => quote(column.value(row))).join(","))].join("\r\n");
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  function formatDate(value) {
    if (!value || !Number.isFinite(Date.parse(value))) return "—";
    return new Date(value).toLocaleString();
  }
  function monthSeries(records, dateKey, valueFn) {
    const now = new Date();
    const months = [];
    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      months.push({
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
        label: date.toLocaleString(undefined, { month: "short" }),
        value: 0
      });
    }
    const lookup = new Map(months.map((month) => [month.key, month]));
    records.forEach((record) => {
      const date = new Date(record[dateKey]);
      if (!Number.isFinite(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const month = lookup.get(key);
      if (month) month.value += valueFn ? valueFn(record) : 1;
    });
    return months;
  }
  function drawBarChart(element, entries, caption) {
    if (!entries.length || !entries.some((entry) => entry.value > 0)) {
      element.innerHTML = '<div class="admin-chart-empty">No recorded data for this chart yet.</div>';
      return;
    }
    const width = 620, height = 220, left = 35, bottom = 40, chartHeight = 150;
    const max = Math.max(1, ...entries.map((entry) => entry.value));
    const slot = (width - left - 12) / entries.length;
    const bars = entries.map((entry, index) => {
      const barHeight = entry.value / max * chartHeight;
      const x = left + index * slot + slot * .22;
      const y = height - bottom - barHeight;
      return `<rect x="${x}" y="${y}" width="${slot * .56}" height="${barHeight}" rx="7" fill="url(#chartGradient)"><title>${escapeHtml(entry.label)}: ${entry.value}</title></rect><text x="${x + slot * .28}" y="${height - 13}" text-anchor="middle">${escapeHtml(entry.label)}</text><text x="${x + slot * .28}" y="${Math.max(14, y - 7)}" text-anchor="middle" class="chart-value">${entry.value}</text>`;
    }).join("");
    element.innerHTML = `<svg class="admin-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(caption)}"><defs><linearGradient id="chartGradient" x1="0" x2="1"><stop stop-color="#2455e8"/><stop offset="1" stop-color="#7138dc"/></linearGradient></defs><line x1="${left}" y1="${height-bottom}" x2="${width-8}" y2="${height-bottom}" stroke="#e8e4f2"/>${bars}</svg>`;
  }
  function drawLineChart(element, entries, caption) {
    if (!entries.length || !entries.some((entry) => entry.value > 0)) {
      element.innerHTML = '<div class="admin-chart-empty">No recorded data for this chart yet.</div>';
      return;
    }
    const width = 620, height = 220, left = 38, right = 18, top = 25, bottom = 43;
    const max = Math.max(1, ...entries.map((entry) => entry.value));
    const step = entries.length === 1 ? 0 : (width - left - right) / (entries.length - 1);
    const coords = entries.map((entry, index) => {
      const x = left + step * index;
      const y = height - bottom - (entry.value / max) * (height - top - bottom);
      return { x, y, ...entry };
    });
    const points = coords.map((point) => `${point.x},${point.y}`).join(" ");
    const marks = coords.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="5" fill="#7138dc"><title>${escapeHtml(point.label)}: ${point.value}</title></circle><text x="${point.x}" y="${height-14}" text-anchor="middle">${escapeHtml(point.label)}</text><text x="${point.x}" y="${point.y-11}" text-anchor="middle" class="chart-value">${point.value}</text>`).join("");
    element.innerHTML = `<svg class="admin-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(caption)}"><line x1="${left}" y1="${height-bottom}" x2="${width-right}" y2="${height-bottom}" stroke="#e8e4f2"/><polyline points="${points}" fill="none" stroke="#7138dc" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${marks}</svg>`;
  }

  window.LuminaAdminData = {
    users, resumes, analyses, courses, enrollments, activityLogs, logAdminActivity, deleteUser, deleteResume,
    exportCSV, escapeHtml, formatDate, monthSeries, drawBarChart, drawLineChart
  };
}());
