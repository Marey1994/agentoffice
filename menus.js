/* أقسام القائمة: الروابط، الإشعارات، الموارد البشرية، سجل الحوارات، الصلاحيات، صندوق الاقتراحات، سجل الأخطاء، الإعدادات. */
(function () {
  'use strict';

  const ICON = {
    links: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 21c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M17 5.2a3.2 3.2 0 0 1 0 6.1"/><path d="M18.5 15.3c2 .6 3.2 2.1 3.2 4.2"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3"/><circle cx="4" cy="12" r="2"/><circle cx="12" cy="10" r="2"/><circle cx="20" cy="14" r="2"/>',
  };

  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || ICON.sliders) + '</svg>';
  }

  const MENU = [
    { key: 'links', icon: icon('links'), label: 'الروابط' },
    { key: 'notifications', icon: icon('bell'), label: 'الإشعارات' },
    { key: 'hr', icon: icon('users'), label: 'الموارد البشرية' },
    { key: 'history', icon: icon('chat'), label: 'سجل الحوارات' },
    { key: 'permissions', icon: icon('shield'), label: 'الصلاحيات' },
    { key: 'suggestions', icon: icon('bulb'), label: 'صندوق الاقتراحات' },
    { key: 'errors', icon: icon('alert'), label: 'سجل الأخطاء' },
    { key: 'settings', icon: icon('sliders'), label: 'الإعدادات' },
  ];

  function h(tag, props) {
    const node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((k) => {
        const v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'value') node.value = v;
        else if (k === 'checked') node.checked = !!v;
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v);
      });
    }
    for (let i = 2; i < arguments.length; i++) {
      const kids = [].concat(arguments[i]);
      kids.forEach((kid) => {
        if (kid === null || kid === undefined || kid === false) return;
        node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
      });
    }
    return node;
  }

  function field(label, control, hint) {
    return h('div', { class: 'field' }, h('label', { text: label }), control,
      hint ? h('div', { class: 'hint', text: hint }) : null);
  }

  function when(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const time = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    if (sameDay) return time;
    return d.toLocaleDateString('ar-EG', { day: '2-digit', month: '2-digit' }) + ' ' + time;
  }

  function emptyBox(text) {
    return h('div', { class: 'empty', text: text });
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function sectionTitle(title) {
    return h('div', { class: 'row between' }, h('strong', { text: title, style: 'font-size:14px' }));
  }

  /* ---------- الروابط ---------- */

  function linksView(AO) {
    const wrap = h('div', { class: 'list' });
    const title = h('input', { type: 'text', placeholder: 'اسم اللينك (اختياري)' });
    const url = h('input', { type: 'url', placeholder: 'https://…', dir: 'ltr' });

    const add = () => {
      const u = url.value.trim();
      if (!u) return AO.toast('اكتب اللينك الأول', 'err');
      if (!/^https?:\/\//i.test(u)) return AO.toast('اللينك لازم يبدأ بـ http أو https', 'err');
      AO.state.links.unshift({ id: uid('lnk'), title: title.value.trim() || u.replace(/^https?:\/\//, '').split('/')[0], url: u, at: new Date().toISOString() });
      AO.save();
      AO.render();
      open('links');
      AO.toast('اتحفظ اللينك', 'ok');
    };

    const rows = AO.state.links.map((l) => h('div', { class: 'list-item' },
      h('div', { class: 'li-main' },
        h('div', { class: 'li-title', text: l.title }),
        h('div', { class: 'li-sub', text: l.url, dir: 'ltr' }),
        h('div', { class: 'li-sub', text: when(l.at) })),
      h('div', { class: 'row' },
        h('a', { class: 'btn sm', href: l.url, target: '_blank', rel: 'noopener', text: 'افتح' }),
        h('button', {
          class: 'btn sm danger', text: 'حذف', onclick: () => {
            AO.state.links = AO.state.links.filter((x) => x.id !== l.id);
            AO.save(); AO.render(); open('links');
          },
        }))));

    return h('div', { class: 'list' },
      field('الاسم', title),
      field('اللينك', url, 'الروابط دي بتتحط كسياق للوكلاء وقت تنفيذ الأوامر.'),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', text: 'إضافة', onclick: add })),
      rows.length ? h('div', { class: 'list', style: 'margin-top:6px' }, rows) : emptyBox('مفيش روابط محفوظة لسه.'));
  }

  /* ---------- الإشعارات ---------- */

  function notificationsView(AO) {
    const list = AO.state.notifications;
    const rows = list.slice(0, 80).map((n) => h('div', { class: 'list-item' },
      h('div', { class: 'li-main' },
        h('div', { class: 'li-title', text: n.text }),
        h('div', { class: 'li-sub', text: when(n.at) }))));

    return h('div', { class: 'list' },
      h('div', { class: 'row between' },
        h('span', { class: 'hint', text: list.length + ' إشعار' }),
        h('div', { class: 'row' },
          h('button', {
            class: 'btn sm', text: 'اعتبر الكل مقروء', onclick: () => {
              AO.state.notifications.forEach((n) => { n.read = true; });
              AO.save(); AO.render(); open('notifications');
            },
          }),
          h('button', {
            class: 'btn sm danger', text: 'تفريغ', onclick: () => {
              AO.state.notifications = [];
              AO.save(); AO.render(); open('notifications');
            },
          }))),
      rows.length ? h('div', { class: 'list' }, rows) : emptyBox('مفيش إشعارات. أول ما وكيل يخلص أمر هيظهر هنا.'));
  }

  /* ---------- الموارد البشرية ---------- */

  function hrView(AO) {
    const rows = AO.state.agents.map((a) => {
      const name = h('input', { type: 'text', value: a.name });
      const role = h('input', { type: 'text', value: a.role });
      const rowSel = h('select', {},
        AO.state.rows.map((r, i) => h('option', { value: String(i), selected: i === a.row, text: r.name })));

      const saveBtn = h('button', {
        class: 'btn sm primary', text: 'حفظ', onclick: () => {
          a.name = name.value.trim() || a.name;
          a.role = role.value.trim() || a.role;
          a.row = Number(rowSel.value) || 0;
          AO.save(); AO.render(); open('hr');
          AO.toast('اتحفظ', 'ok');
        },
      });

      const pauseBtn = h('button', {
        class: 'btn sm', text: a.paused ? 'إرجاع للشغل' : 'إيقاف مؤقت', onclick: () => {
          a.paused = !a.paused;
          AO.save(); AO.render(); open('hr');
        },
      });

      const resetBtn = h('button', {
        class: 'btn sm danger', text: 'مسح تاريخه', onclick: () => {
          if (!confirm('هتمسح أوامر وحوارات ' + a.name + '. البيانات التانية مش هتتأثر. نكمل؟')) return;
          a.tasks = []; a.messages = []; a.status = 'idle';
          AO.save(); AO.render(); open('hr');
        },
      });

      return h('div', { class: 'list-item', style: 'flex-direction:column;align-items:stretch;gap:8px' },
        h('div', { class: 'row', style: 'gap:8px' },
          h('span', { class: 'avatar', style: 'width:34px;height:34px;font-size:16px', text: a.emoji }),
          h('div', { class: 'grow' },
            h('div', { class: 'li-title', text: a.name }),
            h('div', { class: 'li-sub', text: a.role + ' · ' + (a.paused ? 'موقوف' : 'نشط') }))),
        field('الاسم', name),
        field('الدور', role),
        field('الصف', rowSel),
        h('div', { class: 'row' }, saveBtn, pauseBtn, resetBtn));
    });

    // إضافة وكيل
    const nName = h('input', { type: 'text', placeholder: 'اسم الوكيل' });
    const nRole = h('input', { type: 'text', placeholder: 'مثال: محتوى' });
    const nEmoji = h('input', { type: 'text', placeholder: '🙂', value: '🤖', style: 'width:70px' });
    const nRow = h('select', {}, AO.state.rows.map((r, i) => h('option', { value: String(i), text: r.name })));
    const nTrack = h('select', {},
      [['research', 'بحث'], ['growth', 'نمو'], ['dev', 'تطوير'], ['product', 'منتج'], ['ops', 'تشغيل'], ['manager', 'إدارة'], ['default', 'عام']]
        .map(([v, t]) => h('option', { value: v, text: t })));

    const addAgent = () => {
      if (!nName.value.trim()) return AO.toast('اكتب اسم', 'err');
      const colors = ['#2dd4bf', '#f5b544', '#60a5fa', '#f472b6', '#a78bfa', '#34d399', '#fb923c'];
      AO.state.agents.push({
        id: uid('ag'),
        name: nName.value.trim(),
        role: nRole.value.trim() || 'وكيل',
        emoji: nEmoji.value.trim() || '🤖',
        row: Number(nRow.value) || 0,
        track: nTrack.value,
        color: colors[AO.state.agents.length % colors.length],
        status: 'idle',
        paused: false,
        tasks: [],
        messages: [],
        perms: { command: true, provider: true, links: true, suggest: true },
      });
      AO.save(); AO.render(); open('hr');
      AO.toast('الوكيل اشتغل معانا', 'ok');
    };

    return h('div', { class: 'list' },
      sectionTitle('الفريق (' + AO.state.agents.length + ')'),
      rows,
      sectionTitle('توظيف وكيل جديد'),
      field('الاسم', nName),
      field('الدور', nRole),
      h('div', { class: 'row' }, field('الأيقونة', nEmoji), h('div', { class: 'grow' }, field('الصف', nRow))),
      field('نوع الشغل', nTrack, 'النوع بيحدد شكل الرد في الوضع التجريبي.'),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', text: 'إضافة', onclick: addAgent })));
  }

  /* ---------- سجل الحوارات ---------- */

  function historyView(AO) {
    const box = h('div', { class: 'list' });
    const filter = h('input', { type: 'text', placeholder: 'فلترة بالكلام…' });

    const draw = () => {
      while (box.firstChild) box.removeChild(box.firstChild);
      const q = filter.value.trim();
      const items = [];
      AO.state.agents.forEach((a) => {
        a.messages.forEach((m) => items.push({ a, m }));
      });
      items.sort((x, y) => new Date(y.m.at) - new Date(x.m.at));
      const shown = items.filter((it) => !q || it.m.text.indexOf(q) > -1 || it.a.name.indexOf(q) > -1);
      if (!shown.length) {
        box.appendChild(emptyBox(items.length ? 'مفيش نتايج للفلترة دي.' : 'لسه مفيش حوارات. ابعت أمر لأي وكيل من الأرضية.'));
        return;
      }
      shown.slice(0, 200).forEach((it) => {
        box.appendChild(h('div', { class: 'list-item' },
          h('div', { class: 'li-main' },
            h('div', { class: 'li-sub', text: it.a.name + ' · ' + (it.m.role === 'user' ? 'أمر' : 'رد') + ' · ' + when(it.m.at) }),
            h('div', { class: 'li-title', style: 'white-space:pre-wrap;line-height:1.7', text: it.m.text })),
          h('button', {
            class: 'btn sm', text: 'افتح', onclick: () => { AO.closeModal(); AO.openAgent(it.a.id, 'chat'); },
          })));
      });
    };

    filter.addEventListener('input', draw);
    draw();
    return h('div', { class: 'list' }, field('بحث', filter), box);
  }

  /* ---------- الصلاحيات ---------- */

  function permissionsView(AO) {
    const rows = AO.state.agents.map((a) => {
      const mk = (key, label) => h('label', { class: 'switch' },
        h('span', { text: label }),
        h('input', {
          type: 'checkbox', checked: a.perms[key], onchange: (e) => {
            a.perms[key] = e.target.checked;
            AO.save(); AO.render();
          },
        }));
      return h('div', { class: 'list-item', style: 'flex-direction:column;align-items:stretch;gap:8px' },
        h('div', { class: 'row' },
          h('span', { class: 'avatar', style: 'width:30px;height:30px;font-size:14px', text: a.emoji }),
          h('strong', { text: a.name, style: 'font-size:13px' })),
        mk('command', 'يستقبل أوامر'),
        mk('provider', 'يستخدم المزوّد (المفتاح)'),
        mk('links', 'يقرأ الروابط المحفوظة'),
        mk('suggest', 'يضيف اقتراحات'));
    });

    return h('div', { class: 'list' },
      h('div', { class: 'hint', text: 'الصلاحيات دي بتتنفذ فعليًا في التطبيق: لو قفلت «يستقبل أوامر» الوكيل هيرفض الأمر، ولو قفلت «يستخدم المزوّد» هيشتغل بالوضع التجريبي بس.' }),
      rows);
  }

  /* ---------- صندوق الاقتراحات ---------- */

  function suggestionsView(AO) {
    const input = h('textarea', { placeholder: 'اكتب اقتراح…' });
    const agentSel = h('select', {}, AO.state.agents.map((a) => h('option', { value: a.id, text: a.name })));

    const add = () => {
      const t = input.value.trim();
      if (!t) return AO.toast('اكتب الاقتراح', 'err');
      AO.state.suggestions.unshift({ id: uid('sug'), text: t, at: new Date().toISOString(), status: 'new' });
      AO.save(); AO.render(); open('suggestions');
      AO.toast('اتحفظ الاقتراح', 'ok');
    };

    const rows = AO.state.suggestions.map((s) => {
      const statusText = s.status === 'accepted' ? 'اتنفذ' : s.status === 'rejected' ? 'مرفوض' : 'جديد';
      const run = h('button', {
        class: 'btn sm primary', text: 'كلّف وكيل', onclick: async () => {
          s.status = 'accepted';
          AO.save(); AO.render();
          AO.closeModal();
          await AO.sendCommand(agentSel.value, s.text);
          open('suggestions');
        },
      });
      const reject = h('button', {
        class: 'btn sm', text: 'رفض', onclick: () => {
          s.status = 'rejected'; AO.save(); AO.render(); open('suggestions');
        },
      });
      const del = h('button', {
        class: 'btn sm danger', text: 'حذف', onclick: () => {
          AO.state.suggestions = AO.state.suggestions.filter((x) => x.id !== s.id);
          AO.save(); AO.render(); open('suggestions');
        },
      });
      return h('div', { class: 'list-item', style: 'flex-direction:column;align-items:stretch;gap:8px' },
        h('div', { class: 'li-sub', text: when(s.at) + ' · ' + statusText }),
        h('div', { class: 'li-title', style: 'white-space:pre-wrap', text: s.text }),
        h('div', { class: 'row' }, agentSel, run, reject, del));
    });

    return h('div', { class: 'list' },
      field('اقتراح جديد', input),
      field('الوكيل المسؤول', agentSel),
      h('div', { class: 'row' }, h('button', { class: 'btn primary', text: 'إضافة', onclick: add })),
      sectionTitle('الاقتراحات'),
      rows.length ? h('div', { class: 'list' }, rows) : emptyBox('مفيش اقتراحات.'));
  }

  /* ---------- سجل الأخطاء ---------- */

  function errorsView(AO) {
    const rows = AO.state.errors.slice(0, 100).map((e) => h('div', { class: 'list-item' },
      h('div', { class: 'li-main' },
        h('div', { class: 'li-title', text: e.message }),
        h('div', { class: 'li-sub', text: when(e.at) + (e.where ? ' · ' + e.where : '') }))));

    return h('div', { class: 'list' },
      h('div', { class: 'row between' },
        h('span', { class: 'hint', text: AO.state.errors.length + ' خطأ مسجل' }),
        h('button', {
          class: 'btn sm danger', text: 'تفريغ', onclick: () => {
            AO.state.errors = []; AO.save(); AO.render(); open('errors');
          },
        })),
      rows.length ? h('div', { class: 'list' }, rows) : emptyBox('مفيش أخطاء. تمام كده.'));
  }

  /* ---------- الإعدادات ---------- */

  function settingsView(AO) {
    const s = AO.state.settings;
    const providerSel = h('select', {},
      [['demo', 'وضع تجريبي (بدون مفتاح)'], ['gemini', 'Gemini (Google)'], ['groq', 'Groq'], ['proxy', 'وسيط (عنوان API)']]
        .map(([v, t]) => h('option', { value: v, selected: s.provider === v, text: t })));

    const modelInput = h('input', { type: 'text', value: s.model || '', placeholder: 'اسم الموديل', dir: 'ltr', list: 'modelSuggestions' });
    const datalist = h('datalist', { id: 'modelSuggestions' },
      ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-1.5-flash', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant']
        .map((m) => h('option', { value: m })));

    const keyInput = h('input', { type: 'password', value: s.apiKey || '', placeholder: 'المفتاح', dir: 'ltr', autocomplete: 'off' });
    const proxyInput = h('input', { type: 'url', value: s.proxyUrl || '', placeholder: 'https://my-worker.workers.dev', dir: 'ltr' });
    const tokenInput = h('input', { type: 'password', value: s.proxyToken || '', placeholder: 'سر مشترك (اختياري)', dir: 'ltr', autocomplete: 'off' });
    const result = h('div', { class: 'hint', text: '' });

    const keyField = field('المفتاح (بيتحفظ في التاب ده بس)', keyInput,
      'المفتاح بيفضل معاك لو عملت تحديث للصفحة، وبيتمسح أول ما تقفل التاب أو تفتح تاب جديد. مش بيتبعت لأي مكان غير المزوّد نفسه. لو مش عايز تلصقه كل مرة، استخدم وسيط.');

    const modelField = field('الموديل', modelInput, 'سيبه فاضي لاستخدام الافتراضي.');
    const proxyField = field('عنوان الوسيط', proxyInput,
      'الوسيط بياخد POST فيه { provider, model, system, messages } ويرجّع { text } أو رد OpenAI عادي.');
    const tokenField = field('السر المشترك', tokenInput,
      'لو الوسيط بيطلب سر، بيتحط في الهيدر x-ao-secret. سيبه فاضي لو مش مستخدمه.');

    const sync = () => {
      const p = providerSel.value;
      modelField.style.display = p === 'demo' ? 'none' : '';
      keyField.style.display = (p === 'gemini' || p === 'groq') ? '' : 'none';
      proxyField.style.display = p === 'proxy' ? '' : 'none';
      tokenField.style.display = p === 'proxy' ? '' : 'none';
    };
    providerSel.addEventListener('change', () => { sync(); saveNow(); });
    modelInput.addEventListener('change', saveNow);
    keyInput.addEventListener('change', saveNow);
    proxyInput.addEventListener('change', saveNow);
    tokenInput.addEventListener('change', saveNow);

    function saveNow() {
      AO.state.settings.provider = providerSel.value;
      AO.state.settings.model = modelInput.value.trim();
      AO.state.settings.apiKey = keyInput.value.trim();
      AO.state.settings.proxyUrl = proxyInput.value.trim();
      AO.state.settings.proxyToken = tokenInput.value.trim();
      AO.save();
      AO.render();
    }

    const testBtn = h('button', {
      class: 'btn', text: 'اختبار الاتصال', onclick: async () => {
        saveNow();
        result.textContent = 'بجرب…';
        try {
          const res = await AOProviders.testConnection(AO.state.settings);
          result.textContent = 'تمام، المزوّد رد: ' + String(res.text).slice(0, 120);
          result.style.color = '#bbf7d0';
        } catch (e) {
          result.textContent = 'فشل: ' + e.message;
          result.style.color = '#fca5a5';
          AO.pushError('اختبار الاتصال', e.message);
        }
      },
    });

    const exportBtn = h('button', { class: 'btn', text: 'تصدير JSON', onclick: () => AO.exportData() });
    const importInput = h('input', {
      type: 'file', accept: 'application/json,.json', style: 'display:none',
      onchange: (e) => AO.importData(e.target.files[0], e.target),
    });
    const importBtn = h('button', { class: 'btn', text: 'استيراد JSON', onclick: () => importInput.click() });
    const resetBtn = h('button', {
      class: 'btn danger', text: 'تصفير كل حاجة', onclick: () => {
        if (!confirm('هيتمسح كل حاجة: الوكلاء، الأوامر، الحوارات، الروابط، الإعدادات. متأكد؟')) return;
        AO.resetAll();
      },
    });

    sync();

    const bytes = AO.storageSize();
    return h('div', { class: 'list' },
      field('المزوّد', providerSel, 'من غير مفتاح اختار «وضع تجريبي» وكل حاجة هتشتغل بردود جاهزة.'),
      modelField,
      keyField,
      proxyField,
      tokenField,
      h('div', { class: 'row' }, testBtn),
      result,
      sectionTitle('النسخ الاحتياطي'),
      h('div', { class: 'row' }, exportBtn, importBtn, importInput),
      h('div', { class: 'hint', text: 'الملف فيه كل حاجة ما عدا المفتاح والسر المشترك (بيتشالوا عن قصد، والاستيراد مش بياخد مفتاح من أي ملف).' }),
      sectionTitle('منطقة الخطر'),
      h('div', { class: 'row' }, resetBtn),
      h('div', { class: 'hint', text: 'حجم البيانات المحفوظة: ' + bytes }));
  }

  const VIEWS = {
    links: linksView,
    notifications: notificationsView,
    hr: hrView,
    history: historyView,
    permissions: permissionsView,
    suggestions: suggestionsView,
    errors: errorsView,
    settings: settingsView,
  };

  const TITLES = {
    links: 'الروابط',
    notifications: 'الإشعارات',
    hr: 'الموارد البشرية',
    history: 'سجل الحوارات',
    permissions: 'الصلاحيات',
    suggestions: 'صندوق الاقتراحات',
    errors: 'سجل الأخطاء',
    settings: 'الإعدادات',
  };

  function open(key) {
    const AO = window.AO;
    const build = VIEWS[key];
    if (!AO || !build) return;
    AO.openModal(TITLES[key] || 'القائمة', build(AO));
  }

  window.AOMenus = { MENU, open, when, h };
})();
