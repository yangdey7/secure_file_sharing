document.getElementById("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    alert("Please fill in all fields.");
    return;
  }

  console.log("Login attempted with:", email, password);
  alert("Login successful (frontend only). Redirecting...");
  window.location.href = "dashboard.html"; // create later
});
