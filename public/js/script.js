// ========================= STORAGE OVERVIEW =========================
// async function updateStorageOverview() {
//   function formatStorage(mb) {
//     return mb >= 1024 ? (mb / 1024).toFixed(2) + " GB" : mb.toFixed(2) + " MB";
//   }

//   try {
//     const response = await fetch("/api/user/storage", { credentials: "include" });
//     if (!response.ok) throw new Error("Failed to fetch storage info");

//     const data = await response.json();
//     const { totalFiles, usedStorageMB, totalStorageMB } = data;

//     // Update HTML elements
//     const fileCountEl = document.getElementById("fileCount");
//     const totalSizeEl = document.getElementById("totalSize");
//     const availableStorageEl = document.getElementById("availableStorage");
//     const progressEl = document.getElementById("progress");
//     const progressTextEl = document.getElementById("progressText");

//     if (fileCountEl) fileCountEl.textContent = totalFiles;
//     if (totalSizeEl) totalSizeEl.textContent = formatStorage(usedStorageMB);
//     if (availableStorageEl) availableStorageEl.textContent = formatStorage(totalStorageMB - usedStorageMB);

//     const percentUsed = (usedStorageMB / totalStorageMB) * 100;
//     if (progressEl) progressEl.style.width = `${percentUsed}%`;
//     if (progressTextEl) progressTextEl.textContent = `${percentUsed.toFixed(1)}% of ${formatStorage(totalStorageMB)} used`;

//     // Optional: Change progress bar color based on usage
//     if (progressEl) {
//       if (percentUsed >= 90) {
//         progressEl.style.backgroundColor = "#e74c3c"; // red
//       } else if (percentUsed >= 70) {
//         progressEl.style.backgroundColor = "#f1c40f"; // yellow
//       } else {
//         progressEl.style.backgroundColor = "#2ecc71"; // green
//       }
//     }
//   } catch (err) {
//     console.error("Error updating storage:", err);
//   }
// }

async function updateStorageOverview() {
  try {
    // Fetch storage info from backend
    const response = await fetch("/api/users/storage", { credentials: "include" });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();

    // Destructure the data
    const { totalFiles, usedStorageMB, totalStorageMB } = data;

    // Select DOM elements
    const fileCountEl = document.getElementById("fileCount");
    const totalSizeEl = document.getElementById("totalSize");
    const availableStorageEl = document.getElementById("availableStorage");
    const progressEl = document.getElementById("progress");
    const progressTextEl = document.getElementById("progressText");

    // Safety checks and update
    if (fileCountEl) fileCountEl.textContent = totalFiles;
    if (totalSizeEl) totalSizeEl.textContent = `${usedStorageMB.toFixed(2)} MB`;
    if (availableStorageEl) availableStorageEl.textContent = `${(totalStorageMB / 1024).toFixed(0)} GB`;

    // Calculate usage percentage
    const usagePercent = (usedStorageMB / totalStorageMB) * 100;

    // Update progress bar
    if (progressEl) {
      progressEl.style.width = `${usagePercent}%`;
      progressEl.style.transition = "width 0.5s ease"; // smooth animation
    }

    // Update progress text
    if (progressTextEl) {
      progressTextEl.textContent = `${usagePercent.toFixed(2)}% of ${(totalStorageMB / 1024).toFixed(0)} GB used`;
    }

  } catch (error) {
    console.error("Error updating storage:", error);
  }
}


document.addEventListener("DOMContentLoaded", () => {
  updateStorageOverview();
});

// ========================= DOM CONTENT LOADED =========================
document.addEventListener("DOMContentLoaded", () => {
  // Update storage overview
  updateStorageOverview();

  // ========================= USER MENU =========================
  const userAvatar = document.getElementById("userAvatar");
  const logoutDropdown = document.getElementById("logoutDropdown");
  const logoutBtn = document.getElementById("logoutBtn");

  if (userAvatar && logoutDropdown) {
    userAvatar.addEventListener("click", (event) => {
      event.stopPropagation();
      logoutDropdown.classList.toggle("show");
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".user-menu")) {
        logoutDropdown.classList.remove("show");
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
        window.location.href = "login.html";
      } catch (error) {
        console.error("Logout failed:", error);
      }
    });
  }

  // ========================= TABS =========================
  const uploadTab = document.getElementById("uploadTab");
  const manageTab = document.getElementById("manageTab");

  if (uploadTab) {
    uploadTab.addEventListener("click", () => {
      window.location.href = "home.html";
    });
  }

  if (manageTab) {
    manageTab.addEventListener("click", () => {
      window.location.href = "fileManager.html";
    });
  }

  // ========================= SECURITY DOT =========================
  const statusDot = document.querySelector(".status-dot");

  function pulse() {
    if (!statusDot) return;
    statusDot.classList.add("pulse");
    setTimeout(() => statusDot.classList.remove("pulse"), 1000);
  }

  setInterval(pulse, 3000);
});
