const loginView = document.getElementById("login-view");
const workspaceView = document.getElementById("workspace-view");
const loginForm = document.getElementById("login-form");
const loginMessage = document.getElementById("login-message");

const roleNames = {
  super_admin: "SUPER ADMIN SERUMPUN",
  admin_event: "ADMIN EVENT (UTAMA)",
  admin_pendaftaran: "ADMIN PENDAFTARAN",
  admin_keuangan: "ADMIN KEUANGAN",
  staff: "PETUGAS EVENT"
};
const staffRoleNames = {
  dewan_gelanggang: "Dewan Gelanggang",
  operator_teknis: "Operator Teknis",
  operator_timer: "Operator Timer",
  operator_monitor: "Operator Monitor",
  juri: "Juri",
  operator_streaming: "Operator Streaming"
};
let selectedEventId = null;

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers: { ...(options.headers || {}), ...(options.body ? { "Content-Type": "application/json" } : {}) }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Permintaan tidak berhasil.");
  return result;
}

function showUser(user) {
  loginView.hidden = true;
  workspaceView.hidden = false;
  document.getElementById("welcome-title").textContent = user.display_name || user.username;
  const contextRole = user.login_context?.role;
  document.getElementById("role-label").textContent = contextRole ? (staffRoleNames[contextRole] || roleNames[user.role] || "PENGGUNA INTERNAL") : (roleNames[user.role] || "PENGGUNA INTERNAL");
  document.getElementById("super-admin-panel").hidden = user.role !== "super_admin";
  document.getElementById("admin-panel").hidden = user.role !== "admin_event";
  document.getElementById("staff-panel").hidden = user.role !== "staff";
  document.getElementById("admin-pendaftaran-panel").hidden = user.role !== "admin_pendaftaran";
  document.getElementById("admin-keuangan-panel").hidden = user.role !== "admin_keuangan";
  if (user.role === "super_admin") loadAdminEvents();
  if (user.role === "admin_event") loadEvents();
  if (user.role === "admin_pendaftaran") loadAssignedAdminEvents("admin-pendaftaran-events");
  if (user.role === "admin_keuangan") loadAssignedAdminEvents("admin-keuangan-events");
}


async function loadAssignedAdminEvents(targetId) {
  const list=document.getElementById(targetId); if(!list) return;
  try {
    const result=await api("/api/auth/events"); list.replaceChildren();
    if(!result.events.length){list.textContent="Belum ada kejuaraan yang ditugaskan.";return;}
    result.events.forEach(event=>{const row=document.createElement("article");row.className="data-row";const info=document.createElement("div");const name=document.createElement("strong");name.textContent=event.name;const status=document.createElement("span");status.textContent=event.status;info.append(name,status);row.append(info);list.append(row);});
  } catch(error){list.textContent=error.message;}
}
async function loadEventAdmins(event) {
  const list=document.getElementById("event-admin-list"); if(!list) return;
  try {
    const result=await api("/api/auth/events/"+encodeURIComponent(event.id)+"/admin-accounts"); list.replaceChildren();
    if(!result.users.length){list.textContent="Belum ada Admin Pendaftaran atau Admin Keuangan.";return;}
    result.users.forEach(user=>{const row=document.createElement("article");row.className="data-row";const info=document.createElement("div");const name=document.createElement("strong");name.textContent=user.display_name||user.username;const detail=document.createElement("span");detail.textContent="@"+user.username+" · "+(roleNames[user.role]||user.role);info.append(name,detail);row.append(info);list.append(row);});
  }catch(error){list.textContent=error.message;}
}

async function loadArenas(event) {
  const list=document.getElementById('arena-list'); if(!list) return;
  try {
    const result=await api('/api/auth/events/'+encodeURIComponent(event.id)+'/arenas'); list.replaceChildren();
    if(!result.arenas.length){const p=document.createElement('p');p.className='empty-state';p.textContent='Belum ada gelanggang.';list.append(p);return;}
    result.arenas.forEach(arena=>{
      const row=document.createElement('article');row.className='data-row';
      const info=document.createElement('div');const name=document.createElement('strong');name.textContent=arena.name;
      const detail=document.createElement('span');detail.textContent=arena.judge_count+' slot juri';info.append(name,detail);
      const field=document.createElement('input');field.type='number';field.min='1';field.max='10';field.value=arena.judge_count;
      const save=document.createElement('button');save.type='button';save.className='button-secondary small-button';save.textContent='SIMPAN';
      save.addEventListener('click',async()=>{try{await api('/api/auth/events/'+encodeURIComponent(event.id)+'/arenas/'+encodeURIComponent(arena.id),{method:'PATCH',body:JSON.stringify({judge_count:Number(field.value)})});await loadArenas(event);}catch(error){setMessage('arena-message',error.message,true);}});
      row.append(info,field,save);list.append(row);
    });
  }catch(error){list.textContent=error.message;}
}

function setMessage(id, message, isError = false) {
  const element = document.getElementById(id);
  element.textContent = message;
  element.classList.toggle("error-message", isError);
}

async function checkServer() {
  const target = document.getElementById("system-version");
  try {
    const result = await api("/api/health");
    target.textContent = `SERVER AKTIF · v${result.version} · SQLITE ${result.database.toUpperCase()}`;
  } catch {
    target.textContent = "STATUS SERVER TIDAK TERSEDIA";
  }
}

async function loadAdminEvents() {
  const list = document.getElementById("admin-event-list");
  try {
    const result = await api("/api/auth/admin-accounts");
    list.replaceChildren();
    if (!result.users.length) {
      list.innerHTML = '<p class="empty-state">Belum ada akun administrator.</p>';
      return;
    }
    result.users.forEach((user) => {
      const item = document.createElement("article");
      item.className = "data-row";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = user.display_name || user.username;
      const username = document.createElement("span");
      username.textContent = "@" + user.username + " · " + (roleNames[user.role] || user.role);
      info.append(name, username);
      const state = document.createElement("span");
      state.className = Number(user.is_active) === 1 ? "status-active" : "status-inactive";
      state.textContent = Number(user.is_active) === 1 ? "AKTIF" : "NONAKTIF";
      item.append(info, state);
      list.append(item);
    });
  } catch (error) {
    list.textContent = error.message;
  }
}

async function loadEvents() {
  const list = document.getElementById("event-list");
  try {
    const result = await api("/api/auth/events");
    list.replaceChildren();
    if (!result.events.length) {
      list.innerHTML = '<p class="empty-state">Belum ada kejuaraan. Buat kejuaraan pertama.</p>';
      return;
    }
    result.events.forEach((event) => {
      const item = document.createElement("article");
      item.className = "event-row";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = event.name;
      const dates = document.createElement("span");
      dates.textContent = [event.starts_on, event.ends_on].filter(Boolean).join(" — ") || "Tanggal belum ditentukan";
      info.append(name, dates);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button-secondary small-button";
      button.textContent = selectedEventId === event.id ? "TERPILIH" : "KELOLA PETUGAS";
      button.addEventListener("click", () => selectEvent(event));
      item.append(info, button);
      list.append(item);
    });
    if (selectedEventId && result.events.some((event) => event.id === selectedEventId)) {
      const selected = result.events.find((event) => event.id === selectedEventId);
      await loadStaff(selected);
    } else {
      selectedEventId = null;
      document.getElementById("staff-section").hidden = true;
    }
  } catch (error) {
    list.textContent = error.message;
  }
}

async function selectEvent(event) {
  selectedEventId = event.id;
  document.getElementById("staff-section").hidden = false;
  document.getElementById("selected-event-title").textContent = event.name;
  await loadStaff(event);
  await loadEventAdmins(event);
  document.getElementById('arena-config-section').hidden=false;
  await loadArenas(event);
  loadEvents();
}

async function loadStaff(event) {
  const list = document.getElementById("staff-list");
  document.getElementById("staff-section").hidden = false;
  document.getElementById("selected-event-title").textContent = event.name;
  try {
    const result = await api(`/api/auth/events/${encodeURIComponent(event.id)}/staff`);
    list.replaceChildren();
    if (!result.staff.length) {
      list.innerHTML = '<p class="empty-state">Belum ada petugas yang dibuat untuk kejuaraan ini.</p>';
    } else {
      result.staff.forEach((staff) => {
      const item = document.createElement("article");
      item.className = "data-row";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = staff.display_name || staff.username;
      const detail = document.createElement("span");
      detail.textContent = `@${staff.username} · ${staffRoleNames[staff.role] || staff.role}`;
      info.append(name, detail);
      const state = document.createElement("span");
      state.className = Number(staff.is_active) === 1 ? "status-active" : "status-inactive";
      state.textContent = Number(staff.is_active) === 1 ? "AKTIF" : "NONAKTIF";
      item.append(info, state);
      list.append(item);
      });
    }
  } catch (error) {
    list.textContent = error.message;
  }
  await loadReusableStaffAccounts();
}

async function loadReusableStaffAccounts() {
  const select = document.getElementById("reuse-staff-account");
  const message = document.getElementById("reuse-staff-message");
  try {
    const result = await api("/api/auth/staff-accounts");
    select.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = result.users.length ? "Pilih akun petugas" : "Belum ada akun petugas yang dapat digunakan ulang";
    select.append(placeholder);
    result.users.forEach((user) => {
      const option = document.createElement("option");
      option.value = user.id;
      option.textContent = `${user.display_name || user.username} (@${user.username})`;
      select.append(option);
    });
    select.disabled = result.users.length === 0;
    if (message) message.textContent = "";
  } catch (error) {
    select.replaceChildren();
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Daftar akun tidak dapat dimuat";
    select.append(option);
    select.disabled = true;
    if (message) setMessage("reuse-staff-message", error.message, true);
  }
}

let chosenLoginRole = "";
let selectedEventStreaming = false;
const eventSelect = document.getElementById("login-event");
const arenaSelect = document.getElementById("login-arena");
const judgeSelect = document.getElementById("login-judge");
const arenaStep = document.getElementById("arena-step");
const judgeStep = document.getElementById("judge-step");
const eventStep = document.getElementById("event-step");
const roleStep = document.getElementById("login-role-grid").closest(".login-step");
const credentialsStep = document.getElementById("login-credentials");
const loginSubmit = document.getElementById("login-submit");
const changeRoleButton = document.getElementById("change-role");

document.querySelectorAll(".role-option").forEach((button) => button.addEventListener("click", () => {
  if (button.dataset.role === "operator_streaming" && !selectedEventStreaming) return;
  chosenLoginRole = button.dataset.role;
  document.querySelectorAll(".role-option").forEach((item) => item.classList.toggle("selected", item === button));
  const directAdmin = ["admin_event","admin_pendaftaran","admin_keuangan"].includes(chosenLoginRole);
  eventStep.hidden = directAdmin;
  eventSelect.required = !directAdmin;
  const needsArena = !directAdmin;
  arenaStep.hidden = !needsArena;
  judgeStep.hidden = chosenLoginRole !== "juri";
  arenaSelect.required = needsArena && chosenLoginRole !== "operator_streaming";
  const allOption = arenaSelect.querySelector('option[value="__all__"]');
  if (chosenLoginRole === "operator_streaming" && selectedEventStreaming && !allOption) {
    const option = document.createElement("option");
    option.value = "__all__";
    option.textContent = "Semua Gelanggang";
    arenaSelect.append(option);
  } else if (chosenLoginRole !== "operator_streaming" && allOption) {
    allOption.remove();
  }
  document.getElementById("login-judge").required = chosenLoginRole === "juri";
  const pinMode = !directAdmin;
  document.querySelector("label[for=password]").textContent = pinMode ? "PIN" : "PASSWORD";
  document.getElementById("password").inputMode = pinMode ? "numeric" : "text";

  // Setelah kartu dipilih, kartu disembunyikan dan form login tampil di tempatnya.
  roleStep.hidden = true;
  credentialsStep.hidden = false;
  loginSubmit.hidden = false;
  changeRoleButton.hidden = false;
  loginMessage.textContent = "";
}));

changeRoleButton.addEventListener("click", () => {
  chosenLoginRole = "";
  roleStep.hidden = false;
  eventStep.hidden = true;
  arenaStep.hidden = true;
  judgeStep.hidden = true;
  credentialsStep.hidden = true;
  loginSubmit.hidden = true;
  changeRoleButton.hidden = true;
  eventSelect.required = false;
  arenaSelect.required = false;
  judgeSelect.required = false;
  loginForm.reset();
  document.querySelectorAll(".role-option").forEach((item) => item.classList.remove("selected"));
  loginMessage.textContent = "";
});
async function loadLoginEvents() {
  try {
    const result = await api("/api/auth/login-options");
    eventSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = result.events.length ? "Pilih event aktif" : "Belum ada event tersedia";
    eventSelect.append(placeholder);
    result.events.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.name;
      option.dataset.streaming = Number(item.streaming_enabled) === 1 ? "1" : "0";
      eventSelect.append(option);
    });
  } catch (error) {
    eventSelect.innerHTML = '<option value="">Daftar event tidak dapat dimuat</option>';
    loginMessage.textContent = error.message;
  }
}
eventSelect.addEventListener("change", async () => {
  selectedEventStreaming = eventSelect.selectedOptions[0]?.dataset.streaming === "1";
  const streamingButton = document.querySelector('[data-role="operator_streaming"]');
  streamingButton.hidden = !selectedEventStreaming;
  if (chosenLoginRole === "operator_streaming" && !selectedEventStreaming) {
    chosenLoginRole = "";
    document.querySelectorAll(".role-option").forEach((item) => item.classList.remove("selected"));
  }
  if (!chosenLoginRole) {
    arenaStep.hidden = true;
    judgeStep.hidden = true;
    arenaSelect.required = false;
    document.getElementById("login-judge").required = false;
  }
  arenaSelect.innerHTML = '<option value="">Memuat gelanggang...</option>';
  if (!eventSelect.value) return;
  try {
    const result = await api("/api/auth/login-options?event_id=" + encodeURIComponent(eventSelect.value));
    arenaSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Pilih gelanggang";
    arenaSelect.append(placeholder);
    result.arenas.forEach((arena) => {
      const option = document.createElement("option");
      option.value = arena.id;
      option.textContent = arena.name + " (" + arena.judge_count + " Juri)";
      option.dataset.judgeCount = String(arena.judge_count);
      arenaSelect.append(option);
    });
    if (chosenLoginRole === "operator_streaming" && selectedEventStreaming) {
      const allOption = document.createElement("option");
      allOption.value = "__all__";
      allOption.textContent = "Semua Gelanggang";
      arenaSelect.append(allOption);
    }
  } catch (error) {
    arenaSelect.innerHTML = '<option value="">Gelanggang gagal dimuat</option>';
    loginMessage.textContent = error.message;
  }
});
async function refreshJudgeSlots() {
  judgeSelect.replaceChildren();
  const first = document.createElement("option"); first.value = ""; first.textContent = "Pilih nomor juri"; judgeSelect.append(first);
  const count = Number(arenaSelect.selectedOptions[0]?.dataset.judgeCount || 0);
  if (!count || !eventSelect.value || !arenaSelect.value) return;
  try {
    const status = await api("/api/auth/login-options?event_id=" + encodeURIComponent(eventSelect.value));
    const locked = new Set(status.locked_judges.filter(x => x.arena_id === arenaSelect.value).map(x => Number(x.judge_number)));
    for (let n=1; n<=count; n++) { const option=document.createElement("option"); option.value=String(n); option.textContent=locked.has(n) ? "TERKUNCI - Juri "+n : "Juri "+n; option.disabled=locked.has(n); judgeSelect.append(option); }
  } catch(error) { loginMessage.textContent=error.message; }
}
arenaSelect.addEventListener("change", refreshJudgeSlots);
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = document.getElementById("login-submit");
  submit.disabled = true;
  loginMessage.textContent = "Memeriksa akun dan penugasan...";
  try {
    const result = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        portal: "user",
        event_id: eventSelect.value,
        requested_role: chosenLoginRole,
        arena_id: arenaSelect.value,
        judge_number: document.getElementById("login-judge").value,
        username: loginForm.elements.username.value,
        password: loginForm.elements.password.value
      })
    });
    loginForm.reset();
    chosenLoginRole = "";
    document.querySelectorAll(".role-option").forEach((item) => item.classList.remove("selected"));
    loginMessage.textContent = "";
    showUser(result.user);
  } catch (error) {
    loginMessage.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("admin-event-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector("button");
  submit.disabled = true;
  try {
    const body = Object.fromEntries(new FormData(form).entries());
    await api("/api/auth/admin-accounts", { method: "POST", body: JSON.stringify(body) });
    form.reset();
    setMessage("admin-event-message", "Akun administrator berhasil dibuat.");
    await loadAdminEvents();
  } catch (error) {
    setMessage("admin-event-message", error.message, true);
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("refresh-admins").addEventListener("click", loadAdminEvents);

document.getElementById('arena-form').addEventListener('submit',async event=>{
  event.preventDefault();if(!selectedEventId)return setMessage('arena-message','Pilih kejuaraan dahulu.',true);
  const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;
  try{const body=Object.fromEntries(new FormData(form).entries());body.judge_count=Number(body.judge_count);
    await api('/api/auth/events/'+encodeURIComponent(selectedEventId)+'/arenas',{method:'POST',body:JSON.stringify(body)});
    form.reset();document.getElementById('arena-judge-count').value='10';setMessage('arena-message','Gelanggang ditambahkan.');await loadArenas({id:selectedEventId});
  }catch(error){setMessage('arena-message',error.message,true);}finally{button.disabled=false;}
});


document.getElementById("event-admin-form").addEventListener("submit",async event=>{
  event.preventDefault(); if(!selectedEventId)return setMessage("event-admin-message","Pilih kejuaraan dahulu.",true);
  const form=event.currentTarget,button=form.querySelector("button");button.disabled=true;
  try{const body=Object.fromEntries(new FormData(form).entries());await api("/api/auth/events/"+encodeURIComponent(selectedEventId)+"/admin-accounts",{method:"POST",body:JSON.stringify(body)});form.reset();setMessage("event-admin-message","Akun admin berhasil dibuat dan ditugaskan.");await loadEventAdmins({id:selectedEventId});}
  catch(error){setMessage("event-admin-message",error.message,true);}finally{button.disabled=false;}
});

document.getElementById("event-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector("button");
  submit.disabled = true;
  try {
    const body = Object.fromEntries(new FormData(form).entries());
    await api("/api/auth/events", { method: "POST", body: JSON.stringify(body) });
    form.reset();
    setMessage("event-message", "Kejuaraan berhasil dibuat.");
    await loadEvents();
  } catch (error) {
    setMessage("event-message", error.message, true);
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("staff-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!selectedEventId) return setMessage("staff-message", "Pilih kejuaraan terlebih dahulu.", true);
  const form = event.currentTarget;
  const submit = form.querySelector("button");
  submit.disabled = true;
  try {
    const body = Object.fromEntries(new FormData(form).entries());
    if (!body.arena_id) delete body.arena_id;
    await api(`/api/auth/events/${encodeURIComponent(selectedEventId)}/staff`, {
      method: "POST", body: JSON.stringify(body)
    });
    form.reset();
    setMessage("staff-message", "Akun petugas berhasil dibuat dan ditugaskan.");
    const selected = { id: selectedEventId, name: document.getElementById("selected-event-title").textContent };
    await loadStaff(selected);
  } catch (error) {
    setMessage("staff-message", error.message, true);
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("reuse-staff-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!selectedEventId) return setMessage("reuse-staff-message", "Pilih kejuaraan terlebih dahulu.", true);
  const form = event.currentTarget;
  const submit = form.querySelector("button");
  submit.disabled = true;
  try {
    const body = Object.fromEntries(new FormData(form).entries());
    await api(`/api/auth/events/${encodeURIComponent(selectedEventId)}/staff/assign-existing`, {
      method: "POST", body: JSON.stringify(body)
    });
    form.reset();
    setMessage("reuse-staff-message", "Akun petugas berhasil ditugaskan ke kejuaraan ini.");
    const selected = { id: selectedEventId, name: document.getElementById("selected-event-title").textContent };
    await loadStaff(selected);
  } catch (error) {
    setMessage("reuse-staff-message", error.message, true);
  } finally {
    submit.disabled = false;
  }
});

document.getElementById("logout-button").addEventListener("click", async () => {
  try {
    await api("/api/auth/logout", { method: "POST" });
  } catch {}
  selectedEventId = null;
  workspaceView.hidden = true;
  loginView.hidden = false;
  loginMessage.textContent = "Anda telah keluar dari sistem.";
});

async function checkSession() {
  try {
    const result = await api("/api/auth/me");
    showUser(result.user);
  } catch {}
}
checkServer();
loadLoginEvents();
checkSession();
