/* مكتب الوكلاء: الحالة، الحفظ المحلي، الواجهة، وتنفيذ الأوامر. */
(function () {
  'use strict';

  const STORE = 'agentoffice.v1';
  const SECRET_STORE = 'agentoffice.v1.secret';
  const STATUS_KEYS = ['working', 'waiting', 'done', 'idle'];
  const ROWS = [
    { name: 'مدير المكتب' },
    { name: 'الإدارة' },
    { name: 'وكلاء حقيقيين' },
    { name: 'الوكلاء' },
  ];

  const COLORS = ['#2dd4bf', '#f5b544', '#60a5fa', '#f472b6', '#a78bfa', '#34d399', '#fb923c', '#38bdf8'];

  const STATUS_AR = { working: 'شغال', waiting: 'مستني', done: 'خلص', idle: 'فاضي' };

  function statusKey(value) {
    return STATUS_KEYS.indexOf(value) > -1 ? value : 'idle';
  }

  function safeColor(value) {
    const s = String(value || '').trim();
    return /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#2dd4bf';
  }

  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function seed() {
    const mk = (name, role, emoji, row, track, color, system) => ({
      id: uid('ag'),
      name: name,
      role: role,
      emoji: emoji,
      row: row,
      track: track,
      color: color,
      status: 'idle',
      paused: false,
      tasks: [],
      messages: [],
      system: system || '',
      perms: { command: true, provider: true, links: true, suggest: true },
    });

    return {
      version: 1,
      createdAt: new Date().toISOString(),
      rows: ROWS,
      agents: [
        mk('مدير المكتب', 'إدارة المكتب', '🎯', 0, 'manager', COLORS[1]),
        mk('مدير المنتج', 'إدارة المنتج', '🧩', 1, 'product', COLORS[4]),
        mk('مدير النمو', 'إدارة النمو', '📈', 1, 'growth', COLORS[3]),
        mk('الباحث', 'بحث', '🔍', 2, 'research', COLORS[0]),
        mk('المطوّر', 'تطوير', '💻', 2, 'dev', COLORS[2]),
        mk('مسؤول المنتج', 'منتج', '🧱', 2, 'product', COLORS[5]),
        mk('مسؤول النمو', 'نمو', '🚀', 2, 'growth', COLORS[1]),
        mk('الكاتب', 'محتوى', '✍️', 3, 'ops', COLORS[6]),
        mk('محلل البيانات', 'تحليل', '📊', 3, 'research', COLORS[7]),
        mk('مراقب الجودة', 'جودة', '🧪', 3, 'ops', COLORS[4]),
        mk('الدعم', 'دعم', '🎧', 3, 'ops', COLORS[0]),
        mk('السكرتارية', 'متابعة', '🗂️', 3, 'ops', COLORS[6]),
      ],
      links: [],
      notifications: [],
      suggestions: [],
      errors: [],
      settings: {
        provider: 'demo',
        model: '',
        apiKey: '',
        proxyUrl: '',
        proxyToken: '',
        proxyProvider: 'gemini',
      },
    };
  }

  let state = null;
  let saveTimer = null;
  let currentAgent = null;
  let panelTab = 'tasks';
  let raf = null;
  let running = 0;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.prototype.slice.call(document.querySelectorAll(sel));

  /* ---------- الحفظ ---------- */

  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 200);
  }

  function secretOf(settings) {
    const s = settings || {};
    return { apiKey: String(s.apiKey || ''), proxyToken: String(s.proxyToken || '') };
  }

  function readSecret() {
    try {
      const raw = sessionStorage.getItem(SECRET_STORE);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return { apiKey: String(parsed.apiKey || ''), proxyToken: String(parsed.proxyToken || '') };
    } catch (e) {
      return null;
    }
  }

  function flush() {
    saveTimer = null;
    try {
      // الحالة بتتحفظ من غير مفاتيح. المفتاح بيعيش في sessionStorage (عمر التاب) بس.
      const copy = JSON.parse(JSON.stringify(state));
      if (copy.settings) {
        copy.settings.apiKey = '';
        copy.settings.proxyToken = '';
      }
      localStorage.setItem(STORE, JSON.stringify(copy));
      const secret = secretOf(state.settings);
      if (secret.apiKey || secret.proxyToken) {
        sessionStorage.setItem(SECRET_STORE, JSON.stringify(secret));
      } else {
        sessionStorage.removeItem(SECRET_STORE);
      }
    } catch (e) {
      pushError('الحفظ', 'مش قادر أحفظ في المتصفح: ' + e.message);
    }
  }

  function load() {
    let raw = null;
    let saved = null;
    try {
      raw = localStorage.getItem(STORE);
    } catch (e) { /* التخزين مقفول */ }
    if (raw) {
      try {
        saved = JSON.parse(raw);
      } catch (e) {
        const fresh = seed();
        fresh.errors.push({ at: new Date().toISOString(), where: 'التحميل', message: 'النسخة المحفوظة كانت تالفة، بدأنا من جديد.' });
        return fresh;
      }
    }
    const out = saved ? migrate(saved) : seed();
    let secret = readSecret();
    const legacy = saved && saved.settings ? secretOf(saved.settings) : null;
    const hasLegacy = !!(legacy && (legacy.apiKey || legacy.proxyToken));
    if (!secret && hasLegacy) secret = legacy;
    if (secret) {
      out.settings.apiKey = secret.apiKey;
      out.settings.proxyToken = secret.proxyToken;
    }
    if (hasLegacy) {
      out.errors.unshift({
        at: new Date().toISOString(),
        where: 'الأمان',
        message: 'المفتاح القديم اتشال من التخزين الدائم واتنقل لذاكرة التاب الحالي. أول ما تقفل التاب هتحتاج تلصقه تاني.',
      });
    }
    return out;
  }

  function migrate(s) {
    const base = seed();
    if (!s || typeof s !== 'object') return base;
    const out = {
      version: 1,
      createdAt: s.createdAt || base.createdAt,
      rows: Array.isArray(s.rows) && s.rows.length === 4 ? s.rows : base.rows,
      agents: Array.isArray(s.agents) ? s.agents : base.agents,
      links: Array.isArray(s.links) ? s.links : [],
      notifications: Array.isArray(s.notifications) ? s.notifications : [],
      suggestions: Array.isArray(s.suggestions) ? s.suggestions : [],
      errors: Array.isArray(s.errors) ? s.errors : [],
      settings: Object.assign({}, base.settings, s.settings || {}),
    };
    out.agents = out.agents.map((a, i) => Object.assign({
      id: a.id || uid('ag'),
      name: a.name || 'وكيل',
      role: a.role || 'وكيل',
      emoji: a.emoji || '🤖',
      row: typeof a.row === 'number' ? a.row : 3,
      track: a.track || 'default',
      color: safeColor(a.color || COLORS[i % COLORS.length]),
      status: statusKey(a.status),
      paused: !!a.paused,
      tasks: Array.isArray(a.tasks) ? a.tasks : [],
      messages: Array.isArray(a.messages) ? a.messages : [],
      system: a.system || '',
      perms: Object.assign({ command: true, provider: true, links: true, suggest: true }, a.perms || {}),
    }));
    return out;
  }

  function storageSize() {
    try {
      const bytes = new Blob([JSON.stringify(state)]).size;
      return bytes > 1024 ? (bytes / 1024).toFixed(1) + ' كيلوبايت' : bytes + ' بايت';
    } catch (e) {
      return 'غير معروف';
    }
  }

  /* ---------- أدوات ---------- */

  function toast(text, kind) {
    const box = $('#toasts');
    const node = document.createElement('div');
    node.className = 'toast' + (kind ? ' ' + kind : '');
    node.textContent = text;
    box.appendChild(node);
    setTimeout(() => {
      node.style.opacity = '0';
      node.style.transition = 'opacity .25s';
      setTimeout(() => node.remove(), 260);
    }, 3400);
  }

  function pushError(where, message) {
    state.errors.unshift({ at: new Date().toISOString(), where: where || '', message: String(message || '') });
    if (state.errors.length > 200) state.errors.length = 200;
    save();
  }

  function notify(text) {
    state.notifications.unshift({ id: uid('ntf'), at: new Date().toISOString(), text: text, read: false });
    if (state.notifications.length > 200) state.notifications.length = 200;
    save();
  }

  function firstLine(text, max) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max) + '…' : clean;
  }

  function timeOf(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  }

  function getAgent(id) {
    return state.agents.filter((a) => a.id === id)[0];
  }

  function counts() {
    const c = { working: 0, waiting: 0, done: 0, idle: 0 };
    state.agents.forEach((a) => { c[a.status] = (c[a.status] || 0) + 1; });
    return c;
  }

  function unread() {
    return state.notifications.filter((n) => !n.read).length;
  }

  function providerLabel() {
    const p = state.settings.provider;
    if (p === 'gemini') return 'Gemini' + (state.settings.model ? ' · ' + state.settings.model : '');
    if (p === 'groq') return 'Groq' + (state.settings.model ? ' · ' + state.settings.model : '');
    if (p === 'proxy') return 'وسيط';
    return 'وضع تجريبي';
  }

  /* ---------- الرسم ---------- */

  function scheduleRender() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = null;
      render();
    });
  }

  function render() {
    renderMode();
    renderStatusbar();
    renderLegend();
    renderFloor();
    renderCards();
    renderTeams();
    renderAgentsTable();
    renderMenu();
    if (currentAgent) renderPanel();
  }

  function renderMode() {
    const label = $('#modeLabel');
    const s = state.settings;
    // المفتاح بيعيش في التاب بس، فالحالة بتتحسب من اللي موجود فعلاً دلوقتي.
    const live = ((s.provider === 'gemini' || s.provider === 'groq') && !!s.apiKey) ||
      (s.provider === 'proxy' && !!s.proxyUrl);
    label.textContent = live ? 'متصل: ' + providerLabel() : 'وضع تجريبي · ردود جاهزة';
    label.className = 'sub ' + (live ? 'live' : 'demo');
    $('#drawerMode').textContent = live ? providerLabel() : 'وضع تجريبي';
  }

  function renderStatusbar() {
    const c = counts();
    const total = state.agents.length;
    const order = [['working', 'شغال'], ['waiting', 'مستني'], ['done', 'خلص'], ['idle', 'فاضي']];
    const box = $('#statusbar');
    while (box.firstChild) box.removeChild(box.firstChild);
    order.forEach(([key, label]) => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      chip.innerHTML = '<i class="dot ' + (key === 'idle' ? '' : key) + '"></i>' + label + ' <b>' + (c[key] || 0) + '</b>';
      box.appendChild(chip);
    });
    const t = document.createElement('span');
    t.className = 'chip';
    t.innerHTML = 'الإجمالي <b>' + total + '</b>';
    box.appendChild(t);
  }

  function renderLegend() {
    const box = $('#legend');
    while (box.firstChild) box.removeChild(box.firstChild);
    [['working', 'شغال'], ['waiting', 'مستني'], ['done', 'خلص'], ['idle', 'فاضي']].forEach(([k, l]) => {
      const s = document.createElement('span');
      s.innerHTML = '<i class="dot ' + (k === 'idle' ? '' : k) + '"></i>' + l;
      box.appendChild(s);
    });
  }

  function renderFloor() {
    if (!window.AOOffice) return;
    window.AOOffice.render($('#floor'), {
      agents: state.agents,
      rows: state.rows,
      onSelect: (id) => openAgent(id),
    });
  }

  function renderCards() {
    const box = $('#floorCards');
    while (box.firstChild) box.removeChild(box.firstChild);
    state.agents.forEach((a) => {
      const last = lastAgentMessage(a);
      const st = statusKey(a.status);
      const card = document.createElement('button');
      card.className = 'agent-card';
      card.onclick = () => openAgent(a.id);

      const avatar = el('span', 'avatar', a.emoji);
      avatar.style.borderColor = safeColor(a.color) + '55';

      const main = el('span', 'ac-main');
      main.appendChild(el('span', 'ac-name', a.name));
      main.appendChild(el('span', 'ac-meta', (a.role || '') + ' · ' + (state.rows[a.row] ? state.rows[a.row].name : '')));
      main.appendChild(el('span', 'ac-last', last ? firstLine(last.text, 90) : 'مفيش رد لسه'));

      card.appendChild(avatar);
      card.appendChild(main);
      card.appendChild(el('span', 'pill ' + st, STATUS_AR[st]));
      box.appendChild(card);
    });
  }

  function esc(text) {
    return String(text === undefined || text === null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function lastAgentMessage(a) {
    for (let i = a.messages.length - 1; i >= 0; i--) {
      if (a.messages[i].role === 'agent') return a.messages[i];
    }
    return null;
  }

  function openTasks(a) {
    return a.tasks.filter((t) => t.status === 'open');
  }

  function renderTeams() {
    const view = $('#view-teams');
    while (view.firstChild) view.removeChild(view.firstChild);
    const grid = document.createElement('div');
    grid.className = 'teams-grid';

    state.rows.forEach((row, r) => {
      const members = state.agents.filter((a) => a.row === r);
      const c = { working: 0, waiting: 0, done: 0, idle: 0 };
      members.forEach((m) => { c[m.status] = (c[m.status] || 0) + 1; });
      const card = document.createElement('div');
      card.className = 'team-card';
      card.innerHTML = '<h3>' + esc(row.name) + '</h3>' +
        '<div class="team-sub">' + members.length + ' عضو · ' + openTasksTotal(members) + ' أمر مفتوح</div>';
      const stats = document.createElement('div');
      stats.className = 'team-stats';
      [['working', 'شغال'], ['waiting', 'مستني'], ['done', 'خلص'], ['idle', 'فاضي']].forEach(([k, l]) => {
        const s = document.createElement('span');
        s.className = 'chip';
        s.innerHTML = '<i class="dot ' + (k === 'idle' ? '' : k) + '"></i>' + l + ' <b>' + (c[k] || 0) + '</b>';
        stats.appendChild(s);
      });
      card.appendChild(stats);

      const chips = document.createElement('div');
      chips.className = 'member-chips';
      members.forEach((m) => {
        const st = statusKey(m.status);
        const chip = document.createElement('button');
        chip.className = 'mchip';
        chip.appendChild(el('i', 'dot ' + (st === 'idle' ? '' : st)));
        chip.appendChild(document.createTextNode((m.emoji || '') + ' ' + (m.name || '')));
        chip.onclick = () => openAgent(m.id);
        chips.appendChild(chip);
      });
      card.appendChild(chips);
      grid.appendChild(card);
    });

    view.appendChild(grid);
  }

  function openTasksTotal(list) {
    return list.reduce((sum, a) => sum + openTasks(a).length, 0);
  }

  function renderAgentsTable() {
    const view = $('#view-agents');
    while (view.firstChild) view.removeChild(view.firstChild);
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    const table = document.createElement('table');
    table.className = 'agents';
    table.innerHTML = '<thead><tr><th>الوكيل</th><th>الدور</th><th>الحالة</th><th>آخر رد</th><th>أوامر مفتوحة</th></tr></thead>';
    const tbody = document.createElement('tbody');
    state.agents.forEach((a) => {
      const last = lastAgentMessage(a);
      const st = statusKey(a.status);
      const tr = document.createElement('tr');
      tr.className = 'row-click';
      tr.onclick = () => openAgent(a.id);

      const who = el('td');
      const whoWrap = el('span');
      whoWrap.style.display = 'inline-flex';
      whoWrap.style.alignItems = 'center';
      whoWrap.style.gap = '8px';
      const avatar = el('span', 'avatar', a.emoji);
      avatar.style.width = '30px';
      avatar.style.height = '30px';
      avatar.style.fontSize = '14px';
      whoWrap.appendChild(avatar);
      whoWrap.appendChild(document.createTextNode(a.name || ''));
      who.appendChild(whoWrap);

      const role = el('td', null, a.role);
      const status = el('td');
      status.appendChild(el('span', 'pill ' + st, STATUS_AR[st]));
      const lastCell = el('td', 'cell-last', last ? firstLine(last.text, 70) : '—');
      const openCell = el('td', null, String(openTasks(a).length));

      tr.appendChild(who);
      tr.appendChild(role);
      tr.appendChild(status);
      tr.appendChild(lastCell);
      tr.appendChild(openCell);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    view.appendChild(wrap);
  }

  function renderMenu() {
    const list = $('#menu');
    while (list.firstChild) list.removeChild(list.firstChild);
    window.AOMenus.MENU.forEach((item) => {
      let badge = 0;
      if (item.key === 'notifications') badge = unread();
      if (item.key === 'errors') badge = state.errors.length;
      if (item.key === 'suggestions') badge = state.suggestions.filter((s) => s.status === 'new').length;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.innerHTML = '<span class="mi">' + item.icon + '</span>' + item.label +
        (badge ? '<span class="badge">' + badge + '</span>' : '');
      btn.onclick = () => {
        closeDrawer();
        window.AOMenus.open(item.key);
      };
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  /* ---------- لوحة الوكيل ---------- */

  function openAgent(id, tab) {
    const a = getAgent(id);
    if (!a) return;
    currentAgent = id;
    panelTab = tab || 'tasks';
    const panel = $('#panel');
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('panel-open');
    renderPanel();
  }

  function closeAgent() {
    currentAgent = null;
    const panel = $('#panel');
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('panel-open');
  }

  function renderPanel() {
    const a = getAgent(currentAgent);
    if (!a) return;
    $('#panelAvatar').textContent = a.emoji;
    $('#panelName').textContent = a.name;
    $('#panelRole').textContent = a.role + ' · ' + (state.rows[a.row] ? state.rows[a.row].name : '');
    const st = $('#panelStatus');
    st.className = 'pill ' + a.status;
    st.textContent = STATUS_AR[a.status];

    $$('#panelTabs button').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-ptab') === panelTab);
    });

    const body = $('#panelBody');
    while (body.firstChild) body.removeChild(body.firstChild);

    if (panelTab === 'tasks') renderTasksTab(body, a);
    else if (panelTab === 'chat') renderChatTab(body, a);
    else renderSendTab(body, a);
  }

  function renderTasksTab(body, a) {
    const open = openTasks(a);
    const done = a.tasks.filter((t) => t.status !== 'open').slice(0, 6);

    body.appendChild(sectionLabel('الأوامر المفتوحة (' + open.length + ')'));
    if (!open.length) {
      body.appendChild(emptyBox('مفيش أوامر مفتوحة. من تاب «أمر جديد» ابعت أول أمر.'));
    }
    open.forEach((t) => {
      const item = document.createElement('div');
      item.className = 'task-item';
      item.innerHTML = '<div class="ti-top"><span class="ti-title">' + esc(t.title) + '</span></div>' +
        '<div class="ti-time">' + timeOf(t.at) + '</div>';
      const row = document.createElement('div');
      row.className = 'row';
      row.style.marginTop = '8px';
      const doneBtn = document.createElement('button');
      doneBtn.className = 'btn sm';
      doneBtn.textContent = 'خلّصها';
      doneBtn.onclick = () => {
        t.status = 'done';
        if (a.status === 'working' || a.status === 'waiting') a.status = 'idle';
        save(); render();
      };
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'btn sm danger';
      cancelBtn.textContent = 'إلغاء';
      cancelBtn.onclick = () => {
        t.status = 'canceled';
        if (a.status === 'working' || a.status === 'waiting') a.status = 'idle';
        save(); render();
      };
      const retryBtn = document.createElement('button');
      retryBtn.className = 'btn sm primary';
      retryBtn.textContent = 'إعادة إرسال';
      retryBtn.onclick = () => sendCommand(a.id, t.title);
      row.appendChild(retryBtn);
      row.appendChild(doneBtn);
      row.appendChild(cancelBtn);
      item.appendChild(row);
      body.appendChild(item);
    });

    if (done.length) {
      body.appendChild(sectionLabel('آخر اللي خلص'));
      done.forEach((t) => {
        const item = document.createElement('div');
        item.className = 'task-item done';
        item.innerHTML = '<div class="ti-title">' + esc(t.title) + '</div>' +
          '<div class="ti-time">' + timeOf(t.at) + (t.status === 'canceled' ? ' · ملغي' : '') + '</div>';
        body.appendChild(item);
      });
    }
  }

  function renderChatTab(body, a) {
    if (!a.messages.length) {
      body.appendChild(emptyBox('لسه مفيش حوار مع ' + a.name + '.'));
      return;
    }
    a.messages.slice(-60).forEach((m) => {
      const wrap = document.createElement('div');
      wrap.className = 'msg ' + (m.role === 'user' ? 'user' : 'agent');
      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      meta.appendChild(document.createTextNode((m.role === 'user' ? 'أمرك' : (a.name || '')) + ' · ' + timeOf(m.at)));
      if (m.provider === 'demo') meta.appendChild(el('span', 'tag-demo', 'تجريبي'));
      if (m.error) meta.appendChild(el('span', 'tag-err', 'خطأ'));
      wrap.appendChild(meta);
      const text = document.createElement('div');
      text.textContent = m.text;
      wrap.appendChild(text);
      body.appendChild(wrap);
    });
    setTimeout(() => { body.scrollTop = body.scrollHeight; }, 30);
  }

  function renderSendTab(body, a) {
    if (a.paused) {
      body.appendChild(emptyBox('الوكيل ده موقوف مؤقتًا. شغّله من الموارد البشرية.'));
      return;
    }
    if (!a.perms.command) {
      body.appendChild(emptyBox('الصلاحيات مقفولة للوكيل ده: مش مسموح له يستقبل أوامر.'));
      return;
    }
    const ta = document.createElement('textarea');
    ta.placeholder = 'اكتب الأمر لـ ' + a.name + '…';
    const quick = document.createElement('div');
    quick.className = 'row';
    ['ابدأ بخطة قصيرة', 'ايه اللي ناقص عندك؟', 'نفّذ أبسط نسخة'].forEach((q) => {
      const b = document.createElement('button');
      b.className = 'btn sm';
      b.textContent = q;
      b.onclick = () => { ta.value = q; ta.focus(); };
      quick.appendChild(b);
    });

    const send = document.createElement('button');
    send.className = 'btn primary';
    send.textContent = 'أرسل الأمر';
    send.onclick = async () => {
      const text = ta.value.trim();
      if (!text) return toast('اكتب الأمر الأول', 'err');
      send.disabled = true;
      ta.value = '';
      await sendCommand(a.id, text);
      send.disabled = false;
      if (currentAgent === a.id) panelTab = 'chat';
      render();
    };
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send.click();
    });

    body.appendChild(sectionLabel('أمر جديد لـ ' + a.name));
    body.appendChild(ta);
    body.appendChild(quick);
    body.appendChild(send);
    body.appendChild(hint('Ctrl+Enter بيبعت. الرد بيظهر في تاب الحوار.'));
    setTimeout(() => ta.focus(), 40);
  }

  function sectionLabel(text) {
    const d = document.createElement('div');
    d.className = 'hint';
    d.style.fontWeight = '700';
    d.style.color = '#c9d6ea';
    d.textContent = text;
    return d;
  }

  function hint(text) {
    const d = document.createElement('div');
    d.className = 'hint';
    d.textContent = text;
    return d;
  }

  function emptyBox(text) {
    const d = document.createElement('div');
    d.className = 'empty';
    d.textContent = text;
    return d;
  }

  /* ---------- تنفيذ الأمر ---------- */

  function systemPromptFor(a) {
    const parts = [];
    parts.push('انت ' + a.name + '، ' + a.role + ' في مكتب وكلاء صغير اسمه «مكتب الوكلاء».');
    if (a.system) parts.push(a.system);
    parts.push('قواعد: رد بالعربي المصري، عملي ومختصر (٢٠٠ كلمة كحد أقصى)، من غير مقدمات ولا اعتذار.');
    parts.push('لو محتاج معلومة ناقصة، اسأل سؤال واحد بس في آخر الرد.');
    parts.push('متقولش إنك عملت حاجة لسه ما اتعملتش. لو الشغل محتاج خطوة مش متاحة لك، قول إنها محتاجة تنفيذ من صاحب المكتب.');
    if (a.perms.links && state.links.length) {
      parts.push('روابط محفوظة عند صاحب المكتب وممكن تفيدك:');
      state.links.slice(0, 8).forEach((l) => parts.push('- ' + l.title + ': ' + l.url));
    }
    return parts.join('\n');
  }

  function effectiveProvider(a) {
    const s = state.settings;
    if (!a.perms.provider) return 'demo';
    if (s.provider === 'gemini' || s.provider === 'groq') return s.apiKey ? s.provider : 'demo';
    if (s.provider === 'proxy') return s.proxyUrl ? 'proxy' : 'demo';
    return 'demo';
  }

  async function sendCommand(agentId, text) {
    const a = getAgent(agentId);
    if (!a) return;
    const cmd = String(text || '').trim();
    if (!cmd) return;

    if (a.paused) { toast('الوكيل موقوف مؤقتًا', 'err'); return; }
    if (!a.perms.command) { toast('الصلاحيات مقفولة: ' + a.name + ' مش بيستقبل أوامر', 'err'); return; }

    const provider = effectiveProvider(a);
    if (provider === 'demo' && state.settings.provider !== 'demo' && a.perms.provider) {
      toast('المفتاح مش موجود، هنشتغل في الوضع التجريبي. حطه من الإعدادات لو عايز ردود حقيقية.', 'err');
    }

    const now = new Date().toISOString();
    const task = { id: uid('task'), title: cmd, status: 'open', at: now };
    a.tasks.unshift(task);
    a.messages.push({ role: 'user', text: cmd, at: now, taskId: task.id });
    a.status = 'working';
    running += 1;
    save();
    scheduleRender();

    const history = a.messages.slice(-10).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text,
    }));

    try {
      const res = await window.AOProviders.callModel({
        provider: provider,
        model: state.settings.model,
        apiKey: state.settings.apiKey,
        proxyUrl: state.settings.proxyUrl,
        proxyToken: state.settings.proxyToken,
        proxyProvider: state.settings.proxyProvider,
      }, {
        system: systemPromptFor(a),
        messages: history,
        agent: a,
        command: cmd,
      });

      const at = new Date().toISOString();
      a.messages.push({ role: 'agent', text: res.text, at: at, provider: res.provider, taskId: task.id });
      task.status = 'done';
      task.doneAt = at;
      const trimmed = String(res.text).trim();
      a.status = /[؟?]\s*$/.test(trimmed) ? 'waiting' : 'done';
      notify(a.name + ' خلّص: ' + firstLine(cmd, 60));
    } catch (e) {
      const at = new Date().toISOString();
      const message = e && e.message ? e.message : String(e);
      a.messages.push({ role: 'agent', text: 'معلش، الرد ما وصلش: ' + message, at: at, error: true, taskId: task.id });
      a.status = 'waiting';
      pushError('تنفيذ أمر عند ' + a.name, message);
      notify('خطأ عند ' + a.name + ': ' + firstLine(message, 60));
      toast('الرد فشل: ' + message, 'err');
    } finally {
      running -= 1;
      save();
      render();
    }
  }

  /* ---------- النوافذ ---------- */

  function openDrawer() {
    $('#drawer').classList.add('open');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#menuBtn').setAttribute('aria-expanded', 'true');
    $('#scrim').hidden = false;
  }

  function closeDrawer() {
    $('#drawer').classList.remove('open');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#menuBtn').setAttribute('aria-expanded', 'false');
    if ($('#modal').hidden) $('#scrim').hidden = true;
  }

  function openModal(title, node) {
    $('#modalTitle').textContent = title;
    const body = $('#modalBody');
    while (body.firstChild) body.removeChild(body.firstChild);
    if (typeof node === 'string') {
      const p = document.createElement('div');
      p.textContent = node;
      body.appendChild(p);
    } else {
      body.appendChild(node);
    }
    $('#modal').hidden = false;
    $('#scrim').hidden = false;
  }

  function closeModal() {
    $('#modal').hidden = true;
    if (!$('#drawer').classList.contains('open') && !$('#panel').classList.contains('open')) {
      $('#scrim').hidden = true;
    }
  }

  /* ---------- تصدير / استيراد ---------- */

  function exportData() {
    const copy = JSON.parse(JSON.stringify(state));
    copy.settings.apiKey = '';
    copy.settings.proxyToken = '';
    const blob = new Blob([JSON.stringify(copy, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const d = new Date();
    const stamp = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    a.href = url;
    a.download = 'agentoffice-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('اتصدّر الملف', 'ok');
  }

  function importData(file, inputEl) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.agents) || !parsed.agents.length) {
          throw new Error('الملف مش نسخة صالحة من مكتب الوكلاء (مفيش وكلاء).');
        }
        if (!confirm('الاستيراد هيمسح البيانات الحالية ويحط بيانات الملف. نكمل؟')) return;
        const keepKey = state.settings.apiKey;
        const keepToken = state.settings.proxyToken;
        const keepProvider = state.settings.provider;
        state = migrate(parsed);
        // المفتاح مش بييجي من الملف أبدًا: بيفضل اللي في التاب الحالي.
        state.settings.apiKey = keepKey;
        state.settings.proxyToken = keepToken;
        if (!state.settings.provider) state.settings.provider = keepProvider;
        flush();
        render();
        closeModal();
        toast('تم الاستيراد', 'ok');
      } catch (e) {
        pushError('الاستيراد', e.message);
        toast('الاستيراد فشل: ' + e.message, 'err');
      } finally {
        if (inputEl) inputEl.value = '';
      }
    };
    reader.onerror = () => {
      pushError('الاستيراد', 'مش قادر أقرأ الملف');
      toast('مش قادر أقرأ الملف', 'err');
    };
    reader.readAsText(file);
  }

  function resetAll() {
    try {
      localStorage.removeItem(STORE);
      sessionStorage.removeItem(SECRET_STORE);
    } catch (e) { /* تجاهل */ }
    state = seed();
    flush();
    closeModal();
    closeAgent();
    render();
    toast('اتصفّر كل حاجة', 'ok');
  }

  /* ---------- التهيئة ---------- */

  function bind() {
    $$('#tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('#tabs button').forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        const tab = btn.getAttribute('data-tab');
        $$('.view').forEach((v) => v.classList.remove('active'));
        $('#view-' + tab).classList.add('active');
      });
    });

    $('#menuBtn').addEventListener('click', () => {
      if ($('#drawer').classList.contains('open')) closeDrawer();
      else openDrawer();
    });
    $('#drawerClose').addEventListener('click', closeDrawer);
    $('#panelClose').addEventListener('click', closeAgent);
    $('#modalClose').addEventListener('click', closeModal);
    $('#scrim').addEventListener('click', () => {
      closeDrawer();
      if (!$('#modal').hidden) closeModal();
    });
    $('#quickSettings').addEventListener('click', () => window.AOMenus.open('settings'));
    $('#footExport').addEventListener('click', exportData);

    $$('#panelTabs button').forEach((b) => {
      b.addEventListener('click', () => {
        panelTab = b.getAttribute('data-ptab');
        renderPanel();
      });
    });

    $$('#floorViewToggle button').forEach((b) => {
      b.addEventListener('click', () => {
        $$('#floorViewToggle button').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        const mode = b.getAttribute('data-view');
        const wrap = $('#floorWrap');
        const cards = $('#floorCards');
        if (mode === 'floor') {
          wrap.classList.add('force');
          cards.style.display = 'none';
          const mid = (wrap.scrollWidth - wrap.clientWidth) / 2;
          if (mid > 0) {
            wrap.scrollLeft = mid;
            if (Math.abs(wrap.scrollLeft) < 1) wrap.scrollLeft = -mid;
          }
        } else {
          wrap.classList.remove('force');
          cards.style.display = '';
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('#modal').hidden) closeModal();
      else if ($('#drawer').classList.contains('open')) closeDrawer();
      else if ($('#panel').classList.contains('open')) closeAgent();
    });

    window.addEventListener('beforeunload', () => {
      if (saveTimer) flush();
    });
  }

  function boot() {
    state = load();
    bind();
    if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
      $$('#floorViewToggle button').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-view') === 'cards');
      });
    }
    render();
    flush();
  }

  window.AO = {
    get state() { return state; },
    save: save,
    render: render,
    scheduleRender: scheduleRender,
    toast: toast,
    pushError: pushError,
    notify: notify,
    openAgent: openAgent,
    closeAgent: closeAgent,
    sendCommand: sendCommand,
    openModal: openModal,
    closeModal: closeModal,
    exportData: exportData,
    importData: importData,
    resetAll: resetAll,
    storageSize: storageSize,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
