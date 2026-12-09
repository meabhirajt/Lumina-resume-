(function () {
  "use strict";
  const root = document.getElementById("moduleRoot");
  const page = window.LuminaApp.page;
  const pages = {
    privacy: {
      eyebrow: "YOUR DATA, YOUR DEVICE", title: "Privacy policy.", intro: "Lumina Resume is a frontend-only demonstration. The information below describes how this demo behaves in your browser.",
      sections: [
        ["Local browser storage", "Resume drafts, saved resumes, demo account details, course enrollment, profile information, and ATS scores are stored in your browser's Local Storage. Anyone with access to this browser profile may be able to view that data."],
        ["No server or AI processing", "This demo does not send resume data to an application server or AI provider. The ATS checker uses local keyword matching and heuristic suggestions only."],
        ["Files and external services", "Uploaded resume files are read locally for best-effort text extraction and are not intentionally uploaded. Google Fonts may make network requests to Google when online."],
        ["Your choices", "You can clear demo data through your browser's site-data settings. This demonstration does not provide production-grade account security, retention controls, or legal privacy guarantees."]
      ]
    },
    terms: {
      eyebrow: "USING THE DEMO", title: "Terms of service.", intro: "This sample website is provided for demonstration and learning purposes. It does not provide legal, employment, or career guarantees.",
      sections: [
        ["Demo features", "Resume templates, course descriptions, authentication, and ATS results are illustrative. Analysis results are based on simple local rules and should not be treated as an actual ATS score."],
        ["Your content", "You are responsible for the accuracy and appropriateness of information you enter. Review every resume suggestion before using it."],
        ["No account security", "Demo credentials are stored in browser Local Storage. Do not use a real or reused password or store sensitive information in this prototype."],
        ["Availability", "This frontend demo is provided as-is. It may change or be unavailable without notice."]
      ]
    }
  };
  if (page === "contact") {
    root.innerHTML = `
      <div class="module-heading"><span class="eyebrow">WE’RE HERE TO HELP</span><h1>Get in <span>touch.</span></h1><p>Send a message using this demo contact form. Your message stays in this browser; no email is sent.</p></div>
      <form class="content-card stack contact-card" id="contactForm">
        <div class="notice notice-demo">This frontend demo has no contact backend. Submitting stores a local confirmation only.</div>
        <label class="field">Your name<input name="name" required minlength="2" placeholder="Alex Morgan"></label>
        <label class="field">Email<input name="email" type="email" required placeholder="you@example.com"></label>
        <label class="field">Subject<input name="subject" required placeholder="How can we help?"></label>
        <label class="field">Message<textarea name="message" rows="6" required minlength="10" placeholder="Write your message..."></textarea></label>
        <button class="button button-gradient" type="submit">Submit message</button><div id="contactResult" aria-live="polite"></div>
      </form>`;
    document.getElementById("contactForm").addEventListener("submit", (event) => {
      event.preventDefault(); const form = event.currentTarget; if (!form.reportValidity()) return;
      const messages = window.LuminaStore.get("contactMessages", []);
      messages.unshift({ subject: form.elements.subject.value.trim(), at: new Date().toISOString() });
      if (!window.LuminaStore.set("contactMessages", messages.slice(0, 10))) {
        document.getElementById("contactResult").innerHTML = '<div class="notice notice-error">Could not save this message in local storage.</div>'; return;
      }
      window.LuminaStore.addActivity("Submitted a contact form message", "contact");
      document.getElementById("contactResult").innerHTML = '<div class="notice notice-success">Thanks! Your message has been recorded in this browser demo; it was not sent by email.</div>';
      form.reset();
    });
    return;
  }
  if (page === "help") {
    root.innerHTML = `<div class="module-heading"><span class="eyebrow">HELP CENTER</span><h1>Frequently asked <span>questions.</span></h1><p>Quick answers about the Lumina Resume frontend demo.</p></div><section class="content-card">${[
      ["Where is my resume saved?", "Resume drafts are saved to Local Storage in this browser. Saved resumes appear on your Dashboard on the same browser and device."],
      ["How do I download a PDF?", "Open a resume and choose “Print / Save PDF”. In your browser's print dialog, select “Save as PDF” as the destination."],
      ["Is the ATS score a real ATS result?", "No. This prototype compares text tokens and applies simple formatting checks. Employers use different systems and scoring rules."],
      ["Can I use a real password?", "No. The demo stores account details in Local Storage and is not production-secure. Use a unique sample password only."],
      ["Why can't my uploaded PDF be read?", "PDF text extraction is best-effort and may not work for scanned/image-only files or complex PDFs. Copy and paste the resume text into the analyzer."]
    ].map(([question, answer]) => `<details class="faq-item"><summary>${question}</summary><p>${answer}</p></details>`).join("")}<p class="help-contact">Still need help? <a href="contact.html">Contact us</a>.</p></section>`;
    return;
  }
  const info = pages[page];
  if (!info) return;
  root.innerHTML = `<div class="module-heading"><span class="eyebrow">${info.eyebrow}</span><h1>${info.title}</h1><p>${info.intro}</p></div><article class="content-card policy-card">${info.sections.map(([title, text]) => `<section><h2>${title}</h2><p>${text}</p></section>`).join("")}</article>`;
}());
