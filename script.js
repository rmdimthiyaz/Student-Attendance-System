
// =============================================
// ATTENDPRO - STUDENT ATTENDANCE MANAGEMENT SYSTEM
// HTML + CSS + Vanilla JavaScript
// Storage: localStorage (No database required)
// =============================================

const $ = (id) => document.getElementById(id);

const today = new Date().toLocaleDateString("en-CA");

let students = JSON.parse(localStorage.getItem("ap_students")) || [
  { id: 1, name: "Arun Kumar", roll: "ST001", className: "Class 10", section: "A", email: "arun@gmail.com" },
  { id: 2, name: "Priya", roll: "ST002", className: "Class 10", section: "A", email: "priya@gmail.com" },
  { id: 3, name: "Rahul", roll: "ST003", className: "Class 9", section: "B", email: "rahul@gmail.com" },
  { id: 4, name: "Divya", roll: "ST004", className: "Class 8", section: "A", email: "divya@gmail.com" },
  { id: 5, name: "Karthik", roll: "ST005", className: "Class 10", section: "B", email: "karthik@gmail.com" }
];

let classes = JSON.parse(localStorage.getItem("ap_classes")) || [
  "Class 1", "Class 2", "Class 3", "Class 4", "Class 5",
  "Class 6", "Class 7", "Class 8", "Class 9", "Class 10"
];

let attendance = JSON.parse(localStorage.getItem("ap_attendance")) || [];
let leaves = JSON.parse(localStorage.getItem("ap_leaves")) || [];
let currentPage = "dashboard";
let chartInstances = {};

let currentUser = JSON.parse(localStorage.getItem("ap_user")) || {
  name: "Admin",
  role: "Admin"
};

// =============================================
// INITIALIZATION
// =============================================

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  const dateElement = $("todayDate");

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  // Navigation event delegation
  document.addEventListener("click", function (event) {
    const navButton = event.target.closest(".nav-item[data-page]");

    if (navButton) {
      event.preventDefault();
      const page = navButton.getAttribute("data-page");

      if (page) showPage(page);
    }
  });

  // Mobile sidebar
  if ($("menuToggle")) {
    $("menuToggle").addEventListener("click", function () {
      $("sidebar")?.classList.toggle("open");
    });
  }

  // Dark mode
  if ($("darkToggle")) {
    $("darkToggle").addEventListener("click", toggleDarkMode);
  }

  // Logout demo
  if ($("logoutBtn")) {
    $("logoutBtn").addEventListener("click", function () {
      alert("Logout demo completed.");
    });
  }

  // Close modal when clicking outside
  if ($("modal")) {
    $("modal").addEventListener("click", function (event) {
      if (event.target.id === "modal") closeModal();
    });
  }

  // Restore theme
  if (localStorage.getItem("ap_dark") === "true") {
    document.body.classList.add("dark");
  }

  // Start dashboard
  showPage("dashboard");
}

// =============================================
// SAVE DATA
// =============================================

function saveData() {
  localStorage.setItem("ap_students", JSON.stringify(students));
  localStorage.setItem("ap_classes", JSON.stringify(classes));
  localStorage.setItem("ap_attendance", JSON.stringify(attendance));
  localStorage.setItem("ap_leaves", JSON.stringify(leaves));
}

// =============================================
// NAVIGATION
// =============================================

function showPage(page) {
  currentPage = page;

  document.querySelectorAll(".nav-item[data-page]").forEach(function (button) {
    button.classList.remove("active");

    if (button.dataset.page === page) {
      button.classList.add("active");
    }
  });

  const titles = {
    dashboard: "Dashboard",
    students: "Student Management",
    classes: "Class Management",
    attendance: "Daily Attendance",
    reports: "Attendance Reports",
    history: "Student Attendance History",
    leaves: "Leave Management",
    analytics: "Analytics & Insights"
  };

  if ($("pageTitle")) {
    $("pageTitle").textContent = titles[page] || "Dashboard";
  }

  if ($("sidebar")) {
    $("sidebar").classList.remove("open");
  }

  const pages = {
    dashboard: renderDashboard,
    students: renderStudents,
    classes: renderClasses,
    attendance: renderAttendance,
    reports: renderReports,
    history: renderHistory,
    leaves: renderLeaves,
    analytics: renderAnalytics
  };

  if (pages[page]) {
    pages[page]();
  } else {
    renderDashboard();
  }
}

// =============================================
// UTILITIES
// =============================================

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[char];
  });
}

function getRecord(studentId, date) {
  return attendance.find(function (record) {
    return record.studentId === Number(studentId) && record.date === date;
  });
}

function getStatus(studentId, date) {
  const record = getRecord(studentId, date);
  return record ? record.status : "";
}

function attendanceForDate(date) {
  return attendance.filter(function (record) {
    return record.date === date;
  });
}

function badge(status) {
  return `<span class="status ${esc(String(status).toLowerCase())}">${esc(status)}</span>`;
}

function tableEmpty(message, columns) {
  return `<tr><td colspan="${columns}" class="empty">${esc(message)}</td></tr>`;
}

function pageHeading(title, buttonText, buttonAction) {
  return `
    <div class="page-heading">
      <h3>${title}</h3>
      ${buttonText ? `
        <button class="btn btn-primary" onclick="${buttonAction}">
          <i class="fa-solid fa-plus"></i> ${buttonText}
        </button>` : ""}
    </div>`;
}

function statCard(title, value, icon, subtitle) {
  return `
    <div class="stat-card">
      <div class="stat-top">
        <p>${title}</p>
        <div class="stat-icon">
          <i class="fa-solid ${icon}"></i>
        </div>
      </div>
      <h2>${value}</h2>
      <p>${subtitle}</p>
    </div>`;
}

function destroyCharts() {
  Object.keys(chartInstances).forEach(function (key) {
    if (chartInstances[key]) {
      chartInstances[key].destroy();
    }
  });
  chartInstances = {};
}

function safeChart(canvasId, key, config) {
  const canvas = $(canvasId);

  // Chart library or canvas missing? Skip safely.
  if (!canvas || typeof Chart === "undefined") return;

  if (chartInstances[key]) {
    chartInstances[key].destroy();
  }

  chartInstances[key] = new Chart(canvas, config);
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type: type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
}

// =============================================
// MODAL
// =============================================

function openModal(content) {
  if (!$("modal") || !$("modalBody")) return;

  $("modalBody").innerHTML = content;
  $("modal").classList.add("show");
}

function closeModal() {
  if ($("modal")) $("modal").classList.remove("show");
}

// =============================================
// DASHBOARD
// =============================================

function renderDashboard() {
  destroyCharts();

  const records = attendanceForDate(today);
  const present = records.filter(a => a.status === "Present").length;
  const absent = records.filter(a => a.status === "Absent").length;
  const late = records.filter(a => a.status === "Late").length;

  const valid = records.filter(a =>
    ["Present", "Absent", "Late"].includes(a.status)
  );

  const rate = valid.length
    ? Math.round((present + late) / valid.length * 100)
    : 0;

  $("pageContent").innerHTML = `
    <div class="page-heading">
      <h3>Attendance Overview</h3>
      <button class="btn btn-primary" onclick="showPage('attendance')">
        <i class="fa-solid fa-plus"></i> Mark Attendance
      </button>
    </div>

    <div class="stats-grid">
      ${statCard("Total Students", students.length, "fa-users", "Registered students")}
      ${statCard("Present Today", present, "fa-user-check", "Present students")}
      ${statCard("Absent Today", absent, "fa-user-xmark", "Absent students")}
      ${statCard("Attendance Rate", rate + "%", "fa-chart-pie", "Present + Late")}
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <h3>Weekly Attendance Overview</h3>
        <div class="chart-box"><canvas id="weeklyChart"></canvas></div>
      </div>

      <div class="card">
        <h3>Today's Attendance</h3>
        <div class="chart-box"><canvas id="todayChart"></canvas></div>
      </div>
    </div>

    <div class="card">
      <h3>Today's Attendance Records</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Student</th><th>Roll No</th><th>Date</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${records.slice().reverse().map(function (record) {
              const student = students.find(s => s.id === record.studentId);
              if (!student) return "";

              return `
                <tr>
                  <td>${esc(student.name)}</td>
                  <td>${esc(student.roll)}</td>
                  <td>${esc(record.date)}</td>
                  <td>${badge(record.status)}</td>
                </tr>`;
            }).join("") || tableEmpty("No attendance records today", 4)}
          </tbody>
        </table>
      </div>
    </div>`;

  createWeeklyChart("weeklyChart", "weekly");
  createStatusChart("todayChart", "today", records);
}

function createWeeklyChart(canvasId, key) {
  const labels = [];
  const data = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);

    const dateKey = date.toLocaleDateString("en-CA");
    const records = attendanceForDate(dateKey);

    const valid = records.filter(a =>
      ["Present", "Absent", "Late"].includes(a.status)
    );

    const percentage = valid.length
      ? Math.round(
          valid.filter(a => ["Present", "Late"].includes(a.status)).length /
            valid.length * 100
        )
      : 0;

    labels.push(date.toLocaleDateString("en-IN", { weekday: "short" }));
    data.push(percentage);
  }

  safeChart(canvasId, key, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Attendance %",
        data: data,
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.12)",
        fill: true,
        tension: 0.35
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 100 }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function createStatusChart(canvasId, key, records) {
  const statuses = ["Present", "Absent", "Late", "Leave", "Holiday"];

  const counts = statuses.map(function (status) {
    return records.filter(a => a.status === status).length;
  });

  safeChart(canvasId, key, {
    type: "doughnut",
    data: {
      labels: statuses,
      datasets: [{
        data: counts,
        backgroundColor: [
          "#10b981", "#ef4444", "#f59e0b",
          "#3b82f6", "#8b5cf6"
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

// =============================================
// STUDENT MANAGEMENT
// =============================================

function renderStudents() {
  destroyCharts();

  $("pageContent").innerHTML = `
    ${pageHeading("Students", "Add Student", "openStudentModal()")}

    <div class="toolbar">
      <input class="input" id="studentSearch"
        placeholder="Search name or roll number..."
        oninput="filterStudents()">

      <select id="studentClassFilter" onchange="filterStudents()">
        <option value="">All Classes</option>
        ${classes.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
      </select>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Roll No</th><th>Name</th><th>Class</th>
            <th>Section</th><th>Email</th><th>Actions</th>
          </tr>
        </thead>
        <tbody id="studentTable"></tbody>
      </table>
    </div>`;

  filterStudents();
}

function filterStudents() {
  const search = ($("studentSearch")?.value || "").toLowerCase();
  const classFilter = $("studentClassFilter")?.value || "";

  const list = students.filter(function (student) {
    const matchesSearch =
      student.name.toLowerCase().includes(search) ||
      student.roll.toLowerCase().includes(search);

    const matchesClass = !classFilter || student.className === classFilter;

    return matchesSearch && matchesClass;
  });

  if (!$("studentTable")) return;

  $("studentTable").innerHTML = list.map(function (student) {
    return `
      <tr>
        <td>${esc(student.roll)}</td>
        <td><b>${esc(student.name)}</b></td>
        <td>${esc(student.className)}</td>
        <td>${esc(student.section)}</td>
        <td>${esc(student.email)}</td>
        <td class="actions">
          <button class="icon-action edit" title="Edit"
            onclick="openStudentModal(${student.id})">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="icon-action delete" title="Delete"
            onclick="deleteStudent(${student.id})">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>`;
  }).join("") || tableEmpty("No students found", 6);
}

function openStudentModal(id) {
  const student = students.find(s => s.id === id);

  const classOptions = classes.map(function (className) {
    return `<option value="${esc(className)}"
      ${student && student.className === className ? "selected" : ""}>
      ${esc(className)}</option>`;
  }).join("");

  openModal(`
    <div class="modal-header">
      <h3>${student ? "Edit Student" : "Add Student"}</h3>
      <button type="button" class="close-modal" onclick="closeModal()">✕</button>
    </div>

    <form onsubmit="saveStudent(event, ${id ?? "null"})">
      <div class="form-grid">
        <div class="form-group">
          <label>Student Name</label>
          <input class="input" name="name" required value="${esc(student?.name || "")}">
        </div>

        <div class="form-group">
          <label>Roll Number</label>
          <input class="input" name="roll" required value="${esc(student?.roll || "")}">
        </div>

        <div class="form-group">
          <label>Class</label>
          <select name="className" required>${classOptions}</select>
        </div>

        <div class="form-group">
          <label>Section</label>
          <select name="section" required>
            ${["A", "B", "C"].map(section => `
              <option value="${section}" ${student?.section === section ? "selected" : ""}>
                ${section}
              </option>`).join("")}
          </select>
        </div>

        <div class="form-group">
          <label>Email</label>
          <input class="input" type="email" name="email" value="${esc(student?.email || "")}">
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Student</button>
      </div>
    </form>`);
}

function saveStudent(event, id) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const data = Object.fromEntries(formData.entries());

  const duplicate = students.some(function (student) {
    return student.roll.toLowerCase() === data.roll.toLowerCase() &&
      student.id !== id;
  });

  if (duplicate) {
    alert("This roll number already exists!");
    return;
  }

  if (id !== null) {
    students = students.map(function (student) {
      return student.id === id ? { ...student, ...data } : student;
    });
  } else {
    students.push({ id: Date.now(), ...data });
  }

  saveData();
  closeModal();
  renderStudents();
}

function deleteStudent(id) {
  if (!confirm("Are you sure you want to delete this student?")) return;

  students = students.filter(s => s.id !== id);
  attendance = attendance.filter(a => a.studentId !== id);
  leaves = leaves.filter(l => l.studentId !== id);

  saveData();
  renderStudents();
}

// =============================================
// CLASS MANAGEMENT
// =============================================

function renderClasses() {
  destroyCharts();

  $("pageContent").innerHTML = `
    ${pageHeading("Class Management", "Add Class", "openClassModal()")}

    <div class="stats-grid">
      ${classes.map(function (className) {
        const count = students.filter(s => s.className === className).length;

        return `
          <div class="stat-card">
            <div class="stat-icon"><i class="fa-solid fa-school"></i></div>
            <h2>${esc(className)}</h2>
            <p>${count} Students</p>
            <div class="actions" style="margin-top:15px">
              <button class="btn btn-light btn-small"
                onclick="viewClass('${esc(className)}')">View Students</button>
              <button class="icon-action delete"
                onclick="deleteClass('${esc(className)}')">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>`;
      }).join("")}
    </div>

    <div class="card">
      <h3>All Classes</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Class</th><th>Students</th><th>Sections</th></tr></thead>
          <tbody>
            ${classes.map(function (className) {
              return `<tr>
                <td>${esc(className)}</td>
                <td>${students.filter(s => s.className === className).length}</td>
                <td>A, B, C</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
}

function openClassModal() {
  openModal(`
    <div class="modal-header">
      <h3>Add Class</h3>
      <button type="button" class="close-modal" onclick="closeModal()">✕</button>
    </div>

    <form onsubmit="saveClass(event)">
      <div class="form-group">
        <label>Class Name</label>
        <input class="input" name="name" placeholder="e.g. Class 11" required>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Add Class</button>
      </div>
    </form>`);
}

function saveClass(event) {
  event.preventDefault();

  const name = new FormData(event.target).get("name").trim();

  if (classes.some(c => c.toLowerCase() === name.toLowerCase())) {
    alert("Class already exists!");
    return;
  }

  classes.push(name);
  saveData();
  closeModal();
  renderClasses();
}

function deleteClass(name) {
  if (students.some(s => s.className === name)) {
    alert("Students are assigned to this class. Remove or move them first.");
    return;
  }

  if (!confirm("Delete " + name + "?")) return;

  classes = classes.filter(c => c !== name);
  saveData();
  renderClasses();
}

function viewClass(name) {
  const list = students.filter(s => s.className === name);

  openModal(`
    <div class="modal-header">
      <h3>${esc(name)} Students</h3>
      <button type="button" class="close-modal" onclick="closeModal()">✕</button>
    </div>
    ${list.map(s => `
      <p style="padding:10px;border-bottom:1px solid #eee">
        ${esc(s.roll)} — ${esc(s.name)} (${esc(s.section)})
      </p>`).join("") || "<p>No students in this class.</p>"}`);
}

// =============================================
// DAILY ATTENDANCE
// =============================================

function renderAttendance() {
  destroyCharts();

  $("pageContent").innerHTML = `
    ${pageHeading("Daily Attendance")}

    <div class="card">
      <div class="toolbar">
        <input type="date" class="input" id="attendanceDate" value="${today}">
        <select id="attendanceClass">
          <option value="">All Classes</option>
          ${classes.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
        </select>
        <button class="btn btn-light" onclick="loadAttendance()">Load Students</button>
        <button class="btn btn-primary" onclick="markAllPresent()">Bulk Present</button>
      </div>

      <p class="info-text">Mark the attendance status for each student.</p>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Roll No</th><th>Student</th><th>Class</th><th>Status</th></tr></thead>
          <tbody id="attendanceTable"></tbody>
        </table>
      </div>

      <button class="btn btn-primary" style="margin-top:18px" onclick="saveAttendance()">
        <i class="fa-solid fa-save"></i> Save Attendance
      </button>
    </div>`;

  $("attendanceDate").addEventListener("change", loadAttendance);
  $("attendanceClass").addEventListener("change", loadAttendance);

  loadAttendance();
}

function loadAttendance() {
  const date = $("attendanceDate")?.value;
  const classFilter = $("attendanceClass")?.value || "";

  if (!date || !$("attendanceTable")) return;

  const list = students.filter(s => !classFilter || s.className === classFilter);

  $("attendanceTable").innerHTML = list.map(function (student) {
    const status = getStatus(student.id, date) || "Present";

    return `
      <tr data-student="${student.id}">
        <td>${esc(student.roll)}</td>
        <td><b>${esc(student.name)}</b></td>
        <td>${esc(student.className)} - ${esc(student.section)}</td>
        <td>
          <select class="status-select" data-id="${student.id}">
            ${["Present", "Absent", "Late", "Leave", "Holiday"].map(function (s) {
              return `<option value="${s}" ${status === s ? "selected" : ""}>${s}</option>`;
            }).join("")}
          </select>
        </td>
      </tr>`;
  }).join("") || tableEmpty("No students found", 4);
}

function markAllPresent() {
  document.querySelectorAll(".status-select").forEach(function (select) {
    select.value = "Present";
  });
}

function saveAttendance() {
  const date = $("attendanceDate")?.value;

  if (!date) {
    alert("Please select a date.");
    return;
  }

  const selects = document.querySelectorAll(".status-select");

  if (!selects.length) {
    alert("No students to mark.");
    return;
  }

  selects.forEach(function (select) {
    const studentId = Number(select.dataset.id);
    const status = select.value;

    const existing = attendance.find(a =>
      a.studentId === studentId && a.date === date
    );

    if (existing) {
      existing.status = status;
    } else {
      attendance.push({ studentId, date, status });
    }
  });

  saveData();
  alert("Attendance saved successfully!");
  loadAttendance();
}

// =============================================
// ATTENDANCE REPORTS
// =============================================

function renderReports() {
  destroyCharts();

  $("pageContent").innerHTML = `
    ${pageHeading("Attendance Reports")}

    <div class="card">
      <div class="filter-row">
        <input type="date" class="input" id="reportDate" value="${today}">
        <select id="reportClass">
          <option value="">All Classes</option>
          ${classes.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
        </select>
        <button class="btn btn-primary" onclick="generateReport()">Generate</button>
        <button class="btn btn-light" onclick="exportCSV()">Export CSV</button>
      </div>

      <div id="reportSummary"></div>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Roll No</th><th>Name</th><th>Class</th><th>Date</th><th>Status</th></tr></thead>
          <tbody id="reportTable"></tbody>
        </table>
      </div>
    </div>`;

  $("reportDate").addEventListener("change", generateReport);
  $("reportClass").addEventListener("change", generateReport);

  generateReport();
}

function generateReport() {
  if (!$("reportTable")) return;

  const date = $("reportDate").value;
  const classFilter = $("reportClass").value;

  const list = attendance.filter(function (record) {
    const student = students.find(s => s.id === record.studentId);
    return record.date === date && student &&
      (!classFilter || student.className === classFilter);
  });

  const present = list.filter(a => a.status === "Present").length;
  const absent = list.filter(a => a.status === "Absent").length;
  const late = list.filter(a => a.status === "Late").length;

  $("reportSummary").innerHTML = `
    <div class="stats-grid" style="margin-top:18px">
      ${statCard("Total Marked", list.length, "fa-users", "Selected date")}
      ${statCard("Present", present, "fa-check", "Present")}
      ${statCard("Absent", absent, "fa-xmark", "Absent")}
      ${statCard("Late", late, "fa-clock", "Late")}
    </div>`;

  $("reportTable").innerHTML = list.map(function (record) {
    const student = students.find(s => s.id === record.studentId);
    if (!student) return "";

    return `
      <tr>
        <td>${esc(student.roll)}</td>
        <td>${esc(student.name)}</td>
        <td>${esc(student.className)}</td>
        <td>${esc(record.date)}</td>
        <td>${badge(record.status)}</td>
      </tr>`;
  }).join("") || tableEmpty("No records for selected date", 5);
}

function exportCSV() {
  if (!$("reportDate")) {
    alert("Open the reports page first.");
    return;
  }

  const date = $("reportDate").value;
  const classFilter = $("reportClass").value;

  const list = attendance.filter(function (record) {
    const student = students.find(s => s.id === record.studentId);
    return record.date === date && student &&
      (!classFilter || student.className === classFilter);
  });

  let csv = "Roll Number,Student Name,Class,Section,Date,Status\n";

  list.forEach(function (record) {
    const student = students.find(s => s.id === record.studentId);
    if (!student) return;

    csv += [
      student.roll,
      student.name,
      student.className,
      student.section,
      record.date,
      record.status
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(",") + "\n";
  });

  downloadFile(csv, "attendance-report.csv", "text/csv;charset=utf-8");
}

// =============================================
// STUDENT ATTENDANCE HISTORY
// =============================================

function renderHistory() {
  destroyCharts();

  $("pageContent").innerHTML = `
    ${pageHeading("Student Attendance History")}

    <div class="card">
      <div class="toolbar">
        <select class="input" id="historyStudent" onchange="showStudentHistory()">
          <option value="">Select Student</option>
          ${students.map(s => `<option value="${s.id}">${esc(s.roll)} - ${esc(s.name)}</option>`).join("")}
        </select>
      </div>
      <div id="historyResults"></div>
    </div>`;
}

function showStudentHistory() {
  const id = Number($("historyStudent")?.value);
  const student = students.find(s => s.id === id);

  if (!student) {
    $("historyResults").innerHTML = "";
    return;
  }

  const records = attendance.filter(a => a.studentId === id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const total = records.length;
  const present = records.filter(a => ["Present", "Late"].includes(a.status)).length;
  const absent = records.filter(a => a.status === "Absent").length;
  const percentage = total ? Math.round(present / total * 100) : 0;

  $("historyResults").innerHTML = `
    <div class="stats-grid" style="margin-top:20px">
      ${statCard("Total Days", total, "fa-calendar", "Attendance records")}
      ${statCard("Present", present, "fa-check", "Present + Late")}
      ${statCard("Absent", absent, "fa-xmark", "Absent days")}
      ${statCard("Attendance Rate", percentage + "%", "fa-chart-pie", "Overall")}
    </div>

    <h3 style="margin:20px 0">History for ${esc(student.name)}</h3>

    <div class="table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          ${records.map(a => `<tr><td>${esc(a.date)}</td><td>${badge(a.status)}</td></tr>`).join("") || tableEmpty("No records found", 2)}
        </tbody>
      </table>
    </div>`;
}

// =============================================
// LEAVE MANAGEMENT
// =============================================

function renderLeaves() {
  destroyCharts();

  $("pageContent").innerHTML = `
    ${pageHeading("Leave Management", "Apply Leave", "openLeaveModal()")}

    <div class="card">
      <h3>Leave Applications</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Student</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${leaves.map(function (leave) {
              const student = students.find(s => s.id === leave.studentId);

              return `
                <tr>
                  <td>${esc(student?.name || "Unknown")}</td>
                  <td>${esc(leave.from)}</td>
                  <td>${esc(leave.to)}</td>
                  <td>${esc(leave.reason)}</td>
                  <td>${badge(leave.status)}</td>
                  <td class="actions">
                    ${leave.status === "Pending" ? `
                      <button class="btn btn-primary btn-small" onclick="updateLeave(${leave.id}, 'Approved')">Approve</button>
                      <button class="btn btn-danger btn-small" onclick="updateLeave(${leave.id}, 'Rejected')">Reject</button>
                    ` : "—"}
                  </td>
                </tr>`;
            }).join("") || tableEmpty("No leave applications", 6)}
          </tbody>
        </table>
      </div>
    </div>`;
}

function openLeaveModal() {
  if (!students.length) {
    alert("Add students before applying leave.");
    return;
  }

  openModal(`
    <div class="modal-header">
      <h3>Apply for Leave</h3>
      <button type="button" class="close-modal" onclick="closeModal()">✕</button>
    </div>

    <form onsubmit="saveLeave(event)">
      <div class="form-grid">
        <div class="form-group">
          <label>Student</label>
          <select name="studentId" required>
            ${students.map(s => `<option value="${s.id}">${esc(s.name)} - ${esc(s.roll)}</option>`).join("")}
          </select>
        </div>

        <div class="form-group">
          <label>From Date</label>
          <input class="input" type="date" name="from" required>
        </div>

        <div class="form-group">
          <label>To Date</label>
          <input class="input" type="date" name="to" required>
        </div>

        <div class="form-group">
          <label>Reason</label>
          <textarea name="reason" rows="3" required></textarea>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-light" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Submit Leave</button>
      </div>
    </form>`);
}

function saveLeave(event) {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(event.target).entries());

  if (data.to < data.from) {
    alert("To date must be after or equal to From date.");
    return;
  }

  leaves.unshift({
    id: Date.now(),
    studentId: Number(data.studentId),
    from: data.from,
    to: data.to,
    reason: data.reason,
    status: "Pending"
  });

  saveData();
  closeModal();
  renderLeaves();
}

function updateLeave(id, status) {
  leaves = leaves.map(function (leave) {
    return leave.id === id ? { ...leave, status: status } : leave;
  });

  saveData();
  renderLeaves();
  alert("Leave " + status.toLowerCase() + " successfully.");
}

// =============================================
// ANALYTICS
// =============================================

function renderAnalytics() {
  destroyCharts();

  const totalPresent = attendance.filter(a =>
    ["Present", "Late"].includes(a.status)
  ).length;

  $("pageContent").innerHTML = `
    ${pageHeading("Analytics & Insights")}

    <div class="stats-grid">
      ${statCard("Total Students", students.length, "fa-users", "Registered")}
      ${statCard("Total Records", attendance.length, "fa-database", "Attendance entries")}
      ${statCard("Present + Late", totalPresent, "fa-check", "Attendance records")}
      ${statCard("Pending Leaves", leaves.filter(l => l.status === "Pending").length, "fa-envelope", "Applications")}
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <h3>Attendance Trends</h3>
        <div class="chart-box"><canvas id="analyticsLine"></canvas></div>
      </div>

      <div class="card">
        <h3>Attendance Status</h3>
        <div class="chart-box"><canvas id="analyticsPie"></canvas></div>
      </div>
    </div>

    <div class="card">
      <h3>Class-wise Student Count</h3>
      <div class="chart-box"><canvas id="classChart"></canvas></div>
    </div>`;

  createWeeklyChart("analyticsLine", "analyticsLine");
  createStatusChart("analyticsPie", "analyticsPie", attendance);

  const classLabels = classes;
  const classData = classes.map(function (className) {
    return students.filter(s => s.className === className).length;
  });

  safeChart("classChart", "classChart", {
    type: "bar",
    data: {
      labels: classLabels,
      datasets: [{
        label: "Students",
        data: classData,
        backgroundColor: "#10b981"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } }
    }
  });
}

// =============================================
// DARK MODE
// =============================================

function toggleDarkMode() {
  document.body.classList.toggle("dark");

  const enabled = document.body.classList.contains("dark");
  localStorage.setItem("ap_dark", enabled);

  if (currentPage === "dashboard") renderDashboard();
  if (currentPage === "analytics") renderAnalytics();
}

// =============================================
// RUN
// =============================================
