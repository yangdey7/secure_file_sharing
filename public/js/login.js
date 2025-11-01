// public/js/login.js

document.getElementById("loginForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !password) {
    alert("Please fill in all fields.");
    return;
  }

  try {
    // Send POST request to backend
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
      alert(data.message || "Login successful!");
      // Redirect to dashboard after login
      window.location.href = "index.html"; // create this later
    } else {
      alert(data.message || "Invalid credentials. Please try again.");
    }
  } catch (err) {
    console.error("Login error:", err);
    alert("Error logging in. Please try again later.");
  }
});
