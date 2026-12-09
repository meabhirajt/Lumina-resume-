(function () {
  "use strict";

  const store = window.LuminaStore;
  const SESSION_KEY = "lumina_current_user";
  const REMEMBER_KEY = "lumina_remember_user";
  const LEGACY_DATA = ["resumes", "profile", "atsHistory", "enrolledCourses", "activities", "selectedTemplate", "resumeDraft", "contactMessages"];
  const ITERATIONS = 210000;
  const encoder = new TextEncoder();
  const appBaseUrl = (() => {
    const scriptUrl = document.currentScript && document.currentScript.src;
    return scriptUrl ? new URL("../", scriptUrl) : new URL("./", document.baseURI);
  })();
  let logoutConfirmation;

  function encoded(bytes) {
    let binary = "";
    new Uint8Array(bytes).forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }

  function decoded(value) {
    return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  }

  function requireCrypto() {
    if (!window.crypto || !window.crypto.subtle || !window.crypto.getRandomValues) {
      throw new Error("Secure password hashing is unavailable. Open the site on localhost or HTTPS and try again.");
    }
  }

  async function hashPassword(password, saltBytes) {
    requireCrypto();
    const salt = saltBytes || window.crypto.getRandomValues(new Uint8Array(16));
    const material = await window.crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await window.crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" }, material, 256);
    return { salt: encoded(salt), passwordHash: encoded(bits), algorithm: "PBKDF2-SHA-256", iterations: ITERATIONS };
  }

  function getUsers() {
    const users = store.getUsers();
    return Array.isArray(users) ? users : [];
  }

  function sessionRecord() {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (error) {
      console.warn("Could not read the Lumina login session.", error);
      return null;
    }
  }

  function getCurrentUser() {
    const session = sessionRecord();
    if (!session || !session.userId || !session.sessionId) return null;
    const user = getUsers().find((item) => item.id === session.userId);
    if (!user) return null;
    const sessions = store.getGlobal("user_sessions", []);
    if (!Array.isArray(sessions) || !sessions.some((item) => item.id === session.sessionId && item.userId === user.id)) return null;
    return { id: user.id, name: user.name, email: user.email };
  }

  function isAuthenticated() {
    return Boolean(getCurrentUser());
  }

  function safeRedirect(candidate) {
    if (!candidate) return appUrl("dashboard.html");
    try {
      const target = new URL(candidate, appBaseUrl);
      if (target.origin !== appBaseUrl.origin || !target.pathname.startsWith(appBaseUrl.pathname) || !target.pathname.endsWith(".html")) {
        return appUrl("dashboard.html");
      }
      return target.href;
    } catch (error) {
      return appUrl("dashboard.html");
    }
  }

  function appUrl(path) {
    return new URL(path, appBaseUrl).href;
  }

  function loginRedirect() {
    const pathname = window.location.pathname;
    const page = pathname.startsWith(appBaseUrl.pathname)
      ? pathname.slice(appBaseUrl.pathname.length)
      : pathname.substring(pathname.lastIndexOf("/") + 1);
    const requested = `${page}${window.location.search}${window.location.hash}`;
    const login = new URL("login.html", appBaseUrl);
    login.searchParams.set("redirect", requested || "dashboard.html");
    return login.href;
  }

  function clearLegacyCredentials() {
    localStorage.removeItem("lumina.account");
    localStorage.removeItem("lumina.session");
  }

  async function migrateLegacyAccount() {
    const rawAccount = localStorage.getItem("lumina.account");
    if (!rawAccount) {
      localStorage.removeItem("lumina.session");
      LEGACY_DATA.forEach((key) => localStorage.removeItem(`lumina.${key}`));
      return false;
    }
    let legacy = null;
    try { legacy = JSON.parse(rawAccount); } catch (error) {
      console.warn("Discarding an unreadable legacy Lumina account.", error);
    }
    const rawSession = localStorage.getItem("lumina.session");
    let legacySession = null;
    try { legacySession = rawSession ? JSON.parse(rawSession) : null; } catch (error) {
      console.warn("Discarding an unreadable legacy Lumina session.", error);
    }
    clearLegacyCredentials();
    const email = String(legacy && legacy.email || "").trim().toLowerCase();
    const password = legacy && typeof legacy.password === "string" ? legacy.password : "";
    if (!email || !password) {
      LEGACY_DATA.forEach((key) => localStorage.removeItem(`lumina.${key}`));
      return false;
    }
    requireCrypto();
    let users = getUsers();
    let user = users.find((item) => item.email === email);
    if (!user) {
      const credentials = await hashPassword(password);
      user = { id: store.uid(), name: String(legacy.name || "Lumina user"), email, ...credentials, createdAt: legacy.createdAt || new Date().toISOString() };
      users = [...users, user];
      if (!store.saveUsers(users)) throw new Error("Could not securely migrate the saved demo account.");
    }
    LEGACY_DATA.forEach((key) => {
      const oldValue = localStorage.getItem(`lumina.${key}`);
      if (oldValue !== null && store.getUserData(key, undefined, user.id) === undefined) {
        try {
          store.saveUserData(key, JSON.parse(oldValue), user.id);
        } catch (error) {
          console.warn(`Could not migrate old Lumina data for "${key}".`, error);
        }
      }
      localStorage.removeItem(`lumina.${key}`);
    });
    if (legacySession && legacySession.email === email) {
      const sessionId = store.uid();
      const sessions = store.getGlobal("user_sessions", []);
      store.setGlobal("user_sessions", [...(Array.isArray(sessions) ? sessions : []), { id: sessionId, userId: user.id, createdAt: new Date().toISOString(), remember: true }]);
      localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id, sessionId, remember: true }));
    }
    return true;
  }

  const ready = migrateLegacyAccount();

  async function registerUser({ name, email, password }) {
    await ready;
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanName.length < 2) throw new Error("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Enter a valid email address.");
    if (typeof password !== "string" || password.length < 8) throw new Error("Use a password with at least 8 characters.");
    const users = getUsers();
    if (users.some((user) => user.email === cleanEmail)) throw new Error("An account with this email already exists. Sign in instead.");
    const credentials = await hashPassword(password);
    const user = { id: store.uid(), name: cleanName, email: cleanEmail, ...credentials, createdAt: new Date().toISOString() };
    if (!store.saveUsers([...users, user])) throw new Error("Could not save the account in this browser. Check storage settings.");
    store.saveUserData("profile", { name: cleanName, email: cleanEmail }, user.id);
    store.addActivityForUser(user.id, "Created an account", "account");
    return { id: user.id, name: user.name, email: user.email };
  }

  async function loginUser({ email, password, remember }) {
    await ready;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const user = getUsers().find((item) => item.email === cleanEmail);
    if (!user || typeof password !== "string") throw new Error("Email or password is incorrect.");
    if (!await verifyPassword(user, password)) throw new Error("Email or password is incorrect.");

    clearActiveSession();
    const sessionId = store.uid();
    const session = { userId: user.id, sessionId, remember: Boolean(remember), createdAt: new Date().toISOString() };
    const sessions = store.getGlobal("user_sessions", []);
    if (!store.setGlobal("user_sessions", [...(Array.isArray(sessions) ? sessions : []), { id: sessionId, userId: user.id, createdAt: session.createdAt, remember: session.remember }])) {
      throw new Error("Could not save the login session.");
    }
    const destination = remember ? localStorage : sessionStorage;
    destination.setItem(SESSION_KEY, JSON.stringify(session));
    if (remember) store.setGlobal("remember_user", { userId: user.id, email: user.email });
    else localStorage.removeItem(REMEMBER_KEY);
    store.addActivityForUser(user.id, "Signed in", "account");
    return { id: user.id, name: user.name, email: user.email };
  }

  async function verifyPassword(user, password) {
    const computed = await hashPassword(password, decoded(user.salt));
    let mismatch = computed.passwordHash.length ^ user.passwordHash.length;
    for (let i = 0; i < Math.min(computed.passwordHash.length, user.passwordHash.length); i++) {
      mismatch |= computed.passwordHash.charCodeAt(i) ^ user.passwordHash.charCodeAt(i);
    }
    return mismatch === 0;
  }

  async function updateProfile({ name, email }) {
    await ready;
    const current = getCurrentUser();
    if (!current) throw new Error("Sign in again before updating your profile.");
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanName.length < 2) throw new Error("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Enter a valid email address.");
    const users = getUsers();
    if (users.some((user) => user.id !== current.id && user.email === cleanEmail)) throw new Error("That email address is already associated with another account.");
    const index = users.findIndex((user) => user.id === current.id);
    users[index] = { ...users[index], name: cleanName, email: cleanEmail };
    if (!store.saveUsers(users)) throw new Error("Could not save your profile.");
    if (!saveUserData("profile", { name: cleanName, email: cleanEmail }, current.id)) throw new Error("Could not save your profile details.");
    const remembered = store.getGlobal("remember_user", null);
    if (remembered && remembered.userId === current.id) store.setGlobal("remember_user", { userId: current.id, email: cleanEmail });
    return { id: current.id, name: cleanName, email: cleanEmail };
  }

  async function changePassword({ currentPassword, newPassword }) {
    await ready;
    const current = getCurrentUser();
    if (!current) throw new Error("Sign in again before changing your password.");
    if (typeof newPassword !== "string" || newPassword.length < 8) throw new Error("Use a new password with at least 8 characters.");
    const users = getUsers();
    const index = users.findIndex((user) => user.id === current.id);
    if (!await verifyPassword(users[index], currentPassword)) throw new Error("Your current password is incorrect.");
    const credentials = await hashPassword(newPassword);
    users[index] = { ...users[index], ...credentials, passwordChangedAt: new Date().toISOString() };
    if (!store.saveUsers(users)) throw new Error("Could not save your new password.");
    return true;
  }

  function clearActiveSession() {
    const activeSessions = [sessionStorage, localStorage].map((storage) => {
      try {
        const raw = storage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (error) {
        console.warn("Could not read a saved Lumina session while clearing it.", error);
        return null;
      }
    }).filter((session) => session && session.sessionId);
    const activeSessionIds = new Set(activeSessions.map((session) => session.sessionId));
    const sessions = store.getGlobal("user_sessions", []);
    if (activeSessionIds.size && Array.isArray(sessions)) {
      if (!store.setGlobal("user_sessions", sessions.filter((item) => !activeSessionIds.has(item.id)))) {
        console.error("Could not remove the active Lumina session record.");
      }
    }
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem("lumina.session");
  }

  function confirmLogout() {
    if (logoutConfirmation) return logoutConfirmation;
    logoutConfirmation = new Promise((resolve) => {
      const previousFocus = document.activeElement;
      const backdrop = document.createElement("div");
      backdrop.className = "logout-modal-backdrop";
      backdrop.innerHTML = `
        <section class="logout-modal" role="dialog" aria-modal="true" aria-labelledby="logoutModalTitle" aria-describedby="logoutModalDescription">
          <div class="logout-modal-icon" aria-hidden="true">↪</div>
          <h2 id="logoutModalTitle">Sign Out?</h2>
          <p id="logoutModalDescription">Are you sure you want to sign out of Lumina Resume? Your saved resumes and account information will remain on this device.</p>
          <div class="logout-modal-actions">
            <button type="button" class="logout-modal-cancel">Cancel</button>
            <button type="button" class="logout-modal-confirm">Yes, Sign Out</button>
          </div>
        </section>`;
      document.body.append(backdrop);
      document.body.classList.add("logout-modal-open");
      const cancelButton = backdrop.querySelector(".logout-modal-cancel");
      const confirmButton = backdrop.querySelector(".logout-modal-confirm");
      let completed = false;

      function finish(confirmed) {
        if (completed) return;
        completed = true;
        backdrop.classList.remove("is-visible");
        document.removeEventListener("keydown", onKeyDown);
        window.setTimeout(() => {
          backdrop.remove();
          document.body.classList.remove("logout-modal-open");
          logoutConfirmation = null;
          if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
          resolve(confirmed);
        }, 160);
      }

      function onKeyDown(event) {
        if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
          return;
        }
        if (event.key !== "Tab") return;
        const controls = [cancelButton, confirmButton];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }

      cancelButton.addEventListener("click", () => finish(false));
      confirmButton.addEventListener("click", () => finish(true));
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) finish(false);
      });
      document.addEventListener("keydown", onKeyDown);
      window.requestAnimationFrame(() => {
        backdrop.classList.add("is-visible");
        cancelButton.focus();
      });
    });
    return logoutConfirmation;
  }

  async function logoutUser({ confirm: shouldConfirm = true } = {}) {
    if (shouldConfirm && !await confirmLogout()) return false;
    const user = getCurrentUser();
    if (user) store.addActivityForUser(user.id, "Signed out", "account");
    clearActiveSession();
    return true;
  }

  async function resetPassword({ email, password }) {
    await ready;
    const cleanEmail = String(email || "").trim().toLowerCase();
    const users = getUsers();
    const index = users.findIndex((user) => user.email === cleanEmail);
    if (index < 0) throw new Error("No account was found for that email address.");
    if (typeof password !== "string" || password.length < 8) throw new Error("Use a password with at least 8 characters.");
    const credentials = await hashPassword(password);
    users[index] = { ...users[index], ...credentials, passwordResetAt: new Date().toISOString() };
    if (!store.saveUsers(users)) throw new Error("Could not save the new password.");
    const sessions = store.getGlobal("user_sessions", []);
    store.setGlobal("user_sessions", (Array.isArray(sessions) ? sessions : []).filter((item) => item.userId !== users[index].id));
    const active = sessionRecord();
    if (active && active.userId === users[index].id) clearActiveSession();
    return true;
  }

  function getUserData(key, fallback, userId) {
    return store.getUserData(key, fallback, userId);
  }

  function saveUserData(key, value, userId) {
    return store.saveUserData(key, value, userId);
  }

  function protectPage() {
    document.documentElement.classList.add("auth-check-pending");
    return ready.then((migrated) => {
      const publicPages = new Set(["index.html", "login.html", "register.html", "privacy-policy.html", "terms.html", "help.html", "contact.html", "forgot-password.html", "assistant.html"]);
      const pathname = window.location.pathname;
      const page = pathname.substring(pathname.lastIndexOf("/") + 1) || "index.html";
      if (publicPages.has(page)) {
        document.documentElement.classList.remove("auth-check-pending");
        return true;
      }
      if (migrated && !sessionStorage.getItem("lumina.migration_reloaded")) {
        sessionStorage.setItem("lumina.migration_reloaded", "true");
        window.location.reload();
        return false;
      }
      if (!isAuthenticated()) {
        window.location.replace(loginRedirect());
        return false;
      }
      document.documentElement.classList.remove("auth-check-pending");
      return true;
    });
  }

  window.LuminaAuth = {
    ready,
    registerUser,
    loginUser,
    logoutUser,
    resetPassword,
    updateProfile,
    changePassword,
    getCurrentUser,
    isAuthenticated,
    protectPage,
    getLoginUrl() { return appUrl("login.html"); },
    getLoginRedirect: loginRedirect,
    getUserData,
    saveUserData,
    getRememberedUser() { return store.getGlobal("remember_user", null); },
    getRedirect() { return safeRedirect(new URLSearchParams(window.location.search).get("redirect")); }
  };
}());
