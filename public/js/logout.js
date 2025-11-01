// public/js/logout.js

document.getElementById("logoutBtn").addEventListener("click", async () => {
  try {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    const data = await response.json();
    alert(data.message);

    if (response.ok) {
      window.location.href = "login.html";
    }
  } catch (err) {
    console.error("Logout error:", err);
    alert("Error logging out. Please try again later.");
  }
});
