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

function validateFullName(value) {
  const msg = document.getElementById("fullNameMsg");
  const input = document.getElementById("fullName");
  msg.className = "field-msg";
  input.classList.remove("error-input", "success-input");

  if (value.length < 2) {
    showFieldMsg(msg, input, "error", "⚠ Full name must be at least 2 characters.");
    return false;
  }

  showFieldMsg(msg, input, "success", "✓ Full name looks good.");
  return true;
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
  input.classList.remove("error-input", "success-input");

  const rules = [
    { id: "rule-empty", ok: value.length > 0, msg: "Password is required." },
    { id: "rule-length", ok: value.length >= 6, msg: "At least 6 characters." },
    { id: "rule-upper", ok: /^[A-Z]/.test(value), msg: "Must start with uppercase letter." },
    { id: "rule-number", ok: /[0-9]/.test(value), msg: "Must contain at least one number." },
    { id: "rule-special", ok: /[^a-zA-Z0-9]/.test(value), msg: "Must contain at least one special character." },
    { id: "rule-spaces", ok: !/\s/.test(value), msg: "Must not contain spaces." }
  ];

  rules.forEach(function (rule) {
    const li = document.getElementById(rule.id);
    if (!li) return;
    li.className = value === "" ? "pw-rule" : (rule.ok ? "pw-rule ok" : "pw-rule fail");
  });

  const box = document.getElementById("pw-rules-box");
  if (box) box.style.display = value.length > 0 ? "block" : "none";

  if (value === "") {
    showFieldMsg(msg, input, "error", "⚠ Password is required.");
    return false;
  }

  const firstFail = rules.find(function (r) { return !r.ok; });
  if (firstFail) {
    showFieldMsg(msg, input, "error", "⚠ " + firstFail.msg);
    return false;
  }

  showFieldMsg(msg, input, "success", "✓ Password is strong.");
  return true;
}

async function handleRegister() {
  hideAlert("registerError");
  hideAlert("registerSuccess");

  const fullName = document.getElementById("fullName").value.trim();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  const okName = validateFullName(fullName);
  const okUser = validateUsername(username);
  const okPass = validatePassword(password);

  if (!okName || !okUser || !okPass) {
    return;
  }

  try {
    const res = await fetch("api/register.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: fullName, username: username, password: password })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      const message = data.debug
        ? (data.message || "Registration failed.") + " (" + data.debug + ")"
        : (data.message || "Registration failed.");
      showAlert("registerError", message);
      return;
    }

    showAlert("registerSuccess", "✓ Account created. Redirecting to dashboard...");
    setTimeout(function () {
      window.location.href = "dashboard.html";
    }, 700);
  } catch (error) {
    showAlert("registerError", "Network error. Check your PHP server.");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("fullName").addEventListener("blur", function () {
    if (this.value.trim() !== "") validateFullName(this.value.trim());
  });

  document.getElementById("username").addEventListener("blur", function () {
    if (this.value.trim() !== "") validateUsername(this.value.trim());
  });

  document.getElementById("password").addEventListener("input", function () {
    validatePassword(this.value);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      handleRegister();
    }
  });
});
