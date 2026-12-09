(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
  const root = document.getElementById("moduleRoot");
  const store = window.LuminaStore;
  const templates = [
    { id: "classic", name: "Classic", desc: "A familiar, structured layout for a broad range of roles." },
    { id: "modern", name: "Modern", desc: "A fresh accent and clear hierarchy for contemporary applications." },
    { id: "minimal", name: "Minimal", desc: "A restrained style that keeps attention on your experience." }
  ];
  let selected = store.get("selectedTemplate", "classic");
  root.innerHTML = `<div class="module-heading"><span class="eyebrow">✿ DESIGN STUDIO</span><h1>Choose your <span>resume style.</span></h1><p>Preview a clean, print-friendly template. Your selection is saved on this device and used by the resume builder.</p></div><div class="template-grid" id="templateGrid"></div>`;
  const grid = document.getElementById("templateGrid");
  templates.forEach((item) => {
    const card = document.createElement("article"); card.className = `template-card${selected === item.id ? " selected" : ""}`;
    card.innerHTML = `<div class="template-preview ${item.id}"><div class="mini-name">Alex Morgan</div><div class="mini-lines"></div><div class="mini-lines short"></div><div class="mini-lines"></div><div class="mini-lines short"></div><div class="mini-lines"></div></div><h3>${item.name}</h3><p>${item.desc}</p>`;
    const button = document.createElement("a"); button.className = selected === item.id ? "button button-secondary" : "button button-gradient"; button.href = `resume-builder.html?template=${item.id}`; button.textContent = selected === item.id ? "Selected · Edit resume" : "Use this template";
    button.addEventListener("click", (event) => {
      event.preventDefault(); selected = item.id; store.set("selectedTemplate", selected); store.addActivity(`Selected the ${item.name} resume template`, "template");
      window.LuminaApp.toast(`${item.name} template selected.`, "success");
      window.setTimeout(() => { location.href = button.href; }, 250);
    });
    card.append(button); grid.append(card);
  });
  });
}());
