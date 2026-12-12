
"use strict";

function renderProjects() {
  const container = document.getElementById("projectsList");
  if (!container) return;

  const searchInput = document.getElementById("searchProjects");
  const typeInput = document.getElementById("typeFilter");
  const statusInput = document.getElementById("statusFilter");
  const count = document.getElementById("projectCount");
  const empty = document.getElementById("emptyProjects");

  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const type = typeInput ? typeInput.value : "all";
  const status = statusInput ? statusInput.value : "all";

  const params = new URLSearchParams(window.location.search);
  const channel = params.get("channel");

  let projects = getProjects();

  if (channel) {
    projects = projects.filter(p => p.channel === channel);
  }

  projects = projects.filter(function (project) {
    const matchesSearch =
      (project.title || "").toLowerCase().includes(search) ||
      (project.notes || "").toLowerCase().includes(search);

    const matchesType = type === "all" || project.type === type;
    const matchesStatus = status === "all" || project.status === status;

    return matchesSearch && matchesType && matchesStatus;
  });

  projects.sort(function (a, b) {
    return (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || "");
  });

  if (count) {
    count.textContent = projects.length + (projects.length === 1 ? " project" : " projects");
  }

  if (!projects.length) {
    container.innerHTML = "";
    if (empty) empty.hidden = false;
    return;
  }

  if (empty) empty.hidden = true;

  container.innerHTML = projects.map(function (project) {
    const safeId = escapeHTML(project.id);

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
        ${project.notes ? `<p>${escapeHTML(project.notes.length > 180 ? project.notes.slice(0, 180) + "..." : project.notes)}</p>` : ""}
        <div class="card-actions">
          <a class="button primary" href="create.html?id=${encodeURIComponent(project.id)}">✏ Edit</a>
          <button class="button secondary" type="button" data-delete-id="${safeId}">🗑 Delete</button>
        </div>
      </article>
    `;
  }).join("");
}

function clearProjectFilters() {
  const search = document.getElementById("searchProjects");
  const type = document.getElementById("typeFilter");
  const status = document.getElementById("statusFilter");

  if (search) search.value = "";
  if (type) type.value = "all";
  if (status) status.value = "all";

  renderProjects();
}

function deleteProject(id) {
  const projects = getProjects();
  const project = projects.find(p => p.id === id);

  if (!project) {
    showToast("Project not found.");
    return;
  }

  if (!confirm('Delete "' + project.title + '"? This cannot be undone.')) {
    return;
  }

  const updated = projects.filter(p => p.id !== id);

  if (saveProjects(updated)) {
    renderProjects();
    updateDashboardStats();
    renderRecentProjects();
    showToast("Project deleted.");
  }
}

function setupProjectList() {
  const container = document.getElementById("projectsList");
  if (!container) return;

  ["searchProjects", "typeFilter", "statusFilter"].forEach(function (id) {
    const element = document.getElementById(id);
    if (element) {
      element.addEventListener("input", renderProjects);
      element.addEventListener("change", renderProjects);
    }
  });

  container.addEventListener("click", function (event) {
    const button = event.target.closest("[data-delete-id]");
    if (button) {
      deleteProject(button.dataset.deleteId);
    }
  });

  const channel = new URLSearchParams(window.location.search).get("channel");
  if (channel) {
    const heading = document.querySelector(".topbar h1");
    if (heading) heading.textContent = channel + " Projects";
  }

  renderProjects();
}

function setupProjectForm() {
  const form = document.getElementById("projectForm");
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const editId = params.get("id");
  const projects = getProjects();
  const existing = editId ? projects.find(p => p.id === editId) : null;

  if (editId && !existing) {
    showToast("Project not found. You can create a new project.");
  }

  if (existing) {
    document.getElementById("formHeading").textContent = "Edit Project";
    document.getElementById("saveProjectButton").textContent = "Update Project";
    document.getElementById("projectTitle").value = existing.title || "";
    document.getElementById("projectChannel").value = existing.channel || "The Quirk Paradox";
    document.getElementById("projectType").value = existing.type || "Long Video";
    document.getElementById("projectStatus").value = existing.status || "Idea";
    document.getElementById("projectDate").value = existing.date || "";
    document.getElementById("projectNotes").value = existing.notes || "";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = document.getElementById("projectTitle").value.trim();

    if (!title) {
      showToast("Please enter a project title.");
      return;
    }

    const now = new Date().toISOString();

    const projectData = {
      id: existing ? existing.id : createId(),
      title: title,
      channel: document.getElementById("projectChannel").value,
      type: document.getElementById("projectType").value,
      status: document.getElementById("projectStatus").value,
      date: document.getElementById("projectDate").value,
      notes: document.getElementById("projectNotes").value.trim(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };

    const currentProjects = getProjects();

    let updatedProjects;

    if (existing) {
      updatedProjects = currentProjects.map(function (p) {
        return p.id === existing.id ? projectData : p;
      });
    } else {
      updatedProjects = [projectData, ...currentProjects];
    }

    if (saveProjects(updatedProjects)) {
      showToast(existing ? "Project updated!" : "Project saved!");
      window.location.href = "projects.html";
    }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  setupProjectList();
  setupProjectForm();
});
                          
