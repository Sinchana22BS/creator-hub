
"use strict";

const STORAGE_KEY = "creatorHubProjects";
const CHANNELS_KEY = "creatorHubChannels";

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
    showToast("Could not save. Check browser storage.");
    return false;
  }
}

function createId() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "item-" + Date.now() + "-" +
    Math.floor(Math.random() * 100000);
}

function getChannels() {
  try {
    let saved = localStorage.getItem(CHANNELS_KEY);
    let channels = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(channels)) channels = [];

    if (!channels.some(c => c.name === "The Quirk Paradox")) {
      channels.unshift({
        id: "channel-quirk-paradox",
        name: "The Quirk Paradox",
        url: "https://youtube.com/@thequirkparadox",
        language: "English",
        description: "Daily Psychology & Human Quirks"
      });
      saveChannels(channels);
    }

    return channels;
  } catch (error) {
    console.error("Could not read channels:", error);
    return [];
  }
}

function saveChannels(channels) {
  try {
    localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels));
    return true;
  } catch (error) {
    console.error("Could not save channels:", error);
    showToast("Could not save channels.");
    return false;
  }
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

  const values = {
    totalProjects: projects.length,
    longVideos: projects.filter(p => p.type === "Long Video").length,
    shortVideos: projects.filter(p => p.type === "Shorts").length,
    completedProjects: projects.filter(p => p.status === "Completed").length
  };

  Object.entries(values).forEach(function ([id, value]) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });
}

function renderDashboardChannels() {
  const container = document.getElementById("channelsList");
  if (!container) return;

  const channels = getChannels();

  if (!channels.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No channels added yet</h2>
        <p>Add your first YouTube channel.</p>
        <a class="button primary" href="channels.html">Manage Channels</a>
      </div>
    `;
    return;
  }

  container.innerHTML = channels.map(function (channel) {
    const channelProjects = getProjects().filter(
      p => p.channel === channel.name
    );

    return `
      <article class="channel-card">
        <div class="channel-avatar">📺</div>
        <div class="channel-info">
          <h3>${escapeHTML(channel.name)}</h3>
          <p>${escapeHTML(channel.description || channel.language || "YouTube Channel")}</p>
          <span class="status-label">
            ${escapeHTML(channel.language || "Channel")}
            · ${channelProjects.length} projects
          </span>
        </div>
        <div class="channel-actions">
          ${channel.url ? `
            <a class="button primary"
               href="${escapeHTML(channel.url)}"
               target="_blank"
               rel="noopener noreferrer">▶ Open YouTube</a>
          ` : ""}
          <a class="button secondary"
             href="projects.html?channel=${encodeURIComponent(channel.name)}">
             📁 Projects
          </a>
        </div>
      </article>
    `;
  }).join("");
}

function renderRecentProjects() {
  const container = document.getElementById("recentProjects");
  if (!container) return;

  const projects = getProjects()
    .sort((a, b) =>
      (b.updatedAt || b.createdAt || "").localeCompare(
        a.updatedAt || a.createdAt || ""
      )
    )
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
          <span class="tag ${
            project.status === "Completed" ? "completed" :
            project.status === "In Progress" ? "progress" : ""
          }">${escapeHTML(project.status)}</span>
          <span class="tag">${escapeHTML(formatDate(project.date))}</span>
        </div>
        <div class="card-actions">
          <a class="button secondary"
             href="create.html?id=${encodeURIComponent(project.id)}">Edit Project</a>
          <a class="button primary" href="projects.html">View All</a>
        </div>
      </article>
    `;
  }).join("");
}

document.addEventListener("DOMContentLoaded", function () {
  getChannels();
  updateDashboardStats();
  renderRecentProjects();
  renderDashboardChannels();
});
