// ===================== FILE MANAGER LOGIC =====================
let root = { name: "/", type: "folder", contents: [] };
let currentFolder = root;
const fileManager = document.getElementById("fileManager");
const folderPath = document.getElementById("folderPath");
const createFolderBtn = document.getElementById("createFolderBtn");
const backBtn = document.getElementById("backBtn");

// Update file display
function renderFolder(folder) {
  fileManager.innerHTML = "";

  if (folder.contents.length === 0) {
    fileManager.innerHTML = "<p>No files or folders here.</p>";
    return;
  }

  folder.contents.forEach(item => {
    const card = document.createElement("div");
    card.classList.add("file-card");
    if (item.type === "folder") card.classList.add("folder-card");

    card.innerHTML = `
      <div class="file-icon">${item.type === "folder" ? "📁" : "📄"}</div>
      <div class="file-name">${item.name}</div>
      ${item.type === "file" ? `<div class="file-size">${item.size.toFixed(2)} MB</div>` : ""}
    `;

    card.addEventListener("click", () => {
      if (item.type === "folder") {
        currentFolder = item;
        folderPath.textContent += item.name + "/";
        backBtn.style.display = "inline-block";
        renderFolder(currentFolder);
      }
    });

    fileManager.appendChild(card);
  });
}

// Add new folder
createFolderBtn.addEventListener("click", () => {
  const folderName = prompt("Enter folder name:");
  if (folderName) {
    const exists = currentFolder.contents.some(f => f.name === folderName && f.type === "folder");
    if (exists) {
      alert("A folder with this name already exists!");
      return;
    }
    currentFolder.contents.push({ name: folderName, type: "folder", contents: [] });
    renderFolder(currentFolder);
  }
});

// Back button (go to parent folder)
backBtn.addEventListener("click", () => {
  if (currentFolder === root) return;
  const path = folderPath.textContent.split("/").filter(Boolean);
  path.pop();
  folderPath.textContent = "📂 /" + (path.length ? path.join("/") + "/" : "");
  let temp = root;
  for (let i = 1; i < path.length; i++) {
    temp = temp.contents.find(f => f.name === path[i] && f.type === "folder");
  }
  currentFolder = temp;
  if (currentFolder === root) backBtn.style.display = "none";
  renderFolder(currentFolder);
});

// Integrate uploaded files into manager
function updateStorage(files) {
  files.forEach(file => {
    totalFiles++;
    totalBytes += file.size / (1024 * 1024); // convert bytes → MB

    // Store in current folder
    currentFolder.contents.push({
      name: file.name,
      size: file.size / (1024 * 1024),
      type: "file"
    });
  });

  fileCount.textContent = totalFiles;
  totalSize.textContent = `${totalBytes.toFixed(2)} MB`;

  const usedPercent = (totalBytes / (totalCapacity * 1024)) * 100;
  progressBar.style.width = `${Math.min(usedPercent, 100)}%`;
  progressText.textContent = `${usedPercent.toFixed(2)}% of 256 GB used`;

  renderFolder(currentFolder);
}

// When Manage tab is opened, refresh display
manageTab.addEventListener("click", () => {
  renderFolder(currentFolder);
});
