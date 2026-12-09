(function () {
  "use strict";
  const root = document.getElementById("moduleRoot");
  root.innerHTML = `
    <div class="module-heading"><span class="eyebrow">✦ EDITORIAL STUDIO</span><h1>Find the words for <span>your impact.</span></h1><p>Use these writing prompts to improve your own resume content. This tool is a local helper, not a generative AI service.</p></div>
    <section class="content-card stack">
      <div class="notice notice-demo">No AI service is connected. Suggestions below are rule-based examples; review and personalize every statement. Never add achievements you cannot support.</div>
      <label class="field">Draft or achievement<textarea id="draftText" rows="6" placeholder="Example: Helped improve onboarding..."></textarea></label>
      <label class="field">Target role or job keywords<input id="roleKeywords" placeholder="e.g. product design, activation, user research"></label>
      <div class="form-actions"><button class="button button-gradient" id="improveButton" type="button">Review my draft</button><button class="button button-secondary" id="clearAssistant" type="button">Clear</button></div>
      <div id="assistantResult" aria-live="polite"></div>
    </section>`;
  document.getElementById("improveButton").addEventListener("click", () => {
    const draft = document.getElementById("draftText").value.trim();
    const keywords = document.getElementById("roleKeywords").value.split(",").map((word) => word.trim()).filter(Boolean);
    const result = document.getElementById("assistantResult"); result.replaceChildren();
    if (!draft) { window.LuminaApp.toast("Add a draft to review.", "error"); return; }
    const tips = [];
    if (draft.length < 45) tips.push("Add context: what was the challenge, task, or goal?");
    if (!/\d/.test(draft)) tips.push("If you can substantiate it, add a number to show the scale or result.");
    if (!/\b(led|built|created|improved|reduced|increased|launched|designed|managed|delivered|analyzed|developed)\b/i.test(draft)) tips.push("Lead with a precise action verb that reflects what you actually did.");
    const matches = keywords.filter((keyword) => draft.toLowerCase().includes(keyword.toLowerCase()));
    if (keywords.length && matches.length < keywords.length) tips.push(`Consider whether these relevant terms accurately apply: ${keywords.filter((keyword) => !matches.includes(keyword)).join(", ")}.`);
    if (!tips.length) tips.push("Your draft has a clear action and useful detail. Check that the outcome and metrics are accurate.");
    const panel = document.createElement("div"); panel.className = "notice notice-success";
    const heading = document.createElement("strong"); heading.textContent = "Writing review";
    const list = document.createElement("ul"); tips.forEach((tip) => { const li = document.createElement("li"); li.textContent = tip; list.append(li); });
    panel.append(heading, list); result.append(panel);
  });
  document.getElementById("clearAssistant").addEventListener("click", () => {
    document.getElementById("draftText").value = ""; document.getElementById("roleKeywords").value = ""; document.getElementById("assistantResult").replaceChildren();
  });
}());
