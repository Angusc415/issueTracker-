import "./style.css";

/** Dev: empty (Vite proxy). Prod build: set `VITE_API_URL` (e.g. http://localhost:3000). */
const API_BASE = import.meta.env.VITE_API_URL ?? "";

const api = (path, options = {}) =>
  fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });

function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function setMsg(container, text, type) {
  const prev = container.querySelector(".msg");
  if (prev) prev.remove();
  if (!text) return;
  const m = el(`<div class="msg ${type}"></div>`);
  m.textContent = text;
  container.appendChild(m);
}

async function loadProjects() {
  const res = await api("/projects");
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

async function loadIssues() {
  const res = await api("/issues");
  if (!res.ok) throw new Error((await res.json()).error || res.statusText);
  return res.json();
}

function renderProjectsTable(projects, tbody) {
  tbody.innerHTML = "";
  if (!projects.length) {
    tbody.innerHTML =
      '<tr><td colspan="4"><p class="empty">No projects yet.</p></td></tr>';
    return;
  }
  for (const p of projects) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${p.id}</td>
      <td>${escapeHtml(String(p.name ?? ""))}</td>
      <td>${escapeHtml(String(p.description ?? ""))}</td>
      <td>${p.owner_id ?? "—"}</td>
    `;
    tbody.appendChild(tr);
  }
}

function renderIssuesTable(issues, tbody, onStatusChange) {
  tbody.innerHTML = "";
  if (!issues.length) {
    tbody.innerHTML =
      '<tr><td colspan="6"><p class="empty">No issues yet.</p></td></tr>';
    return;
  }
  for (const i of issues) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i.id}</td>
      <td>${i.project_id}</td>
      <td>${escapeHtml(String(i.title ?? ""))}</td>
      <td>${escapeHtml(String(i.description ?? ""))}</td>
      <td><span class="status-pill">${escapeHtml(String(i.status ?? ""))}</span></td>
      <td></td>
    `;
    const cell = tr.querySelector("td:last-child");
    const wrap = el(`<div class="inline-form"></div>`);
    const sel = document.createElement("select");
    for (const s of ["TODO", "IN_PROGRESS", "DONE"]) {
      const o = document.createElement("option");
      o.value = s;
      o.textContent = s;
      if (s === i.status) o.selected = true;
      sel.appendChild(o);
    }
    const btn = el(`<button type="button" class="secondary">Update</button>`);
    btn.addEventListener("click", () => onStatusChange(i.id, sel.value, btn));
    wrap.appendChild(sel);
    wrap.appendChild(btn);
    cell.appendChild(wrap);
    tbody.appendChild(tr);
  }
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildApp(root) {
  root.innerHTML = `
    <h1>Issue Tracker</h1>
    <p class="sub">Forms talk to the API on port 3000 (proxied in dev).</p>

    <section id="sec-project">
      <h2>New project</h2>
      <form id="form-project" class="form-grid cols-2">
        <label>Name <input name="name" required /></label>
        <label>Owner ID <input name="owner_id" type="number" placeholder="optional" /></label>
        <label style="grid-column: 1 / -1">Description <textarea name="description"></textarea></label>
        <div class="row-actions"><button type="submit">Create project</button></div>
      </form>
    </section>

    <section id="sec-projects-list">
      <h2>Projects</h2>
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Description</th><th>Owner</th></tr></thead>
        <tbody id="tbody-projects"></tbody>
      </table>
    </section>

    <section id="sec-issue">
      <h2>New issue</h2>
      <form id="form-issue" class="form-grid cols-2">
        <label>Project <select name="project_id" id="issue-project" required></select></label>
        <label>Created by (user id) <input name="created_by" type="number" required /></label>
        <label style="grid-column: 1 / -1">Title <input name="title" required /></label>
        <label style="grid-column: 1 / -1">Description <textarea name="description"></textarea></label>
        <label>Assigned to (user id) <input name="assigned_to" type="number" placeholder="optional" /></label>
        <div class="row-actions" style="grid-column: 1 / -1"><button type="submit">Create issue</button></div>
      </form>
    </section>

    <section id="sec-issues-list">
      <h2>Issues</h2>
      <table>
        <thead><tr><th>ID</th><th>Project</th><th>Title</th><th>Description</th><th>Status</th><th>Change</th></tr></thead>
        <tbody id="tbody-issues"></tbody>
      </table>
    </section>
  `;

  const tbodyProjects = root.querySelector("#tbody-projects");
  const tbodyIssues = root.querySelector("#tbody-issues");
  const formProject = root.querySelector("#form-project");
  const formIssue = root.querySelector("#form-issue");
  const issueProjectSelect = root.querySelector("#issue-project");
  const secProject = root.querySelector("#sec-project");
  const secIssue = root.querySelector("#sec-issue");

  async function refresh() {
    const [projects, issues] = await Promise.all([loadProjects(), loadIssues()]);
    renderProjectsTable(projects, tbodyProjects);
    issueProjectSelect.innerHTML = "";
    if (!projects.length) {
      issueProjectSelect.innerHTML =
        '<option value="">— add a project first —</option>';
      issueProjectSelect.disabled = true;
    } else {
      issueProjectSelect.disabled = false;
      for (const p of projects) {
        const o = document.createElement("option");
        o.value = String(p.id);
        o.textContent = `${p.id}: ${p.name}`;
        issueProjectSelect.appendChild(o);
      }
    }
    renderIssuesTable(issues, tbodyIssues, patchIssueStatus);
  }

  async function patchIssueStatus(id, status, btn) {
    btn.disabled = true;
    try {
      const res = await api(`/issues/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || res.statusText);
      setMsg(root.querySelector("#sec-issues-list"), `Issue #${id} updated`, "ok");
      await refresh();
    } catch (e) {
      setMsg(
        root.querySelector("#sec-issues-list"),
        e.message || String(e),
        "error"
      );
    } finally {
      btn.disabled = false;
    }
  }

  formProject.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formProject);
    const ownerRaw = fd.get("owner_id");
    const body = {
      name: fd.get("name"),
      description: fd.get("description") || null,
      owner_id:
        ownerRaw === "" || ownerRaw == null
          ? null
          : Number(ownerRaw),
    };
    try {
      const res = await api("/projects", {
        method: "POST",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || res.statusText);
      setMsg(secProject, "Project created.", "ok");
      formProject.reset();
      await refresh();
    } catch (e) {
      setMsg(secProject, e.message || String(e), "error");
    }
  });

  formIssue.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = new FormData(formIssue);
    const assignedRaw = fd.get("assigned_to");
    const body = {
      project_id: Number(fd.get("project_id")),
      title: fd.get("title"),
      description: fd.get("description") || null,
      created_by: Number(fd.get("created_by")),
      assigned_to:
        assignedRaw === "" || assignedRaw == null
          ? null
          : Number(assignedRaw),
    };
    try {
      const res = await api("/issues", {
        method: "POST",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || res.statusText);
      setMsg(secIssue, "Issue created.", "ok");
      formIssue.reset();
      await refresh();
    } catch (e) {
      setMsg(secIssue, e.message || String(e), "error");
    }
  });

  refresh().catch((e) => {
    root.insertAdjacentHTML(
      "beforeend",
      `<section><p class="msg error">Could not load data: ${escapeHtml(
        e.message || String(e)
      )}</p><p class="empty">Is the backend running on port 3000?</p></section>`
    );
  });
}

buildApp(document.getElementById("app"));
