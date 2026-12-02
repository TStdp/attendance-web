import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

import { firebaseConfig, adminSettings } from "./firebase-config.js";

// DOM Elements
const authGate = document.getElementById("auth-gate");
const authForm = document.getElementById("auth-form");
const passcodeInput = document.getElementById("passcode-input");
const authError = document.getElementById("auth-error");
const lockBtn = document.getElementById("lock-btn");

const connectionBadge = document.getElementById("connection-badge");
const eventSelect = document.getElementById("event-select");
const createEventForm = document.getElementById("create-event-form");
const newEventNameInput = document.getElementById("new-event-name");
const renameEventBtn = document.getElementById("rename-event-btn");
const deleteEventBtn = document.getElementById("delete-event-btn");
const exportCsvBtn = document.getElementById("export-csv-btn");

const addStudentForm = document.getElementById("add-student-form");
const currentEventTitle = document.getElementById("current-event-title");
const currentEventSubtitle = document.getElementById("current-event-subtitle");

const statTotal = document.getElementById("stat-total");
const statHere = document.getElementById("stat-here");
const statNotHere = document.getElementById("stat-not-here");

const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const emptyState = document.getElementById("empty-state");
const tableWrapper = document.getElementById("table-wrapper");
const studentListBody = document.getElementById("student-list-body");

const editModal = document.getElementById("edit-modal");
const editStudentForm = document.getElementById("edit-student-form");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const toastEl = document.getElementById("toast");

// App State
let db = null;
let events = [];
let selectedEventId = localStorage.getItem("selectedEventId") || "";
let students = [];
let unsubscribeEvents = null;
let unsubscribeStudents = null;

// Show Toast Helper
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 3000);
}

// =========================================================================
// 1. ADMIN PASSCODE GATE
// =========================================================================
function initAuthGate() {
  if (!adminSettings.enablePasscodeGate) {
    authGate.classList.add("hidden");
    lockBtn.classList.add("hidden");
    return;
  }

  const isUnlocked = sessionStorage.getItem("adminUnlocked") === "true";
  if (!isUnlocked) {
    authGate.classList.remove("hidden");
  }

  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (passcodeInput.value === adminSettings.passcode) {
      sessionStorage.setItem("adminUnlocked", "true");
      authGate.classList.add("hidden");
      authError.classList.add("hidden");
      passcodeInput.value = "";
      showToast("Admin unlocked");
    } else {
      authError.classList.remove("hidden");
    }
  });

  lockBtn.addEventListener("click", () => {
    sessionStorage.removeItem("adminUnlocked");
    authGate.classList.remove("hidden");
  });
}

// =========================================================================
// 2. INITIALIZE FIREBASE
// =========================================================================
function initFirebase() {
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey === "YOUR_API_KEY") {
    connectionBadge.textContent = "Firebase Not Configured";
    connectionBadge.className = "badge badge-danger";
    currentEventTitle.textContent = "Setup Required";
    currentEventSubtitle.textContent =
      "Please paste your Firebase config into firebase-config.js to connect Firestore.";
    return;
  }

  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    connectionBadge.textContent = "Firestore Connected";
    connectionBadge.className = "badge badge-success";
    listenToEvents();
  } catch (err) {
    console.error("Firebase init error:", err);
    connectionBadge.textContent = "Connection Error";
    connectionBadge.className = "badge badge-danger";
  }
}

// =========================================================================
// 3. EVENTS CRUD (Create, Read/Switch, Rename, Delete)
// =========================================================================
function listenToEvents() {
  const eventsRef = collection(db, "events");
  const q = query(eventsRef, orderBy("createdAt", "desc"));

  unsubscribeEvents = onSnapshot(
    q,
    (snapshot) => {
      events = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data()
      }));

      renderEventDropdown();

      if (events.length === 0) {
        selectedEventId = "";
        localStorage.removeItem("selectedEventId");
        students = [];
        renderStudents();
        updateHeaderUI();
        return;
      }

      const stillExists = events.some((ev) => ev.id === selectedEventId);
      if (!stillExists) {
        selectedEventId = events[0].id;
        localStorage.setItem("selectedEventId", selectedEventId);
      }

      eventSelect.value = selectedEventId;
      updateHeaderUI();
      listenToStudents(selectedEventId);
    },
    (error) => {
      console.error("Error loading events:", error);
      connectionBadge.textContent = "Firestore Permission Error";
      connectionBadge.className = "badge badge-danger";
      showToast("Error reading Firestore. Check your Firestore Rules.");
    }
  );
}

function renderEventDropdown() {
  eventSelect.innerHTML = "";
  if (events.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No events yet — create one";
    eventSelect.appendChild(opt);
    renameEventBtn.disabled = true;
    deleteEventBtn.disabled = true;
    return;
  }

  renameEventBtn.disabled = false;
  deleteEventBtn.disabled = false;

  events.forEach((ev) => {
    const opt = document.createElement("option");
    opt.value = ev.id;
    opt.textContent = ev.name;
    eventSelect.appendChild(opt);
  });
}

function updateHeaderUI() {
  const currentEvent = events.find((ev) => ev.id === selectedEventId);
  if (!currentEvent) {
    currentEventTitle.textContent = "No Event Selected";
    currentEventSubtitle.textContent = "Create a new event above to begin.";
  } else {
    currentEventTitle.textContent = currentEvent.name;
    currentEventSubtitle.textContent = "Tap 'Here' or 'Not Here' to update attendance in real time.";
  }
}

eventSelect.addEventListener("change", (e) => {
  selectedEventId = e.target.value;
  localStorage.setItem("selectedEventId", selectedEventId);
  updateHeaderUI();
  if (selectedEventId) {
    listenToStudents(selectedEventId);
  }
});

// Create Event
createEventForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!db) return showToast("Please configure Firebase first!");

  const name = newEventNameInput.value.trim();
  if (!name) return;

  try {
    const docRef = await addDoc(collection(db, "events"), {
      name,
      createdAt: serverTimestamp()
    });
    selectedEventId = docRef.id;
    localStorage.setItem("selectedEventId", selectedEventId);
    newEventNameInput.value = "";
    showToast(`Event "${name}" created!`);
  } catch (err) {
    console.error("Error creating event:", err);
    showToast("Failed to create event.");
  }
});

// Rename Event
renameEventBtn.addEventListener("click", async () => {
  if (!db || !selectedEventId) return;
  const currentEvent = events.find((ev) => ev.id === selectedEventId);
  const newName = prompt("Enter new event name:", currentEvent ? currentEvent.name : "");
  if (!newName || !newName.trim()) return;

  try {
    await updateDoc(doc(db, "events", selectedEventId), {
      name: newName.trim()
    });
    showToast("Event renamed!");
  } catch (err) {
    console.error("Error renaming event:", err);
    showToast("Failed to rename event.");
  }
});

// Delete Event (and its students subcollection)
deleteEventBtn.addEventListener("click", async () => {
  if (!db || !selectedEventId) return;
  const currentEvent = events.find((ev) => ev.id === selectedEventId);
  const confirmed = confirm(
    `Are you sure you want to delete "${currentEvent?.name}" and ALL its student records?`
  );
  if (!confirmed) return;

  try {
    const studentsSnap = await getDocs(collection(db, "events", selectedEventId, "students"));
    const deletePromises = studentsSnap.docs.map((s) => deleteDoc(s.ref));
    await Promise.all(deletePromises);

    await deleteDoc(doc(db, "events", selectedEventId));
    showToast("Event deleted.");
  } catch (err) {
    console.error("Error deleting event:", err);
    showToast("Failed to delete event.");
  }
});

// =========================================================================
// 4. STUDENTS CRUD & REAL-TIME ATTENDANCE CHECKING
// =========================================================================
function listenToStudents(eventId) {
  if (unsubscribeStudents) {
    unsubscribeStudents();
  }

  const studentsRef = collection(db, "events", eventId, "students");
  const q = query(studentsRef, orderBy("createdAt", "asc"));

  unsubscribeStudents = onSnapshot(q, (snapshot) => {
    students = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
    renderStudents();
  });
}

// Add Student
addStudentForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!db) return showToast("Please configure Firebase first!");
  if (!selectedEventId) return showToast("Please create or select an event first!");

  const studentData = {
    name: document.getElementById("student-name").value.trim(),
    dob: document.getElementById("student-dob").value,
    phone: document.getElementById("student-phone").value.trim(),
    email: document.getElementById("student-email").value.trim(),
    lineId: document.getElementById("student-line").value.trim() || "",
    status: document.getElementById("initial-status").value,
    createdAt: serverTimestamp()
  };

  try {
    await addDoc(collection(db, "events", selectedEventId, "students"), studentData);
    addStudentForm.reset();
    showToast(`Added ${studentData.name}`);
  } catch (err) {
    console.error("Error adding student:", err);
    showToast("Failed to add student.");
  }
});

// Toggle Attendance ("here" vs "not_here")
async function setStudentStatus(studentId, newStatus) {
  if (!db || !selectedEventId) return;
  try {
    await updateDoc(doc(db, "events", selectedEventId, "students", studentId), {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    console.error("Error updating status:", err);
    showToast("Failed to update attendance.");
  }
}

// Delete Student
async function deleteStudent(studentId, studentName) {
  if (!db || !selectedEventId) return;
  if (!confirm(`Remove ${studentName} from this event?`)) return;

  try {
    await deleteDoc(doc(db, "events", selectedEventId, "students", studentId));
    showToast(`Removed ${studentName}`);
  } catch (err) {
    console.error("Error removing student:", err);
    showToast("Failed to remove student.");
  }
}

// Open Edit Modal
function openEditModal(student) {
  document.getElementById("edit-student-id").value = student.id;
  document.getElementById("edit-name").value = student.name || "";
  document.getElementById("edit-dob").value = student.dob || "";
  document.getElementById("edit-phone").value = student.phone || "";
  document.getElementById("edit-email").value = student.email || "";
  document.getElementById("edit-line").value = student.lineId || "";
  editModal.classList.remove("hidden");
}

function closeEditModal() {
  editModal.classList.add("hidden");
}

closeModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);

editStudentForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!db || !selectedEventId) return;

  const studentId = document.getElementById("edit-student-id").value;
  const updatedData = {
    name: document.getElementById("edit-name").value.trim(),
    dob: document.getElementById("edit-dob").value,
    phone: document.getElementById("edit-phone").value.trim(),
    email: document.getElementById("edit-email").value.trim(),
    lineId: document.getElementById("edit-line").value.trim() || ""
  };

  try {
    await updateDoc(doc(db, "events", selectedEventId, "students", studentId), updatedData);
    closeEditModal();
    showToast("Student details updated!");
  } catch (err) {
    console.error("Error updating student:", err);
    showToast("Failed to update student.");
  }
});

// =========================================================================
// 5. RENDER TABLE, STATS, SEARCH & CSV EXPORT
// =========================================================================
function renderStudents() {
  const totalCount = students.length;
  const hereCount = students.filter((s) => s.status === "here").length;
  const notHereCount = totalCount - hereCount;

  statTotal.textContent = totalCount;
  statHere.textContent = hereCount;
  statNotHere.textContent = notHereCount;

  const term = searchInput.value.trim().toLowerCase();
  const filterVal = statusFilter.value;

  const filtered = students.filter((s) => {
    const matchesStatus = filterVal === "all" || s.status === filterVal;
    const matchesSearch =
      !term ||
      (s.name && s.name.toLowerCase().includes(term)) ||
      (s.phone && s.phone.toLowerCase().includes(term)) ||
      (s.email && s.email.toLowerCase().includes(term)) ||
      (s.lineId && s.lineId.toLowerCase().includes(term));
    return matchesStatus && matchesSearch;
  });

  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
    tableWrapper.classList.add("hidden");
    emptyState.querySelector("p").textContent =
      students.length === 0
        ? "No students in this event yet. Add a student using the form."
        : "No students match your search/filter.";
    return;
  }

  emptyState.classList.add("hidden");
  tableWrapper.classList.remove("hidden");
  studentListBody.innerHTML = "";

  filtered.forEach((student) => {
    const tr = document.createElement("tr");

    // Col 1: Student Name & DOB
    const tdInfo = document.createElement("td");
    tdInfo.innerHTML = `
      <div class="student-name">${escapeHtml(student.name)}</div>
      <div class="student-meta">DOB: ${escapeHtml(student.dob || "-")}</div>
    `;

    // Col 2: Contact Info
    const tdContact = document.createElement("td");
    const lineHtml = student.lineId
      ? `<div class="student-meta">LINE: <strong>${escapeHtml(student.lineId)}</strong></div>`
      : "";
    tdContact.innerHTML = `
      <div class="student-meta">📞 ${escapeHtml(student.phone || "-")}</div>
      <div class="student-meta">✉️ ${escapeHtml(student.email || "-")}</div>
      ${lineHtml}
    `;

    // Col 3: Status Badge
    const tdStatus = document.createElement("td");
    const isHere = student.status === "here";
    tdStatus.innerHTML = `
      <span class="status-pill ${isHere ? "status-here" : "status-not-here"}">
        ${isHere ? "Here" : "Not Here"}
      </span>
    `;

    // Col 4: Quick Check-In Toggle Buttons
    const tdToggle = document.createElement("td");
    const toggleWrap = document.createElement("div");
    toggleWrap.className = "attendance-toggle";

    const btnHere = document.createElement("button");
    btnHere.type = "button";
    btnHere.textContent = "Here";
    btnHere.className = `toggle-btn ${isHere ? "active-here" : ""}`;
    btnHere.addEventListener("click", () => setStudentStatus(student.id, "here"));

    const btnNotHere = document.createElement("button");
    btnNotHere.type = "button";
    btnNotHere.textContent = "Not Here";
    btnNotHere.className = `toggle-btn ${!isHere ? "active-not-here" : ""}`;
    btnNotHere.addEventListener("click", () => setStudentStatus(student.id, "not_here"));

    toggleWrap.appendChild(btnHere);
    toggleWrap.appendChild(btnNotHere);
    tdToggle.appendChild(toggleWrap);

    // Col 5: Edit / Delete Actions
    const tdActions = document.createElement("td");
    const actionWrap = document.createElement("div");
    actionWrap.className = "action-btns";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openEditModal(student));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger-outline btn-sm";
    delBtn.textContent = "Remove";
    delBtn.title = "Remove student";
    delBtn.addEventListener("click", () => deleteStudent(student.id, student.name));

    actionWrap.appendChild(editBtn);
    actionWrap.appendChild(delBtn);
    tdActions.appendChild(actionWrap);

    tr.appendChild(tdInfo);
    tr.appendChild(tdContact);
    tr.appendChild(tdStatus);
    tr.appendChild(tdToggle);
    tr.appendChild(tdActions);

    studentListBody.appendChild(tr);
  });
}

searchInput.addEventListener("input", renderStudents);
statusFilter.addEventListener("change", renderStudents);

// Export CSV — Uses Blob + CRLF line breaks so header row and each student row sit on separate lines
exportCsvBtn.addEventListener("click", () => {
  if (!selectedEventId || students.length === 0) {
    return showToast("No student data to export.");
  }
  const currentEvent = events.find((ev) => ev.id === selectedEventId);
  const eventName = (currentEvent?.name || "event").replace(/[^a-z0-9]/gi, "_").toLowerCase();

  const escapeCsvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

  const headers = ["Name", "Date of Birth", "Phone Number", "Email", "LINE ID", "Attendance Status"];
  const rows = students.map((s) => [
    escapeCsvCell(s.name),
    escapeCsvCell(s.dob),
    escapeCsvCell(s.phone),
    escapeCsvCell(s.email),
    escapeCsvCell(s.lineId),
    escapeCsvCell(s.status === "here" ? "Here" : "Not Here")
  ]);

  const csvLines = [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.join(","))];
  // Prepend UTF-8 BOM (﻿) so Excel opens Thai/international characters cleanly
  const csvString = "\uFEFF" + csvLines.join("\r\n");

  const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${eventName}_attendance.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast("CSV downloaded!");
});

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Start App
initAuthGate();
initFirebase();
