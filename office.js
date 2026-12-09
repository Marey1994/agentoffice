/* الأرضية isometric: SVG مبني بالكود، من غير صور ومن غير مكتبات. */
(function () {
  'use strict';

  const TW = 46;   // نصف عرض البلاطة
  const TH = 23;   // نصف ارتفاع البلاطة
  const DESK_H = 18;

  const C = {
    tileA: '#152238',
    tileB: '#111c2e',
    tileEdge: 'rgba(45,212,191,.05)',
    floorEdge: '#22334d',
    deskTop: '#e6d3b3',
    deskLeft: '#b99b74',
    deskRight: '#cdb28c',
    deskEdge: 'rgba(0,0,0,.25)',
    chair: '#2b3d59',
    chairBack: '#375071',
    monitor: '#0e2b33',
    monitorGlow: '#2dd4bf',
    plantPot: '#8a6a4a',
    plantLeaf: '#2f8f6f',
    label: '#d7e3f5',
    muted: '#6b83a6',
    panel: '#16243a',
    line: '#22334d',
  };

  const STATUS = {
    working: '#34d399',
    waiting: '#fbbf24',
    done: '#60a5fa',
    idle: '#64748b',
  };

  const SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, text) {
    const node = document.createElementNS(SVGNS, tag);
    if (attrs) {
      for (const k in attrs) {
        if (attrs[k] === null || attrs[k] === undefined) continue;
        node.setAttribute(k, attrs[k]);
      }
    }
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function iso(col, row) {
    return { x: (col - row) * TW, y: (col + row) * TH };
  }

  function polyPoints(pts) {
    return pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
  }

  function track(bounds, x, y, pad) {
    const p = pad || 60;
    if (x - p < bounds.minX) bounds.minX = x - p;
    if (x + p > bounds.maxX) bounds.maxX = x + p;
    if (y - p < bounds.minY) bounds.minY = y - p;
    if (y + p > bounds.maxY) bounds.maxY = y + p;
  }

  /* ---------- عناصر المكتب ---------- */

  function deskGroup(agent, x, y, onSelect) {
    const status = agent.status || 'idle';
    const color = agent.color || '#2dd4bf';
    const g = el('g', {
      class: 'agent-g' + (status === 'working' ? ' is-working' : ''),
      'data-id': agent.id,
      tabindex: '0',
      role: 'button',
      'aria-label': agent.name + '، ' + (agent.role || '') + '، ' + statusAr(status),
    });

    // ظل المكتب
    g.appendChild(el('ellipse', {
      cx: x, cy: y + 12, rx: 40, ry: 18, fill: 'rgba(0,0,0,.22)',
    }));

    // الكرسي ورا المكتب
    g.appendChild(el('ellipse', {
      cx: x, cy: y - DESK_H - 30, rx: 15, ry: 7.5, fill: C.chair,
    }));
    g.appendChild(el('path', {
      d: 'M ' + (x - 13) + ' ' + (y - DESK_H - 30) + ' q 0 -16 13 -16 q 13 0 13 16',
      fill: 'none', stroke: C.chairBack, 'stroke-width': 5, 'stroke-linecap': 'round',
    }));

    // المكتب: وش + جنبين
    const top = { x: x, y: y - DESK_H };
    g.appendChild(el('polygon', {
      points: polyPoints([
        { x: top.x, y: top.y - 17 },
        { x: top.x + 34, y: top.y },
        { x: top.x, y: top.y + 17 },
        { x: top.x - 34, y: top.y },
      ]),
      fill: C.deskLeft,
    }));
    g.appendChild(el('polygon', {
      points: polyPoints([
        { x: top.x - 34, y: top.y },
        { x: top.x, y: top.y + 17 },
        { x: top.x, y: top.y + 17 + DESK_H },
        { x: top.x - 34, y: top.y + DESK_H },
      ]),
      fill: C.deskLeft, opacity: '.82',
    }));
    g.appendChild(el('polygon', {
      points: polyPoints([
        { x: top.x + 34, y: top.y },
        { x: top.x, y: top.y + 17 },
        { x: top.x, y: top.y + 17 + DESK_H },
        { x: top.x + 34, y: top.y + DESK_H },
      ]),
      fill: C.deskRight, opacity: '.9',
    }));
    g.appendChild(el('polygon', {
      class: 'desk-top',
      points: polyPoints([
        { x: top.x, y: top.y - 17 },
        { x: top.x + 34, y: top.y },
        { x: top.x, y: top.y + 17 },
        { x: top.x - 34, y: top.y },
      ]),
      fill: C.deskTop, stroke: C.deskEdge, 'stroke-width': 1,
    }));

    // شاشة على المكتب
    const mx = top.x - 4;
    const my = top.y - 6;
    g.appendChild(el('polygon', {
      points: polyPoints([
        { x: mx, y: my - 12 },
        { x: mx + 15, y: my - 4 },
        { x: mx, y: my + 4 },
        { x: mx - 15, y: my - 4 },
      ]),
      fill: C.monitor,
      stroke: status === 'working' ? C.monitorGlow : C.line,
      'stroke-width': 1.2,
      opacity: status === 'working' ? '.95' : '.7',
    }));

    // أوراق على المكتب
    g.appendChild(el('polygon', {
      points: polyPoints([
        { x: top.x + 12, y: top.y + 2 },
        { x: top.x + 22, y: top.y + 7 },
        { x: top.x + 14, y: top.y + 11 },
        { x: top.x + 4, y: top.y + 6 },
      ]),
      fill: '#f4f7fb', opacity: '.55',
    }));

    // الشخص
    const px = x;
    const py = y - DESK_H - 44;
    g.appendChild(el('circle', {
      class: 'ring',
      cx: px, cy: py, r: 20,
      fill: 'none',
      stroke: STATUS[status] || STATUS.idle,
      'stroke-width': 2.4,
      'stroke-dasharray': status === 'working' ? '14 8' : null,
      opacity: status === 'idle' ? '.35' : '.95',
    }));
    g.appendChild(el('circle', { cx: px, cy: py, r: 14.5, fill: color, opacity: '.9' }));
    g.appendChild(el('text', {
      x: px, y: py + 5.5, 'text-anchor': 'middle', 'font-size': '15', fill: '#08131f',
    }, agent.emoji || '🤖'));

    // فقاعة حالة فوق الراس (بتظهر بس لما فيه حالة)
    const by = py - 34;
    if (status !== 'idle') g.appendChild(el('rect', {
      x: px - 20, y: by - 11, width: 40, height: 22, rx: 8,
      fill: C.panel, stroke: C.line, 'stroke-width': 1,
    }));
    if (status === 'working') {
      const dots = el('g', { class: 'typing' });
      [-7, 0, 7].forEach((dx) => {
        dots.appendChild(el('circle', {
          cx: px + dx, cy: by, r: 2.4, fill: STATUS.working,
        }));
      });
      g.appendChild(dots);
    } else if (status !== 'idle') {
      const glyph = status === 'waiting' ? '⏳' : '✓';
      g.appendChild(el('text', {
        x: px, y: by + 4.5, 'text-anchor': 'middle', 'font-size': '12',
        fill: status === 'waiting' ? STATUS.waiting : status === 'done' ? STATUS.done : C.muted,
        'font-weight': '700',
      }, glyph));
    }

    // الاسم
    g.appendChild(el('text', {
      class: 'name-label', x: x, y: y + 30, 'text-anchor': 'middle',
    }, agent.name));

    // منطقة الضغط
    g.appendChild(el('rect', {
      class: 'hit',
      x: x - 46, y: py - 24, width: 92, height: (y + 36) - (py - 24),
      fill: 'transparent', stroke: 'none',
    }));

    g.addEventListener('click', () => onSelect(agent.id));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(agent.id);
      }
    });
    return g;
  }

  function statusAr(status) {
    return { working: 'شغال', waiting: 'مستني', done: 'خلص', idle: 'فاضي' }[status] || 'فاضي';
  }

  function plant(x, y, scale) {
    const s = scale || 1;
    const g = el('g', {});
    g.appendChild(el('ellipse', { cx: x, cy: y, rx: 16 * s, ry: 8 * s, fill: 'rgba(0,0,0,.25)' }));
    g.appendChild(el('polygon', {
      points: polyPoints([
        { x: x, y: y - 14 * s },
        { x: x + 11 * s, y: y - 8 * s },
        { x: x, y: y - 2 * s },
        { x: x - 11 * s, y: y - 8 * s },
      ]),
      fill: C.plantPot,
    }));
    g.appendChild(el('ellipse', { cx: x - 6 * s, cy: y - 26 * s, rx: 9 * s, ry: 12 * s, fill: C.plantLeaf, opacity: '.9' }));
    g.appendChild(el('ellipse', { cx: x + 6 * s, cy: y - 30 * s, rx: 8 * s, ry: 11 * s, fill: '#37a882', opacity: '.9' }));
    g.appendChild(el('ellipse', { cx: x, cy: y - 40 * s, rx: 7 * s, ry: 10 * s, fill: '#45bf95', opacity: '.85' }));
    return g;
  }

  function render(svg, opts) {
    const agents = opts.agents || [];
    const rows = opts.rows || [];
    const onSelect = opts.onSelect || function () {};

    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const bounds = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 };
    const defs = el('defs');
    const grad = el('linearGradient', { id: 'floorGrad', x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(el('stop', { offset: '0', 'stop-color': '#1a2b45' }));
    grad.appendChild(el('stop', { offset: '1', 'stop-color': '#0d1727' }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    // توزيع الوكلاء على صفوف
    const byRow = rows.map(() => []);
    agents.forEach((a) => {
      const r = Math.max(0, Math.min(rows.length - 1, a.row || 0));
      byRow[r].push(a);
    });

    const placed = [];
    const rowFirst = [];
    const COLS = 13;
    byRow.forEach((list, r) => {
      const rowCoord = 0.6 + r * 2.6;
      const n = Math.max(1, list.length);
      let first = 1e9;
      list.forEach((a, i) => {
        const step = COLS / n;
        const col = 0.9 + (i + 0.5) * step;
        if (col < first) first = col;
        placed.push({ agent: a, col, row: rowCoord });
      });
      rowFirst[r] = first;
    });

    // حدود الأرضية حسب أماكن المكاتب
    let cMin = 1e9, cMax = -1e9, rMin = 1e9, rMax = -1e9;
    placed.forEach((it) => {
      if (it.col < cMin) cMin = it.col;
      if (it.col > cMax) cMax = it.col;
      if (it.row < rMin) rMin = it.row;
      if (it.row > rMax) rMax = it.row;
    });
    cMin = Math.floor(cMin) - 1.2; cMax = Math.ceil(cMax) + 1.2;
    rMin = Math.floor(rMin) - 0.9; rMax = Math.ceil(rMax) + 0.9;

    // البلاط
    const floor = el('g', {});
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const p = iso(c, r);
        const pts = [
          { x: p.x, y: p.y },
          { x: p.x + TW, y: p.y + TH },
          { x: p.x, y: p.y + TH * 2 },
          { x: p.x - TW, y: p.y + TH },
        ];
        floor.appendChild(el('polygon', {
          points: polyPoints(pts),
          fill: (r + c) % 2 === 0 ? C.tileA : C.tileB,
          stroke: C.tileEdge, 'stroke-width': 1,
        }));
        track(bounds, p.x, p.y, 0);
      }
    }
    svg.appendChild(floor);

    // سجادة تحت مكتب المدير
    if (placed.length) {
      const m = placed[0];
      const p = iso(m.col, m.row);
      svg.appendChild(el('polygon', {
        points: polyPoints([
          { x: p.x, y: p.y - 46 },
          { x: p.x + 128, y: p.y + 12 },
          { x: p.x, y: p.y + 70 },
          { x: p.x - 128, y: p.y + 12 },
        ]),
        fill: 'rgba(45,212,191,.05)',
        stroke: 'rgba(45,212,191,.14)',
        'stroke-width': 1.5,
      }));
    }

    // أسماء الصفوف
    // أسماء الصفوف في عمود على شمال الأرضية، كل اسم قصاد صفه
    const leftEdge = (cMin - rMax) * TW;
    rows.forEach((row, r) => {
      const rowCoord = 0.6 + r * 2.6;
      const inRow = placed.filter((it) => Math.abs(it.row - rowCoord) < 0.01);
      const meanY = inRow.length
        ? inRow.reduce((sum, it) => sum + iso(it.col, it.row).y, 0) / inRow.length
        : iso(1, rowCoord).y;
      const label = el('text', {
        class: 'row-label', x: leftEdge - 52, y: meanY + 4, 'text-anchor': 'end',
      }, row.name);
      svg.appendChild(label);
      svg.appendChild(el('line', {
        x1: leftEdge - 44, y1: meanY, x2: leftEdge - 8, y2: meanY,
        stroke: '#22334d', 'stroke-width': 1.5,
      }));
      track(bounds, leftEdge - 150, meanY, 6);
    });

    // نباتات على الأطراف
    const pA = iso(cMin + 0.6, rMin + 0.6);
    const pB = iso(cMax - 0.6, rMax - 0.4);
    svg.appendChild(plant(pA.x, pA.y, 1));
    svg.appendChild(plant(pB.x, pB.y, 1.05));

    // المكاتب: الأبعد الأول (خلفي ثم أمامي)
    placed.sort((a, b) => (a.col + a.row) - (b.col + b.row));
    placed.forEach((item) => {
      const p = iso(item.col, item.row);
      svg.appendChild(deskGroup(item.agent, p.x, p.y, onSelect));
      track(bounds, p.x, p.y, 90);
    });

    // ضبط مساحة الرسم
    const pad = 24;
    const w = bounds.maxX - bounds.minX;
    const h = bounds.maxY - bounds.minY;
    svg.setAttribute('viewBox', [
      (bounds.minX - pad).toFixed(0),
      (bounds.minY - pad).toFixed(0),
      (w + pad * 2).toFixed(0),
      (h + pad * 2).toFixed(0),
    ].join(' '));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('style', 'max-height: 68vh;');
  }

  window.AOOffice = { render: render };
})();
