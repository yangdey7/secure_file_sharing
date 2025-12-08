const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    const data = {
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value.trim(),
    };

    try {
        const res = await fetch("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            credentials: "include" // ✅ Include HttpOnly cookie
        });

        const result = await res.json();

        if (!res.ok) {
            document.getElementById("message").textContent = result.message || "Login failed";
            document.getElementById("message").style.color = "red";
            return;
        }

        document.getElementById("message").style.color = "green";
        document.getElementById("message").textContent = "Login successful! Redirecting...";

        setTimeout(() => {
            window.location.href = "home.html";
        }, 800);

    } catch (err) {
        console.error(err);
        document.getElementById("message").textContent = "Server error";
        document.getElementById("message").style.color = "red";
    }
});
