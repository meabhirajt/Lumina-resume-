(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
  const root = document.getElementById("moduleRoot");
  const store = window.LuminaStore;
  const categories = ["Resume Writing", "Interview Preparation", "Technical Skills", "Communication Skills", "Career Development"];
  const courses = window.LuminaCourses.getAll();
  let enrolled = store.get("enrolledCourses", []);
  root.innerHTML = `
    <div class="module-heading"><span class="eyebrow">◆ KEEP GROWING</span><h1>Learning for your <span>next move.</span></h1><p>Practical, self-paced courses to help you build career skills. Course content is sample material for this frontend demo.</p></div>
    <div class="toolbar"><div class="toolbar-controls"><label class="sr-only" for="courseSearch">Search courses</label><input id="courseSearch" class="control-input" type="search" placeholder="Search courses..."><label class="sr-only" for="categoryFilter">Filter by category</label><select id="categoryFilter" class="control-input"><option value="">All categories</option>${categories.map((category) => `<option>${category}</option>`).join("")}</select></div><span id="courseCount" class="field-help"></span></div>
    <div id="courseGrid" class="course-grid"></div>
    <div class="modal-backdrop" id="courseModal" hidden><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-head"><div><span class="course-category" id="modalCategory"></span><h2 id="modalTitle"></h2></div><button class="modal-close" id="closeModal" aria-label="Close dialog">×</button></div><p id="modalDescription"></p><p id="modalMeta" class="field-help"></p><div class="form-actions"><button class="button button-gradient" id="modalEnroll" type="button"></button><button class="button button-secondary" id="modalCloseFooter" type="button">Close</button></div></section></div>`;
  const grid = document.getElementById("courseGrid");
  const modal = document.getElementById("courseModal");
  let selected = null;
  function draw() {
    const query = document.getElementById("courseSearch").value.trim().toLowerCase();
    const category = document.getElementById("categoryFilter").value;
    const filtered = courses.filter((course) => (!category || course.category === category) && (!query || `${course.title} ${course.description} ${course.category}`.toLowerCase().includes(query)));
    grid.replaceChildren();
    document.getElementById("courseCount").textContent = `${filtered.length} course${filtered.length === 1 ? "" : "s"}`;
    if (!filtered.length) { const empty = document.createElement("div"); empty.className = "empty-state"; empty.innerHTML = "<strong>No courses found</strong>Try a different search or category."; grid.append(empty); return; }
    filtered.forEach((course) => {
      const card = document.createElement("article"); card.className = "course-card";
      const badge = document.createElement("span"); badge.className = "course-category"; badge.textContent = course.category;
      const title = document.createElement("h3"); title.textContent = course.title;
      const desc = document.createElement("p"); desc.textContent = course.description;
      const meta = document.createElement("div"); meta.className = "course-meta"; meta.textContent = `${course.difficulty || course.level} · ${course.duration}`;
      const row = document.createElement("div"); row.className = "form-actions";
      const details = document.createElement("button"); details.type = "button"; details.className = "button button-secondary"; details.textContent = "Details"; details.addEventListener("click", () => openCourse(course));
      const enroll = document.createElement("button"); enroll.type = "button"; enroll.className = "button button-gradient"; enroll.textContent = enrolled.includes(course.id) ? "Unenroll" : "Enroll"; enroll.addEventListener("click", () => toggleEnroll(course.id));
      row.append(details, enroll); card.append(badge, title, desc, meta, row); grid.append(card);
    });
  }
  function openCourse(course) {
    selected = course; document.getElementById("modalCategory").textContent = course.category;
    document.getElementById("modalTitle").textContent = course.title;
    document.getElementById("modalDescription").textContent = course.description;
    document.getElementById("modalMeta").textContent = `${course.level} · ${course.duration} · Sample course`;
    document.getElementById("modalEnroll").textContent = enrolled.includes(course.id) ? "Unenroll" : "Enroll";
    modal.hidden = false; document.getElementById("closeModal").focus();
  }
  function toggleEnroll(id) {
    const course = courses.find((item) => item.id === id);
    const isEnrolled = enrolled.includes(id);
    enrolled = isEnrolled ? enrolled.filter((item) => item !== id) : [...enrolled, id];
    store.set("enrolledCourses", enrolled);
    const records = store.get("enrollments", []);
    const nextRecords = isEnrolled
      ? records.filter((item) => item.courseId !== id)
      : [...records, { id: store.uid(), courseId: id, enrolledAt: new Date().toISOString() }];
    store.set("enrollments", nextRecords);
    store.addActivity(`${enrolled.includes(id) ? "Enrolled in" : "Unenrolled from"} ${course.title}`, "course");
    window.LuminaApp.toast(enrolled.includes(id) ? "Added to your learning dashboard." : "Course removed from your dashboard.", "success");
    draw(); if (selected) document.getElementById("modalEnroll").textContent = enrolled.includes(id) ? "Unenroll" : "Enroll";
  }
  document.getElementById("courseSearch").addEventListener("input", draw);
  document.getElementById("categoryFilter").addEventListener("change", draw);
  document.getElementById("modalEnroll").addEventListener("click", () => { if (selected) toggleEnroll(selected.id); });
  function closeModal() { modal.hidden = true; }
  document.getElementById("closeModal").addEventListener("click", closeModal);
  document.getElementById("modalCloseFooter").addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
  draw();
  });
}());
