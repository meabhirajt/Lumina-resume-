(function () {
  "use strict";
  const root = document.getElementById("adminContent");
  const data = window.LuminaAdminData;
  const categories = ["Resume Writing", "Interview Preparation", "Technical Skills", "Communication Skills", "Career Development"];
  root.innerHTML = `
    <div class="admin-content-heading"><div><h1>Course Management</h1><p>Manage the shared catalog used on the public Courses page.</p></div><div class="admin-heading-actions"><button class="admin-button admin-button-primary" id="addCourse">＋ Add course</button></div></div>
    <div class="admin-toolbar"><input class="admin-control search" id="tableSearch" type="search" placeholder="Search courses"><select class="admin-control" id="categoryFilter"><option value="">All categories</option>${categories.map((category) => `<option>${category}</option>`).join("")}</select><span class="admin-count" id="courseCount"></span></div>
    <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Course ID</th><th>Title</th><th>Category</th><th>Difficulty</th><th>Duration</th><th>Enrollments</th><th>Created</th><th>Actions</th></tr></thead><tbody id="coursesBody"></tbody></table><div class="admin-empty" id="coursesEmpty" hidden>No courses match your filters.</div></div>
    <div class="admin-modal-backdrop" id="courseModal" hidden><section class="admin-modal" role="dialog" aria-modal="true" aria-labelledby="courseModalTitle"><div class="admin-modal-head"><h2 id="courseModalTitle">Add course</h2><button class="admin-modal-close" data-close-course aria-label="Close dialog">×</button></div><form id="courseForm" class="admin-form" novalidate><input name="id" type="hidden"><div class="admin-form-grid"><label class="admin-field full">Course title<input name="title" required minlength="3" maxlength="100"></label><label class="admin-field full">Description<textarea name="description" required minlength="10" maxlength="500"></textarea></label><label class="admin-field">Category<select name="category" required>${categories.map((category) => `<option>${category}</option>`).join("")}</select></label><label class="admin-field">Difficulty<select name="difficulty" required><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>All levels</option></select></label><label class="admin-field">Duration<input name="duration" required placeholder="e.g. 45 min"></label></div><div class="admin-heading-actions"><button class="admin-button admin-button-primary" type="submit">Save course</button><button class="admin-button admin-button-secondary" type="button" data-close-course>Cancel</button></div><div id="courseFormMessage" aria-live="polite"></div></form></section></div>`;
  const countMap = () => {
    const map = new Map();
    data.enrollments().forEach((item) => map.set(item.courseId, (map.get(item.courseId) || 0) + 1));
    return map;
  };
  function render() {
    const term = document.getElementById("tableSearch").value.trim().toLowerCase();
    const category = document.getElementById("categoryFilter").value;
    const courses = data.courses().filter((item) => (!category || item.category === category) && (!term || `${item.id} ${item.title} ${item.description} ${item.category}`.toLowerCase().includes(term)));
    const counts = countMap();
    document.getElementById("courseCount").textContent = `${courses.length} courses`;
    const body = document.getElementById("coursesBody"); body.replaceChildren();
    document.getElementById("coursesEmpty").hidden = courses.length > 0;
    courses.forEach((course) => {
      const row = document.createElement("tr");
      row.innerHTML = `<td><small>${data.escapeHtml(course.id)}</small></td><td><strong>${data.escapeHtml(course.title)}</strong><small>${data.escapeHtml(course.description)}</small></td><td>${data.escapeHtml(course.category)}</td><td>${data.escapeHtml(course.difficulty || course.level)}</td><td>${data.escapeHtml(course.duration)}</td><td>${counts.get(course.id) || 0}</td><td>${data.escapeHtml(data.formatDate(course.createdAt))}</td><td><div class="admin-table-actions"><button class="admin-button admin-button-secondary" data-edit-course="${data.escapeHtml(course.id)}">Edit</button><button class="admin-button admin-button-danger" data-delete-course="${data.escapeHtml(course.id)}">Delete</button></div></td>`;
      body.append(row);
    });
  }
  function openCourse(course) {
    const form = document.getElementById("courseForm");
    form.reset();
    form.elements.id.value = course ? course.id : "";
    form.elements.title.value = course ? course.title : "";
    form.elements.description.value = course ? course.description : "";
    form.elements.category.value = course ? course.category : categories[0];
    form.elements.difficulty.value = course ? course.difficulty || course.level : "Beginner";
    form.elements.duration.value = course ? course.duration : "";
    document.getElementById("courseModalTitle").textContent = course ? "Edit course" : "Add course";
    document.getElementById("courseModal").hidden = false;
  }
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-course]") || event.target === document.getElementById("courseModal")) { document.getElementById("courseModal").hidden = true; return; }
    if (event.target.closest("#addCourse")) { openCourse(null); return; }
    const edit = event.target.closest("[data-edit-course]");
    if (edit) { openCourse(data.courses().find((item) => item.id === edit.dataset.editCourse)); return; }
    const remove = event.target.closest("[data-delete-course]");
    if (remove) {
      const course = data.courses().find((item) => item.id === remove.dataset.deleteCourse);
      if (!course || !confirm(`Delete “${course.title}” from the shared catalog? Existing user enrollment records will remain for audit history.`)) return;
      if (!window.LuminaCourses.save(data.courses().filter((item) => item.id !== course.id))) { window.AdminUI.toast("Could not update the shared course catalog.", "error"); return; }
      data.logAdminActivity("admin_course_deletion", `Deleted course: ${course.title}`);
      window.AdminUI.toast("Course deleted from the catalog."); render();
    }
  });
  document.getElementById("courseForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const existingId = form.elements.id.value;
    const courses = data.courses();
    const course = {
      id: existingId || `course-${window.LuminaStore.uid().slice(0, 12)}`,
      title: form.elements.title.value.trim(),
      description: form.elements.description.value.trim(),
      category: form.elements.category.value,
      difficulty: form.elements.difficulty.value,
      level: form.elements.difficulty.value,
      duration: form.elements.duration.value.trim(),
      createdAt: existingId ? courses.find((item) => item.id === existingId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const next = existingId ? courses.map((item) => item.id === existingId ? course : item) : [...courses, course];
    if (!window.LuminaCourses.save(next)) { window.AdminUI.toast("Could not save the course to Local Storage.", "error"); return; }
    data.logAdminActivity(existingId ? "admin_course_update" : "admin_course_creation", `${existingId ? "Updated" : "Created"} course: ${course.title}`);
    document.getElementById("courseModal").hidden = true;
    window.AdminUI.toast(existingId ? "Course updated." : "Course added to the shared catalog.");
    render();
  });
  document.getElementById("tableSearch").addEventListener("input", render);
  document.getElementById("categoryFilter").addEventListener("change", render);
  render();
}());
