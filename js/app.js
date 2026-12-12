"use strict";

const STORAGE_KEY = "creatorHubProjects";

function getProjects() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const projects = saved ? JSON.parse(saved) : [];
    return Array.isArray(projects) ? projects : [];
  } catch (error) {
    console.error("Could not read projects:", error);
    return [];
  }
}

function saveProjects(projects) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return true;
  } catch (error) {
    console.error("Could not save projects:", error);
    showToast("Could not save. Check your browser storage.");
    return false;
  }
}

function createId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "project-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character];
  });
}

function showToast(message) {
  let toast = document.getElementById("appToast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "appToast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.hidden = false;

  clearTimeout(window.creatorHubToastTimer);
  window.creatorHubToastTimer = setTimeout(function () {
    toast.hidden = true;
  }, 3000);
}

function formatDate(dateValue) {
  if (!dateValue) return "No upload date";

  const date = new Date(dateValue + "T00:00:00");

  if (Number.isNaN(date.getTime())) return "No upload date";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function updateDashboardStats() {
  const projects = getProjects();

  const total = projects.length;
  const longVideos = projects.filter(p => p.type === "Long Video").length;
  const shorts = projects.filter(p => p.type === "Shorts").length;
  const completed = projects.filter(p => p.status === "Completed").length;

  const values = {
    totalProjects: total,
    longVideos: longVideos,
    shortVideos: shorts,
    completedProjects: completed
  };

  Object.entries(values).forEach(function ([id, value]) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });
}

function renderRecentProjects() {
  const container = document.getElementById("recentProjects");
  if (!container) return;

  const projects = getProjects()
    .sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""))
    .slice(0, 4);

  if (!projects.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div>💡</div>
        <h2>Your first idea starts here</h2>
        <p>Create a project to see it on your dashboard.</p>
        <a class="button primary" href="create.html">Create Project</a>
      </div>
    `;
    return;
  }

  container.innerHTML = projects.map(function (project) {
    return `
      <article class="project-card">
        <span class="tag">${escapeHTML(project.type)}</span>
        <h3>${escapeHTML(project.title)}</h3>
        <p>${escapeHTML(project.channel || "The Quirk Paradox")}</p>
        <div class="project-meta">
          <span class="tag ${project.status === "Completed" ? "completed" : project.status === "In Progress" ? "progress" : ""}">
            ${escapeHTML(project.status)}
          </span>
          <span class="tag">${escapeHTML(formatDate(project.date))}</span>
        </div>
        <div class="card-actions">
          <a class="button secondary" href="create.html?id=${encodeURIComponent(project.id)}">Edit Project</a>
          <a class="button primary" href="projects.html">View All</a>
        </div>
      </article>
    `;
  }).join("");
}

document.addEventListener("DOMContentLoaded", function () {
  updateDashboardStats();
  renderRecentProjects();
});
