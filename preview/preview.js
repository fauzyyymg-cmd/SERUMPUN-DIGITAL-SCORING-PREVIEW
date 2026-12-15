const loginView = document.getElementById("preview-login");
const dashboardView = document.getElementById("preview-dashboard");

document.getElementById("show-dashboard").addEventListener("click", () => {
  loginView.hidden = true;
  dashboardView.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

document.getElementById("back-login").addEventListener("click", () => {
  dashboardView.hidden = true;
  loginView.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
