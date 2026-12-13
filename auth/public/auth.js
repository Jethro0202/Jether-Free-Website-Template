let csrfToken = "";
async function initializeAuth() {
  const response = await fetch("/api/auth/csrf", { credentials: "same-origin" });
  const data = await response.json();
  csrfToken = data.csrfToken;
}
async function submitAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector(".message");
  const button = form.querySelector("button[type=submit]");
  message.textContent = "";
  message.classList.remove("error");
  button.disabled = true;
  try {
    const payload = Object.fromEntries(new FormData(form).entries());
    const response = await fetch(form.dataset.endpoint, {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed.");
    message.textContent = data.message || "Success.";
    if (form.dataset.redirect) setTimeout(() => location.assign(form.dataset.redirect), 500);
  } catch (error) {
    message.textContent = error.message;
    message.classList.add("error");
  } finally { button.disabled = false; }
}
document.addEventListener("DOMContentLoaded", async () => {
  await initializeAuth();
  document.querySelectorAll("form[data-endpoint]").forEach(form => form.addEventListener("submit", submitAuth));
  const tokenField = document.querySelector('[name="token"]');
  if (tokenField) tokenField.value = new URLSearchParams(location.search).get("token") || "";
  const logout = document.querySelector("[data-logout]");
  if (logout) logout.addEventListener("click", async () => {
    const r = await fetch("/api/auth/logout", { method:"POST", credentials:"same-origin", headers:{"X-CSRF-Token":csrfToken} });
    if (r.ok) location.assign("/auth/login.html");
  });
});
