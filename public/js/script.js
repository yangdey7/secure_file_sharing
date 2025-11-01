const uploadTab = document.getElementById("uploadTab");
const manageTab = document.getElementById("manageTab");
const uploadSection = document.getElementById("uploadSection");
const manageSection = document.getElementById("manageSection");
const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");

const fileCount = document.getElementById("fileCount");
const totalSize = document.getElementById("totalSize");
const progressBar = document.getElementById("progress");
const progressText = document.getElementById("progressText");

let totalFiles = 0;
let totalBytes = 0;
const totalCapacity = 256 * 1024; // 256 GB in MB

// Tab switching
uploadTab.addEventListener("click", () => {
  uploadTab.classList.add("active");
  manageTab.classList.remove("active");
  uploadSection.classList.add("active");
  manageSection.classList.remove("active");
});

manageTab.addEventListener("click", () => {
  manageTab.classList.add("active");
  uploadTab.classList.remove("active");
  manageSection.classList.add("active");
  uploadSection.classList.remove("active");
});

// File upload logic
dropZone.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files);
  updateStorage(files);
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.style.borderColor = "#22c55e";
});

dropZone.addEventListener("dragleave", () => {
  dropZone.style.borderColor = "#ccc";
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.style.borderColor = "#ccc";
  const files = Array.from(e.dataTransfer.files);
  updateStorage(files);
});

function updateStorage(files) {
  files.forEach(file => {
    totalFiles++;
    totalBytes += file.size / (1024 * 1024); // convert bytes → MB
  });

  fileCount.textContent = totalFiles;
  totalSize.textContent = `${totalBytes.toFixed(2)} MB`;

  const usedPercent = (totalBytes / (totalCapacity * 1024)) * 100;
  progressBar.style.width = `${Math.min(usedPercent, 100)}%`;
  progressText.textContent = `${usedPercent.toFixed(2)}% of 256 GB used`;
}

// User avatar dropdown and logout
const userAvatar = document.getElementById("userAvatar");
const logoutDropdown = document.getElementById("logoutDropdown");
const logoutBtn = document.getElementById("logoutBtn");

userAvatar.addEventListener("click", () => {
  logoutDropdown.style.display =
    logoutDropdown.style.display === "block" ? "none" : "block";
});

window.addEventListener("click", (e) => {
  if (!userAvatar.contains(e.target) && !logoutDropdown.contains(e.target)) {
    logoutDropdown.style.display = "none";
  }
});

logoutBtn.addEventListener("click", () => {
  window.location.href = "login.html";
});
