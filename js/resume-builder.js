(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
  const root = document.getElementById("moduleRoot");
  const store = window.LuminaStore;
  const editingId = new URLSearchParams(location.search).get("id");
  let resumes = store.get("resumes", []);
  const existing = resumes.find((item) => item.id === editingId);
  const savedDraft = store.get("resumeDraft", null);
  let model = existing ? JSON.parse(JSON.stringify(existing.data)) : savedDraft ? JSON.parse(JSON.stringify(savedDraft)) : {
    name: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "", summary: "",
    education: [], experience: [], projects: [], certifications: [], technicalSkills: [], softSkills: [],
    template: store.get("selectedTemplate", "classic")
  };
  if (!Array.isArray(model.education)) model.education = [];
  if (!Array.isArray(model.experience)) model.experience = [];
  if (!Array.isArray(model.projects)) model.projects = [];
  if (!Array.isArray(model.certifications)) model.certifications = [];
  if (!Array.isArray(model.technicalSkills)) model.technicalSkills = [];
  if (!Array.isArray(model.softSkills)) model.softSkills = [];
  const requestedTemplate = new URLSearchParams(location.search).get("template");
  if (!existing && ["classic", "modern", "minimal"].includes(requestedTemplate)) model.template = requestedTemplate;

  root.innerHTML = `
    <div class="module-heading"><span class="eyebrow">✺ YOUR NEXT CHAPTER</span><h1>Build your <span>brighter future.</span></h1><p>Fill in your details and watch your resume come together in real time. Your draft is saved on this device.</p></div>
    <div class="builder-layout">
      <form class="resume-form content-card stack" id="builderForm">
        <div class="form-heading"><span class="step-label">YOUR RESUME</span><h2>Personal information</h2></div>
        <div class="form-grid">
          <label class="field field-full">Full name *<input name="name" required autocomplete="name" placeholder="e.g. Alex Morgan"></label>
          <label class="field field-full">Professional title<input name="title" placeholder="e.g. Product Designer"></label>
          <label class="field">Email *<input name="email" type="email" required autocomplete="email" placeholder="alex@email.com"></label>
          <label class="field">Phone<input name="phone" type="tel" autocomplete="tel" placeholder="+1 (555) 000-0000"></label>
          <label class="field">Location<input name="location" placeholder="City, Country"></label>
          <label class="field">LinkedIn URL<input name="linkedin" type="url" placeholder="https://linkedin.com/in/..."></label>
          <label class="field field-full">GitHub URL<input name="github" type="url" placeholder="https://github.com/..."></label>
          <label class="field field-full">Professional summary<textarea name="summary" rows="4" placeholder="Introduce your experience, strengths, and professional goals."></textarea></label>
        </div>
        <section class="builder-section"><div class="toolbar"><h2>Education</h2><button class="button button-secondary add-entry" type="button" data-kind="education">+ Add education</button></div><div class="item-list" id="educationList"></div></section>
        <section class="builder-section"><div class="toolbar"><h2>Work experience</h2><button class="button button-secondary add-entry" type="button" data-kind="experience">+ Add experience</button></div><div class="item-list" id="experienceList"></div></section>
        <section class="builder-section"><div class="toolbar"><h2>Skills</h2></div>
          <label class="field">Technical skills<div class="skill-add"><input id="technicalSkillInput" placeholder="e.g. Figma"><button type="button" class="button button-secondary add-skill" data-kind="technicalSkills">Add</button></div></label><div class="skill-list" id="technicalSkillsList"></div>
          <label class="field">Soft skills<div class="skill-add"><input id="softSkillInput" placeholder="e.g. Communication"><button type="button" class="button button-secondary add-skill" data-kind="softSkills">Add</button></div></label><div class="skill-list" id="softSkillsList"></div>
        </section>
        <section class="builder-section"><div class="toolbar"><h2>Projects</h2><button class="button button-secondary add-entry" type="button" data-kind="projects">+ Add project</button></div><div class="item-list" id="projectsList"></div></section>
        <section class="builder-section"><div class="toolbar"><h2>Certifications</h2><button class="button button-secondary add-entry" type="button" data-kind="certifications">+ Add certification</button></div><div class="item-list" id="certificationsList"></div></section>
        <div class="form-actions"><button class="button button-gradient" type="submit">${existing ? "Save changes" : "Save resume"}</button><button class="button button-secondary" type="button" id="printResume">Print / Save PDF</button><button class="text-button" type="button" id="clearDraft">Clear draft</button></div>
        <div class="notice notice-demo">This frontend demo stores your resume in this browser only. Printing lets you choose “Save as PDF”.</div>
      </form>
      <aside class="preview-card content-card">
        <div class="preview-toolbar"><span><i class="live-dot"></i> LIVE PREVIEW</span><label>Style <select id="templateSelect" aria-label="Resume template"><option value="classic">Classic</option><option value="modern">Modern</option><option value="minimal">Minimal</option></select></label></div>
        <article class="resume-paper" id="resumePreview">
          <header class="paper-header"><h2 data-out="name">Your Name</h2><p class="paper-title" data-out="title">Your professional title</p><p class="paper-contact" id="previewContact"></p></header>
          <section class="paper-section" id="summarySection"><h3>Profile</h3><p data-out="summary"></p></section>
          <section class="paper-section" id="previewExperienceSection"><h3>Experience</h3><div id="previewExperience"></div></section>
          <section class="paper-section" id="previewEducationSection"><h3>Education</h3><div id="previewEducation"></div></section>
          <section class="paper-section" id="previewProjectsSection"><h3>Projects</h3><div id="previewProjects"></div></section>
          <section class="paper-section" id="previewSkillsSection"><h3>Skills</h3><div id="previewSkills" class="paper-skills"></div></section>
          <section class="paper-section" id="previewCertsSection"><h3>Certifications</h3><div id="previewCerts"></div></section>
        </article>
        <p class="preview-tip">Tip: Include relevant keywords and measurable achievements for each role.</p>
      </aside>
    </div>`;

  const form = document.getElementById("builderForm");
  for (const field of ["name", "title", "email", "phone", "location", "linkedin", "github", "summary"]) {
    form.elements[field].value = model[field] || "";
    form.elements[field].addEventListener("input", () => { model[field] = form.elements[field].value; saveDraft(); renderPreview(); });
  }
  document.getElementById("templateSelect").value = model.template || "classic";
  document.getElementById("templateSelect").addEventListener("change", (event) => {
    model.template = event.target.value; store.set("selectedTemplate", model.template); renderPreview(); saveDraft();
  });

  const schemas = {
    education: [["institution", "Institution"], ["degree", "Degree"], ["field", "Field of study"], ["startYear", "Start year"], ["endYear", "End year"], ["grade", "Grade / CGPA"]],
    experience: [["jobTitle", "Job title"], ["company", "Company"], ["startDate", "Start date"], ["endDate", "End date"], ["responsibilities", "Responsibilities"]],
    projects: [["title", "Project title"], ["description", "Description"], ["technologies", "Technologies used"], ["url", "Project URL"]],
    certifications: [["name", "Certification name"], ["organization", "Issuing organization"], ["year", "Year"]]
  };
  const listIds = { education: "educationList", experience: "experienceList", projects: "projectsList", certifications: "certificationsList" };
  function renderEntries(kind) {
    const list = document.getElementById(listIds[kind]);
    list.replaceChildren();
    model[kind].forEach((entry, index) => {
      const article = document.createElement("article");
      article.className = "repeat-item";
      article.innerHTML = `<button type="button" class="text-button remove-item" data-remove="${kind}" data-index="${index}" aria-label="Remove ${kind}">Remove</button><h3>${kind === "experience" ? "Role" : kind === "education" ? "Education entry" : kind === "projects" ? "Project" : "Certification"} ${index + 1}</h3>`;
      const grid = document.createElement("div"); grid.className = "form-grid";
      schemas[kind].forEach(([key, label]) => {
        const wrapper = document.createElement("label"); wrapper.className = "field" + (["responsibilities", "description"].includes(key) ? " field-full" : "");
        wrapper.append(document.createTextNode(label));
        const input = ["responsibilities", "description"].includes(key) ? document.createElement("textarea") : document.createElement("input");
        if (key === "url") input.type = "url";
        input.name = key; input.placeholder = label; input.value = entry[key] || "";
        input.addEventListener("input", () => { entry[key] = input.value; saveDraft(); renderPreview(); });
        wrapper.append(input); grid.append(wrapper);
      });
      article.append(grid); list.append(article);
    });
  }
  function renderSkills(kind) {
    const list = document.getElementById(`${kind}List`); list.replaceChildren();
    model[kind].forEach((skill, index) => {
      const chip = document.createElement("span"); chip.className = "skill-chip"; chip.append(document.createTextNode(skill));
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×"; remove.setAttribute("aria-label", `Remove ${skill}`);
      remove.addEventListener("click", () => { model[kind].splice(index, 1); saveDraft(); renderSkills(kind); renderPreview(); });
      chip.append(remove); list.append(chip);
    });
  }
  function addSkill(kind) {
    const input = document.getElementById(kind === "technicalSkills" ? "technicalSkillInput" : "softSkillInput");
    const value = input.value.trim();
    if (!value) return;
    if (!model[kind].some((skill) => skill.toLowerCase() === value.toLowerCase())) model[kind].push(value);
    input.value = ""; saveDraft(); renderSkills(kind); renderPreview();
  }
  function textEntry(container, title, meta, body) {
    const block = document.createElement("div"); block.className = "paper-entry";
    const strong = document.createElement("strong"); strong.textContent = title;
    block.append(strong);
    if (meta) { const small = document.createElement("div"); small.className = "entry-meta"; small.textContent = meta; block.append(small); }
    if (body) { const description = document.createElement("p"); description.textContent = body; block.append(description); }
    container.append(block);
  }
  function renderPreview() {
    document.getElementById("resumePreview").className = `resume-paper template-${model.template || "classic"}`;
    for (const field of ["name", "title", "summary"]) {
      const target = document.querySelector(`[data-out="${field}"]`);
      target.textContent = model[field] || (field === "name" ? "Your Name" : field === "title" ? "Your professional title" : "");
    }
    document.getElementById("summarySection").hidden = !model.summary;
    const contact = document.getElementById("previewContact"); contact.replaceChildren();
    [model.email, model.phone, model.location].forEach((value) => { if (value) { const span = document.createElement("span"); span.textContent = value; contact.append(span); } });
    if (model.linkedin || model.github) {
      [model.linkedin, model.github].filter(Boolean).forEach((url) => {
        const link = document.createElement("a"); link.href = url; link.textContent = url.replace(/^https?:\/\//, ""); link.target = "_blank"; link.rel = "noopener noreferrer"; contact.append(link);
      });
    }
    const experience = document.getElementById("previewExperience"); experience.replaceChildren();
    model.experience.forEach((entry) => textEntry(experience, [entry.jobTitle, entry.company].filter(Boolean).join(" · ") || "Position", [entry.startDate, entry.endDate].filter(Boolean).join(" – "), entry.responsibilities));
    document.getElementById("previewExperienceSection").hidden = !model.experience.length;
    const education = document.getElementById("previewEducation"); education.replaceChildren();
    model.education.forEach((entry) => textEntry(education, [entry.degree, entry.field].filter(Boolean).join(", ") || "Education", [entry.institution, [entry.startYear, entry.endYear].filter(Boolean).join(" – ")].filter(Boolean).join(" · "), entry.grade ? `Grade: ${entry.grade}` : ""));
    document.getElementById("previewEducationSection").hidden = !model.education.length;
    const projects = document.getElementById("previewProjects"); projects.replaceChildren();
    model.projects.forEach((entry) => textEntry(projects, entry.title || "Project", entry.technologies, entry.description));
    document.getElementById("previewProjectsSection").hidden = !model.projects.length;
    const skills = document.getElementById("previewSkills"); skills.replaceChildren();
    [...model.technicalSkills, ...model.softSkills].forEach((skill) => { const chip = document.createElement("span"); chip.textContent = skill; skills.append(chip); });
    document.getElementById("previewSkillsSection").hidden = !(model.technicalSkills.length + model.softSkills.length);
    const certs = document.getElementById("previewCerts"); certs.replaceChildren();
    model.certifications.forEach((entry) => textEntry(certs, entry.name || "Certification", [entry.organization, entry.year].filter(Boolean).join(" · "), ""));
    document.getElementById("previewCertsSection").hidden = !model.certifications.length;
  }
  function saveDraft() { store.set("resumeDraft", model); }

  document.querySelectorAll(".add-entry").forEach((button) => button.addEventListener("click", () => {
    const kind = button.dataset.kind; model[kind].push({}); renderEntries(kind); saveDraft(); renderPreview();
  }));
  document.querySelectorAll(".add-skill").forEach((button) => button.addEventListener("click", () => addSkill(button.dataset.kind)));
  ["technicalSkillInput", "softSkillInput"].forEach((id) => document.getElementById(id).addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); addSkill(id === "technicalSkillInput" ? "technicalSkills" : "softSkills"); }
  }));
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove]");
    if (!button) return;
    model[button.dataset.remove].splice(Number(button.dataset.index), 1); renderEntries(button.dataset.remove); saveDraft(); renderPreview();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    model = { ...model, ...Object.fromEntries(["name", "title", "email", "phone", "location", "linkedin", "github", "summary"].map((key) => [key, form.elements[key].value.trim()])) };
    resumes = store.get("resumes", []);
    const id = existing ? existing.id : store.uid();
    const record = {
      id,
      title: model.name,
      createdAt: existing ? existing.createdAt || existing.updatedAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      data: model
    };
    const idx = resumes.findIndex((item) => item.id === id);
    if (idx >= 0) resumes[idx] = record; else resumes.unshift(record);
    if (!store.set("resumes", resumes)) { window.LuminaApp.toast("Could not save. Check your browser storage settings.", "error"); return; }
    store.set("resumeDraft", model); store.addActivity(`${existing ? "Updated" : "Created"} resume for ${model.name}`, "resume");
    window.LuminaApp.toast("Resume saved on this device.", "success");
    window.setTimeout(() => { location.href = "dashboard.html"; }, 500);
  });
  document.getElementById("printResume").addEventListener("click", () => window.print());
  document.getElementById("clearDraft").addEventListener("click", () => {
    if (!confirm("Clear this resume draft? Saved resumes will not be deleted.")) return;
    model = { name: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "", summary: "", education: [], experience: [], projects: [], certifications: [], technicalSkills: [], softSkills: [], template: model.template };
    form.reset(); for (const key of ["education", "experience", "projects", "certifications"]) renderEntries(key);
    renderSkills("technicalSkills"); renderSkills("softSkills"); saveDraft(); renderPreview();
  });
  Object.keys(schemas).forEach(renderEntries);
  renderSkills("technicalSkills"); renderSkills("softSkills"); renderPreview();
  });
}());
