
"use strict";

function exportBackup() {
  const projects = getProjects();

  const backup = {
    app: "Creator Hub",
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: projects
  };

  const file = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;
  link.download = "creator-hub-backup-" + new Date().toISOString().slice(0, 10) + ".json";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
  showToast("Backup downloaded.");
}

function importBackup(event) {
  const file = event.target.files && event.target.files[0];

  if (!file) return;

  const reader = new FileReader();

  reader.onload = function () {
    try {
      const data = JSON.parse(reader.result);

      const incomingProjects = Array.isArray(data)
        ? data
        : data.projects;

      if (!Array.isArray(incomingProjects)) {
        throw new Error("Invalid backup format.");
      }

      const validProjects = incomingProjects.filter(function (project) {
        return project &&
          typeof project === "object" &&
          typeof project.title === "string" &&
          typeof project.id === "string";
      });

      if (validProjects.length !== incomingProjects.length) {
        throw new Error("Some project records are invalid.");
      }

      if (!confirm(
        "Restore " + validProjects.length +
        " projects? This will replace the projects currently saved in this browser."
      )) {
        event.target.value = "";
        return;
      }

      if (saveProjects(validProjects)) {
        showToast("Backup restored successfully.");
        setTimeout(function () {
          window.location.reload();
        }, 900);
      }
    } catch (error) {
      console.error(error);
      showToast("Could not restore. Please select a valid Creator Hub backup.");
    }

    event.target.value = "";
  };

  reader.onerror = function () {
    showToast("Could not read the selected file.");
    event.target.value = "";
  };

  reader.readAsText(file);
}
