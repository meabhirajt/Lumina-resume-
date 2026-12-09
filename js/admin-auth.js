(function () {
  "use strict";
  const ACCOUNT_KEY = "lumina_admin_account";
  const SESSION_KEY = "lumina_admin_session";
  const SESSIONS_KEY = "lumina_admin_sessions";
  const ITERATIONS = 210000;
  const encoder = new TextEncoder();

  function toBase64(bytes) {
    let binary = "";
    new Uint8Array(bytes).forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function fromBase64(value) {
    return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  }
  function requireCrypto() {
    if (!crypto.subtle || !crypto.getRandomValues) throw new Error("Secure password hashing requires localhost or HTTPS.");
  }
  async function hash(password, saltBytes) {
    requireCrypto();
    const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
    const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" }, material, 256);
    return { salt: toBase64(salt), passwordHash: toBase64(bits), algorithm: "PBKDF2-SHA-256", iterations: ITERATIONS };
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch (error) { console.warn(`Could not read ${key}.`, error); return fallback; }
  }
  function getAdminAccount() { return read(ACCOUNT_KEY, null); }
  function getCurrentAdmin() {
    let session;
    try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY)); }
    catch (error) { return null; }
    if (!session || !session.id || !session.sessionId) return null;
    const account = getAdminAccount();
    const sessions = read(SESSIONS_KEY, []);
    if (!account || !Array.isArray(sessions) || !sessions.some((item) => item.id === session.sessionId)) return null;
    return { id: account.id, name: account.name, email: account.email };
  }
  function updateAdminProfile({ name, email }) {
    const account = getAdminAccount();
    if (!account || !getCurrentAdmin()) throw new Error("Admin session is no longer valid.");
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanName.length < 2) throw new Error("Enter an admin display name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Enter a valid admin email.");
    const updated = { ...account, name: cleanName, email: cleanEmail, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(updated)); }
    catch (error) { throw new Error("Could not save admin settings."); }
    return { id: updated.id, name: updated.name, email: updated.email };
  }
  function isAuthenticated() { return Boolean(getCurrentAdmin()); }
  async function setupAdmin({ name, email, password }) {
    if (getAdminAccount()) throw new Error("An admin account is already set up in this browser.");
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (cleanName.length < 2) throw new Error("Enter an admin display name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Enter a valid admin email.");
    if (typeof password !== "string" || password.length < 12) throw new Error("Use at least 12 characters for the demo admin password.");
    const account = { id: window.LuminaStore.uid(), name: cleanName, email: cleanEmail, ...(await hash(password)), createdAt: new Date().toISOString() };
    try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account)); }
    catch (error) { throw new Error("Could not save the admin account in this browser."); }
    return { id: account.id, name: account.name, email: account.email };
  }
  async function loginAdmin({ email, password }) {
    const account = getAdminAccount();
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!account || account.email !== cleanEmail) throw new Error("Admin email or password is incorrect.");
    const computed = await hash(password, fromBase64(account.salt));
    if (computed.passwordHash !== account.passwordHash) throw new Error("Admin email or password is incorrect.");
    const sessionId = window.LuminaStore.uid();
    const sessions = read(SESSIONS_KEY, []);
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify([...(Array.isArray(sessions) ? sessions : []), { id: sessionId, createdAt: new Date().toISOString() }]));
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: account.id, sessionId }));
    } catch (error) {
      throw new Error("Could not create an admin session.");
    }
    return { id: account.id, name: account.name, email: account.email };
  }
  function logoutAdmin({ confirm: shouldConfirm } = {}) {
    if (shouldConfirm && !window.confirm("Log out of the admin dashboard?")) return false;
    let session;
    try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (error) { session = null; }
    const sessions = read(SESSIONS_KEY, []);
    if (session && Array.isArray(sessions)) {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.filter((item) => item.id !== session.sessionId)));
    }
    sessionStorage.removeItem(SESSION_KEY);
    return true;
  }
  function safeRedirect(candidate) {
    if (!candidate) return "admin-dashboard.html";
    try {
      const target = new URL(candidate, location.href);
      if (target.origin !== location.origin || !target.pathname.endsWith(".html") || !target.pathname.includes("/admin/")) return "admin-dashboard.html";
      return `${target.pathname}${target.search}${target.hash}`;
    } catch (error) { return "admin-dashboard.html"; }
  }
  window.LuminaAdminAuth = {
    setupAdmin,
    loginAdmin,
    logoutAdmin,
    getAdminAccount,
    getCurrentAdmin,
    updateAdminProfile,
    isAuthenticated,
    getRedirect() { return safeRedirect(new URLSearchParams(location.search).get("redirect")); }
  };
}());
