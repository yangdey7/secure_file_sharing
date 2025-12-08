document.getElementById("signupForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const username = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const confirmPassword = document.getElementById("confirmPassword").value.trim();

    if (password !== confirmPassword) {
        document.getElementById("message").style.color = "red";
        document.getElementById("message").textContent = "Passwords do not match";
        return;
    }

    const data = { username, email, password };

    try {
        const res = await fetch("http://localhost:3000/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            credentials: "include"
        });

        const result = await res.json();

        if (!res.ok) {
            document.getElementById("message").style.color = "red";
            document.getElementById("message").textContent = result.error || "Signup failed";
            return;
        }

        document.getElementById("message").style.color = "green";
        document.getElementById("message").textContent = "Account created! Redirecting...";

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1000);

    } catch (err) {
        document.getElementById("message").style.color = "red";
        document.getElementById("message").textContent = "Server error";
    }
});
