(async () => {
  const response = await fetch("/api/auth/me", { credentials: "same-origin" });
  const data = await response.json();
  if (!data.user) return location.assign("/auth/login.html");
  const p = document.getElementById("profile");
  p.textContent = `${data.user.name} · ${data.user.email} · ${data.user.role}`;
  const logout = document.querySelector("[data-logout]");
  logout.addEventListener("click", async () => {
    const result = await fetch("/api/auth/logout", { method:"POST", credentials:"same-origin", headers:{"X-CSRF-Token":data.csrfToken} });
    if (result.ok) location.assign("/auth/login.html");
  });
})();
