"use strict";

let activeGroup = "all";
let currentUser = null;
let schedule = [];
let filteredScheduleData = []; // filtered by module search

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

function typeClass(type) {
  if (type === "Course") return "course";
  if (type === "TW") return "tw";
  if (type === "PW") return "pw";
  return "course";
}

function groupLabel(groups) {
  if (groups.length === 3) return "All Groups";
  return groups.join(", ");
}

function renderStats(data) {
  let courses = 0, tws = 0, pws = 0;
  const subjects = new Set();
  data.forEach(function (d) {
    d.sessions.forEach(function (s) {
      subjects.add(s.title);
      if (s.type === "Course") courses += 1;
      else if (s.type === "TW") tws += 1;
      else pws += 1;
    });
  });
  document.getElementById("statsRow").innerHTML =
    '<div class="stat-card"><div class="stat-label">Subjects</div><div class="stat-value">' + subjects.size + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Lectures</div><div class="stat-value accent">' + courses + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Tutorials</div><div class="stat-value accent2">' + tws + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Practicals</div><div class="stat-value accent3">' + pws + '</div></div>';
}

function filterModules() {
  const searchTerm = document.getElementById("moduleSearchInput").value.toLowerCase().trim();
  
  if (searchTerm === "") {
    filteredScheduleData = [];
  } else {
    filteredScheduleData = schedule.map(function(day) {
      return {
        day: day.day,
        emoji: day.emoji,
        sessions: day.sessions.filter(function(s) {
          return s.title.toLowerCase().includes(searchTerm) ||
                 s.teacher.toLowerCase().includes(searchTerm);
        })
      };
    }).filter(function(day) {
      return day.sessions.length > 0;
    });
  }
  renderSchedule();
}

function renderSchedule() {
  const grid = document.getElementById("daysGrid");
  grid.innerHTML = "";
  const dataToRender = filteredScheduleData.length > 0 ? filteredScheduleData : schedule;
  const filtered = dataToRender.map(function (day) {
    return {
      day: day.day,
      emoji: day.emoji,
      sessions: activeGroup === "all" ? day.sessions : day.sessions.filter(function (s) {
        return s.groups.includes(activeGroup);
      })
    };
  });
  renderStats(filtered);
  filtered.forEach(function (day, i) {
    const block = document.createElement("div");
    block.className = "day-block";
    block.style.animationDelay = String(i * 0.07) + "s";
    const sessHtml = day.sessions.length === 0
      ? '<div class="no-sessions">No sessions scheduled for this group on ' + day.day + '.</div>'
      : day.sessions.map(function (s) {
        return '<div class="session-card ' + typeClass(s.type) + '">' +
          '<div class="session-time">' + s.time + '</div>' +
          '<div class="session-title">' + s.title + '</div>' +
          '<div class="session-meta">' +
          '<span class="session-tag type">' + s.type + '</span>' +
          '<span class="session-tag teacher">👤 ' + s.teacher + '</span>' +
          '<span class="session-tag room">📍 ' + s.room + '</span>' +
          '<span class="session-tag groups">' + groupLabel(s.groups) + '</span>' +
          '</div></div>';
      }).join("");
    block.innerHTML =
      '<div class="day-header">' +
      '<span style="font-size:20px">' + day.emoji + '</span>' +
      '<div class="day-name">' + day.day + '</div>' +
      '<div class="day-badge">2025/2026</div>' +
      '<div class="day-count">' + day.sessions.length + ' session' + (day.sessions.length !== 1 ? 's' : '') + '</div>' +
      '</div>' +
      '<div class="sessions-grid">' + sessHtml + '</div>';
    grid.appendChild(block);
  });
}

function filterGroup(btn, group) {
  activeGroup = group;
  filteredScheduleData = [];
  document.getElementById("moduleSearchInput").value = "";
  document.querySelectorAll(".group-tab").forEach(function (b) { b.classList.remove("active"); });
  btn.classList.add("active");
  renderSchedule();
}

async function ensureSession() {
  const res = await fetch("api/session.php", { method: "GET" });
  const data = await res.json();
  if (!res.ok || !data.ok || !data.authenticated) throw new Error("Unauthenticated");
  currentUser = data.user;
  document.getElementById("welcomeMsg").textContent = "👋 " + (currentUser.fullName || currentUser.username);
  if (currentUser.is_admin) {
    document.getElementById("adminBtn").style.display = "inline-flex";
  }
}

async function loadSchedule() {
  const res = await fetch("api/schedule.php", { method: "GET" });
  const data = await res.json();
  if (!res.ok || !data.ok || !Array.isArray(data.schedule)) throw new Error("Failed to load schedule.");
  schedule = data.schedule;
  filteredScheduleData = [];
  document.getElementById("moduleSearchInput").value = "";
}

async function logout() {
  try { await fetch("api/logout.php", { method: "POST" }); } catch (e) {}
  window.location.href = "emploi.html";
}

document.addEventListener("DOMContentLoaded", function () {
  ensureSession()
    .then(loadSchedule)
    .then(renderSchedule)
    .catch(function () { window.location.href = "emploi.html"; });
});
