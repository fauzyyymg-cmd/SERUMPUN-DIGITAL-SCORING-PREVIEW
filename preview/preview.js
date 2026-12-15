const navItems = [...document.querySelectorAll("[data-view]")];
const views = [...document.querySelectorAll(".section-view")];

function showView(name) {
  views.forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === name));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navItems.forEach((item) => item.addEventListener("click", () => showView(item.dataset.view)));
document.querySelectorAll("[data-go]").forEach((item) => {
  item.addEventListener("click", () => showView(item.dataset.go));
});

const toggleForm = document.getElementById("toggle-event-form");
const formPanel = document.getElementById("event-form-panel");
toggleForm.addEventListener("click", () => {
  formPanel.classList.toggle("open");
  toggleForm.textContent = formPanel.classList.contains("open") ? "TUTUP FORM" : "+ TAMBAH KEJUARAAN";
});

document.getElementById("demo-event-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("demo-event-name").value.trim();
  const date = document.getElementById("demo-event-date").value;
  if (!name || !date) return;
  const row = document.createElement("tr");
  const nameCell = document.createElement("td");
  const nameStrong = document.createElement("strong");
  nameStrong.textContent = name;
  const id = document.createElement("small");
  id.textContent = "ID: DEMO-BARU";
  nameCell.append(nameStrong, id);
  const dateCell = document.createElement("td");
  dateCell.textContent = new Date(date + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  const arenaCell = document.createElement("td");
  arenaCell.textContent = "0";
  const statusCell = document.createElement("td");
  const status = document.createElement("span");
  status.className = "status draft";
  status.textContent = "SIMULASI";
  statusCell.append(status);
  row.append(nameCell, dateCell, arenaCell, statusCell);
  document.getElementById("event-table").prepend(row);
  event.currentTarget.reset();
  formPanel.classList.remove("open");
  toggleForm.textContent = "+ TAMBAH KEJUARAAN";
});
