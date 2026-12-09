(function () {
  "use strict";
  const store = window.LuminaStore;
  const defaults = [
    { id: "resume-story", title: "Write a Resume That Tells Your Story", category: "Resume Writing", difficulty: "Beginner", level: "Beginner", duration: "55 min", description: "Turn your experience into a clear, focused resume that feels like you and speaks to hiring teams." },
    { id: "interview-ready", title: "Interview with Confidence", category: "Interview Preparation", difficulty: "All levels", level: "All levels", duration: "1 hr 20 min", description: "Practice structured answers, thoughtful questions, and calm preparation for your next interview." },
    { id: "salary-talk", title: "Navigate Salary Conversations", category: "Career Development", difficulty: "Intermediate", level: "Intermediate", duration: "45 min", description: "Prepare for compensation conversations with research, clarity, and a practical negotiation plan." },
    { id: "data-basics", title: "Data Skills for Everyday Work", category: "Technical Skills", difficulty: "Beginner", level: "Beginner", duration: "2 hr", description: "Build confidence with spreadsheets, data interpretation, and communicating useful insights." },
    { id: "clear-communication", title: "Communicate with Clarity", category: "Communication Skills", difficulty: "All levels", level: "All levels", duration: "50 min", description: "Make your written and verbal communication more concise, purposeful, and collaborative." },
    { id: "portfolio", title: "Build a Career-Ready Portfolio", category: "Career Development", difficulty: "Intermediate", level: "Intermediate", duration: "1 hr 10 min", description: "Choose projects and explain your decisions so your portfolio reflects how you work." },
    { id: "resume-keywords", title: "ATS Keywords, Explained", category: "Resume Writing", difficulty: "Beginner", level: "Beginner", duration: "35 min", description: "Learn how to identify role-specific language and use it naturally in your resume." },
    { id: "technical-interviews", title: "Technical Interview Practice", category: "Technical Skills", difficulty: "Intermediate", level: "Intermediate", duration: "1 hr 30 min", description: "A repeatable approach to explaining your technical thinking and reviewing past projects." }
  ].map((course) => ({ ...course, createdAt: new Date().toISOString() }));

  function getAll() {
    const saved = store.getGlobal("courses", null);
    if (Array.isArray(saved)) return saved;
    store.setGlobal("courses", defaults);
    return defaults.map((course) => ({ ...course }));
  }

  function save(courses) {
    return store.setGlobal("courses", courses);
  }

  window.LuminaCourses = { defaults, getAll, save };
}());
