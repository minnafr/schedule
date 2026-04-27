"use strict";

let profileUser = null;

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

function togglePassword(inputId, btnId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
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

  if (value === "") {
    showFieldMsg(msg, input, "error", "⚠ Full name is required.");
    return false;
  }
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
  return value !== ""
    && value.length >= 6
    && /^[A-Z]/.test(value)
    && /[0-9]/.test(value)
    && /[^a-zA-Z0-9]/.test(value)
    && !/\s/.test(value);
}

function clearPasswordMessages() {
  ["currentPasswordMsg", "newPasswordMsg", "confirmPasswordMsg"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) {
      el.className = "field-msg";
      el.textContent = "";
    }
  });

  ["currentPassword", "newPassword", "confirmPassword"].forEach(function (id) {
    const input = document.getElementById(id);
    input.classList.remove("error-input", "success-input");
  });
}

function validateProfileForm(fullName, username, currentPassword, newPassword, confirmPassword) {
  const okName = validateFullName(fullName);
  const okUser = validateUsername(username);

  clearPasswordMessages();

  const changingPassword = currentPassword !== "" || newPassword !== "" || confirmPassword !== "";
  if (!changingPassword) {
    return okName && okUser;
  }

  const currentMsg = document.getElementById("currentPasswordMsg");
  const currentInput = document.getElementById("currentPassword");
  const newMsg = document.getElementById("newPasswordMsg");
  const newInput = document.getElementById("newPassword");
  const confirmMsg = document.getElementById("confirmPasswordMsg");
  const confirmInput = document.getElementById("confirmPassword");

  if (currentPassword === "") {
    showFieldMsg(currentMsg, currentInput, "error", "⚠ Current password is required to change your password.");
    return false;
  }
  if (newPassword === "") {
    showFieldMsg(newMsg, newInput, "error", "⚠ New password is required.");
    return false;
  }
  if (confirmPassword === "") {
    showFieldMsg(confirmMsg, confirmInput, "error", "⚠ Please confirm your new password.");
    return false;
  }
  if (newPassword !== confirmPassword) {
    showFieldMsg(confirmMsg, confirmInput, "error", "⚠ Password confirmation does not match.");
    return false;
  }
  if (!validatePassword(newPassword)) {
    showFieldMsg(newMsg, newInput, "error", "⚠ Password must start with an uppercase letter, include a number and a special character, and be at least 6 characters.");
    return false;
  }

  showFieldMsg(currentMsg, currentInput, "success", "✓ Current password provided.");
  showFieldMsg(newMsg, newInput, "success", "✓ New password looks good.");
  showFieldMsg(confirmMsg, confirmInput, "success", "✓ Password confirmation matches.");
  return okName && okUser;
}

async function checkSession() {
  const res = await fetch("api/session.php");
  const data = await res.json();
  if (!res.ok || !data.ok || !data.authenticated) {
    throw new Error("Unauthenticated");
  }
  profileUser = data.user;
}

async function loadProfile() {
  const res = await fetch("api/profile.php");
  const data = await res.json();

  if (!res.ok || !data.ok || !data.user) {
    throw new Error(data.message || "Failed to load profile.");
  }

  document.getElementById("fullName").value = data.user.fullName || "";
  document.getElementById("username").value = data.user.username || "";
  document.getElementById("summaryName").textContent = data.user.fullName || "Unknown user";
  document.getElementById("summaryUser").textContent = "@" + (data.user.username || "unknown");
}

async function saveProfile() {
  hideAlert("profileError");
  hideAlert("profileSuccess");

  const fullName = document.getElementById("fullName").value.trim();
  const username = document.getElementById("username").value.trim();
  const currentPassword = document.getElementById("currentPassword").value;
  const newPassword = document.getElementById("newPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (!validateProfileForm(fullName, username, currentPassword, newPassword, confirmPassword)) {
    return;
  }

  try {
    const res = await fetch("api/profile.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: fullName,
        username: username,
        currentPassword: currentPassword,
        newPassword: newPassword,
        confirmPassword: confirmPassword
      })
    });

    const data = await res.json();
    if (!res.ok || !data.ok) {
      showAlert("profileError", data.message || "Profile update failed.");
      return;
    }

    profileUser = data.user;
    document.getElementById("summaryName").textContent = data.user.fullName || username;
    document.getElementById("summaryUser").textContent = "@" + (data.user.username || username);

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmPassword").value = "";
    clearPasswordMessages();

    showAlert("profileSuccess", "✓ Profile updated successfully.");
  } catch (error) {
    showAlert("profileError", "Network error. Check your PHP server.");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  checkSession()
    .then(loadProfile)
    .catch(function () {
      window.location.href = "emploi.html";
    });

  ["fullName", "username"].forEach(function (id) {
    const input = document.getElementById(id);
    input.addEventListener("blur", function () {
      if (this.value.trim() !== "") {
        if (id === "fullName") validateFullName(this.value.trim());
        if (id === "username") validateUsername(this.value.trim());
      }
    });
  });
});