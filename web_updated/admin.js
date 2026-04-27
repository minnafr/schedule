"use strict";

let adminUser  = null;
let scheduleData = []; // [{day_id, day, emoji, sessions:[{id,...}]}]
let usersData    = []; // [{id, username, full_name, is_admin, created_at}]
let editSessionId   = null; // null = add mode
let editUserId      = null;
let filteredScheduleData = []; // Filtered schedule for search
let filteredUsersData = []; // Filtered users for search

// ────────────────────────────────────────────────
//  Theme
// ────────────────────────────────────────────────
function toggleTheme() {
  const html = document.documentElement;
  const btn  = document.getElementById("themeBtn");
  if (html.getAttribute("data-theme") === "dark") {
    html.setAttribute("data-theme", "light");
    btn.textContent = "🌙";
  } else {
    html.setAttribute("data-theme", "dark");
    btn.textContent = "☀️";
  }
}

// ────────────────────────────────────────────────
//  Tabs
// ────────────────────────────────────────────────
function switchTab(name, btn) {
  document.querySelectorAll(".admin-tab-pane").forEach(function(p){ p.style.display = "none"; });
  document.querySelectorAll(".admin-tab").forEach(function(b){ b.classList.remove("active"); });
  document.getElementById("tab-" + name).style.display = "block";
  btn.classList.add("active");
  if (name === "users" && usersData.length === 0) loadUsers();
}

// ────────────────────────────────────────────────
//  Auth / init
// ────────────────────────────────────────────────
async function ensureAdmin() {
  const res  = await fetch("api/session.php");
  const data = await res.json();
  if (!data.ok || !data.authenticated || !data.user.is_admin) {
    window.location.href = "dashboard.html";
    throw new Error("not admin");
  }
  adminUser = data.user;
  document.getElementById("welcomeMsg").textContent = "⚙ " + (adminUser.fullName || adminUser.username);
}

async function logout() {
  try { await fetch("api/logout.php", { method: "POST" }); } catch(e){}
  window.location.href = "emploi.html";
}

// ────────────────────────────────────────────────
//  Schedule rendering
// ────────────────────────────────────────────────
function typeClass(type) {
  return type === "Course" ? "course" : type === "TW" ? "tw" : "pw";
}

function groupLabel(groups) {
  if (!groups || groups.length === 0) return "—";
  if (groups.length === 3) return "All Groups";
  return groups.join(", ");
}

async function loadSchedule() {
  const res  = await fetch("api/admin.php?action=schedule");
  const data = await res.json();
  if (!data.ok) { alert("Failed to load schedule: " + data.message); return; }
  scheduleData = data.schedule;
  filteredScheduleData = [];
  document.getElementById("scheduleSearchInput").value = "";
  renderSchedule();
  populateDaySelect();
}

function populateDaySelect() {
  const sel = document.getElementById("ms_day");
  sel.innerHTML = "";
  scheduleData.forEach(function(d) {
    const opt = document.createElement("option");
    opt.value       = d.day_id;
    opt.textContent = d.emoji + " " + d.day;
    sel.appendChild(opt);
  });
}

function filterSchedule() {
  const searchTerm = document.getElementById("scheduleSearchInput").value.toLowerCase().trim();
  
  if (searchTerm === "") {
    filteredScheduleData = scheduleData;
  } else {
    filteredScheduleData = scheduleData.map(function(day) {
      return {
        day_id: day.day_id,
        day: day.day,
        emoji: day.emoji,
        sessions: day.sessions.filter(function(s) {
          return s.title.toLowerCase().includes(searchTerm) ||
                 s.teacher.toLowerCase().includes(searchTerm) ||
                 s.room.toLowerCase().includes(searchTerm);
        })
      };
    }).filter(function(day) {
      return day.sessions.length > 0;
    });
  }
  renderSchedule();
}

function renderSchedule() {
  const grid = document.getElementById("adminScheduleGrid");
  grid.innerHTML = "";
  const dataToRender = filteredScheduleData.length > 0 ? filteredScheduleData : scheduleData;
  dataToRender.forEach(function(day) {
    const block = document.createElement("div");
    block.className = "day-block admin-day-block";

    const sessRows = day.sessions.length === 0
      ? '<div class="no-sessions">No sessions for ' + day.day + '.</div>'
      : day.sessions.map(function(s) {
          return '<div class="session-card ' + typeClass(s.type) + ' admin-session-card">' +
            '<div class="session-card-body">' +
            '<div class="session-time">' + s.start_time + '–' + s.end_time + '</div>' +
            '<div class="session-title">' + s.title + '</div>' +
            '<div class="session-meta">' +
            '<span class="session-tag type">' + s.type + '</span>' +
            '<span class="session-tag teacher">👤 ' + s.teacher + '</span>' +
            '<span class="session-tag room">📍 ' + s.room + '</span>' +
            '<span class="session-tag groups">' + groupLabel(s.groups) + '</span>' +
            '</div></div>' +
            '<div class="admin-session-actions">' +
            '<button class="admin-edit-btn" onclick="openSessionModal(' + s.id + ', ' + day.day_id + ')">✏ Edit</button>' +
            '<button class="admin-del-btn" onclick="deleteSession(' + s.id + ')">🗑</button>' +
            '</div></div>';
        }).join("");

    block.innerHTML =
      '<div class="day-header">' +
      '<span style="font-size:20px">' + day.emoji + '</span>' +
      '<div class="day-name">' + day.day + '</div>' +
      '<div class="day-badge">2025/2026</div>' +
      '<div class="day-count">' + day.sessions.length + ' session' + (day.sessions.length !== 1 ? 's':'') + '</div>' +
      '<button class="admin-add-day-btn" onclick="openSessionModal(null,' + day.day_id + ')">+ Add</button>' +
      '</div>' +
      '<div class="sessions-grid">' + sessRows + '</div>';
    grid.appendChild(block);
  });
}

// ────────────────────────────────────────────────
//  Session modal
// ────────────────────────────────────────────────
function openSessionModal(sessionId, dayId) {
  editSessionId = sessionId;
  document.getElementById("sessionModalError").textContent = "";
  document.getElementById("sessionModalError").style.display = "none";

  if (sessionId) {
    // Edit mode: find session
    document.getElementById("sessionModalTitle").textContent = "Edit Session";
    let found = null;
    scheduleData.forEach(function(d){ d.sessions.forEach(function(s){ if(s.id === sessionId) found = {s, d}; }); });
    if (!found) return;
    const s = found.s;
    document.getElementById("ms_day").value   = found.d.day_id;
    document.getElementById("ms_type").value  = s.type;
    document.getElementById("ms_start").value = s.start_time;
    document.getElementById("ms_end").value   = s.end_time;
    document.getElementById("ms_title").value   = s.title;
    document.getElementById("ms_teacher").value = s.teacher;
    document.getElementById("ms_room").value    = s.room;
    document.getElementById("ms_g1").checked = s.groups.includes("G1");
    document.getElementById("ms_g2").checked = s.groups.includes("G2");
    document.getElementById("ms_g3").checked = s.groups.includes("G3");
  } else {
    // Add mode
    document.getElementById("sessionModalTitle").textContent = "Add Session";
    document.getElementById("ms_title").value = "";
    document.getElementById("ms_teacher").value = "";
    document.getElementById("ms_room").value = "";
    document.getElementById("ms_start").value = "08:00";
    document.getElementById("ms_end").value   = "09:30";
    document.getElementById("ms_type").value  = "Course";
    document.getElementById("ms_g1").checked  = false;
    document.getElementById("ms_g2").checked  = false;
    document.getElementById("ms_g3").checked  = false;
    if (dayId) document.getElementById("ms_day").value = dayId;
  }

  document.getElementById("sessionModal").style.display = "flex";
}

function closeSessionModal() {
  document.getElementById("sessionModal").style.display = "none";
}

async function saveSession() {
  const groups = [];
  if (document.getElementById("ms_g1").checked) groups.push("G1");
  if (document.getElementById("ms_g2").checked) groups.push("G2");
  if (document.getElementById("ms_g3").checked) groups.push("G3");

  const payload = {
    day_id:     parseInt(document.getElementById("ms_day").value),
    type:       document.getElementById("ms_type").value,
    start_time: document.getElementById("ms_start").value,
    end_time:   document.getElementById("ms_end").value,
    title:      document.getElementById("ms_title").value.trim(),
    teacher:    document.getElementById("ms_teacher").value.trim(),
    room:       document.getElementById("ms_room").value.trim(),
    groups:     groups,
  };

  const errEl = document.getElementById("sessionModalError");
  if (!payload.title || !payload.teacher || !payload.room) {
    errEl.textContent = "Please fill in all fields.";
    errEl.style.display = "block";
    return;
  }
  if (groups.length === 0) {
    errEl.textContent = "Select at least one group.";
    errEl.style.display = "block";
    return;
  }

  const action = editSessionId ? "update_session" : "add_session";
  if (editSessionId) payload.id = editSessionId;

  const btn = document.getElementById("saveSessionBtn");
  btn.disabled = true;
  btn.textContent = "Saving…";

  try {
    const res  = await fetch("api/admin.php?action=" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.ok) {
      errEl.textContent = data.message || "Error.";
      errEl.style.display = "block";
    } else {
      closeSessionModal();
      await loadSchedule();
    }
  } catch(e) {
    errEl.textContent = "Network error.";
    errEl.style.display = "block";
  } finally {
    btn.disabled = false;
    btn.textContent = "Save Session";
  }
}

async function deleteSession(id) {
  if (!confirm("Delete this session?")) return;
  try {
    const res  = await fetch("api/admin.php?action=delete_session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (!data.ok) { alert("Failed: " + data.message); return; }
    await loadSchedule();
  } catch(e) { alert("Network error."); }
}

// ────────────────────────────────────────────────
//  Users
// ────────────────────────────────────────────────
async function loadUsers() {
  const res  = await fetch("api/admin.php?action=users");
  const data = await res.json();
  if (!data.ok) { alert("Failed to load users."); return; }
  usersData = data.users;
  filteredUsersData = [];
  document.getElementById("usersSearchInput").value = "";
  renderUsers();
}

function filterUsers() {
  const searchTerm = document.getElementById("usersSearchInput").value.toLowerCase().trim();
  
  if (searchTerm === "") {
    filteredUsersData = usersData;
  } else {
    filteredUsersData = usersData.filter(function(u) {
      return u.username.toLowerCase().includes(searchTerm) ||
             u.full_name.toLowerCase().includes(searchTerm) ||
             (u.is_admin ? "admin" : "user").includes(searchTerm);
    });
  }
  renderUsers();
}

function renderUsers() {
  const grid = document.getElementById("adminUsersGrid");
  const dataToRender = filteredUsersData.length > 0 ? filteredUsersData : usersData;
  if (dataToRender.length === 0) {
    grid.innerHTML = '<div class="no-sessions">No users found.</div>';
    return;
  }
  grid.innerHTML =
    '<div class="admin-users-table-wrap"><table class="admin-table">' +
    '<thead><tr><th>#</th><th>Username</th><th>Full Name</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    dataToRender.map(function(u) {
      return '<tr>' +
        '<td>' + u.id + '</td>' +
        '<td>@' + esc(u.username) + '</td>' +
        '<td>' + esc(u.full_name) + '</td>' +
        '<td>' + (u.is_admin ? '<span class="admin-badge">Admin</span>' : '<span class="user-badge">User</span>') + '</td>' +
        '<td>' + u.created_at.split(' ')[0] + '</td>' +
        '<td class="admin-actions-cell">' +
        '<button class="admin-edit-btn" onclick="openUserModal(' + u.id + ')">✏ Edit</button>' +
        '<button class="admin-del-btn" onclick="deleteUser(' + u.id + ')">🗑</button>' +
        '</td></tr>';
    }).join("") +
    '</tbody></table></div>';
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openUserModal(userId) {
  editUserId = userId;
  const u = usersData.find(function(x){ return x.id === userId; });
  if (!u) return;
  document.getElementById("mu_fullname").value  = u.full_name;
  document.getElementById("mu_username").value  = u.username;
  document.getElementById("mu_password").value  = "";
  document.getElementById("mu_isadmin").checked = !!u.is_admin;
  document.getElementById("userModalError").textContent = "";
  document.getElementById("userModalError").style.display = "none";
  document.getElementById("userModalSuccess").textContent = "";
  document.getElementById("userModalSuccess").style.display = "none";
  document.getElementById("userModal").style.display = "flex";
}

function closeUserModal() {
  document.getElementById("userModal").style.display = "none";
}

function togglePassword(inputId, btnId) {
  const input = document.getElementById(inputId);
  const btn   = document.getElementById(btnId);
  if (input.type === "password") { input.type = "text"; btn.textContent = "🙈"; }
  else { input.type = "password"; btn.textContent = "👁"; }
}

async function saveUser() {
  const errEl = document.getElementById("userModalError");
  const okEl  = document.getElementById("userModalSuccess");
  errEl.style.display = "none";
  okEl.style.display  = "none";

  const payload = {
    id:           editUserId,
    full_name:    document.getElementById("mu_fullname").value.trim(),
    username:     document.getElementById("mu_username").value.trim(),
    new_password: document.getElementById("mu_password").value,
    is_admin:     document.getElementById("mu_isadmin").checked ? 1 : 0,
  };

  if (!payload.full_name || !payload.username) {
    errEl.textContent = "Full name and username are required.";
    errEl.style.display = "block";
    return;
  }

  try {
    const res  = await fetch("api/admin.php?action=update_user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.ok) {
      errEl.textContent = data.message || "Error.";
      errEl.style.display = "block";
    } else {
      okEl.textContent = "User updated successfully.";
      okEl.style.display = "block";
      await loadUsers();
    }
  } catch(e) {
    errEl.textContent = "Network error.";
    errEl.style.display = "block";
  }
}

async function deleteUser(id) {
  if (!confirm("Delete this user? This cannot be undone.")) return;
  try {
    const res  = await fetch("api/admin.php?action=delete_user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (!data.ok) { alert("Failed: " + data.message); return; }
    await loadUsers();
  } catch(e) { alert("Network error."); }
}

// ────────────────────────────────────────────────
//  Close modal when clicking outside
// ────────────────────────────────────────────────
function closeModalOutside(e) {
  if (e.target === e.currentTarget) {
    closeSessionModal();
    closeUserModal();
  }
}

// ────────────────────────────────────────────────
//  Boot
// ────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", function() {
  ensureAdmin()
    .then(loadSchedule)
    .catch(function(err){ if(err.message !== "not admin") alert("Error: " + err.message); });
});
