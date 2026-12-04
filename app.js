(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const config = window.TASKFLOW_CONFIG || {};
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.SUPABASE_URL || '') &&
    !!config.SUPABASE_ANON_KEY && !String(config.SUPABASE_ANON_KEY).includes('YOUR_');
  const supabase = configured && window.supabase
    ? window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY)
    : null;
  const isAuthPage = !!$('#authForm');
  const isAppPage = !!$('#taskList');

  // Responsive landing-page navigation
  const menuButton = $('.menu-toggle');
  const nav = $('.nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const opened = nav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(opened));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false');
    }));
  }

  function showMessage(element, message, error = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('error', error);
  }
  function localRead(key) {
    try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
  }
  function localWrite(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
  function makeId() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`; }

  // Login and registration
  if (isAuthPage) {
    const form = $('#authForm'), message = $('#formMessage');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = $('#email').value.trim();
      const password = $('#password').value;
      const register = !!$('#fullName');
      const button = form.querySelector('button[type="submit"]');
      if (!supabase) {
        showMessage(message, 'Add your Supabase URL and anon key in config.js first.', true);
        return;
      }
      button.disabled = true; button.textContent = register ? 'Creating account…' : 'Logging in…';
      try {
        let result;
        if (register) {
          const fullName = $('#fullName').value.trim();
          result = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
        } else {
          result = await supabase.auth.signInWithPassword({ email, password });
        }
        if (result.error) throw result.error;
        if (register && !result.data.session) {
          showMessage(message, 'Account created. Check your email to confirm, then log in.');
        } else {
          window.location.href = 'app.html';
        }
      } catch (error) {
        showMessage(message, error.message || 'Authentication failed.', true);
      } finally {
        button.disabled = false; button.textContent = register ? 'Create account' : 'Log in';
      }
    });
  }

  // Workspace: Supabase when configured; local browser storage demo mode otherwise.
  if (isAppPage) {
    let currentUser = null;
    let tasks = [];
    let projects = [];
    const taskList = $('#taskList'), projectList = $('#projectList');
    const taskMessage = $('#taskMessage'), projectMessage = $('#projectMessage');
    const localTasksKey = 'taskflow_demo_tasks_v1', localProjectsKey = 'taskflow_demo_projects_v1';

    async function ensureSignedIn() {
      if (!supabase) {
        currentUser = { id: 'local-demo', email: 'Demo mode' };
        $('#userLabel').textContent = 'Demo mode';
        return;
      }
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (!data.session) { window.location.replace('login.html'); return; }
      currentUser = data.session.user;
      $('#userLabel').textContent = currentUser.email || 'Signed in';
    }

    async function loadData() {
      if (supabase && currentUser.id !== 'local-demo') {
        const [taskResult, projectResult] = await Promise.all([
          supabase.from('tasks').select('*').order('created_at', { ascending: false }),
          supabase.from('projects').select('*').order('created_at', { ascending: false })
        ]);
        if (taskResult.error) throw taskResult.error;
        if (projectResult.error) throw projectResult.error;
        tasks = taskResult.data || []; projects = projectResult.data || [];
      } else {
        tasks = localRead(localTasksKey); projects = localRead(localProjectsKey);
      }
      renderTasks(); renderProjects(); updateStats();
    }
    function updateStats() {
      $('#totalTasks').textContent = tasks.length;
      $('#completedTasks').textContent = tasks.filter(task => task.completed).length;
      $('#projectCount').textContent = projects.length;
    }
    function renderTasks() {
      taskList.replaceChildren();
      if (!tasks.length) { taskList.innerHTML = '<p class="empty-state">No tasks yet. Add your first task above.</p>'; return; }
      tasks.forEach(task => {
        const row = document.createElement('article'); row.className = 'task-row';
        const check = document.createElement('input'); check.type = 'checkbox'; check.checked = !!task.completed; check.setAttribute('aria-label', `Complete ${task.title}`);
        check.addEventListener('change', () => toggleTask(task, check.checked));
        const title = document.createElement('div'); title.className = 'task-row-main';
        const heading = document.createElement('strong'); heading.textContent = task.title; if (task.completed) heading.classList.add('is-complete');
        const meta = document.createElement('small'); meta.textContent = `${task.due_date || 'No due date'} · ${task.priority || 'medium'} priority`;
        title.append(heading, meta);
        const remove = document.createElement('button'); remove.className = 'btn btn-light btn-small'; remove.type = 'button'; remove.textContent = 'Delete'; remove.addEventListener('click', () => deleteTask(task));
        row.append(check, title, remove); taskList.append(row);
      });
    }
    function renderProjects() {
      projectList.replaceChildren();
      if (!projects.length) { projectList.innerHTML = '<p class="empty-state">No projects yet. Add a project above.</p>'; return; }
      projects.forEach(project => {
        const card = document.createElement('article'); card.className = 'project-card';
        const title = document.createElement('strong'); title.textContent = project.name;
        const remove = document.createElement('button'); remove.className = 'btn btn-light btn-small'; remove.type = 'button'; remove.textContent = 'Delete'; remove.addEventListener('click', () => deleteProject(project));
        card.append(title, remove); projectList.append(card);
      });
    }
    async function addTask(title, dueDate, priority) {
      if (supabase && currentUser.id !== 'local-demo') {
        const { data, error } = await supabase.from('tasks').insert({ user_id: currentUser.id, title, due_date: dueDate || null, priority, completed: false }).select().single();
        if (error) throw error; tasks.unshift(data);
      } else {
        tasks.unshift({ id: makeId(), title, due_date: dueDate || null, priority, completed: false }); localWrite(localTasksKey, tasks);
      }
      renderTasks(); updateStats();
    }
    async function toggleTask(task, completed) {
      try {
        if (supabase && currentUser.id !== 'local-demo') {
          const { error } = await supabase.from('tasks').update({ completed }).eq('id', task.id);
          if (error) throw error;
        }
        task.completed = completed;
        if (!supabase || currentUser.id === 'local-demo') localWrite(localTasksKey, tasks);
        renderTasks(); updateStats();
      } catch (error) { showMessage(taskMessage, error.message, true); }
    }
    async function deleteTask(task) {
      try {
        if (supabase && currentUser.id !== 'local-demo') { const { error } = await supabase.from('tasks').delete().eq('id', task.id); if (error) throw error; }
        tasks = tasks.filter(item => item.id !== task.id);
        if (!supabase || currentUser.id === 'local-demo') localWrite(localTasksKey, tasks);
        renderTasks(); updateStats();
      } catch (error) { showMessage(taskMessage, error.message, true); }
    }
    async function addProject(name) {
      if (supabase && currentUser.id !== 'local-demo') {
        const { data, error } = await supabase.from('projects').insert({ user_id: currentUser.id, name }).select().single();
        if (error) throw error; projects.unshift(data);
      } else { projects.unshift({ id: makeId(), name }); localWrite(localProjectsKey, projects); }
      renderProjects(); updateStats();
    }
    async function deleteProject(project) {
      try {
        if (supabase && currentUser.id !== 'local-demo') { const { error } = await supabase.from('projects').delete().eq('id', project.id); if (error) throw error; }
        projects = projects.filter(item => item.id !== project.id);
        if (!supabase || currentUser.id === 'local-demo') localWrite(localProjectsKey, projects);
        renderProjects(); updateStats();
      } catch (error) { showMessage(projectMessage, error.message, true); }
    }
    $('#taskForm').addEventListener('submit', async event => {
      event.preventDefault(); const title = $('#taskTitle').value.trim(); if (!title) return;
      try { await addTask(title, $('#taskDue').value, $('#taskPriority').value); event.target.reset(); showMessage(taskMessage, 'Task added.'); }
      catch (error) { showMessage(taskMessage, error.message, true); }
    });
    $('#projectForm').addEventListener('submit', async event => {
      event.preventDefault(); const name = $('#projectName').value.trim(); if (!name) return;
      try { await addProject(name); event.target.reset(); showMessage(projectMessage, 'Project added.'); }
      catch (error) { showMessage(projectMessage, error.message, true); }
    });
    $('#signOutBtn').addEventListener('click', async () => {
      if (supabase) { const { error } = await supabase.auth.signOut(); if (error) { alert(error.message); return; } }
      window.location.href = 'index.html';
    });
    (async () => {
      try { await ensureSignedIn(); if (currentUser) await loadData(); }
      catch (error) { taskList.innerHTML = `<p class="error">${String(error.message || 'Unable to load data').replace(/[<>]/g, '')}</p>`; }
    })();
  }

  // Update landing header if a Supabase session exists
  if (!isAuthPage && !isAppPage && supabase && $('#navActions')) {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) $('#navActions').innerHTML = '<a class="btn btn-light" href="app.html">Open workspace</a>';
    });
  }
})();
