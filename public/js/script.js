document.addEventListener("DOMContentLoaded", () => {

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
        await fetch("http://localhost:3000/api/auth/logout", {
          method: "POST",
          credentials: "include"
        });
        window.location.href = "login.html";
      } catch (error) {
        console.error("Logout failed:", error);
      }
    });
  }

  // ========================= TABS =========================
  const uploadTab = document.getElementById("uploadTab");
  const manageTab = document.getElementById("manageTab");

  const uploadSection = document.getElementById("uploadSection");
  const manageSection = document.getElementById("manageSection");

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
