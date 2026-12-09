(function () {
  "use strict";
  window.LuminaAuth.ready.then(() => {
  const root = document.getElementById("moduleRoot");
  const store = window.LuminaStore;
  root.innerHTML = `
    <div class="module-heading"><span class="eyebrow">◒ SMARTER APPLICATIONS</span><h1>Check your <span>ATS readiness.</span></h1><p>Compare resume text with a target job description. This local, rule-based demo offers keyword guidance—it is not an AI model or a guarantee of employer ATS results.</p></div>
    <div class="module-grid">
      <form class="content-card stack" id="atsForm">
        <h2>Your resume &amp; target role</h2>
        <label class="field">Upload resume (PDF, DOCX, or TXT)<input type="file" id="resumeFile" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"><span class="field-help">Text extraction is best-effort in this browser demo; you can paste resume text below.</span></label>
        <label class="field">Resume text<textarea id="resumeText" rows="10" placeholder="Paste the text of your resume here..." required></textarea></label>
        <label class="field">Resume title (optional)<input id="resumeTitle" type="text" placeholder="e.g. Product Designer Resume"></label>
        <label class="field">Job description<textarea id="jobDescription" rows="9" placeholder="Paste the target job description here..." required></textarea></label>
        <button class="button button-gradient" id="analyzeButton" type="submit">Analyze Resume</button>
        <div class="notice notice-demo">Your file and text are analyzed locally in this browser and are not uploaded to a server.</div>
      </form>
      <section class="content-card" id="analysisOutput" aria-live="polite">
        <div class="empty-state"><strong>Your results will appear here</strong>Add your resume text and a job description, then run the analysis.</div>
      </section>
    </div>
    <section class="content-card stack" style="margin-top:20px"><h2>Recent ATS analyses</h2><div id="atsHistory"></div></section>`;
  const resumeText = document.getElementById("resumeText");
  const output = document.getElementById("analysisOutput");
  const historyRoot = document.getElementById("atsHistory");
  const stop = new Set("a about above after again against all also am an and any are as at be because been before being below between both but by can did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself need nor of on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with you your yours yourself yourselves a the job role work team skills skill experience responsible including preferred required qualifications".split(" "));
  function tokens(text) {
    const counts = new Map();
    (text.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || []).forEach((word) => {
      const clean = word.replace(/^[.-]+|[.-]+$/g, "");
      if (clean.length > 2 && !stop.has(clean)) counts.set(clean, (counts.get(clean) || 0) + 1);
    });
    return [...counts.keys()];
  }
  function escapeText(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }
  function renderHistory() {
    const history = store.get("atsHistory", []);
    historyRoot.replaceChildren();
    if (!history.length) {
      const empty = document.createElement("div"); empty.className = "empty-state"; empty.textContent = "No analyses saved yet."; historyRoot.append(empty); return;
    }
    history.slice(0, 5).forEach((item) => {
      const row = document.createElement("div"); row.className = "activity-row";
      const title = document.createElement("strong"); title.textContent = `Readiness score: ${item.score}%`;
      const date = document.createElement("small"); date.textContent = new Date(item.at).toLocaleString();
      row.append(title, date); historyRoot.append(row);
    });
  }

  async function extractDocx(file) {
    if (typeof DecompressionStream === "undefined") throw new Error("DOCX extraction is unavailable in this browser. Paste the resume text instead.");
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("This DOCX file could not be read. Paste the resume text instead.");
    let offset = view.getUint32(eocd + 16, true);
    const entries = view.getUint16(eocd + 10, true);
    for (let entry = 0; entry < entries; entry++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true);
      const compressedSize = view.getUint32(offset + 20, true);
      const nameLength = view.getUint16(offset + 28, true);
      const extraLength = view.getUint16(offset + 30, true);
      const commentLength = view.getUint16(offset + 32, true);
      const localOffset = view.getUint32(offset + 42, true);
      const name = new TextDecoder().decode(bytes.slice(offset + 46, offset + 46 + nameLength));
      if (name === "word/document.xml") {
        const localNameLength = view.getUint16(localOffset + 26, true);
        const localExtraLength = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + localNameLength + localExtraLength;
        const compressed = bytes.slice(dataStart, dataStart + compressedSize);
        let xmlBytes = compressed;
        if (method === 8) xmlBytes = new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
        else if (method !== 0) throw new Error("This DOCX compression format is not supported. Paste the resume text instead.");
        const xml = new TextDecoder().decode(xmlBytes);
        const text = xml.replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
        if (!text.trim()) throw new Error("No readable text was found in the DOCX. Paste the resume text instead.");
        return text;
      }
      offset += 46 + nameLength + extraLength + commentLength;
    }
    throw new Error("Could not find resume text in this DOCX. Paste the resume text instead.");
  }
  async function extractPdf(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const raw = new TextDecoder("latin1").decode(bytes);
    const strings = [];
    const expression = /\(((?:\\.|[^\\)])*)\)\s*Tj|\[((?:.|\n)*?)\]\s*TJ/g;
    let match;
    while ((match = expression.exec(raw))) {
      const segment = match[1] !== undefined ? match[1] : match[2];
      for (const part of segment.matchAll(/\(((?:\\.|[^\\)])*)\)/g)) {
        strings.push(part[1].replace(/\\([()\\])/g, "$1").replace(/\\n/g, " "));
      }
    }
    const text = strings.join(" ");
    if (text.trim().length < 20) throw new Error("Could not extract readable text from this PDF. Paste the resume text instead.");
    return text;
  }

  document.getElementById("resumeFile").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      let text;
      if (/\.txt$/i.test(file.name)) text = await file.text();
      else if (/\.docx$/i.test(file.name)) text = await extractDocx(file);
      else if (/\.pdf$/i.test(file.name)) text = await extractPdf(file);
      else throw new Error("Choose a PDF, DOCX, or TXT file.");
      resumeText.value = text;
      window.LuminaApp.toast("Resume text loaded locally.", "success");
    } catch (error) {
      window.LuminaApp.toast(error.message, "error");
    }
  });

  document.getElementById("atsForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const resume = resumeText.value.trim();
    const description = document.getElementById("jobDescription").value.trim();
    const resumeTitle = document.getElementById("resumeTitle").value.trim();
    const targetWords = tokens(description);
    const resumeWords = new Set(tokens(resume));
    const matched = targetWords.filter((word) => resumeWords.has(word));
    const missing = targetWords.filter((word) => !resumeWords.has(word)).slice(0, 24);
    const denominator = Math.max(1, Math.min(targetWords.length, 35));
    const score = Math.round(Math.min(100, matched.length / denominator * 100));
    const formatting = [];
    if (resume.length < 400) formatting.push("Resume text is brief; add relevant detail where appropriate.");
    if (/\b(table|columns|graphic|image)\b/i.test(resume)) formatting.push("Review complex layouts, graphics, and columns for ATS readability.");
    if (!/\b(email|@)\b/i.test(resume)) formatting.push("Include an email address in your contact section.");
    if (!/\b(experience|employment|work history)\b/i.test(resume)) formatting.push("Use a clearly labeled experience section.");
    if (!formatting.length) formatting.push("Use consistent headings, dates, and simple formatting.");
    const recommendations = [];
    if (!/\b\d+%|\b\d+\+?\s*(users|customers|projects|people|sales|hours|team)\b/i.test(resume)) recommendations.push("Consider adding evidence-based outcomes to your experience.");
    if (!/\b(summary|profile|about me)\b/i.test(resume)) recommendations.push("Add a concise professional summary near the top.");
    if (!recommendations.length) recommendations.push("Prioritize the most relevant experience and tailor wording to this role.");
    const skills = targetWords.filter((word) => /^(javascript|typescript|python|java|sql|figma|design|research|leadership|communication|management|analysis|marketing|sales|project|development|cloud|excel|writing|testing|data|react|css|html)$/.test(word));
    const scoreClass = score < 40 ? "score-low" : score < 70 ? "score-mid" : "score-high";
    output.innerHTML = `
      <h2>Analysis results</h2><p class="field-help">Keyword-based guidance, not a real ATS verdict or AI analysis.</p>
      <div class="score-ring ${scoreClass}" style="--score:${score}"><strong>${score}<small>%</small></strong></div>
      <p class="text-center">Keyword coverage: ${matched.length} of ${targetWords.length} relevant terms</p>
      <h3>Matched keywords</h3><div class="keyword-list">${matched.length ? matched.map((word) => `<span class="keyword-chip matched">${escapeText(word)}</span>`).join("") : "<span class='field-help'>No matching keywords found yet.</span>"}</div>
      <h3 class="spaced-heading">Potential keywords to review</h3><div class="keyword-list">${missing.length ? missing.map((word) => `<span class="keyword-chip missing">${escapeText(word)}</span>`).join("") : "<span class='field-help'>No missing keywords from this sample.</span>"}</div>
      <h3 class="spaced-heading">Skills in the job description</h3><div class="analysis-bar"><span style="width:${skills.length ? Math.round(skills.filter((word) => resumeWords.has(word)).length / skills.length * 100) : 0}%"></span></div><p>${skills.length ? `${skills.filter((word) => resumeWords.has(word)).length} of ${skills.length} identified skill terms found.` : "No common technical or professional skill terms identified."}</p>
      <div class="analysis-notes"><div class="notice notice-demo"><strong>Formatting review</strong><ul>${formatting.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul></div><div class="notice notice-demo"><strong>Summary &amp; experience suggestions</strong><ul>${recommendations.map((item) => `<li>${escapeText(item)}</li>`).join("")}</ul></div></div>`;
    const savedHistory = store.get("atsHistory", []);
    const currentUser = store.sessionUser();
    savedHistory.unshift({
      id: store.uid(),
      userId: currentUser.id,
      resumeTitle: resumeTitle || "Pasted resume",
      score,
      at: new Date().toISOString(),
      matched: matched.length,
      missing: missing.length
    });
    store.set("atsHistory", savedHistory.slice(0, 15)); store.addActivity(`Completed ATS keyword analysis: ${score}%`, "ats");
    renderHistory();
  });
  renderHistory();
  });
}());
