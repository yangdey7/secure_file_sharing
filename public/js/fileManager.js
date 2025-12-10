// ------------------------------
// GLOBAL STATE
// ------------------------------
let currentFolder = null; // null = root
let folders = [];
let files = [];

const fileManagerDiv = document.getElementById("fileManager");
const fileCount = document.getElementById("fileCount");
const totalSize = document.getElementById("totalSize");
const progressBar = document.getElementById("progress");
const progressText = document.getElementById("progressText");
const folderPath = document.getElementById("folderPath");

const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const createFolderBtn = document.getElementById("createFolderBtn");

const MAX_STORAGE = 256 * 1024 * 1024 * 1024; // 256GB total

// ------------------------------
// HELPER – Fetch wrapper with token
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
    ? "/api/folders"        // root folder
    : `/api/folders/${folderId}`;

  const data = await api(endpoint);
  

  folders = data.folders;
  files = data.files;

  updateUI();
}


// ------------------------------
// RENDER UI
// ------------------------------
function updateUI() {
  renderFolderPath();
  renderFileManager();
  renderStats();
}

// ------------------------------
// DISPLAY CURRENT PATH
// ------------------------------
function renderFolderPath() {
  if (currentFolder === null) {
    folderPath.textContent = "📂 /";
  } else {
    folderPath.textContent = `📂 /Folder-${currentFolder}`;
  }
}

// ------------------------------
// DISPLAY FOLDERS + FILES
// ------------------------------
function renderFileManager() {
  fileManagerDiv.innerHTML = "";

  if (folders.length === 0 && files.length === 0) {
    fileManagerDiv.innerHTML = "<p>No files uploaded yet.</p>";
    return;
  }

  folders.forEach((f) => {
    const div = document.createElement("div");
    div.classList.add("file-item");

    div.innerHTML = `
      <div onclick="loadFolder('${f._id}')" class="file-icon">📁</div>
      <p>${f.name}</p>
      <button onclick="deleteFolder('${f._id}')" class="delete-btn">🗑</button>
    `;

    fileManagerDiv.appendChild(div);
  });

  files.forEach((f) => {
    const div = document.createElement("div");
    div.classList.add("file-item");

    div.innerHTML = `
      <div class="file-icon">📄</div>
      <p>${f.originalName}</p>
      <a href="/api/files/download/${f._id}" class="download-btn">⬇ Download</a>
      <button onclick="deleteFile('${f._id}')" class="delete-btn">🗑</button>
    `;

    fileManagerDiv.appendChild(div);
  });
}

// ------------------------------
// STATS (COUNT + STORAGE)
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

  await api("/api/folders/create", "POST", {
    name,
    parent: currentFolder,
  });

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
// FILE UPLOAD (DRAG & DROP)
// ------------------------------
dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");

  const files = e.dataTransfer.files;
  uploadFiles(files);
});

fileInput.addEventListener("change", (e) => uploadFiles(e.target.files));

async function uploadFiles(selectedFiles) {
  if (!selectedFiles || selectedFiles.length === 0) return;

  for (let file of selectedFiles) {
    if (file.size > 5 * 1024 * 1024) {
      alert(file.name + " exceeds 5MB limit!");
      continue;
    }

    const form = new FormData();
    form.append("file", file);

    if (currentFolder) {
      form.append("folder", currentFolder); // only append if exists
    }

    try {
      const response = await api("/api/files/upload", "POST", form, true);
      console.log("Upload response:", response);
    } catch (err) {
      console.error("Upload error:", err);
      alert("Upload failed: " + err.message);
    }
  }

  // allow selecting the same file again without needing a double-click
  fileInput.value = "";
  loadFolder(currentFolder);
}




// ------------------------------
// INIT
// ------------------------------
loadFolder(); // Load root on start
