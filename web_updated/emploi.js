"use strict";

function toggleTheme() {
  const html = document.documentElement;
  const btn = document.getElementById("themeBtn");
  if (html.getAttribute("data-theme") === "dark") {
    html.setAttribute("data-theme", "light");
    btn.textContent = "🌙";
  } else {
    html.setAttribute("data-theme", "dark");
    btn.textContent = "☀️";
  }
}

function togglePassword() {
  const input = document.getElementById("password");
  const btn = document.getElementById("eyeBtn");
  if (input.type === "password") {
    input.type = "text";
    btn.textContent = "🙈";
  } else {
    input.type = "password";
    btn.textContent = "👁";
  }
}

function showFieldMsg(msgEl, inputEl, type, text) {
  msgEl.textContent = text;
  msgEl.className = "field-msg " + type;
  inputEl.classList.remove("error-input", "success-input");
  inputEl.classList.add(type === "error" ? "error-input" : "success-input");
}

function showAlert(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.style.display = "block";
}

function hideAlert(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "none";
}

function validateUsername(value) {
  const msg = document.getElementById("usernameMsg");
  const input = document.getElementById("username");

  msg.className = "field-msg";
  input.classList.remove("error-input", "success-input");

  if (value === "") {
    showFieldMsg(msg, input, "error", "⚠ Username is required.");
    return false;
  }
  if (value.length < 2) {
    showFieldMsg(msg, input, "error", "⚠ Username must be at least 2 characters.");
    return false;
  }
  if (/\s/.test(value)) {
    showFieldMsg(msg, input, "error", "⚠ Username must not contain spaces.");
    return false;
  }
  if (!/^[a-zA-Z0-9_]+$/.test(value)) {
    showFieldMsg(msg, input, "error", "⚠ Only letters, numbers and underscores allowed.");
    return false;
  }

  showFieldMsg(msg, input, "success", "✓ Username looks good.");
  return true;
}

function validatePassword(value) {
  const msg = document.getElementById("passwordMsg");
  const input = document.getElementById("password");

  msg.className = "field-msg";
  input.classList.remove("error-input", "success-input");

  if (value === "") {
    showFieldMsg(msg, input, "error", "⚠ Password is required.");
    return false;
  }

  showFieldMsg(msg, input, "success", "✓ Password entered.");
  return true;
}

async function checkExistingSession() {
  try {
    const res = await fetch("api/session.php");
    const data = await res.json();
    if (res.ok && data.ok && data.authenticated) {
      window.location.href = "dashboard.html";
    }
  } catch (error) {
    // If API is down, user can still try manual login.
  }
}

async function handleLogin() {
  hideAlert("loginError");
  hideAlert("loginSuccess");

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  const userOk = validateUsername(username);
  const passOk = validatePassword(password);
  if (!userOk || !passOk) {
    return;
  }

  try {
    const res = await fetch("api/login.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: username, password: password })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      showAlert("loginError", data.message || "Login failed.");
      return;
    }

    showAlert("loginSuccess", "✓ Login successful. Redirecting...");
    setTimeout(function () {
      window.location.href = "dashboard.html";
    }, 700);
  } catch (error) {
    showAlert("loginError", "Network error. Check your PHP server.");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  checkExistingSession();

  document.getElementById("username").addEventListener("blur", function () {
    if (this.value.trim() !== "") validateUsername(this.value.trim());
  });

  document.getElementById("password").addEventListener("blur", function () {
    if (this.value !== "") validatePassword(this.value);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      handleLogin();
    }
  });
});
