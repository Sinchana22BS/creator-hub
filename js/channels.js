
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("channelForm");
  const list = document.getElementById("channelsList");
  const idInput = document.getElementById("channelId");
  const nameInput = document.getElementById("channelName");
  const urlInput = document.getElementById("channelUrl");
  const languageInput = document.getElementById("channelLanguage");
  const descriptionInput = document.getElementById("channelDescription");
  const cancelButton = document.getElementById("cancelEdit");

  if (!form || !list) return;

  function resetForm() {
    form.reset();
    idInput.value = "";
    form.querySelector('[type="submit"]').textContent = "Add Channel";
    cancelButton.hidden = true;
  }

  function renderChannels() {
    const channels = getChannels();
    const projects = getProjects();

    if (!channels.length) {
      list.innerHTML = `
        <div class="empty-state">
          <h2>No channels yet</h2>
          <p>Add your first YouTube channel using the form.</p>
        </div>`;
      return;
    }

    list.innerHTML = channels.map(function (channel) {
      const count = projects.filter(
        p => p.channel === channel.name
      ).length;

      return `
        <article class="channel-card">
          <div class="channel-avatar">📺</div>
          <div class="channel-info">
            <h3>${escapeHTML(channel.name)}</h3>
            <p>${escapeHTML(channel.description || "YouTube Channel")}</p>
            <span class="status-label">
              ${escapeHTML(channel.language || "Language not specified")}
              · ${count} projects
            </span>
            ${channel.url ? `
              <p>
                <a href="${escapeHTML(channel.url)}"
                   target="_blank"
                   rel="noopener noreferrer">Open YouTube Channel ↗</a>
              </p>` : ""}
          </div>
          <div class="channel-actions">
            <button class="button secondary"
                    type="button"
                    data-edit="${escapeHTML(channel.id)}">
              Edit
            </button>
            <button class="button danger"
                    type="button"
                    data-delete="${escapeHTML(channel.id)}">
              Delete
            </button>
          </div>
        </article>`;
    }).join("");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();
    const language = languageInput.value.trim();
    const description = descriptionInput.value.trim();
    const editingId = idInput.value;

    if (!name) {
      showToast("Please enter a channel name.");
      return;
    }

    if (url && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)) {
      showToast("Please enter a valid YouTube channel URL.");
      return;
    }

    const channels = getChannels();

    const duplicate = channels.some(function (channel) {
      return channel.name.toLowerCase() === name.toLowerCase()
        && channel.id !== editingId;
    });

    if (duplicate) {
      showToast("A channel with this name already exists.");
      return;
    }

    if (editingId) {
      const oldChannel = channels.find(c => c.id === editingId);

      if (!oldChannel) {
        showToast("Channel not found.");
        return;
      }

      const oldName = oldChannel.name;

      oldChannel.name = name;
      oldChannel.url = url;
      oldChannel.language = language;
      oldChannel.description = description;

      // Keep existing projects connected after a channel rename.
      const projects = getProjects();
      projects.forEach(function (project) {
        if (project.channel === oldName) {
          project.channel = name;
          project.updatedAt = new Date().toISOString();
        }
      });

      if (!saveProjects(projects)) return;

      showToast("Channel updated successfully.");
    } else {
      channels.push({
        id: createId(),
        name: name,
        url: url,
        language: language,
        description: description
      });

      showToast("Channel added successfully.");
    }

    if (!saveChannels(channels)) return;

    resetForm();
    renderChannels();
  });

  list.addEventListener("click", function (event) {
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {
      const channel = getChannels().find(
        c => c.id === editButton.dataset.edit
      );

      if (!channel) return;

      idInput.value = channel.id;
      nameInput.value = channel.name;
      urlInput.value = channel.url || "";
      languageInput.value = channel.language || "";
      descriptionInput.value = channel.description || "";

      form.querySelector('[type="submit"]').textContent = "Save Changes";
      cancelButton.hidden = false;

      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (deleteButton) {
      const channelId = deleteButton.dataset.delete;
      const channels = getChannels();
      const channel = channels.find(c => c.id === channelId);

      if (!channel) return;

      const linkedProjects = getProjects().filter(
        p => p.channel === channel.name
      );

      if (linkedProjects.length > 0) {
        showToast(
          "This channel has projects. Reassign or remove those projects first."
        );
        return;
      }

      if (!confirm(`Delete the channel "${channel.name}"?`)) return;

      const updatedChannels = channels.filter(
        c => c.id !== channelId
      );

      if (saveChannels(updatedChannels)) {
        showToast("Channel deleted.");
        renderChannels();
      }
    }
  });

  cancelButton.addEventListener("click", resetForm);

  renderChannels();
});
      
