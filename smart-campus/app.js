/* Smart Campus Collaboration System
 * Single-page app in vanilla JavaScript.
 * Data starts from data.json and is persisted in localStorage.
 */
(() => {
  'use strict';

  const STATE_KEY = 'scc_state_v1';
  const SESSION_KEY = 'scc_session_v1';

  let state = null;
  let me = null;
  let authMode = 'login';
  let navOpen = false;

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => p + Math.random().toString(36).slice(2, 9);
  const nowISO = () => new Date().toISOString();
  const norm = (s) => String(s).trim().toLowerCase();
  const parseList = (str) => [...new Set(String(str || '').split(',').map((s) => s.trim()).filter(Boolean))];
  const save = () => localStorage.setItem(STATE_KEY, JSON.stringify(state));
  const userById = (id) => state.users.find((u) => u.id === id);
  const projectById = (id) => state.projects.find((p) => p.id === id);
  const threadById = (id) => state.threads.find((t) => t.id === id);
  const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const colorFor = (id) => {
    const colors = ['#4f46e5', '#0ea5a4', '#d97706', '#db2777', '#2563eb', '#16a34a', '#7c3aed'];
    let h = 0;
    for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return colors[h % colors.length];
  };

  function ago(iso) {
    const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [name, secs] of units) {
      if (s >= secs) {
        const n = Math.floor(s / secs);
        return `${n} ${name}${n > 1 ? 's' : ''} ago`;
      }
    }
    return 'just now';
  }

  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  function notify(userId, text, link) {
    if (!userId) return;
    state.notifications.unshift({ id: uid('n'), userId, text, link, read: false, createdAt: nowISO() });
  }

  const overlap = (a, b) => {
    const set = new Set(b.map(norm));
    return a.filter((x) => set.has(norm(x)));
  };

  /* ------------------------------------------------------------------ */
  /* Recommendation engine (skills + interests)                          */
  /* ------------------------------------------------------------------ */

  // Who would be a good fit for a specific project?
  function matchUsersForProject(project) {
    return state.users
      .filter((u) => u.id !== project.ownerId && !project.members.includes(u.id))
      .map((u) => {
        const skills = overlap(u.skills, project.skillsNeeded);
        const interests = overlap(u.interests, project.tags);
        return { user: u, skills, interests, score: skills.length * 3 + interests.length };
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  // Which teammates should the current user meet?
  function recommendTeammates(user) {
    const needs = state.projects
      .filter((p) => p.ownerId === user.id && p.status === 'open')
      .flatMap((p) => p.skillsNeeded);
    return state.users
      .filter((u) => u.id !== user.id)
      .map((u) => {
        const fills = overlap(u.skills, needs);
        const sharedInterests = overlap(u.interests, user.interests);
        const sharedSkills = overlap(u.skills, user.skills);
        const score = fills.length * 3 + sharedInterests.length * 2 + sharedSkills.length;
        return { user: u, fills, sharedInterests, sharedSkills, score };
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  // Which open projects suit the current user?
  function recommendProjects(user) {
    return state.projects
      .filter((p) => p.status === 'open' && p.ownerId !== user.id && !p.members.includes(user.id))
      .map((p) => {
        const skills = overlap(user.skills, p.skillsNeeded);
        const interests = overlap(user.interests, p.tags);
        const total = p.skillsNeeded.length || 1;
        const pct = Math.min(100, Math.round(((skills.length * 3 + interests.length) / (total * 3)) * 100));
        return { project: p, skills, interests, score: skills.length * 3 + interests.length, pct };
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  /* ------------------------------------------------------------------ */
  /* Small view components                                               */
  /* ------------------------------------------------------------------ */
  const chips = (arr, cls = '') =>
    arr.length ? `<div class="chips">${arr.map((x) => `<span class="chip ${cls}">${esc(x)}</span>`).join('')}</div>` : '';

  const avatar = (u, cls = '') =>
    `<span class="avatar ${cls}" style="background:${colorFor(u.id)}" aria-hidden="true">${esc(initials(u.name))}</span>`;

  function projectCard(p, extra = '') {
    const owner = userById(p.ownerId);
    return `
      <article class="card link-card">
        <div class="meta">${esc(owner ? owner.name : 'Unknown')} · ${ago(p.createdAt)}
          <span class="chip status-${p.status}">${p.status}</span></div>
        <h3><a href="#/projects/${p.id}">${esc(p.title)}</a></h3>
        <p>${esc(p.description.length > 140 ? p.description.slice(0, 140) + '…' : p.description)}</p>
        ${chips(p.skillsNeeded)}
        <div class="meta">${p.members.length} member${p.members.length === 1 ? '' : 's'}</div>
        ${extra}
      </article>`;
  }

  function personRow(u, extraHtml = '') {
    return `
      <div class="person">
        ${avatar(u)}
        <div class="info">
          <a class="name" href="#/profile/${u.id}">${esc(u.name)}</a>
          <div class="meta">${esc(u.department)} · ${esc(u.year)}</div>
          ${chips(u.skills)}
          ${extraHtml}
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Views                                                               */
  /* ------------------------------------------------------------------ */
  function viewLogin() {
    const isLogin = authMode === 'login';
    return `
      <div class="auth-wrap">
        <div class="hero" style="text-align:center">
          <h1>Smart Campus Collaboration</h1>
          <p>Share ideas. Find teammates. Build together.</p>
        </div>
        <div class="card">
          <div class="tabs" role="tablist">
            <button type="button" data-action="auth-mode" data-mode="login" class="${isLogin ? 'active' : ''}">Log in</button>
            <button type="button" data-action="auth-mode" data-mode="register" class="${!isLogin ? 'active' : ''}">Sign up</button>
          </div>
          ${isLogin ? `<div class="demo-box"><strong>Demo account:</strong> aarav@campus.edu / password123</div>` : ''}
          <form data-form="${isLogin ? 'login' : 'register'}" novalidate>
            ${isLogin ? '' : `
              <label>Full name <input name="name" required autocomplete="name"></label>
              <label>Department <input name="department" placeholder="e.g. Computer Science" required></label>
              <label>Year
                <select name="year">
                  <option>1st Year</option><option>2nd Year</option><option>3rd Year</option>
                  <option>4th Year</option>
                </select>
              </label>`}
            <label>Email <input type="email" name="email" required autocomplete="email"></label>
            <label>Password <input type="password" name="password" required minlength="6" autocomplete="${isLogin ? 'current-password' : 'new-password'}"></label>
            ${isLogin ? '' : `
              <label>Skills <span class="hint">comma separated, e.g. Python, React, Figma</span>
                <input name="skills"></label>
              <label>Interests <span class="hint">comma separated, e.g. AI, IoT, Design</span>
                <input name="interests"></label>`}
            <p class="error" data-error></p>
            <button class="btn" type="submit">${isLogin ? 'Log in' : 'Create account'}</button>
          </form>
        </div>
      </div>`;
  }

  function viewDashboard() {
    const myProjects = state.projects.filter((p) => p.members.includes(me.id));
    const recProjects = recommendProjects(me).slice(0, 3);
    const recPeople = recommendTeammates(me).slice(0, 3);
    const latest = [...state.threads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    const unread = state.notifications.filter((n) => n.userId === me.id && !n.read).length;
    const pendingForMe = state.projects
      .filter((p) => p.ownerId === me.id)
      .reduce((n, p) => n + p.requests.filter((r) => r.status === 'pending').length, 0);

    return `
      <div class="hero">
        <h1>Hello, ${esc(me.name.split(' ')[0])} 👋</h1>
        <p>Here is what is happening on campus today.</p>
      </div>

      <div class="grid cols-3">
        <div class="card stat"><div class="num">${myProjects.length}</div><div class="label">Your projects</div></div>
        <div class="card stat"><div class="num">${pendingForMe}</div><div class="label">Join requests to review</div></div>
        <div class="card stat"><div class="num">${unread}</div><div class="label">Unread notifications</div></div>
      </div>

      <div class="section-title"><h2>Projects recommended for you</h2><a href="#/projects">Browse all</a></div>
      ${recProjects.length ? `<div class="grid cols-3">${recProjects.map((r) => projectCard(r.project, `
        <div class="meta" style="margin-top:.4rem">Skill match ${r.pct}%</div>
        <div class="progress"><span style="width:${r.pct}%"></span></div>
        ${r.skills.length ? `<div class="chips">${r.skills.map((s) => `<span class="chip match">✓ ${esc(s)}</span>`).join('')}</div>` : ''}`)).join('')}</div>`
        : `<div class="card empty">Add skills and interests to your <a href="#/profile/${me.id}">profile</a> to get recommendations.</div>`}

      <div class="two-col" style="margin-top:1.5rem">
        <div>
          <div class="section-title" style="margin-top:0"><h2>Suggested teammates</h2><a href="#/teammates">See more</a></div>
          <div class="card">
            ${recPeople.length ? recPeople.map((m) => personRow(m.user, reasonChips(m))).join('')
              : '<div class="empty">No matches yet. Update your skills and interests.</div>'}
          </div>
        </div>
        <div>
          <div class="section-title" style="margin-top:0"><h2>Latest discussions</h2><a href="#/forum">Forum</a></div>
          <div class="card">
            ${latest.map((t) => `
              <div class="person"><div class="info">
                <a class="name" href="#/forum/${t.id}">${esc(t.title)}</a>
                <div class="meta">${esc(t.category)} · ${t.replies.length} repl${t.replies.length === 1 ? 'y' : 'ies'}</div>
              </div></div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function reasonChips(m) {
    const bits = [];
    m.fills.forEach((s) => bits.push(`<span class="chip match">Can help: ${esc(s)}</span>`));
    m.sharedInterests.forEach((s) => bits.push(`<span class="chip tag">Shared interest: ${esc(s)}</span>`));
    return bits.length ? `<div class="chips">${bits.join('')}</div>` : '';
  }

  function viewProjects() {
    const allSkills = [...new Set(state.projects.flatMap((p) => p.skillsNeeded))].sort();
    return `
      <div class="page-head">
        <div><h1>Project ideas</h1><p>Find something to join, or pitch your own.</p></div>
        <a class="btn" href="#/projects/new">+ Share an idea</a>
      </div>
      <div class="filters">
        <input type="search" id="pSearch" placeholder="Search projects…" aria-label="Search projects">
        <select id="pSkill" aria-label="Filter by skill">
          <option value="">All skills</option>
          ${allSkills.map((s) => `<option>${esc(s)}</option>`).join('')}
        </select>
        <select id="pStatus" aria-label="Filter by status">
          <option value="">Any status</option><option value="open">Open</option><option value="closed">Closed</option>
        </select>
      </div>
      <div id="projectList" class="grid cols-2">${projectListHtml()}</div>`;
  }

  function projectListHtml() {
    const q = norm(document.getElementById('pSearch')?.value || '');
    const skill = document.getElementById('pSkill')?.value || '';
    const status = document.getElementById('pStatus')?.value || '';
    const list = state.projects
      .filter((p) => !status || p.status === status)
      .filter((p) => !skill || p.skillsNeeded.map(norm).includes(norm(skill)))
      .filter((p) => !q || norm(p.title + ' ' + p.description + ' ' + p.tags.join(' ') + ' ' + p.skillsNeeded.join(' ')).includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list.length ? list.map((p) => projectCard(p)).join('') : '<div class="card empty" style="grid-column:1/-1">No projects match your filters.</div>';
  }

  function viewNewProject() {
    return `
      <div class="page-head"><div><h1>Share a project idea</h1><p>Describe what you want to build and who you need.</p></div></div>
      <div class="card" style="max-width:720px">
        <form data-form="newProject" novalidate>
          <label>Title <input name="title" required maxlength="80"></label>
          <label>Description <textarea name="description" required></textarea></label>
          <label>Skills needed <span class="hint">comma separated</span>
            <input name="skillsNeeded" placeholder="e.g. React, UI/UX, Python"></label>
          <label>Topics / tags <span class="hint">comma separated</span>
            <input name="tags" placeholder="e.g. AI, EdTech, Smart Campus"></label>
          <p class="error" data-error></p>
          <div class="btn-row">
            <button class="btn" type="submit">Publish idea</button>
            <a class="btn secondary" href="#/projects">Cancel</a>
          </div>
        </form>
      </div>`;
  }

  function viewProject(id) {
    const p = projectById(id);
    if (!p) return notFound('Project not found.');
    const owner = userById(p.ownerId);
    const isOwner = p.ownerId === me.id;
    const isMember = p.members.includes(me.id);
    const myRequest = p.requests.find((r) => r.userId === me.id && r.status === 'pending');
    const mySkills = me.skills.map(norm);
    const matches = isOwner ? matchUsersForProject(p).slice(0, 5) : [];
    const pending = p.requests.filter((r) => r.status === 'pending');

    return `
      <div class="two-col">
        <div>
          <div class="card">
            <div class="meta">Posted by <a href="#/profile/${owner.id}">${esc(owner.name)}</a> · ${ago(p.createdAt)}
              <span class="chip status-${p.status}">${p.status}</span></div>
            <h1 style="margin-top:.4rem">${esc(p.title)}</h1>
            <p class="pre">${esc(p.description)}</p>
            <h3>Skills needed</h3>
            <div class="chips">${p.skillsNeeded.map((s) => `<span class="chip ${mySkills.includes(norm(s)) ? 'match' : ''}">${mySkills.includes(norm(s)) ? '✓ ' : ''}${esc(s)}</span>`).join('') || '<span class="meta">Not specified</span>'}</div>
            <h3>Topics</h3>
            ${chips(p.tags, 'tag') || '<span class="meta">None</span>'}
            <div class="btn-row">
              ${isOwner ? `
                <button class="btn secondary" data-action="toggle-status" data-id="${p.id}">${p.status === 'open' ? 'Close project' : 'Reopen project'}</button>
                <button class="btn danger" data-action="delete-project" data-id="${p.id}">Delete</button>` : ''}
              <a class="btn secondary" href="#/projects">← Back</a>
            </div>
          </div>

          ${!isOwner && !isMember && p.status === 'open' ? `
            <div class="card" style="margin-top:1rem">
              <h2>Join this project</h2>
              ${myRequest ? '<p><span class="chip pending">Request pending</span> The project owner has been notified.</p>' : `
              <form data-form="joinRequest" data-id="${p.id}">
                <label>Message to the owner <textarea name="message" placeholder="Tell them what you can contribute…"></textarea></label>
                <button class="btn" type="submit">Send join request</button>
              </form>`}
            </div>` : ''}

          ${isOwner ? `
            <div class="card" style="margin-top:1rem">
              <h2>Join requests ${pending.length ? `<span class="badge">${pending.length}</span>` : ''}</h2>
              ${pending.length ? pending.map((r) => {
                const u = userById(r.userId);
                return `<div class="person">${avatar(u)}<div class="info">
                  <a class="name" href="#/profile/${u.id}">${esc(u.name)}</a>
                  <div class="meta">${esc(u.department)} · ${ago(r.createdAt)}</div>
                  <p class="pre" style="margin:.3rem 0">${esc(r.message || 'No message.')}</p>
                  ${chips(u.skills)}
                  <div class="btn-row">
                    <button class="btn small success" data-action="accept-request" data-id="${p.id}" data-user="${u.id}">Accept</button>
                    <button class="btn small secondary" data-action="decline-request" data-id="${p.id}" data-user="${u.id}">Decline</button>
                  </div></div></div>`;
              }).join('') : '<p class="meta">No pending requests.</p>'}
            </div>` : ''}
        </div>

        <aside>
          <div class="card">
            <h3>Team (${p.members.length})</h3>
            ${p.members.map((mid) => { const u = userById(mid); return u ? personRow(u, mid === p.ownerId ? '<span class="chip">Owner</span>' : '') : ''; }).join('')}
          </div>
          ${isOwner ? `
            <div class="card" style="margin-top:1rem">
              <h3>Recommended teammates</h3>
              ${matches.length ? matches.map((m) => personRow(m.user,
                `<div class="chips">${m.skills.map((s) => `<span class="chip match">${esc(s)}</span>`).join('')}</div>`)).join('')
                : '<p class="meta">No matching students yet.</p>'}
            </div>` : ''}
        </aside>
      </div>`;
  }

  function viewTeammates() {
    const recs = recommendTeammates(me);
    const others = state.users.filter((u) => u.id !== me.id);
    return `
      <div class="page-head"><div><h1>Find teammates</h1><p>Ranked by how well their skills and interests match yours and your projects.</p></div></div>
      <div class="filters" style="grid-template-columns:1fr">
        <input type="search" id="uSearch" placeholder="Search students by name, skill or department…" aria-label="Search students">
      </div>
      <h2>Best matches for you</h2>
      <div class="card" id="recList">
        ${recs.length ? recs.map((m) => personRow(m.user, reasonChips(m))).join('')
          : '<div class="empty">Add skills and interests to your profile to see matches.</div>'}
      </div>
      <h2 style="margin-top:1.5rem">All students</h2>
      <div class="card" id="userList">${others.map((u) => personRow(u)).join('')}</div>`;
  }

  function filterUsers() {
    const q = norm(document.getElementById('uSearch')?.value || '');
    const list = state.users
      .filter((u) => u.id !== me.id)
      .filter((u) => !q || norm([u.name, u.department, u.skills.join(' '), u.interests.join(' ')].join(' ')).includes(q));
    document.getElementById('userList').innerHTML =
      list.length ? list.map((u) => personRow(u)).join('') : '<div class="empty">No students found.</div>';
  }

  function viewForum() {
    const cat = viewForum.cat || '';
    const list = state.threads
      .filter((t) => !cat || t.category === cat)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return `
      <div class="page-head">
        <div><h1>Discussion forum</h1><p>Ask questions, share resources and organise study groups.</p></div>
      </div>
      <div class="two-col">
        <div>
          <div class="chips" style="margin-bottom:.8rem">
            <button class="btn small ${!cat ? '' : 'secondary'}" data-action="forum-cat" data-cat="">All</button>
            ${state.forumCategories.map((c) => `<button class="btn small ${cat === c ? '' : 'secondary'}" data-action="forum-cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          ${list.length ? list.map((t) => {
            const a = userById(t.authorId);
            return `<article class="card link-card" style="margin-bottom:.8rem"><div class="thread-row">
              <div>
                <span class="chip">${esc(t.category)}</span>
                <h3 style="margin-top:.4rem"><a href="#/forum/${t.id}">${esc(t.title)}</a></h3>
                <div class="meta">${esc(a ? a.name : 'Unknown')} · ${ago(t.createdAt)}</div>
              </div>
              <div class="reply-count"><strong>${t.replies.length}</strong>repl${t.replies.length === 1 ? 'y' : 'ies'}</div>
            </div></article>`;
          }).join('') : '<div class="card empty">No threads here yet. Start one!</div>'}
        </div>
        <aside class="card">
          <h2>Start a discussion</h2>
          <form data-form="newThread" novalidate>
            <label>Category
              <select name="category">${state.forumCategories.map((c) => `<option ${c === cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
            </label>
            <label>Title <input name="title" required maxlength="120"></label>
            <label>Details <textarea name="body" required></textarea></label>
            <p class="error" data-error></p>
            <button class="btn" type="submit">Post thread</button>
          </form>
        </aside>
      </div>`;
  }

  function viewThread(id) {
    const t = threadById(id);
    if (!t) return notFound('Thread not found.');
    const a = userById(t.authorId);
    return `
      <div class="card">
        <span class="chip">${esc(t.category)}</span>
        <h1 style="margin-top:.5rem">${esc(t.title)}</h1>
        <div class="meta">${a ? `<a href="#/profile/${a.id}">${esc(a.name)}</a>` : 'Unknown'} · ${ago(t.createdAt)}</div>
        <p class="pre" style="margin-top:.8rem">${esc(t.body)}</p>
        ${t.authorId === me.id ? `<button class="btn small danger" data-action="delete-thread" data-id="${t.id}">Delete thread</button>` : ''}
      </div>
      <div class="card" style="margin-top:1rem">
        <h2>${t.replies.length} repl${t.replies.length === 1 ? 'y' : 'ies'}</h2>
        ${t.replies.map((r) => {
          const u = userById(r.authorId);
          return `<div class="reply"><div class="meta"><strong>${u ? `<a href="#/profile/${u.id}">${esc(u.name)}</a>` : 'Unknown'}</strong> · ${ago(r.createdAt)}</div><p>${esc(r.text)}</p></div>`;
        }).join('') || '<p class="meta">Be the first to reply.</p>'}
        <form data-form="reply" data-id="${t.id}" style="margin-top:1rem" novalidate>
          <label>Your reply <textarea name="text" required></textarea></label>
          <p class="error" data-error></p>
          <div class="btn-row"><button class="btn" type="submit">Post reply</button><a class="btn secondary" href="#/forum">← Back</a></div>
        </form>
      </div>`;
  }

  function viewProfile(id) {
    const u = userById(id);
    if (!u) return notFound('Profile not found.');
    const mine = u.id === me.id;
    const projects = state.projects.filter((p) => p.members.includes(u.id));
    return `
      <div class="two-col">
        <div class="card">
          <div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap">
            ${avatar(u, 'lg')}
            <div><h1 style="margin:0">${esc(u.name)}</h1>
              <div class="meta">${esc(u.department)} · ${esc(u.year)}</div>
              ${mine ? '' : `<div class="meta">${esc(u.email)}</div>`}</div>
          </div>
          <p class="pre" style="margin-top:1rem">${esc(u.bio || 'No bio yet.')}</p>
          <h3>Skills</h3>${chips(u.skills) || '<span class="meta">None listed</span>'}
          <h3>Interests</h3>${chips(u.interests, 'tag') || '<span class="meta">None listed</span>'}
          <h3 style="margin-top:1rem">Projects (${projects.length})</h3>
          ${projects.length ? projects.map((p) => `<div class="person"><div class="info"><a class="name" href="#/projects/${p.id}">${esc(p.title)}</a><div class="meta">${p.ownerId === u.id ? 'Owner' : 'Member'} · ${p.status}</div></div></div>`).join('') : '<p class="meta">No projects yet.</p>'}
        </div>
        ${mine ? `
        <div class="card">
          <h2>Edit profile</h2>
          <form data-form="profile" novalidate>
            <label>Name <input name="name" value="${esc(u.name)}" required></label>
            <label>Department <input name="department" value="${esc(u.department)}"></label>
            <label>Year <input name="year" value="${esc(u.year)}"></label>
            <label>Bio <textarea name="bio">${esc(u.bio)}</textarea></label>
            <label>Skills <span class="hint">comma separated</span><input name="skills" value="${esc(u.skills.join(', '))}"></label>
            <label>Interests <span class="hint">comma separated</span><input name="interests" value="${esc(u.interests.join(', '))}"></label>
            <p class="error" data-error></p>
            <button class="btn" type="submit">Save changes</button>
          </form>
        </div>` : ''}
      </div>`;
  }

  function viewNotifications() {
    const list = state.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return `
      <div class="page-head">
        <div><h1>Notifications</h1><p>Join requests, replies and updates.</p></div>
        <button class="btn secondary" data-action="mark-all-read">Mark all as read</button>
      </div>
      ${list.length ? list.map((n) => `
        <div class="notif ${n.read ? '' : 'unread'}">
          <div><a href="${esc(n.link || '#/dashboard')}" data-action="open-notif" data-id="${n.id}">${esc(n.text)}</a>
            <div class="meta">${ago(n.createdAt)}</div></div>
          ${n.read ? '' : `<button class="btn small secondary" data-action="read-notif" data-id="${n.id}">Mark read</button>`}
        </div>`).join('') : '<div class="card empty">You are all caught up 🎉</div>'}`;
  }

  function notFound(msg) {
    return `<div class="card empty"><h2>Oops</h2><p>${esc(msg)}</p><a class="btn" href="#/dashboard">Go to dashboard</a></div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Shell + router                                                      */
  /* ------------------------------------------------------------------ */
  const routes = [
    [/^#\/dashboard$/, viewDashboard],
    [/^#\/projects$/, viewProjects],
    [/^#\/projects\/new$/, viewNewProject],
    [/^#\/projects\/([\w-]+)$/, viewProject],
    [/^#\/teammates$/, viewTeammates],
    [/^#\/forum$/, viewForum],
    [/^#\/forum\/([\w-]+)$/, viewThread],
    [/^#\/profile\/([\w-]+)$/, viewProfile],
    [/^#\/notifications$/, viewNotifications]
  ];

  function shell(content, active) {
    const unread = state.notifications.filter((n) => n.userId === me.id && !n.read).length;
    const link = (href, label, key, extra = '') =>
      `<a href="${href}" class="${active === key ? 'active' : ''}">${label}${extra}</a>`;
    return `
      <header class="site-header">
        <div class="header-inner">
          <a class="brand" href="#/dashboard"><span class="brand-mark">SC</span> Smart Campus</a>
          <button class="menu-btn" data-action="toggle-nav" aria-label="Toggle menu" aria-expanded="${navOpen}">☰</button>
          <nav class="nav ${navOpen ? 'open' : ''}" aria-label="Main">
            ${link('#/dashboard', 'Home', 'dashboard')}
            ${link('#/projects', 'Projects', 'projects')}
            ${link('#/teammates', 'Teammates', 'teammates')}
            ${link('#/forum', 'Forum', 'forum')}
            ${link('#/notifications', 'Alerts', 'notifications', unread ? `<span class="badge">${unread}</span>` : '')}
            ${link('#/profile/' + me.id, 'Profile', 'profile')}
            <a href="#" data-action="logout">Log out</a>
          </nav>
        </div>
      </header>
      <main id="main">${content}</main>
      <footer>Smart Campus Collaboration System · Built with HTML, CSS, JavaScript &amp; JSON</footer>`;
  }

  function activeKey(hash) {
    if (hash.startsWith('#/projects')) return 'projects';
    if (hash.startsWith('#/forum')) return 'forum';
    if (hash.startsWith('#/teammates')) return 'teammates';
    if (hash.startsWith('#/notifications')) return 'notifications';
    if (hash === '#/profile/' + me.id) return 'profile';
    return 'dashboard';
  }

  function render() {
    const app = document.getElementById('app');
    const hash = location.hash || '#/dashboard';
    me = userById(localStorage.getItem(SESSION_KEY));

    if (!me) {
      app.innerHTML = `<main id="main">${viewLogin()}</main>`;
      return;
    }
    if (hash === '#/login' || hash === '#' || hash === '') {
      location.hash = '#/dashboard';
      return;
    }

    let content = null;
    for (const [re, fn] of routes) {
      const m = hash.match(re);
      if (m) { content = fn(...m.slice(1)); break; }
    }
    if (content === null) content = notFound('That page does not exist.');
    app.innerHTML = shell(content, activeKey(hash));
    window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const id = el.dataset.id;

    switch (a) {
      case 'auth-mode':
        authMode = el.dataset.mode;
        render();
        break;
      case 'toggle-nav':
        navOpen = !navOpen;
        render();
        break;
      case 'logout':
        e.preventDefault();
        localStorage.removeItem(SESSION_KEY);
        navOpen = false;
        location.hash = '#/login';
        render();
        break;
      case 'forum-cat':
        viewForum.cat = el.dataset.cat;
        render();
        break;
      case 'toggle-status': {
        const p = projectById(id);
        p.status = p.status === 'open' ? 'closed' : 'open';
        save(); render(); toast(`Project ${p.status === 'open' ? 'reopened' : 'closed'}.`);
        break;
      }
      case 'delete-project':
        if (confirm('Delete this project permanently?')) {
          state.projects = state.projects.filter((p) => p.id !== id);
          save(); location.hash = '#/projects'; toast('Project deleted.');
        }
        break;
      case 'delete-thread':
        if (confirm('Delete this thread?')) {
          state.threads = state.threads.filter((t) => t.id !== id);
          save(); location.hash = '#/forum'; toast('Thread deleted.');
        }
        break;
      case 'accept-request':
      case 'decline-request': {
        const p = projectById(id);
        const req = p.requests.find((r) => r.userId === el.dataset.user && r.status === 'pending');
        if (!req) break;
        if (a === 'accept-request') {
          req.status = 'accepted';
          if (!p.members.includes(req.userId)) p.members.push(req.userId);
          notify(req.userId, `You were accepted into "${p.title}"! 🎉`, `#/projects/${p.id}`);
          toast('Member added.');
        } else {
          req.status = 'declined';
          notify(req.userId, `Your request to join "${p.title}" was declined.`, `#/projects/${p.id}`);
          toast('Request declined.');
        }
        save(); render();
        break;
      }
      case 'read-notif': {
        const n = state.notifications.find((x) => x.id === id);
        if (n) n.read = true;
        save(); render();
        break;
      }
      case 'open-notif': {
        const n = state.notifications.find((x) => x.id === id);
        if (n) { n.read = true; save(); }
        break;
      }
      case 'mark-all-read':
        state.notifications.forEach((n) => { if (n.userId === me.id) n.read = true; });
        save(); render();
        break;
    }
  });

  document.addEventListener('input', (e) => {
    if (['pSearch', 'pSkill', 'pStatus'].includes(e.target.id)) {
      document.getElementById('projectList').innerHTML = projectListHtml();
    }
    if (e.target.id === 'uSearch') filterUsers();
  });
  document.addEventListener('change', (e) => {
    if (['pSkill', 'pStatus'].includes(e.target.id)) {
      document.getElementById('projectList').innerHTML = projectListHtml();
    }
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form).entries());
    const err = (msg) => { form.querySelector('[data-error]').textContent = msg; };
    const val = (k) => String(f[k] ?? '').trim();

    switch (form.dataset.form) {
      case 'login': {
        const u = state.users.find((x) => norm(x.email) === norm(val('email')) && x.password === f.password);
        if (!u) return err('Incorrect email or password.');
        localStorage.setItem(SESSION_KEY, u.id);
        location.hash = '#/dashboard';
        render();
        break;
      }
      case 'register': {
        if (!val('name') || !val('email') || !val('department')) return err('Please fill in all required fields.');
        if (!/^\S+@\S+\.\S+$/.test(val('email'))) return err('Enter a valid email address.');
        if ((f.password || '').length < 6) return err('Password must be at least 6 characters.');
        if (state.users.some((x) => norm(x.email) === norm(val('email')))) return err('That email is already registered.');
        const u = {
          id: uid('u'), name: val('name'), email: val('email'), password: f.password,
          department: val('department'), year: val('year'), bio: '',
          skills: parseList(f.skills), interests: parseList(f.interests)
        };
        state.users.push(u);
        notify(u.id, 'Welcome to Smart Campus Collaboration! Browse projects to get started.', '#/projects');
        save();
        localStorage.setItem(SESSION_KEY, u.id);
        location.hash = '#/dashboard';
        render();
        toast('Account created. Welcome!');
        break;
      }
      case 'newProject': {
        if (!val('title') || !val('description')) return err('Title and description are required.');
        const p = {
          id: uid('p'), title: val('title'), description: val('description'), ownerId: me.id,
          skillsNeeded: parseList(f.skillsNeeded), tags: parseList(f.tags),
          members: [me.id], requests: [], status: 'open', createdAt: nowISO()
        };
        state.projects.push(p);
        // Tell students whose skills match the new idea
        matchUsersForProject(p).slice(0, 5).forEach((m) =>
          notify(m.user.id, `New project "${p.title}" matches your skills: ${m.skills.join(', ') || 'your interests'}.`, `#/projects/${p.id}`));
        save();
        location.hash = `#/projects/${p.id}`;
        toast('Idea published!');
        break;
      }
      case 'joinRequest': {
        const p = projectById(form.dataset.id);
        p.requests.push({ userId: me.id, message: val('message'), status: 'pending', createdAt: nowISO() });
        notify(p.ownerId, `${me.name} wants to join "${p.title}".`, `#/projects/${p.id}`);
        save(); render(); toast('Request sent to the project owner.');
        break;
      }
      case 'newThread': {
        if (!val('title') || !val('body')) return err('Title and details are required.');
        const t = { id: uid('t'), category: val('category'), title: val('title'), body: val('body'), authorId: me.id, createdAt: nowISO(), replies: [] };
        state.threads.push(t);
        save();
        location.hash = `#/forum/${t.id}`;
        toast('Thread posted.');
        break;
      }
      case 'reply': {
        if (!val('text')) return err('Write something first.');
        const t = threadById(form.dataset.id);
        t.replies.push({ id: uid('r'), authorId: me.id, text: val('text'), createdAt: nowISO() });
        if (t.authorId !== me.id) notify(t.authorId, `${me.name} replied to "${t.title}".`, `#/forum/${t.id}`);
        save(); render(); toast('Reply posted.');
        break;
      }
      case 'profile': {
        if (!val('name')) return err('Name cannot be empty.');
        Object.assign(me, {
          name: val('name'), department: val('department'), year: val('year'), bio: val('bio'),
          skills: parseList(f.skills), interests: parseList(f.interests)
        });
        save(); render(); toast('Profile updated.');
        break;
      }
    }
  });

  window.addEventListener('hashchange', () => { navOpen = false; render(); });

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */
  async function boot() {
    const saved = localStorage.getItem(STATE_KEY);
    if (saved) {
      try { state = JSON.parse(saved); } catch { state = null; }
    }
    if (!state) {
      try {
        const res = await fetch('data.json');
        if (!res.ok) throw new Error('bad response');
        state = await res.json();
      } catch {
        // Opened straight from disk (file://) where fetch is blocked: use the bundled copy.
        state = JSON.parse(JSON.stringify(window.SEED));
      }
      save();
    }
    render();
  }

  boot();
})();
