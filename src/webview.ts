import { AnalysisResult } from "./analyzer";

export function getWebviewHtml(
  result: AnalysisResult,
  nonce: string,
  cytoscapeUri: string
): string {
  const data = JSON.stringify(result);
  const counts = {
    total: result.classes.length,
    modules: result.classes.filter((c) => c.kind === "module").length,
    controllers: result.classes.filter((c) => c.kind === "controller").length,
    injectables: result.classes.filter((c) => c.kind === "injectable").length,
  };
  const countsJson = JSON.stringify(counts);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  :root {
    --c-module: #60a5fa;
    --c-controller: #fb923c;
    --c-injectable: #34d399;
    --c-bg: #0f1117;
    --c-bg-2: #161922;
    --c-bg-3: #1d2230;
    --c-border: #262b3a;
    --c-text: #e5e7eb;
    --c-text-dim: #9ca3af;
    --c-mono: ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace;
  }
  * { box-sizing: border-box; }
  body {
    font-family: var(--vscode-font-family);
    margin: 0; padding: 0;
    color: var(--c-text);
    background: var(--c-bg);
    display: flex; height: 100vh; overflow: hidden;
  }
  #left { flex: 1; display: flex; flex-direction: column; min-width: 0; }

  #toolbar {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--c-border);
    background: var(--c-bg-2);
  }
  #search {
    flex: 1; max-width: 360px;
    padding: 7px 12px;
    background: var(--c-bg-3);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: 6px;
    font-size: 12px;
    font-family: var(--c-mono);
    outline: none;
    transition: border-color 0.15s;
  }
  #search::placeholder { color: var(--c-text-dim); }
  #search:focus { border-color: var(--c-module); }

  .btn {
    padding: 7px 12px;
    font-size: 11px;
    font-family: var(--c-mono);
    background: var(--c-bg-3);
    color: var(--c-text);
    border: 1px solid var(--c-border);
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .btn:hover { background: var(--c-border); border-color: #3a4258; }
  .btn.active { border-color: var(--c-module); color: var(--c-module); }

  .layout-group { display: flex; gap: 4px; }
  .layout-group .btn { padding: 7px 10px; font-size: 10px; }

  #stats {
    padding: 8px 14px;
    border-bottom: 1px solid var(--c-border);
    font-size: 11px;
    display: flex; gap: 10px;
    background: var(--c-bg-2);
    font-family: var(--c-mono);
  }
  #stats .empty { color: var(--c-controller); }
  #stats .chip {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 3px 10px; border-radius: 12px;
    background: var(--c-bg-3);
    border: 1px solid var(--c-border);
  }
  #stats .chip b { color: var(--c-text); }
  #stats .chip .dot { width: 7px; height: 7px; border-radius: 50%; }

  #graph {
    flex: 1; min-height: 0; position: relative;
    background:
      radial-gradient(circle at 1px 1px, rgba(255,255,255,0.04) 1px, transparent 0) 0 0 / 24px 24px,
      var(--c-bg);
  }

  #minimap {
    position: absolute;
    top: 12px; right: 12px;
    width: 220px; height: 160px;
    background: rgba(15,17,23,0.92);
    border: 1px solid var(--c-border);
    border-radius: 8px;
    overflow: hidden;
    backdrop-filter: blur(6px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    z-index: 10;
    cursor: grab;
    user-select: none;
  }
  #minimap.dragging { cursor: grabbing; }
  #minimap canvas { display: block; width: 100%; height: 100%; }
  #minimap .viewport {
    position: absolute;
    border: 1.5px solid #facc15;
    background: rgba(250,204,21,0.10);
    pointer-events: none;
    border-radius: 2px;
  }
  #minimap .label {
    position: absolute; top: 4px; left: 8px;
    font-family: var(--c-mono); font-size: 9px;
    color: var(--c-text-dim);
    letter-spacing: 0.5px; text-transform: uppercase;
    pointer-events: none;
  }

  #panel {
    width: 360px;
    border-left: 1px solid var(--c-border);
    padding: 16px;
    overflow-y: auto;
    background: var(--c-bg-2);
    font-size: 12px;
  }
  #panel .empty-hint {
    color: var(--c-text-dim);
    font-size: 12px; text-align: center;
    margin-top: 60px;
    font-family: var(--c-mono);
  }

  /* Card: IDE-style file header */
  .card {
    border: 1px solid var(--c-border);
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 14px;
    background: var(--c-bg);
  }
  .card-header {
    padding: 10px 12px;
    display: flex; align-items: center; gap: 10px;
    font-family: var(--c-mono);
    border-left: 3px solid;
    background: linear-gradient(90deg, rgba(255,255,255,0.04), transparent);
  }
  .card-header.module      { border-left-color: var(--c-module); }
  .card-header.controller  { border-left-color: var(--c-controller); }
  .card-header.injectable  { border-left-color: var(--c-injectable); }

  .kind-tag {
    font-size: 10px; font-weight: 700;
    padding: 2px 7px; border-radius: 3px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    font-family: var(--c-mono);
  }
  .kind-tag.module     { background: rgba(96,165,250,0.15); color: var(--c-module); }
  .kind-tag.controller { background: rgba(251,146,60,0.15); color: var(--c-controller); }
  .kind-tag.injectable { background: rgba(52,211,153,0.15); color: var(--c-injectable); }

  .card-title { font-size: 13px; font-weight: 600; color: var(--c-text); }

  .section {
    border-top: 1px solid var(--c-border);
  }
  .section:first-child { border-top: 0; }
  .section-title {
    padding: 7px 12px;
    font-size: 10px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 0.7px;
    color: var(--c-text-dim);
    font-family: var(--c-mono);
    display: flex; justify-content: space-between; align-items: center;
    background: var(--c-bg-2);
  }
  .section-title .count {
    font-size: 10px;
    background: var(--c-bg-3);
    padding: 1px 7px; border-radius: 8px;
    color: var(--c-text-dim);
  }
  .section-body { padding: 4px; }

  .item {
    padding: 6px 10px; margin: 1px 0;
    border-radius: 5px; cursor: pointer;
    font-size: 12px;
    font-family: var(--c-mono);
    display: flex; align-items: center; gap: 8px;
    color: var(--c-text);
    transition: background 0.1s;
  }
  .item:hover { background: var(--c-bg-3); }
  .item .glyph { color: var(--c-text-dim); width: 14px; text-align: center; }
  .item .file-hint { color: var(--c-text-dim); font-size: 11px; margin-left: auto; }

  .badge {
    display: inline-block; padding: 2px 7px; border-radius: 3px;
    font-size: 10px; font-weight: 700; min-width: 46px; text-align: center;
    font-family: var(--c-mono); letter-spacing: 0.3px;
  }
  .GET    { background: rgba(52,211,153,0.18); color: var(--c-injectable); }
  .POST   { background: rgba(96,165,250,0.18); color: var(--c-module); }
  .PUT    { background: rgba(234,179,8,0.18);  color: #facc15; }
  .DELETE { background: rgba(239,68,68,0.18);  color: #f87171; }
  .PATCH  { background: rgba(168,85,247,0.18); color: #c084fc; }

  code.route {
    color: var(--c-text-dim); font-size: 11px;
    background: var(--c-bg-3);
    padding: 2px 6px; border-radius: 3px;
    font-family: var(--c-mono);
  }
</style>
</head>
<body>
  <div id="left">
    <div id="toolbar">
      <input id="search" type="text" placeholder="Search nodes by name..." autocomplete="off" />
      <div class="layout-group" id="layouts">
        <button class="btn" data-layout="fcose">Force</button>
        <button class="btn" data-layout="concentric">Concentric</button>
        <button class="btn" data-layout="breadthfirst">Tree</button>
        <button class="btn" data-layout="grid">Grid</button>
      </div>
      <button class="btn" id="clearSel" title="Clear selection">Reset</button>
    </div>
    <div id="stats"></div>
    <div id="graph">
      <div id="minimap">
        <canvas></canvas>
        <div class="viewport"></div>
        <div class="label">Minimap</div>
      </div>
    </div>
  </div>
  <div id="panel"><div class="empty-hint">Click a node<br/>to inspect details</div></div>

<script nonce="${nonce}" src="${cytoscapeUri}"></script>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  const data = ${data};
  const counts = ${countsJson};

  const stats = document.getElementById('stats');
  if (counts.total === 0) {
    stats.innerHTML = '<span class="empty">! No classes analyzed — check tsconfig.json or src path</span>';
  } else {
    stats.innerHTML =
      '<span class="chip">Total <b>' + counts.total + '</b></span>' +
      '<span class="chip"><span class="dot" style="background:#60a5fa"></span>Modules <b>' + counts.modules + '</b></span>' +
      '<span class="chip"><span class="dot" style="background:#fb923c"></span>Controllers <b>' + counts.controllers + '</b></span>' +
      '<span class="chip"><span class="dot" style="background:#34d399"></span>Services <b>' + counts.injectables + '</b></span>';
  }

  let cy = null;
  let currentLayout = 'concentric';

  if (typeof cytoscape === 'undefined') {
    document.getElementById('graph').innerHTML = '<div style="padding:20px;color:#f87171">cytoscape failed to load</div>';
  } else {
    renderGraph();
    setupSearch();
    setupClear();
    setupLayoutButtons();
    setupMinimap();
  }

  const KIND_COLOR = { module: '#60a5fa', controller: '#fb923c', injectable: '#34d399' };

  function setupMinimap() {
    const mini = document.getElementById('minimap');
    const canvas = mini.querySelector('canvas');
    const viewport = mini.querySelector('.viewport');
    const ctx = canvas.getContext('2d');

    let bbox = null;
    let scale = 1, offX = 0, offY = 0;
    const PAD = 8;

    function resizeCanvas() {
      const dpr = window.devicePixelRatio || 1;
      const r = canvas.getBoundingClientRect();
      canvas.width = r.width * dpr;
      canvas.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function recompute() {
      bbox = cy.elements().boundingBox({ includeLabels: false });
      const r = canvas.getBoundingClientRect();
      const w = r.width - PAD * 2;
      const h = r.height - PAD * 2;
      const bw = Math.max(bbox.w, 1);
      const bh = Math.max(bbox.h, 1);
      scale = Math.min(w / bw, h / bh);
      offX = PAD + (w - bw * scale) / 2 - bbox.x1 * scale;
      offY = PAD + (h - bh * scale) / 2 - bbox.y1 * scale;
    }

    function draw() {
      const r = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, r.width, r.height);

      // edges
      ctx.strokeStyle = 'rgba(120,130,160,0.25)';
      ctx.lineWidth = 0.5;
      cy.edges().forEach(e => {
        const s = e.source().position();
        const t = e.target().position();
        ctx.beginPath();
        ctx.moveTo(s.x * scale + offX, s.y * scale + offY);
        ctx.lineTo(t.x * scale + offX, t.y * scale + offY);
        ctx.stroke();
      });

      // nodes
      cy.nodes().forEach(n => {
        const p = n.position();
        const x = p.x * scale + offX;
        const y = p.y * scale + offY;
        ctx.fillStyle = KIND_COLOR[n.data('kind')] || '#9ca3af';
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      drawViewport();
    }

    function drawViewport() {
      const ext = cy.extent();
      const left = ext.x1 * scale + offX;
      const top  = ext.y1 * scale + offY;
      const w    = (ext.x2 - ext.x1) * scale;
      const h    = (ext.y2 - ext.y1) * scale;
      viewport.style.left = left + 'px';
      viewport.style.top  = top  + 'px';
      viewport.style.width  = Math.max(w, 4) + 'px';
      viewport.style.height = Math.max(h, 4) + 'px';
    }

    function refresh() { resizeCanvas(); recompute(); draw(); }

    // sync to main graph
    cy.on('viewport render', drawViewport);
    cy.on('layoutstop add remove position', refresh);
    window.addEventListener('resize', refresh);

    // pan main by clicking/dragging on minimap
    function panTo(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const mx = clientX - r.left;
      const my = clientY - r.top;
      const gx = (mx - offX) / scale;
      const gy = (my - offY) / scale;
      const z = cy.zoom();
      const cw = cy.width();
      const ch = cy.height();
      cy.pan({ x: cw / 2 - gx * z, y: ch / 2 - gy * z });
    }

    let dragging = false;
    mini.addEventListener('mousedown', (e) => {
      dragging = true;
      mini.classList.add('dragging');
      panTo(e.clientX, e.clientY);
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      panTo(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => {
      dragging = false;
      mini.classList.remove('dragging');
    });

    // initial paint (after first layout)
    setTimeout(refresh, 50);
  }

  function buildElements() {
    const nodes = data.classes.map(c => ({
      data: { id: c.name, label: c.name, kind: c.kind, info: c }
    }));
    const edges = [];
    const nameSet = new Set(data.classes.map(c => c.name));
    for (const c of data.classes) {
      if (c.kind === 'module') {
        for (const imp of c.imports)     if (nameSet.has(imp))  edges.push({ data: { id: c.name+'->'+imp+':import',    source: c.name, target: imp,  type: 'import' } });
        for (const p of c.providers)     if (nameSet.has(p))    edges.push({ data: { id: c.name+'->'+p+':provides',    source: c.name, target: p,    type: 'provides' } });
        for (const ctrl of c.controllers)if (nameSet.has(ctrl)) edges.push({ data: { id: c.name+'->'+ctrl+':controls', source: c.name, target: ctrl, type: 'controls' } });
      }
      for (const inj of c.injects) if (nameSet.has(inj)) edges.push({ data: { id: c.name+'->'+inj+':inject', source: c.name, target: inj, type: 'inject' } });
    }
    return { nodes, edges };
  }

  function renderGraph() {
    const { nodes, edges } = buildElements();

    cy = cytoscape({
      container: document.getElementById('graph'),
      elements: [...nodes, ...edges],
      wheelSensitivity: 0.2,
      minZoom: 0.1,
      maxZoom: 3,
      style: [
        { selector: 'node', style: {
          'label': 'data(label)',
          'background-color': '#1d2230',
          'background-opacity': 1,
          'color': '#e5e7eb',
          'text-valign': 'center',
          'text-halign': 'center',
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
          'font-size': '11px',
          'font-weight': 600,
          'min-zoomed-font-size': 7,
          'width': 'label',
          'height': 28,
          'padding': '12px',
          'shape': 'round-rectangle',
          'border-width': 1,
          'border-color': '#2d3550',
          'transition-property': 'opacity, border-width, border-color, background-color',
          'transition-duration': '150ms'
        }},
        { selector: 'node[kind="module"]',     style: { 'border-color': '#60a5fa', 'border-width': 2 } },
        { selector: 'node[kind="controller"]', style: { 'border-color': '#fb923c', 'border-width': 2 } },
        { selector: 'node[kind="injectable"]', style: { 'border-color': '#34d399', 'border-width': 2 } },

        { selector: 'edge', style: {
          'width': 1,
          'line-color': '#3a4258',
          'target-arrow-color': '#3a4258',
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          'arrow-scale': 0.8,
          'opacity': 0.55,
          'transition-property': 'opacity, width, line-color',
          'transition-duration': '150ms'
        }},
        { selector: 'edge[type="inject"]',   style: { 'line-color': '#34d399', 'target-arrow-color': '#34d399', 'line-style': 'dashed' } },
        { selector: 'edge[type="import"]',   style: { 'line-color': '#60a5fa', 'target-arrow-color': '#60a5fa' } },
        { selector: 'edge[type="provides"]', style: { 'line-color': '#6b7280', 'target-arrow-color': '#6b7280' } },
        { selector: 'edge[type="controls"]', style: { 'line-color': '#fb923c', 'target-arrow-color': '#fb923c' } },

        { selector: '.faded', style: { 'opacity': 0.06, 'text-opacity': 0.06 } },
        { selector: 'node.highlight', style: {
          'border-width': 3,
          'background-color': '#262b3a',
          'opacity': 1,
          'z-index': 999
        }},
        { selector: 'edge.highlight', style: {
          'width': 2.5, 'opacity': 1, 'z-index': 999
        }},
        { selector: 'node.search-hit', style: {
          'border-color': '#facc15', 'border-width': 3
        }}
      ],
      layout: layoutOptions(currentLayout)
    });

    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      focusNode(node);
      renderPanel(node.data('info'));
    });
    cy.on('tap', (evt) => {
      if (evt.target === cy) clearFocus();
    });

    setActiveLayout(currentLayout);
  }

  function layoutOptions(name) {
    const n = cy ? cy.nodes().length : counts.total || 1;
    if (name === 'concentric') {
      const order = { module: 0, controller: 1, injectable: 2 };
      return {
        name: 'concentric',
        animate: false,
        concentric: (node) => 10 - (order[node.data('kind')] ?? 3),
        levelWidth: () => 1,
        minNodeSpacing: 24,
        spacingFactor: 1.6,
        avoidOverlap: true,
        padding: 40
      };
    }
    if (name === 'breadthfirst') {
      return {
        name: 'breadthfirst',
        animate: false,
        directed: true,
        spacingFactor: 1.4,
        padding: 40,
        avoidOverlap: true,
        maximal: false
      };
    }
    if (name === 'grid') {
      return { name: 'grid', animate: false, padding: 30, avoidOverlap: true, condense: false };
    }
    // 'fcose' fallback to cose
    return {
      name: 'cose',
      animate: false,
      randomize: true,
      nodeRepulsion: () => 800000,
      idealEdgeLength: () => 220,
      edgeElasticity: () => 80,
      nodeOverlap: 40,
      gravity: 0.25,
      numIter: 3500,
      componentSpacing: 200,
      padding: 50,
      fit: true
    };
  }

  function applyLayout(name) {
    currentLayout = name;
    setActiveLayout(name);
    cy.layout(layoutOptions(name)).run();
  }

  function setActiveLayout(name) {
    document.querySelectorAll('#layouts .btn').forEach(b => {
      b.classList.toggle('active', b.dataset.layout === name);
    });
  }

  function setupLayoutButtons() {
    document.querySelectorAll('#layouts .btn').forEach(b => {
      b.addEventListener('click', () => applyLayout(b.dataset.layout));
    });
  }

  function focusNode(node) {
    const neighborhood = node.closedNeighborhood();
    cy.elements().addClass('faded');
    neighborhood.removeClass('faded').addClass('highlight');
  }

  function clearFocus() {
    if (!cy) return;
    cy.elements().removeClass('faded highlight');
    document.getElementById('panel').innerHTML = '<div class="empty-hint">Click a node<br/>to inspect details</div>';
  }

  function setupSearch() {
    const input = document.getElementById('search');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      cy.nodes().removeClass('search-hit faded highlight');
      cy.edges().removeClass('faded highlight');
      if (!q) return;
      const hits = cy.nodes().filter(n => n.data('label').toLowerCase().includes(q));
      cy.elements().addClass('faded');
      if (hits.length === 0) return;
      hits.removeClass('faded').addClass('search-hit');
      hits.forEach(n => n.closedNeighborhood().removeClass('faded'));
      cy.fit(hits, 80);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        input.value = '';
        input.dispatchEvent(new Event('input'));
        cy.fit(null, 40);
      }
    });
  }

  function setupClear() {
    document.getElementById('clearSel').addEventListener('click', () => {
      document.getElementById('search').value = '';
      clearFocus();
      cy.nodes().removeClass('search-hit');
      cy.fit(null, 40);
    });
  }

  function renderPanel(c) {
    const panel = document.getElementById('panel');
    const shortPath = c.filePath.split('/').slice(-2).join('/');
    let html = '';

    html += '<div class="card">';
    html += '<div class="card-header ' + c.kind + '">' +
      '<span class="kind-tag ' + c.kind + '">' + c.kind + '</span>' +
      '<span class="card-title">' + escapeHtml(c.name) + '</span>' +
      '</div>';
    html += sectionStart('Source', null) +
      '<div class="item" data-open="' + c.filePath + ':' + c.line + '">' +
      '<span class="glyph">›</span><span>' + escapeHtml(shortPath) + '</span><span class="file-hint">L' + c.line + '</span></div>' +
      sectionEnd();
    html += '</div>';

    if (c.injects && c.injects.length) {
      html += '<div class="card">' + listSection('Injects', '+', c.injects) + '</div>';
    }
    if (c.kind === 'module') {
      const blocks = [];
      if (c.imports.length)     blocks.push(listSection('Imports', '↓', c.imports));
      if (c.providers.length)   blocks.push(listSection('Providers', '*', c.providers));
      if (c.controllers.length) blocks.push(listSection('Controllers', '@', c.controllers));
      if (c.exports.length)     blocks.push(listSection('Exports', '↑', c.exports));
      if (blocks.length) html += '<div class="card">' + blocks.join('') + '</div>';
    }
    if (c.methods && c.methods.length) {
      html += '<div class="card">' + sectionStart('Methods', c.methods.length);
      for (const m of c.methods) {
        const badge = m.httpMethod ? '<span class="badge ' + m.httpMethod + '">' + m.httpMethod + '</span>' : '<span class="glyph">ƒ</span>';
        const route = m.route ? ' <code class="route">/' + escapeHtml(m.route) + '</code>' : '';
        html += '<div class="item" data-open="' + m.filePath + ':' + m.line + '">' + badge + '<span>' + escapeHtml(m.name) + '</span>' + route + '</div>';
      }
      html += sectionEnd() + '</div>';
    }

    panel.innerHTML = html;
    panel.querySelectorAll('[data-open]').forEach(el => {
      el.addEventListener('click', () => {
        const v = el.getAttribute('data-open');
        const idx = v.lastIndexOf(':');
        vscode.postMessage({ type: 'open', filePath: v.slice(0, idx), line: parseInt(v.slice(idx + 1), 10) });
      });
    });
  }

  function sectionStart(title, count) {
    return '<div class="section"><div class="section-title"><span>' + title + '</span>' +
      (count != null ? '<span class="count">' + count + '</span>' : '') +
      '</div><div class="section-body">';
  }
  function sectionEnd() { return '</div></div>'; }
  function listSection(title, glyph, items) {
    let h = sectionStart(title, items.length);
    for (const x of items) h += '<div class="item"><span class="glyph">' + glyph + '</span><span>' + escapeHtml(x) + '</span></div>';
    return h + sectionEnd();
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
</script>
</body>
</html>`;
}
