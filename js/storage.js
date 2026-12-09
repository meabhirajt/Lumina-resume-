(function () {
  "use strict";

  const prefix = "lumina.";
  const usersKey = "lumina_users";
  const globalStorageKeys = {
    users: "lumina_users",
    current_user: "lumina_current_user",
    remember_user: "lumina_remember_user",
    user_sessions: "lumina_user_sessions",
    courses: "lumina_courses",
    activity_logs: "lumina_activity_logs",
    admin_settings: "lumina_admin_settings"
  };
  const globalKeys = new Set(["users", "current_user", "remember_user", "user_sessions"]);

  function parse(raw, fallback, key) {
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      console.warn(`Could not read saved Lumina data for "${key}".`, error);
      return fallback;
    }
  }

  function getCurrentId() {
    if (!window.LuminaAuth) return null;
    const user = window.LuminaAuth.getCurrentUser();
    return user ? user.id : null;
  }

  function get(key, fallback) {
    if (globalKeys.has(key)) return parse(localStorage.getItem(globalStorageKeys[key]), fallback, key);
    const userId = getCurrentId();
    if (!userId) {
      if (key === "contactMessages") return parse(localStorage.getItem(`${prefix}${key}`), fallback, key);
      return fallback;
    }
    return getUserData(key, fallback, userId);
  }

  function set(key, value) {
    if (globalKeys.has(key)) return saveGlobal(key, value);
    const userId = getCurrentId();
    if (!userId && key !== "contactMessages") return false;
    if (!userId) return saveGlobal(key, value);
    return saveUserData(key, value, userId);
  }

  function saveGlobal(key, value) {
    try {
      localStorage.setItem(globalStorageKeys[key] || `${prefix}${key}`, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save Lumina data for "${key}".`, error);
      return false;
    }
  }

  function userDataKey(userId, key) {
    return `lumina_user_data:${userId}:${key}`;
  }

  function getUserData(key, fallback, userId) {
    const id = userId || getCurrentId();
    if (!id) return fallback;
    return parse(localStorage.getItem(userDataKey(id, key)), fallback, key);
  }

  function saveUserData(key, value, userId) {
    const id = userId || getCurrentId();
    if (!id) return false;
    try {
      localStorage.setItem(userDataKey(id, key), JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save Lumina data for "${key}".`, error);
      return false;
    }
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function addActivity(label, kind) {
    if (!getCurrentId()) return false;
    const user = window.LuminaAuth.getCurrentUser();
    return addActivityForUser(user.id, label, kind);
  }

  function activityType(label, kind) {
    const message = String(label).toLowerCase();
    if (kind === "account" && message.includes("created an account")) return "user_registration";
    if (kind === "account" && message.includes("signed in")) return "user_login";
    if (kind === "account" && message.includes("signed out")) return "user_logout";
    if (kind === "account" && message.includes("profile")) return "profile_update";
    if (kind === "resume" && message.includes("deleted")) return "resume_deletion";
    if (kind === "resume" && message.includes("updated")) return "resume_update";
    if (kind === "resume") return "resume_creation";
    if (kind === "ats") return "ats_analysis";
    if (kind === "course" && message.includes("unenrolled")) return "course_unenrollment";
    if (kind === "course") return "course_enrollment";
    return kind || "update";
  }

  function addActivityForUser(userId, label, kind) {
    if (!userId) return false;
    const id = uid();
    const at = new Date().toISOString();
    const type = activityType(label, kind);
    const activities = getUserData("activities", [], userId);
    activities.unshift({ id, label, kind: kind || "update", at });
    const userSaved = saveUserData("activities", activities.slice(0, 20), userId);
    const logs = parse(localStorage.getItem(globalStorageKeys.activity_logs), [], "activity_logs");
    const logSaved = saveGlobal("activity_logs", [
      { id, userId, type, description: String(label), at },
      ...(Array.isArray(logs) ? logs : [])
    ].slice(0, 2000));
    return userSaved && logSaved;
  }

  function getAllUserData(userId) {
    if (!userId) return {};
    const prefixForUser = userDataKey(userId, "");
    const result = {};
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(prefixForUser)) continue;
      const name = key.slice(prefixForUser.length);
      result[name] = parse(localStorage.getItem(key), null, name);
    }
    return result;
  }

  function removeAllUserData(userId) {
    if (!userId) return;
    const prefixForUser = userDataKey(userId, "");
    const keys = [];
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (key && key.startsWith(prefixForUser)) keys.push(key);
    }
    keys.forEach((key) => localStorage.removeItem(key));
  }

  function sessionUser() {
    return window.LuminaAuth ? window.LuminaAuth.getCurrentUser() : null;
  }

  window.LuminaStore = {
    get,
    set,
    uid,
    addActivity,
    addActivityForUser,
    sessionUser,
    getUserData,
    saveUserData,
    getAllUserData,
    removeAllUserData,
    getUsers() {
      const users = parse(localStorage.getItem(usersKey), [], "users");
      return Array.isArray(users) ? users : [];
    },
    saveUsers(users) {
      try {
        localStorage.setItem(usersKey, JSON.stringify(users));
        return true;
      } catch (error) {
        console.error("Could not save Lumina accounts.", error);
        return false;
      }
    },
    getGlobal(key, fallback) { return parse(localStorage.getItem(globalStorageKeys[key] || `${prefix}${key}`), fallback, key); },
    setGlobal: saveGlobal,
    key(name) { return `${prefix}${name}`; },
    userDataKey
  };
}());
