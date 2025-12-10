// ------------------------------
// GLOBAL STATE
// ------------------------------
let currentFolder = null; // null = root
let folders = [];
let files = [];
let contextTarget = null; // stores right-click target

const fileManagerDiv = document.getElementById("fileManager");
const fileCount = document.getElementById("fileCount");
const totalSize = document.getElementById("totalSize");
const progressBar = document.getElementById("progress");
const progressText = document.getElementById("progressText");
const folderPath = document.getElementById("folderPath");

const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const createFolderBtn = document.getElementById("createFolderBtn");
const contextMenu = document.getElementById("contextMenu");

const MAX_STORAGE = 256 * 1024 * 1024 * 1024; // 256GB total

// ------------------------------
// HELPER – Fetch wrapper
// ------------------------------
async function api(url, method = "GET", data = null, isFile = false) {
  const token = localStorage.getItem("token");

  const options = {
    method,
    headers: !isFile
      ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
      : { Authorization: `Bearer ${token}` },
  };

  if (data && !isFile) options.body = JSON.stringify(data);
  if (data && isFile) options.body = data;

  const res = await fetch(url, options);
  return res.json();
}

// ------------------------------
// LOAD FOLDER CONTENTS
// ------------------------------
async function loadFolder(folderId = null) {
  currentFolder = folderId;

  const endpoint = folderId === null 
    ? "/api/folders"
    : `/api/folders/${folderId}`;

  const data = await api(endpoint);

  folders = data.folders;
  files = data.files;

  updateUI();
}

// ------------------------------
// UPDATE UI
// ------------------------------
function updateUI() {
  renderFolderPath();
  renderFileManager();
  renderStats();
}

// ------------------------------
// FOLDER PATH
// ------------------------------
function renderFolderPath() {
  folderPath.textContent = currentFolder === null 
    ? "📂 /" 
    : `📂 /Folder-${currentFolder}`;
}

// ------------------------------
// FILE MANAGER WITH CONTEXT MENU
// ------------------------------
// function renderFileManager() {
//   fileManagerDiv.innerHTML = "";

//   if (folders.length === 0 && files.length === 0) {
//     fileManagerDiv.innerHTML = "<p>No files uploaded yet.</p>";
//     return;
//   }

//   folders.forEach((f) => {
//     const div = document.createElement("div");
//     div.classList.add("file-item");
//     div.innerHTML = `<div class="file-icon">📁</div><p>${f.name}</p>`;

//     div.addEventListener("dblclick", () => loadFolder(f._id));

//     div.addEventListener("contextmenu", (e) => {
//       e.preventDefault();
//       contextTarget = { type: "folder", data: f };
//       showContextMenu(e.pageX, e.pageY, true); // folders: hide download
//     });

//     fileManagerDiv.appendChild(div);
//   });

//   files.forEach((f) => {
//     const div = document.createElement("div");
//     div.classList.add("file-item");
//     div.innerHTML = `<div class="file-icon">📄</div><p>${f.originalName}</p>`;

//     div.addEventListener("contextmenu", (e) => {
//       e.preventDefault();
//       contextTarget = { type: "file", data: f };
//       showContextMenu(e.pageX, e.pageY, false); // files: allow download
//     });

//     fileManagerDiv.appendChild(div);
//   });
// }

function renderFileManager() {
  fileManagerDiv.innerHTML = "";

  if (folders.length === 0 && files.length === 0) {
    fileManagerDiv.innerHTML = "<p>No files uploaded yet.</p>";
    return;
  }

  // Render folders
  folders.forEach((f) => {
    const div = document.createElement("div");
    div.classList.add("file-item");
    div.innerHTML = `<div class="file-icon">📁</div><p>${f.name}</p>`;

    // Open folder on double-click
    div.addEventListener("dblclick", () => loadFolder(f._id));

    // Context menu for folder
    div.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      contextTarget = { type: "folder", data: f };
      showContextMenu(e.pageX, e.pageY, true); // folders: hide download
    });

    fileManagerDiv.appendChild(div);
  });

  // Render files
  files.forEach((f) => {
    const div = document.createElement("div");
    div.classList.add("file-item");
    div.innerHTML = `<div class="file-icon">📄</div><p>${f.originalName}</p>`;

    // Single-click to view (like context menu's view)
    div.addEventListener("click", () => {
      window.open(`/api/files/download/${f._id}?inline=true`, "_blank");
    });

    // Context menu for file
    div.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      contextTarget = { type: "file", data: f };
      showContextMenu(e.pageX, e.pageY, false);
    });

    fileManagerDiv.appendChild(div);
  });

}


// ------------------------------
// STATS
// ------------------------------
function renderStats() {
  let size = 0;
  files.forEach((file) => (size += file.size));

  fileCount.textContent = files.length;
  totalSize.textContent = (size / (1024 * 1024)).toFixed(2) + " MB";

  const usedPercentage = (size / MAX_STORAGE) * 100;
  progressBar.style.width = usedPercentage.toFixed(2) + "%";
  progressText.textContent = `${usedPercentage.toFixed(2)}% of 256 GB used`;
}

// ------------------------------
// CREATE FOLDER
// ------------------------------
createFolderBtn.addEventListener("click", async () => {
  const name = prompt("Enter folder name:");
  if (!name) return;

  await api("/api/folders/create", "POST", { name, parent: currentFolder });
  loadFolder(currentFolder);
});

// ------------------------------
// DELETE FOLDER
// ------------------------------
async function deleteFolder(id) {
  if (!confirm("Delete this folder and all its content?")) return;
  await api(`/api/folders/${id}`, "DELETE");
  loadFolder(currentFolder);
}

// ------------------------------
// DELETE FILE
// ------------------------------
async function deleteFile(id) {
  if (!confirm("Delete this file?")) return;
  await api(`/api/files/${id}`, "DELETE");
  loadFolder(currentFolder);
}

// ------------------------------
// FILE UPLOAD
// ------------------------------
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("drag-over"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("drag-over"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  uploadFiles(e.dataTransfer.files);
});
fileInput.addEventListener("change", (e) => uploadFiles(e.target.files));

async function uploadFiles(selectedFiles) {
  if (!selectedFiles || selectedFiles.length === 0) return;

  for (let file of selectedFiles) {
    if (file.size > 5 * 1024 * 1024) { alert(file.name + " exceeds 5MB!"); continue; }

    const form = new FormData();
    form.append("file", file);
    if (currentFolder) form.append("folder", currentFolder);

    try { await api("/api/files/upload", "POST", form, true); }
    catch (err) { alert("Upload failed: " + err.message); }
  }

  fileInput.value = "";
  loadFolder(currentFolder);
}

// ------------------------------
// CONTEXT MENU FUNCTIONS
// ------------------------------
// function showContextMenu(x, y, isFolder) {
//   contextMenu.style.left = x + "px";
//   contextMenu.style.top = y + "px";
//   contextMenu.style.display = "block";

//   document.getElementById("downloadItem").style.display = isFolder ? "none" : "block";
// }

// window.addEventListener("click", () => contextMenu.style.display = "none");

// // View
// document.getElementById("viewItem").addEventListener("click", () => {
//   if (!contextTarget) return;

//   if (contextTarget.type === "file") {
//     // Open file in a new tab for viewing
//     window.open(`/api/files/download/${contextTarget.data._id}?inline=true`, "_blank");
//   } else if (contextTarget.type === "folder") {
//     loadFolder(contextTarget.data._id);
//   }

//   contextMenu.style.display = "none";
// });

// // Recursive update function
// function updateFolderNameRecursively(folderId, newName) {
//   // Update the folder itself
//   const folder = folders.find(f => f._id === folderId);
//   if (folder) folder.name = newName;

//   // Update immediate subfolders in the current view
//   folders
//     .filter(f => f.parent === folderId)
//     .forEach(sub => updateFolderNameRecursively(sub._id, sub.name));
// }

// // Rename
// document.getElementById("renameItem").addEventListener("click", async () => {
//   if (!contextTarget) return;

//   const newName = prompt(
//     "Enter new name:",
//     contextTarget.data.name || contextTarget.data.originalName
//   );
//   if (!newName) return;

//   try {
//     if (contextTarget.type === "file") {
//       // Update file on server
//       await api(`/api/files/${contextTarget.data._id}`, "PUT", { name: newName });
//       const file = files.find(f => f._id === contextTarget.data._id);
//       if (file) file.originalName = newName;
//     } else {
//       // Update folder on server
//       await api(`/api/folders/rename/${contextTarget.data._id}`, "PUT", { name: newName });
//       // Update folder in local array recursively
//       updateFolderNameRecursively(contextTarget.data._id, newName);
//     }
//     updateUI();
//   } catch (err) {
//     alert("Rename failed: " + err.message);
//   }

//   contextMenu.style.display = "none";
// });

// // Delete
// document.getElementById("deleteItem").addEventListener("click", async () => {
//   if (!contextTarget) return;
//   if (contextTarget.type === "file") await deleteFile(contextTarget.data._id);
//   else await deleteFolder(contextTarget.data._id);
//   contextMenu.style.display = "none";
// });

// // Download
// document.getElementById("downloadItem").addEventListener("click", () => {
//   if (!contextTarget || contextTarget.type !== "file") return;
//   window.location.href = `/api/files/download/${contextTarget.data._id}`;
//   contextMenu.style.display = "none";
// });


// 
// ------------------------------
// CONTEXT MENU FUNCTIONS
// ------------------------------
function showContextMenu(x, y, isFolder) {
  contextMenu.style.left = x + "px";
  contextMenu.style.top = y + "px";
  contextMenu.style.display = "block";

  // Hide download for folders
  document.getElementById("downloadItem").style.display = isFolder ? "none" : "block";
}

// Hide context menu when clicking anywhere else
window.addEventListener("click", () => {
  contextMenu.style.display = "none";
});

// RENAME
document.getElementById("renameItem").addEventListener("click", async () => {
  if (!contextTarget) return;

  const newName = prompt(
    "Enter new name:",
    contextTarget.data.name || contextTarget.data.originalName
  );
  if (!newName) return;

  try {
    if (contextTarget.type === "file") {
      // Update file name on server
      await api(`/api/files/${contextTarget.data._id}`, "PUT", { name: newName });
      const file = files.find(f => f._id === contextTarget.data._id);
      if (file) file.originalName = newName;
    } else {
      // Update folder name on server
      await api(`/api/folders/rename/${contextTarget.data._id}`, "PUT", { name: newName });
      updateFolderNameRecursively(contextTarget.data._id, newName);
    }
    updateUI();
  } catch (err) {
    alert("Rename failed: " + err.message);
  }

  contextMenu.style.display = "none";
});

// DELETE
document.getElementById("deleteItem").addEventListener("click", async () => {
  if (!contextTarget) return;

  if (contextTarget.type === "file") await deleteFile(contextTarget.data._id);
  else await deleteFolder(contextTarget.data._id);

  contextMenu.style.display = "none";
});

// DOWNLOAD
document.getElementById("downloadItem").addEventListener("click", () => {
  if (!contextTarget || contextTarget.type !== "file") return;

  window.location.href = `/api/files/download/${contextTarget.data._id}`;
  contextMenu.style.display = "none";
});





// INIT
loadFolder();
