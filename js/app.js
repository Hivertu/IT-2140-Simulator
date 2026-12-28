/* ============================================================================
 * IT2140 Breadboard Simulator — Main Application Controller
 * ============================================================================ */

let nextUid = 1;
function uid(prefix = 'id') {
  return `${prefix}_${nextUid++}`;
}

class BreadboardApp {
  constructor() {
    this.solver = new CircuitSolver();
    this.renderer = new BreadboardRenderer(document.getElementById('breadboard-svg'));

    this.circuit = {
      boardCount: 1,
      linkBoardRails: true,
      components: [],
      wires: [],
      powerOn: true,
      bottomRailMode: 'digital', // 'digital' (+5/GND) | 'opamp' (+15/-15)
      clockState: 0,
      clockTarget: null,         // { row, col }
      probes: {
        dmm_pos: null,
        dmm_neg: null,           // null means GND (0V)
        ch1: null,
        ch2: null,
        ch3: null,
        ch4: null,
        ch5: null
      }
    };

    // UI state
    this.mode = 'select'; // 'select' | 'wire' | 'place' | 'probe'
    this.placeType = null;
    this.placeRotation = 0;
    this.wireColor = '#ef4444';
    this.wireStart = null;
    this.activeProbe = null;
    this.selectedId = null;
    this.hoverHole = null;
    this.dragItem = null;        // { kind: 'comp'|'wire_end', id, end?, grabColOffset? }
    this.rightTab = 'inspector'; // 'inspector' | 'wiring'
    this.checkedNets = new Set();

    // Undo / Redo stacks
    this.undoStack = [];
    this.redoStack = [];

    // Clock & Scope timers
    this.clockRunning = false;
    this.clockFreq = 1;
    this.clockTimer = null;
    this.scopePaused = false;
    this.scopeHistory = { ch1: [], ch2: [], ch3: [], ch4: [], ch5: [] };
    this.scopeMaxPts = 140;

    this.initLibraryUI();
    this.bindEvents();
    this.loadPreset('lab10_2'); // Start with Lab 10.2 Full Adder so user sees live interactive board immediately!
    this.startScopeLoop();
  }

  // ==================== COMPONENT LIBRARY ====================
  initLibraryUI() {
    const container = document.getElementById('comp-library');
    const searchInput = document.getElementById('comp-search');

    const renderList = (filter = '') => {
      container.innerHTML = '';
      const q = filter.trim().toLowerCase();
      const byCat = new Map();
      for (const def of Object.values(CATALOG)) {
        const hay = `${def.name} ${def.desc} ${def.category} ${def.summary || ''}`.toLowerCase();
        if (q && !hay.includes(q)) continue;
        if (!byCat.has(def.category)) byCat.set(def.category, []);
        byCat.get(def.category).push(def);
      }

      for (const [cat, items] of byCat.entries()) {
        const sec = document.createElement('div');
        sec.className = 'comp-category';
        const title = document.createElement('div');
        title.className = 'comp-cat-title';
        title.textContent = cat;
        sec.appendChild(title);

        for (const def of items) {
          const item = document.createElement('div');
          item.className = 'comp-item' + (this.mode === 'place' && this.placeType === def.id ? ' active' : '');
          item.dataset.compType = def.id;
          item.innerHTML = `
            <div class="comp-item-main">
              <span class="comp-item-name">${def.name}</span>
              <span class="comp-item-desc">${def.desc}</span>
            </div>
            <span class="comp-badge">${def.badge}</span>
          `;
          item.addEventListener('click', () => {
            this.setMode('place', def.id);
          });
          sec.appendChild(item);
        }
        container.appendChild(sec);
      }
    };

    this.refreshLibrarySelection = () => {
      container.querySelectorAll('.comp-item').forEach(el => {
        el.classList.toggle('active', this.mode === 'place' && this.placeType === el.dataset.compType);
      });
    };

    renderList();
    searchInput.addEventListener('input', (e) => renderList(e.target.value));
  }

  // ==================== MODES & HISTORY ====================
  setMode(mode, param = null) {
    this.mode = mode;
    this.wireStart = null;
    if (mode === 'place') {
      this.placeType = param;
      this.activeProbe = null;
    } else if (mode === 'probe') {
      this.activeProbe = param;
      this.placeType = null;
    } else {
      this.placeType = null;
      this.activeProbe = null;
    }

    document.getElementById('btn-mode-select').classList.toggle('active', mode === 'select');
    document.getElementById('btn-mode-move').classList.toggle('active', mode === 'move');
    document.getElementById('btn-mode-pan').classList.toggle('active', mode === 'pan');
    document.getElementById('btn-mode-wire').classList.toggle('active', mode === 'wire');
    const vp = document.getElementById('board-viewport');
    vp.classList.toggle('pan-mode', mode === 'pan');
    vp.classList.toggle('move-mode', mode === 'move');
    document.querySelectorAll('.probe-btn').forEach(b => {
      b.classList.toggle('picking', mode === 'probe' && b.dataset.probe === this.activeProbe);
    });
    if (this.refreshLibrarySelection) this.refreshLibrarySelection();

    const pill = document.getElementById('status-mode');
    if (mode === 'select') pill.textContent = 'Chế độ: Chọn / Bấm (Kéo vùng trống hoặc chuột phải để di chuyển)';
    else if (mode === 'move') pill.textContent = 'Chế độ: Di chuyển (Kéo IC, linh kiện hoặc chấm tròn ở 2 đầu dây nối)';
    else if (mode === 'pan') pill.textContent = 'Chế độ: Kéo bo mạch (Giữ chuột trái để kéo trái/phải/lên/xuống)';
    else if (mode === 'wire') pill.textContent = 'Chế độ: Đi dây nối (Click 2 lỗ cắm)';
    else if (mode === 'place') pill.textContent = `Chế độ: Cắm ${CATALOG[this.placeType]?.name || ''} (Nhấn R để xoay)`;
    else if (mode === 'probe') pill.textContent = `Chế độ: Click lỗ cắm để gắn đầu đo (${this.activeProbe.toUpperCase()})`;

    this.renderer.renderCircuit(this.circuit, this.solver.lastResult, this.selectedId, this.mode === 'move');
    this.renderer.renderGhost(this.mode, this.placeType, this.placeRotation, this.hoverHole, this.wireStart, this.wireColor);
  }

  pushHistory() {
    const snap = JSON.stringify({
      boardCount: this.circuit.boardCount || 1,
      linkBoardRails: this.circuit.linkBoardRails !== false,
      components: this.circuit.components,
      wires: this.circuit.wires,
      bottomRailMode: this.circuit.bottomRailMode,
      clockTarget: this.circuit.clockTarget,
      probes: this.circuit.probes
    });
    this.undoStack.push(snap);
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
  }

  undo() {
    if (this.undoStack.length === 0) return;
    const curr = JSON.stringify({
      boardCount: this.circuit.boardCount || 1,
      linkBoardRails: this.circuit.linkBoardRails !== false,
      components: this.circuit.components,
      wires: this.circuit.wires,
      bottomRailMode: this.circuit.bottomRailMode,
      clockTarget: this.circuit.clockTarget,
      probes: this.circuit.probes
    });
    this.redoStack.push(curr);
    const prev = JSON.parse(this.undoStack.pop());
    Object.assign(this.circuit, prev);
    this.selectedId = null;
    this.syncControlsFromCircuit();
    this.simulateAndRender();
  }

  redo() {
    if (this.redoStack.length === 0) return;
    const curr = JSON.stringify({
      boardCount: this.circuit.boardCount || 1,
      linkBoardRails: this.circuit.linkBoardRails !== false,
      components: this.circuit.components,
      wires: this.circuit.wires,
      bottomRailMode: this.circuit.bottomRailMode,
      clockTarget: this.circuit.clockTarget,
      probes: this.circuit.probes
    });
    this.undoStack.push(curr);
    const next = JSON.parse(this.redoStack.pop());
    Object.assign(this.circuit, next);
    this.selectedId = null;
    this.syncControlsFromCircuit();
    this.simulateAndRender();
  }

  // ==================== EVENTS ====================
  bindEvents() {
    // Theme toggle (Cozy Day <-> Cabin Night, persisted in localStorage)
    const themeBtn = document.getElementById('btn-theme-toggle');
    const applyTheme = (theme) => {
      if (theme === 'night') {
        document.documentElement.setAttribute('data-theme', 'night');
        themeBtn.textContent = '☀️ Day';
      } else {
        document.documentElement.removeAttribute('data-theme');
        themeBtn.textContent = '🌙 Night';
      }
      try { localStorage.setItem('it2140_theme', theme); } catch (_) {}
    };
    const savedTheme = (() => { try { return localStorage.getItem('it2140_theme'); } catch (_) { return null; } })();
    applyTheme(savedTheme === 'night' ? 'night' : 'day');
    themeBtn.addEventListener('click', () => {
      const isNight = document.documentElement.getAttribute('data-theme') === 'night';
      applyTheme(isNight ? 'day' : 'night');
    });

    // Mobile / Narrow-screen sidebar drawers
    const leftAside = document.querySelector('.sidebar-left');
    const rightAside = document.querySelector('.sidebar-right');
    const backdrop = document.getElementById('drawer-backdrop');
    const closeDrawers = () => {
      leftAside.classList.remove('drawer-open');
      rightAside.classList.remove('drawer-open');
      backdrop.classList.add('hidden');
    };
    const btnDrawerL = document.getElementById('btn-drawer-left');
    const btnDrawerR = document.getElementById('btn-drawer-right');
    if (btnDrawerL) {
      btnDrawerL.addEventListener('click', () => {
        const opening = !leftAside.classList.contains('drawer-open');
        closeDrawers();
        if (opening) {
          leftAside.classList.add('drawer-open');
          backdrop.classList.remove('hidden');
        }
      });
    }
    if (btnDrawerR) {
      btnDrawerR.addEventListener('click', () => {
        const opening = !rightAside.classList.contains('drawer-open');
        closeDrawers();
        if (opening) {
          rightAside.classList.add('drawer-open');
          backdrop.classList.remove('hidden');
        }
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawers);
    }
    // Auto-close left drawer after picking a component on narrow screens
    document.getElementById('comp-library').addEventListener('click', (e) => {
      if (e.target.closest('.comp-item') && window.innerWidth <= 980) {
        closeDrawers();
      }
    });

    // Toolbar buttons
    document.getElementById('btn-mode-select').addEventListener('click', () => this.setMode('select'));
    document.getElementById('btn-mode-move').addEventListener('click', () => this.setMode('move'));
    document.getElementById('btn-mode-pan').addEventListener('click', () => this.setMode('pan'));
    document.getElementById('btn-mode-wire').addEventListener('click', () => this.setMode('wire'));

    document.querySelectorAll('#wire-color-picker .color-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        this.wireColor = dot.dataset.color;
        document.querySelectorAll('#wire-color-picker .color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        if (this.mode !== 'wire') this.setMode('wire');
      });
    });

    document.getElementById('preset-select').addEventListener('change', (e) => {
      this.loadPreset(e.target.value);
    });

    document.getElementById('btn-undo').addEventListener('click', () => this.undo());
    document.getElementById('btn-redo').addEventListener('click', () => this.redo());
    document.getElementById('btn-clear').addEventListener('click', () => {
      if (confirm('Xóa toàn bộ linh kiện và dây nối trên bo mạch?')) {
        this.pushHistory();
        this.circuit.components = [];
        this.circuit.wires = [];
        this.circuit.clockTarget = null;
        this.circuit.probes = { dmm_pos: null, dmm_neg: null, ch1: null, ch2: null, ch3: null, ch4: null, ch5: null };
        this.selectedId = null;
        this.solver.resetStates();
        document.getElementById('preset-select').value = 'blank';
        this.syncControlsFromCircuit();
        this.simulateAndRender();
      }
    });

    // Save / Load JSON
    document.getElementById('btn-save').addEventListener('click', () => {
      const data = JSON.stringify(this.circuit, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'breadboard-circuit.json';
      a.click();
    });

    const fileInput = document.getElementById('file-load-input');
    document.getElementById('btn-load').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const loaded = JSON.parse(reader.result);
          this.pushHistory();
          this.circuit = Object.assign(this.circuit, loaded);
          this.solver.resetStates();
          this.selectedId = null;
          this.syncControlsFromCircuit();
          this.simulateAndRender();
        } catch (err) {
          alert('File JSON không hợp lệ!');
        }
      };
      reader.readAsText(file);
      fileInput.value = '';
    });

    // Add / Remove stacked breadboards (1..3)
    document.getElementById('btn-board-add').addEventListener('click', () => {
      const cur = this.circuit.boardCount || 1;
      if (cur >= 3) return;
      this.pushHistory();
      this.circuit.boardCount = cur + 1;
      this.syncControlsFromCircuit();
      this.simulateAndRender();
    });
    document.getElementById('btn-board-remove').addEventListener('click', () => {
      const cur = this.circuit.boardCount || 1;
      if (cur <= 1) return;
      const hasOnLast = this.circuit.components.some(c => parseRow(c.row).board === cur) ||
        this.circuit.wires.some(w => parseRow(w.from.row).board === cur || parseRow(w.to.row).board === cur);
      if (hasOnLast && !confirm(`Bo ${cur} đang có linh kiện/dây nối. Xóa Bo ${cur} và toàn bộ linh kiện trên đó?`)) {
        return;
      }
      this.pushHistory();
      this.circuit.components = this.circuit.components.filter(c => parseRow(c.row).board < cur);
      this.circuit.wires = this.circuit.wires.filter(w => parseRow(w.from.row).board < cur && parseRow(w.to.row).board < cur);
      if (this.circuit.clockTarget && parseRow(this.circuit.clockTarget.row).board === cur) this.circuit.clockTarget = null;
      for (const k of Object.keys(this.circuit.probes)) {
        if (this.circuit.probes[k] && parseRow(this.circuit.probes[k].row).board === cur) this.circuit.probes[k] = null;
      }
      this.circuit.boardCount = cur - 1;
      this.selectedId = null;
      this.syncControlsFromCircuit();
      this.simulateAndRender();
    });

    document.getElementById('chk-link-rails').addEventListener('change', (e) => {
      this.pushHistory();
      this.circuit.linkBoardRails = e.target.checked;
      this.syncControlsFromCircuit();
      this.simulateAndRender();
    });

    // Zoom controls (zoom toward cursor on wheel, or center on button click)
    const clientToSvg = (clientX, clientY) => {
      const pt = this.renderer.svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      return pt.matrixTransform(this.renderer.svg.getScreenCTM().inverse());
    };

    const updateZoom = (z, anchorClientX = null, anchorClientY = null) => {
      const nextZoom = Math.max(0.65, Math.min(3.5, z));
      if (anchorClientX !== null && anchorClientY !== null) {
        const before = clientToSvg(anchorClientX, anchorClientY);
        this.renderer.zoom = nextZoom;
        this.renderer.applyViewTransform();
        const after = clientToSvg(anchorClientX, anchorClientY);
        this.renderer.panX += (after.x - before.x);
        this.renderer.panY += (after.y - before.y);
        this.renderer.applyViewTransform();
      } else {
        this.renderer.zoom = nextZoom;
        this.renderer.applyViewTransform();
      }
      document.getElementById('zoom-label').textContent = Math.round(this.renderer.zoom * 100) + '%';
    };
    document.getElementById('btn-zoom-in').addEventListener('click', () => updateZoom(this.renderer.zoom * 1.2));
    document.getElementById('btn-zoom-out').addEventListener('click', () => updateZoom(this.renderer.zoom / 1.2));
    document.getElementById('btn-zoom-reset').addEventListener('click', () => {
      this.renderer.panX = 0;
      this.renderer.panY = 0;
      updateZoom(1.0);
    });

    const viewport = document.getElementById('board-viewport');
    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      // Shift + wheel or horizontal trackpad swipe pans left/right
      if (e.shiftKey || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 0)) {
        const ctm = this.renderer.svg.getScreenCTM();
        const scale = ctm ? 1 / ctm.a : 1 / this.renderer.zoom;
        const delta = Math.abs(e.deltaX) > 0 ? e.deltaX : e.deltaY;
        this.renderer.panX -= delta * scale;
        this.renderer.applyViewTransform();
      } else {
        updateZoom(this.renderer.zoom * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX, e.clientY);
      }
    }, { passive: false });

    // Prevent browser context menu on viewport so right-drag pans smoothly
    viewport.addEventListener('contextmenu', (e) => e.preventDefault());

    // Pan with: Pan mode (left-drag), Select mode (left-drag on empty space), Right-drag, Middle-drag, or Space/Shift+drag
    this.spaceDown = false;
    let panning = false, panStartX = 0, panStartY = 0, startPanX = 0, startPanY = 0;
    this.isPanningNow = false;

    viewport.addEventListener('mousedown', (e) => {
      const hitCompOrWire = Boolean(e.target.closest('.bb-comp') || e.target.closest('.bb-wire'));
      const wantsPan =
        e.button === 1 ||
        e.button === 2 ||
        (e.button === 0 && (this.mode === 'pan' || this.spaceDown || e.shiftKey)) ||
        (e.button === 0 && this.mode === 'select' && !hitCompOrWire);

      if (wantsPan) {
        panning = true;
        this.isPanningNow = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        startPanX = this.renderer.panX;
        startPanY = this.renderer.panY;
        viewport.classList.add('panning');
        if (e.button === 1 || e.button === 2 || this.mode === 'pan' || this.spaceDown || e.shiftKey) {
          e.preventDefault();
        }
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (!panning) return;
      const ctm = this.renderer.svg.getScreenCTM();
      const scale = ctm ? 1 / ctm.a : 1 / this.renderer.zoom;
      this.renderer.panX = startPanX + (e.clientX - panStartX) * scale;
      this.renderer.panY = startPanY + (e.clientY - panStartY) * scale;
      this.renderer.applyViewTransform();
    });
    window.addEventListener('mouseup', () => {
      if (panning) {
        panning = false;
        this.isPanningNow = false;
        viewport.classList.remove('panning');
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
        this.spaceDown = true;
        viewport.classList.add('pan-mode');
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.spaceDown = false;
        if (this.mode !== 'pan') viewport.classList.remove('pan-mode');
      }
    });

    // Power supply controls
    const btnPower = document.getElementById('btn-power-toggle');
    btnPower.addEventListener('click', () => {
      this.circuit.powerOn = !this.circuit.powerOn;
      btnPower.textContent = this.circuit.powerOn ? 'BẬT' : 'TẮT';
      btnPower.classList.toggle('on', this.circuit.powerOn);
      if (!this.circuit.powerOn) this.solver.resetStates();
      this.simulateAndRender();
    });

    document.getElementById('bottom-rail-mode').addEventListener('change', (e) => {
      this.circuit.bottomRailMode = e.target.value;
      this.syncControlsFromCircuit();
      this.simulateAndRender();
    });

    // Clock controls
    document.getElementById('btn-clk-toggle').addEventListener('click', () => {
      this.toggleClockRunning();
    });
    document.getElementById('clk-freq').addEventListener('change', (e) => {
      this.clockFreq = parseFloat(e.target.value);
      if (this.clockRunning) {
        this.stopClockTimer();
        this.startClockTimer();
      }
    });
    document.getElementById('btn-clk-step').addEventListener('click', () => {
      // Single pulse: rising edge then falling edge after 140ms
      this.circuit.clockState = 1;
      this.simulateAndRender();
      setTimeout(() => {
        this.circuit.clockState = 0;
        this.simulateAndRender();
      }, 150);
    });

    // Probe picker buttons
    document.querySelectorAll('.probe-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const probe = btn.dataset.probe;
        if (this.mode === 'probe' && this.activeProbe === probe) {
          this.setMode('select');
        } else {
          this.setMode('probe', probe);
        }
      });
    });

    document.getElementById('btn-scope-pause').addEventListener('click', (e) => {
      this.scopePaused = !this.scopePaused;
      e.target.textContent = this.scopePaused ? '▶' : '⏸';
    });

    // Right sidebar tabs (Inspector vs Wiring Guide)
    const switchRightTab = (tab) => {
      this.rightTab = tab;
      document.getElementById('tab-inspector').classList.toggle('active', tab === 'inspector');
      document.getElementById('tab-wiring').classList.toggle('active', tab === 'wiring');
      document.getElementById('inspector-content').classList.toggle('hidden', tab !== 'inspector');
      document.getElementById('wiring-content').classList.toggle('hidden', tab !== 'wiring');
      if (tab === 'wiring') {
        this.renderWiringGuide();
      } else {
        this.renderer.renderNetHighlight([]);
      }
    };
    document.getElementById('tab-inspector').addEventListener('click', () => switchRightTab('inspector'));
    document.getElementById('tab-wiring').addEventListener('click', () => switchRightTab('wiring'));

    // SVG interactive events
    const svg = this.renderer.svg;
    svg.addEventListener('mousemove', (e) => this.onSvgMouseMove(e));
    svg.addEventListener('mouseleave', () => {
      this.hoverHole = null;
      this.renderer.renderHighlight(null);
      this.renderer.renderGhost(this.mode, this.placeType, this.placeRotation, null, this.wireStart, this.wireColor);
      document.getElementById('pin-tooltip').classList.add('hidden');
    });
    svg.addEventListener('mousedown', (e) => this.onSvgMouseDown(e));
    window.addEventListener('mouseup', () => this.onReleaseButtons());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'Escape') {
        this.setMode('select');
      } else if (e.key === 'w' || e.key === 'W') {
        this.setMode('wire');
      } else if (e.key === 'm' || e.key === 'M') {
        this.setMode('move');
      } else if (e.key === 'h' || e.key === 'H') {
        this.setMode('pan');
      } else if (e.key === 'v' || e.key === 'V') {
        this.setMode('select');
      } else if (e.key === 'r' || e.key === 'R') {
        if (this.mode === 'place') {
          this.placeRotation = this.placeRotation === 0 ? 90 : 0;
          this.renderer.renderGhost(this.mode, this.placeType, this.placeRotation, this.hoverHole, this.wireStart, this.wireColor);
        } else if (this.selectedId) {
          const comp = this.circuit.components.find(c => c.id === this.selectedId);
          if (comp && CATALOG[comp.type]?.rotatable) {
            this.pushHistory();
            comp.rotation = comp.rotation === 0 ? 90 : 0;
            this.simulateAndRender();
          }
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (this.selectedId) {
          this.deleteSelected();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        this.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        this.redo();
      }
    });
  }

  // ==================== SVG INTERACTION ====================
  findHoleFromEvent(e) {
    const holeEl = e.target.closest('.bb-hole');
    if (holeEl) {
      return { row: holeEl.dataset.row, col: Number(holeEl.dataset.col) };
    }
    // Fallback: compute nearest hole from SVG coordinates across all stacked boards
    const pt = this.renderer.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const local = pt.matrixTransform(this.renderer.rootGroup.getScreenCTM().inverse());
    const col = Math.round((local.x - PAD_LEFT) / PITCH) + 1;
    if (col < 1 || col > BOARD_COLS) return null;
    const boardStride = BOARD_H + BOARD_GAP;
    const board = Math.floor(local.y / boardStride) + 1;
    if (board < 1 || board > this.renderer.boardCount) return null;
    const localY = local.y - (board - 1) * boardStride;
    const rowIdx = Math.round((localY - PAD_TOP) / PITCH);
    let bestRow = null, bestDiff = 1;
    for (const r of BOARD_ROWS) {
      const diff = Math.abs(ROW_Y_INDEX[r] - rowIdx);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestRow = r;
      }
    }
    return bestRow ? { row: makeRow(board, bestRow), col } : null;
  }

  onSvgMouseMove(e) {
    const hole = this.findHoleFromEvent(e);
    this.hoverHole = hole;
    this.renderer.renderHighlight(hole);

    // Active drag in Move mode
    if (this.dragItem && hole) {
      if (this.dragItem.kind === 'wire_end') {
        const w = this.circuit.wires.find(x => x.id === this.dragItem.id);
        if (w) {
          const cur = w[this.dragItem.end];
          if (cur.row !== hole.row || cur.col !== hole.col) {
            w[this.dragItem.end] = { row: hole.row, col: hole.col };
            this.simulateAndRender();
          }
        }
      } else if (this.dragItem.kind === 'comp') {
        const comp = this.circuit.components.find(x => x.id === this.dragItem.id);
        if (comp) {
          const def = CATALOG[comp.type];
          const { board, base } = parseRow(hole.row);
          let newRow = hole.row;
          let newCol = hole.col - (this.dragItem.grabColOffset || 0);
          if (def.kind === 'dip' || def.kind === 'seg7' || def.kind === 'dip4') {
            const half = def.kind === 'dip' ? def.pinCount / 2 : (def.kind === 'seg7' ? 5 : 4);
            newCol = Math.max(1, Math.min(BOARD_COLS - half + 1, newCol));
            newRow = makeRow(board, 'e');
          } else {
            newCol = Math.max(1, Math.min(BOARD_COLS, newCol));
            if (isRailBase(base)) newRow = makeRow(board, 'c');
          }
          if (comp.row !== newRow || comp.col !== newCol) {
            comp.row = newRow;
            comp.col = newCol;
            this.simulateAndRender();
          }
        }
      }
      return;
    }

    this.renderer.renderGhost(this.mode, this.placeType, this.placeRotation, hole, this.wireStart, this.wireColor);

    const tooltip = document.getElementById('pin-tooltip');
    const statusHover = document.getElementById('status-hover');

    if (!hole) {
      tooltip.classList.add('hidden');
      return;
    }

    const strip = holeToBaseStrip(hole.row, hole.col);
    const v = this.solver.lastResult.netVoltages.get(strip);
    const vStr = (v === null || v === undefined) ? 'FLOAT (hở)' : `${v.toFixed(2)} V`;
    const logicStr = (v === null || v === undefined) ? '' : (v >= 2.0 ? ' [HIGH 1]' : (v <= 0.8 ? ' [LOW 0]' : ' [ANALOG]'));

    // Check if any component pin is in this strip
    const pinInfo = [];
    for (const c of this.circuit.components) {
      const pins = getComponentPins(c);
      for (const p of pins) {
        if (p.row === hole.row && p.col === hole.col) {
          pinInfo.push(`<b>${c.label || CATALOG[c.type].name}</b> — Chân ${p.num}: <b>${p.name}</b>`);
        }
      }
    }

    const coordLabel = `${hole.row}${hole.col}`;
    statusHover.textContent = `Lỗ ${coordLabel} | Điện áp: ${vStr}${logicStr}` + (pinInfo.length ? ` | ${pinInfo[0].replace(/<[^>]+>/g, '')}` : '');

    if (pinInfo.length > 0 || v !== null) {
      tooltip.innerHTML = `<div><b>Lỗ ${coordLabel}</b> &nbsp; ${vStr}${logicStr}</div>` +
        (pinInfo.length ? `<div style="margin-top:3px;color:#7dd3fc">${pinInfo.join('<br>')}</div>` : '');
      tooltip.style.left = (e.clientX + 14) + 'px';
      tooltip.style.top = (e.clientY + 14) + 'px';
      tooltip.classList.remove('hidden');
    } else {
      tooltip.classList.add('hidden');
    }
  }

  onSvgMouseDown(e) {
    if (e.button !== 0 || e.shiftKey || this.mode === 'pan' || this.spaceDown) return;
    const hole = this.findHoleFromEvent(e);

    // 1. Probe placement mode
    if (this.mode === 'probe' && hole) {
      this.pushHistory();
      if (this.activeProbe === 'clk') {
        this.circuit.clockTarget = { ...hole };
      } else {
        this.circuit.probes[this.activeProbe] = { ...hole };
      }
      this.syncControlsFromCircuit();
      this.setMode('select');
      this.simulateAndRender();
      return;
    }

    // 2. Wire drawing mode
    if (this.mode === 'wire' && hole) {
      if (!this.wireStart) {
        this.wireStart = { ...hole };
      } else {
        if (this.wireStart.row !== hole.row || this.wireStart.col !== hole.col) {
          this.pushHistory();
          this.circuit.wires.push({
            id: uid('w'),
            from: { ...this.wireStart },
            to: { ...hole },
            color: this.wireColor
          });
          this.wireStart = null;
          this.simulateAndRender();
        } else {
          this.wireStart = null;
        }
      }
      this.renderer.renderGhost(this.mode, this.placeType, this.placeRotation, hole, this.wireStart, this.wireColor);
      return;
    }

    // 3. Component placement mode
    if (this.mode === 'place' && this.placeType && hole) {
      const def = CATALOG[this.placeType];
      if (!def) return;
      this.pushHistory();
      let row = hole.row;
      let col = hole.col;
      const { board: hBoard, base: hBase } = parseRow(hole.row);
      if (def.kind === 'dip' || def.kind === 'seg7' || def.kind === 'dip4') {
        const half = def.kind === 'dip' ? def.pinCount / 2 : (def.kind === 'seg7' ? 5 : 4);
        col = Math.max(1, Math.min(BOARD_COLS - half + 1, col));
        row = makeRow(hBoard, 'e');
      } else if (isRailBase(hBase)) {
        row = makeRow(hBoard, 'c');
      }

      const newComp = {
        id: uid('c'),
        type: this.placeType,
        row,
        col,
        rotation: this.placeRotation
      };
      if (def.kind === 'resistor') {
        newComp.resistance = def.defaultResistance;
        newComp.span = 3;
      } else if (def.kind === 'switch_spdt' || def.kind === 'logic_in') {
        newComp.state = 0;
      } else if (def.kind === 'button') {
        newComp.pressed = false;
      } else if (def.kind === 'dip4') {
        newComp.bits = [0, 0, 0, 0];
      }
      this.circuit.components.push(newComp);
      this.selectedId = newComp.id;
      this.simulateAndRender();
      return;
    }

    // 4. Move mode (drag wire endpoints or any component)
    if (this.mode === 'move') {
      // 4a. Check wire endpoint handle first
      const wireEndEl = e.target.closest('.bb-wire-end');
      if (wireEndEl) {
        const wid = wireEndEl.dataset.wireId;
        const end = wireEndEl.dataset.end;
        this.pushHistory();
        this.selectedId = wid;
        this.dragItem = { kind: 'wire_end', id: wid, end };
        this.simulateAndRender();
        return;
      }

      // 4b. Check clicking near a wire body -> grab its closer endpoint
      const wireEl = e.target.closest('.bb-wire');
      if (wireEl && hole) {
        const wid = wireEl.dataset.wireId;
        const w = this.circuit.wires.find(x => x.id === wid);
        if (w) {
          const pFrom = holeXY(w.from.row, w.from.col);
          const pTo = holeXY(w.to.row, w.to.col);
          const pClick = holeXY(hole.row, hole.col);
          const dFrom = Math.hypot(pClick.x - pFrom.x, pClick.y - pFrom.y);
          const dTo = Math.hypot(pClick.x - pTo.x, pClick.y - pTo.y);
          this.pushHistory();
          this.selectedId = wid;
          this.dragItem = { kind: 'wire_end', id: wid, end: dFrom <= dTo ? 'from' : 'to' };
          this.simulateAndRender();
          return;
        }
      }

      // 4c. Check component
      const compEl = e.target.closest('.bb-comp');
      if (compEl) {
        const cid = compEl.dataset.compId;
        const comp = this.circuit.components.find(c => c.id === cid);
        if (comp) {
          this.pushHistory();
          this.selectedId = cid;
          const grabColOffset = hole ? (hole.col - comp.col) : 0;
          this.dragItem = { kind: 'comp', id: cid, grabColOffset };
          this.simulateAndRender();
          return;
        }
      }

      this.selectedId = null;
      this.simulateAndRender();
      return;
    }

    // 5. Select / Interact mode
    if (this.mode === 'select') {
      const compEl = e.target.closest('.bb-comp');
      if (compEl) {
        const cid = compEl.dataset.compId;
        const comp = this.circuit.components.find(c => c.id === cid);
        this.selectedId = cid;

        if (comp) {
          const def = CATALOG[comp.type];
          if (def.kind === 'switch_spdt' || def.kind === 'logic_in') {
            comp.state = comp.state ? 0 : 1;
          } else if (def.kind === 'button') {
            comp.pressed = true;
          } else if (def.kind === 'dip4') {
            const bitEl = e.target.closest('[data-dip-bit]');
            if (bitEl) {
              const bit = Number(bitEl.dataset.dipBit);
              if (!comp.bits) comp.bits = [0, 0, 0, 0];
              comp.bits[bit] = comp.bits[bit] ? 0 : 1;
            }
          }
        }
        this.simulateAndRender();
        return;
      }

      const wireEl = e.target.closest('.bb-wire');
      if (wireEl) {
        this.selectedId = wireEl.dataset.wireId;
        this.simulateAndRender();
        return;
      }

      this.selectedId = null;
      this.simulateAndRender();
    }
  }

  onReleaseButtons() {
    if (this.dragItem) {
      this.dragItem = null;
    }
    let anyPressed = false;
    for (const c of this.circuit.components) {
      if (c.pressed) {
        c.pressed = false;
        anyPressed = true;
      }
    }
    if (anyPressed) this.simulateAndRender();
  }

  deleteSelected() {
    if (!this.selectedId) return;
    this.pushHistory();
    this.circuit.components = this.circuit.components.filter(c => c.id !== this.selectedId);
    this.circuit.wires = this.circuit.wires.filter(w => w.id !== this.selectedId);
    this.selectedId = null;
    this.simulateAndRender();
  }

  // ==================== CLOCK & OSCILLOSCOPE ====================
  toggleClockRunning() {
    this.clockRunning = !this.clockRunning;
    const btn = document.getElementById('btn-clk-toggle');
    btn.textContent = this.clockRunning ? 'DỪNG' : 'CHẠY';
    btn.classList.toggle('running', this.clockRunning);
    if (this.clockRunning) this.startClockTimer();
    else this.stopClockTimer();
  }

  startClockTimer() {
    this.stopClockTimer();
    const halfPeriodMs = Math.max(40, Math.round(500 / this.clockFreq));
    this.clockTimer = setInterval(() => {
      this.circuit.clockState = this.circuit.clockState ? 0 : 1;
      this.simulateAndRender();
    }, halfPeriodMs);
  }

  stopClockTimer() {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
  }

  startScopeLoop() {
    const canvas = document.getElementById('scope-canvas');
    const ctx = canvas.getContext('2d');
    const channels = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5'];
    const colors = { ch1: '#facc15', ch2: '#38bdf8', ch3: '#4ade80', ch4: '#f472b6', ch5: '#fb923c' };

    setInterval(() => {
      if (!this.scopePaused) {
        channels.forEach(ch => {
          const h = this.circuit.probes[ch];
          let val = null;
          if (h) {
            const v = this.solver.lastResult.netVoltages.get(holeToBaseStrip(h.row, h.col));
            val = (v === null || v === undefined) ? null : v;
          }
          const arr = this.scopeHistory[ch];
          arr.push(val);
          if (arr.length > this.scopeMaxPts) arr.shift();
        });
      }

      // Draw CRT oscilloscope screen (Cozy 8-bit Woodcraft CRT palette)
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#1B110E';
      ctx.fillRect(0, 0, w, h);

      // Grid
      ctx.strokeStyle = '#4A2E24';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 38) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      const bandH = h / 5;
      for (let i = 1; i < 5; i++) {
        const y = i * bandH;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }

      channels.forEach((ch, idx) => {
        const arr = this.scopeHistory[ch];
        if (!this.circuit.probes[ch] || arr.length < 2) return;
        const yBase = idx * bandH + bandH - 3;
        const ySpan = bandH - 5.5;
        ctx.strokeStyle = colors[ch];
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < arr.length; i++) {
          const v = arr[i];
          if (v === null) { started = false; continue; }
          const x = (i / (this.scopeMaxPts - 1)) * w;
          const norm = Math.max(0, Math.min(1, v / 5.0));
          const y = yBase - norm * ySpan;
          if (!started) { ctx.moveTo(x, y); started = true; }
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }, 65);
  }

  // ==================== SIMULATION & UI SYNC ====================
  syncControlsFromCircuit() {
    const bCount = Math.max(1, Math.min(3, this.circuit.boardCount || 1));
    const linkRails = this.circuit.linkBoardRails !== false;
    this.circuit.boardCount = bCount;
    this.circuit.linkBoardRails = linkRails;
    this.renderer.setBoardCount(bCount, linkRails);
    document.getElementById('board-count-label').textContent = `${bCount} Bo`;
    document.getElementById('btn-board-remove').disabled = bCount <= 1;
    document.getElementById('btn-board-add').disabled = bCount >= 3;
    const linkWrap = document.getElementById('link-rails-wrap');
    linkWrap.style.display = bCount > 1 ? 'inline-flex' : 'none';
    document.getElementById('chk-link-rails').checked = linkRails;

    document.getElementById('bottom-rail-mode').value = this.circuit.bottomRailMode;
    this.renderer.updateRailLabels(this.circuit.bottomRailMode);
    if (this.circuit.bottomRailMode === 'opamp') {
      document.getElementById('readout-bp').innerHTML = 'Dưới +: <b>+15.0V</b>';
      document.getElementById('readout-bn').innerHTML = 'Dưới −: <b>−15.0V</b>';
    } else {
      document.getElementById('readout-bp').innerHTML = 'Dưới +: <b>+5.0V</b>';
      document.getElementById('readout-bn').innerHTML = 'Dưới −: <b>0.0V</b>';
    }

    const fmtHole = (h, fallback = '—') => h ? `${h.row}${h.col}` : fallback;
    document.getElementById('clk-target-label').textContent = fmtHole(this.circuit.clockTarget, 'Chưa gắn');
    document.getElementById('dmm-pos-label').textContent = fmtHole(this.circuit.probes.dmm_pos);
    document.getElementById('dmm-neg-label').textContent = fmtHole(this.circuit.probes.dmm_neg, 'GND');
    document.getElementById('ch1-lbl').textContent = fmtHole(this.circuit.probes.ch1);
    document.getElementById('ch2-lbl').textContent = fmtHole(this.circuit.probes.ch2);
    document.getElementById('ch3-lbl').textContent = fmtHole(this.circuit.probes.ch3);
    document.getElementById('ch4-lbl').textContent = fmtHole(this.circuit.probes.ch4);
    document.getElementById('ch5-lbl').textContent = fmtHole(this.circuit.probes.ch5);
  }

  simulateAndRender() {
    const res = this.solver.solve(this.circuit);
    this.renderer.renderCircuit(this.circuit, res, this.selectedId, this.mode === 'move');

    // Clock LED
    document.getElementById('clk-led').classList.toggle('high', Boolean(this.circuit.clockState));

    // DMM readout
    const dmmLcd = document.getElementById('dmm-lcd');
    const dmmBadge = document.getElementById('dmm-logic-badge');
    const posH = this.circuit.probes.dmm_pos;
    if (!posH) {
      dmmLcd.textContent = '---.-- V';
      dmmBadge.textContent = 'CHƯA ĐO';
      dmmBadge.className = 'logic-badge float';
    } else {
      const vp = res.netVoltages.get(holeToBaseStrip(posH.row, posH.col));
      const negH = this.circuit.probes.dmm_neg;
      const vn = negH ? res.netVoltages.get(holeToBaseStrip(negH.row, negH.col)) : 0;
      if (vp === null || vp === undefined || (negH && (vn === null || vn === undefined))) {
        dmmLcd.textContent = 'FLOAT';
        dmmBadge.textContent = 'FLOAT';
        dmmBadge.className = 'logic-badge float';
      } else {
        const diff = vp - vn;
        const sign = diff < -0.0005 ? '−' : (diff > 0.0005 ? '+' : ' ');
        dmmLcd.textContent = `${sign}${Math.abs(diff).toFixed(3)} V`;
        if (Math.abs(diff) > 5.5 || diff < -0.5) {
          dmmBadge.textContent = 'ANALOG';
          dmmBadge.className = 'logic-badge analog';
        } else if (diff >= 2.0) {
          dmmBadge.textContent = 'HIGH (1)';
          dmmBadge.className = 'logic-badge high';
        } else if (diff <= 0.8) {
          dmmBadge.textContent = 'LOW (0)';
          dmmBadge.className = 'logic-badge low';
        } else {
          dmmBadge.textContent = 'ANALOG';
          dmmBadge.className = 'logic-badge analog';
        }
      }
    }

    // Warnings
    const warnBox = document.getElementById('warnings-box');
    if (res.warnings.length > 0) {
      warnBox.classList.remove('hidden');
      warnBox.innerHTML = res.warnings.map(w => `<div class="warning-item">${w}</div>`).join('');
    } else {
      warnBox.classList.add('hidden');
    }

    this.renderInspector(res);
    if (this.rightTab === 'wiring') {
      this.renderWiringGuide();
    }
  }

  // ==================== REAL-WORLD PIN-TO-PIN WIRING NETLIST ====================
  getCompDisplayName(comp) {
    const def = CATALOG[comp.type];
    if (!def) return comp.type;
    if (def.kind === 'resistor') {
      const rStr = formatResistance(comp.resistance || def.defaultResistance);
      return comp.label ? `${comp.label} (${rStr})` : `R ${rStr} (${comp.row}${comp.col})`;
    }
    if (def.kind === 'led') {
      return comp.label ? `LED ${comp.label}` : `${def.name} (${comp.row}${comp.col})`;
    }
    if (def.kind === 'seg7') {
      return comp.label ? `LED 7-thanh (${comp.label})` : 'LED 7-thanh';
    }
    if (def.kind === 'logic_in' || def.kind === 'switch_spdt' || def.kind === 'button') {
      return comp.label ? comp.label : `${def.name} (${comp.row}${comp.col})`;
    }
    if (def.kind === 'dip') {
      if (comp.label && comp.label !== def.name) {
        return `${comp.label} (${def.name})`;
      }
      // Disambiguate multiple ICs of the same type without labels
      const same = this.circuit.components.filter(c => c.type === comp.type);
      if (same.length > 1) {
        const idx = same.findIndex(c => c.id === comp.id) + 1;
        return `${def.name} #${idx}`;
      }
      return def.name;
    }
    return comp.label || def.name;
  }

  buildWiringNetlist() {
    const uf = new UnionFind();
    const bCount = Math.max(1, this.circuit.boardCount || 1);
    const isOpAmp = this.circuit.bottomRailMode === 'opamp';

    // Map each power rail strip to a canonical rail group
    const railNameOf = (strip) => {
      if (strip.endsWith('RAIL_TP')) return '+5V';
      if (strip.endsWith('RAIL_TN')) return 'GND';
      if (strip.endsWith('RAIL_BP')) return isOpAmp ? '+15V' : '+5V';
      if (strip.endsWith('RAIL_BN')) return isOpAmp ? '−15V' : 'GND';
      return null;
    };

    // Union all wires
    for (const w of this.circuit.wires) {
      uf.union(holeToBaseStrip(w.from.row, w.from.col), holeToBaseStrip(w.to.row, w.to.col));
    }

    // Union power rails of same voltage across boards (only if linkBoardRails is enabled)
    const linkRails = this.circuit.linkBoardRails !== false;
    const railRoots = {};
    const railBoards = linkRails ? bCount : 1;
    for (let b = 1; b <= railBoards; b++) {
      const bPref = b <= 1 ? '' : `B${b}_`;
      for (const suffix of ['RAIL_TP', 'RAIL_TN', 'RAIL_BP', 'RAIL_BN']) {
        const s = `${bPref}${suffix}`;
        uf.find(s);
        const rn = railNameOf(s);
        if (!railRoots[rn]) railRoots[rn] = s;
        else uf.union(railRoots[rn], s);
      }
    }

    // Collect pins by root
    const netsMap = new Map(); // root -> { id, rails: Set, hasClk: bool, clkHole, entries: [], holes: [] }
    const ensureNet = (strip) => {
      const root = uf.find(strip);
      if (!netsMap.has(root)) {
        netsMap.set(root, {
          root,
          rails: new Set(),
          hasClk: false,
          holes: [],
          pinList: [] // { comp, compName, kind, pinNum, pinName, row, col }
        });
      }
      return netsMap.get(root);
    };

    for (const [rn, s] of Object.entries(railRoots)) {
      ensureNet(s).rails.add(rn);
    }

    if (this.circuit.clockTarget) {
      const s = holeToBaseStrip(this.circuit.clockTarget.row, this.circuit.clockTarget.col);
      const net = ensureNet(s);
      net.hasClk = true;
      net.holes.push(this.circuit.clockTarget);
    }

    // Map strip -> net for quick lookup in inspector
    const pinLookup = new Map(); // "compId:pinNum" -> net

    for (const comp of this.circuit.components) {
      const def = CATALOG[comp.type];
      if (!def) continue;
      const compName = this.getCompDisplayName(comp);
      const pins = getComponentPins(comp);
      for (const p of pins) {
        const s = holeToBaseStrip(p.row, p.col);
        const net = ensureNet(s);
        net.pinList.push({
          comp,
          compName,
          kind: def.kind,
          pinNum: p.num,
          pinName: p.name,
          row: p.row,
          col: p.col
        });
        net.holes.push({ row: p.row, col: p.col });
        pinLookup.set(`${comp.id}:${p.num}`, net);
      }
    }

    // Format each net into grouped component endpoints
    const powerNets = [];
    const inputNets = [];
    const signalNets = [];

    for (const net of netsMap.values()) {
      // Group pins by component id
      const byComp = new Map();
      for (const item of net.pinList) {
        if (!byComp.has(item.comp.id)) {
          byComp.set(item.comp.id, {
            comp: item.comp,
            compName: item.compName,
            kind: item.kind,
            pins: []
          });
        }
        byComp.get(item.comp.id).pins.push(item);
      }

      const compGroups = Array.from(byComp.values());
      const totalEndpoints = (net.rails.size > 0 ? 1 : 0) + (net.hasClk ? 1 : 0) + net.pinList.length;
      if (totalEndpoints < 2 || compGroups.length === 0) continue;
      // Skip if only 1 pin of 1 component and no rail/clk
      if (net.rails.size === 0 && !net.hasClk && compGroups.length === 1 && compGroups[0].pins.length < 2) continue;

      // Sort compGroups: inputs/buttons first, then DIP ICs, then 7-seg, then LEDs/resistors
      const kindRank = { logic_in: 1, switch_spdt: 1, button: 1, dip4: 1, dip: 2, seg7: 3, resistor: 4, led: 5 };
      compGroups.sort((a, b) => (kindRank[a.kind] || 9) - (kindRank[b.kind] || 9));

      const formatGroupText = (g) => {
        if (g.kind === 'logic_in') return `Đầu vào ${g.compName}`;
        if (g.kind === 'resistor') return g.compName;
        if (g.kind === 'led') {
          const ps = g.pins.map(p => p.pinName).join(', ');
          return `${g.compName} (${ps})`;
        }
        const pinDesc = g.pins.map(p => `${p.pinNum} (${p.pinName})`).join(', ');
        return `${g.compName} chân ${pinDesc}`;
      };

      const formatGroupHtml = (g) => {
        if (g.kind === 'logic_in') {
          return `<span class="wiring-tag io">${g.compName}</span>`;
        }
        if (g.kind === 'resistor') {
          return `<span class="wiring-tag ic">${g.compName}</span>`;
        }
        if (g.kind === 'led') {
          const ps = g.pins.map(p => p.pinName).join(', ');
          return `<span class="wiring-tag io">${g.compName}</span> (${ps})`;
        }
        const pinDesc = g.pins.map(p => `<b>${p.pinNum}</b> <span style="color:#94a3b8">(${p.pinName})</span>`).join(', ');
        return `<span class="wiring-tag ic">${g.compName}</span> chân ${pinDesc}`;
      };

      const partsHtml = [];
      const partsText = [];

      if (net.rails.size > 0) {
        const rList = Array.from(net.rails);
        const cls = rList.some(r => r.includes('GND') || r.includes('−')) ? 'gnd' : 'pwr';
        partsHtml.push(`<span class="wiring-tag ${cls}">Nguồn ${rList.join(' / ')}</span>`);
        partsText.push(`Nguồn ${rList.join(' / ')}`);
      }
      if (net.hasClk) {
        partsHtml.push(`<span class="wiring-tag clk">CLK (Máy phát xung)</span>`);
        partsText.push('CLK (Máy phát xung)');
      }
      for (const g of compGroups) {
        partsHtml.push(formatGroupHtml(g));
        partsText.push(formatGroupText(g));
      }

      const key = partsText.join(' | ');
      const item = {
        key,
        html: partsHtml.join('<span class="wiring-arrow">↔</span>'),
        text: partsText.join('  ↔  '),
        holes: net.holes,
        compGroups,
        rails: net.rails,
        hasClk: net.hasClk
      };

      if (net.rails.size > 0) {
        powerNets.push(item);
      } else if (net.hasClk || compGroups.some(g => g.kind === 'logic_in' || g.kind === 'switch_spdt' || g.kind === 'button')) {
        inputNets.push(item);
      } else {
        signalNets.push(item);
      }
    }

    return { powerNets, inputNets, signalNets, pinLookup, uf, netsMap };
  }

  describePinConnections(comp, pinNum, netlist) {
    const net = netlist.pinLookup.get(`${comp.id}:${pinNum}`);
    if (!net) return '—';
    const peers = [];
    if (net.rails.size > 0) peers.push(Array.from(net.rails).join('/'));
    if (net.hasClk) peers.push('CLK');
    const byComp = new Map();
    for (const item of net.pinList) {
      if (item.comp.id === comp.id && item.pinNum === pinNum) continue;
      if (!byComp.has(item.comp.id)) byComp.set(item.comp.id, { name: item.compName, kind: item.kind, pins: [] });
      byComp.get(item.comp.id).pins.push(item);
    }
    for (const g of byComp.values()) {
      if (g.kind === 'logic_in' || g.kind === 'resistor') {
        peers.push(g.name);
      } else {
        peers.push(`${g.name}: ${g.pins.map(p => `${p.pinNum}(${p.pinName})`).join(',')}`);
      }
    }
    return peers.length > 0 ? peers.join(' · ') : '—';
  }

  renderWiringGuide() {
    const box = document.getElementById('wiring-content');
    const { powerNets, inputNets, signalNets } = this.buildWiringNetlist();
    const total = powerNets.length + inputNets.length + signalNets.length;

    if (total === 0) {
      box.innerHTML = `<div class="empty-inspector">Chưa có kết nối nào giữa các linh kiện. Hãy chọn một <b>Mạch mẫu</b> hoặc cắm linh kiện và đi dây!</div>`;
      return;
    }

    const renderGroup = (title, items) => {
      if (items.length === 0) return '';
      return `
        <div class="wiring-group-title">${title} (${items.length})</div>
        ${items.map((it, i) => {
          const checked = this.checkedNets.has(it.key);
          return `
            <div class="wiring-card ${checked ? 'done' : ''}" data-net-key="${encodeURIComponent(it.key)}">
              <input type="checkbox" ${checked ? 'checked' : ''} />
              <div class="wiring-card-body">${it.html}</div>
            </div>
          `;
        }).join('')}
      `;
    };

    box.innerHTML = `
      <div class="wiring-toolbar">
        <span style="font-size:11px;color:var(--text-secondary)">Di chuột để sáng chân · Tick khi đã cắm</span>
        <button id="btn-copy-wiring" class="mini-btn accent" title="Sao chép toàn bộ bảng đấu nối">📋 Copy</button>
      </div>
      ${renderGroup('🔴 Nguồn & Mass', powerNets)}
      ${renderGroup('⏱️ Xung CLK & Đầu vào', inputNets)}
      ${renderGroup('🔗 Tín hiệu giữa các linh kiện', signalNets)}
    `;

    const allItems = new Map();
    [...powerNets, ...inputNets, ...signalNets].forEach(it => allItems.set(it.key, it));

    box.querySelectorAll('.wiring-card').forEach(card => {
      const key = decodeURIComponent(card.dataset.netKey);
      const item = allItems.get(key);
      const cb = card.querySelector('input[type="checkbox"]');

      card.addEventListener('mouseenter', () => {
        if (item) this.renderer.renderNetHighlight(item.holes);
      });
      card.addEventListener('mouseleave', () => {
        this.renderer.renderNetHighlight([]);
      });
      cb.addEventListener('change', () => {
        if (cb.checked) this.checkedNets.add(key);
        else this.checkedNets.delete(key);
        card.classList.toggle('done', cb.checked);
      });
      card.addEventListener('click', (e) => {
        if (e.target === cb) return;
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event('change'));
      });
    });

    document.getElementById('btn-copy-wiring').addEventListener('click', () => {
      const presetKey = document.getElementById('preset-select').value;
      const title = PRESETS[presetKey]?.title || 'Mạch Breadboard';
      const lines = [`=== BẢNG ĐẤU NỐI: ${title} ===`];
      if (powerNets.length) {
        lines.push('\n[1. NGUỒN & MASS]');
        powerNets.forEach((x, i) => lines.push(`  ${i + 1}. ${x.text}`));
      }
      if (inputNets.length) {
        lines.push('\n[2. XUNG CLK & ĐẦU VÀO]');
        inputNets.forEach((x, i) => lines.push(`  ${i + 1}. ${x.text}`));
      }
      if (signalNets.length) {
        lines.push('\n[3. DÂY TÍN HIỆU GIỮA CÁC LINH KIỆN]');
        signalNets.forEach((x, i) => lines.push(`  ${i + 1}. ${x.text}`));
      }
      navigator.clipboard.writeText(lines.join('\n')).then(() => {
        const btn = document.getElementById('btn-copy-wiring');
        btn.textContent = '✅ Đã copy!';
        setTimeout(() => { btn.textContent = '📋 Copy'; }, 1400);
      });
    });
  }

  renderInspector(simResult) {
    const box = document.getElementById('inspector-content');
    if (!this.selectedId) {
      const presetKey = document.getElementById('preset-select').value;
      const preset = PRESETS[presetKey];
      box.innerHTML = `
        ${preset && preset.note ? `<div class="insp-section"><div class="insp-title">${preset.title}</div><div class="insp-sub" style="color:#cbd5e1;line-height:1.5">${preset.note}</div></div>` : ''}
        <div class="empty-inspector">
          <p>💡 <b>Hướng dẫn nhanh:</b></p>
          <ul>
            <li>Mở tab <b>🔌 Bảng đấu nối</b> ở trên để xem chi tiết từng chân IC nối với nhau khi lắp mạch thật!</li>
            <li><b>Giữ chuột phải rồi kéo</b> để di chuyển bo mạch (cuộn chuột để zoom).</li>
            <li>Click linh kiện bên trái rồi click lên bo mạch để cắm; nhấn <kbd>R</kbd> để xoay.</li>
            <li>Chọn <b>Đi dây (W)</b> để nối dây; chọn <b>Di chuyển (M)</b> để kéo linh kiện hoặc đầu dây.</li>
            <li>Click vào bất kỳ IC hoặc dây nối nào để xem chân tương ứng.</li>
          </ul>
        </div>
      `;
      return;
    }

    const netlist = this.buildWiringNetlist();

    // Check if wire selected
    const wire = this.circuit.wires.find(w => w.id === this.selectedId);
    if (wire) {
      const root = netlist.uf.find(holeToBaseStrip(wire.from.row, wire.from.col));
      const net = netlist.netsMap.get(root);
      let netSummary = '';
      if (net) {
        const parts = [];
        if (net.rails.size > 0) parts.push(`Nguồn ${Array.from(net.rails).join('/')}`);
        if (net.hasClk) parts.push('CLK');
        const byComp = new Map();
        for (const item of net.pinList) {
          if (!byComp.has(item.comp.id)) byComp.set(item.comp.id, { name: item.compName, kind: item.kind, pins: [] });
          byComp.get(item.comp.id).pins.push(item);
        }
        for (const g of byComp.values()) {
          if (g.kind === 'logic_in' || g.kind === 'resistor') parts.push(g.name);
          else parts.push(`<b>${g.name}</b> chân ${g.pins.map(p => `${p.pinNum} (${p.pinName})`).join(', ')}`);
        }
        netSummary = parts.join(' <span style="color:#f59e0b">↔</span> ');
      }
      box.innerHTML = `
        <div class="insp-section">
          <div class="insp-title">Dây nối (Jumper Wire)</div>
          <div class="insp-sub">Tọa độ lỗ: <b>${wire.from.row}${wire.from.col} ↔ ${wire.to.row}${wire.to.col}</b></div>
          ${netSummary ? `<div style="font-size:11.5px;line-height:1.5;background:var(--bg-surface);padding:7px 8px;border:2px solid var(--wood-dark);margin-bottom:8px;color:var(--text-primary)">${netSummary}</div>` : ''}
          <div class="insp-actions">
            <button id="insp-del-btn" class="tool-btn danger">🗑️ Xóa dây (Del)</button>
          </div>
        </div>
      `;
      document.getElementById('insp-del-btn').addEventListener('click', () => this.deleteSelected());
      return;
    }

    // Component selected
    const comp = this.circuit.components.find(c => c.id === this.selectedId);
    if (!comp) return;
    const def = CATALOG[comp.type];
    const pins = getComponentPins(comp);

    let extraProps = '';
    if (def.kind === 'resistor') {
      const vals = [220, 330, 470, 1000, 2200, 4700, 10000, 20000, 40000, 100000];
      extraProps += `
        <div class="insp-prop-row">
          <label>Giá trị điện trở:</label>
          <select id="insp-res-val">
            ${vals.map(v => `<option value="${v}" ${(comp.resistance || 330) === v ? 'selected' : ''}>${formatResistance(v)}</option>`).join('')}
          </select>
        </div>
        <div class="insp-prop-row">
          <label>Độ dài chân (lỗ):</label>
          <select id="insp-res-span">
            ${[2, 3, 4, 5, 6].map(s => `<option value="${s}" ${(comp.span || 3) === s ? 'selected' : ''}>${s} lỗ</option>`).join('')}
          </select>
        </div>
      `;
    }

    extraProps += `
      <div class="insp-prop-row">
        <label>Nhãn (Label):</label>
        <input id="insp-label" type="text" value="${comp.label || ''}" placeholder="VD: A, B, S1, Q0..." style="width:120px" />
      </div>
    `;

    // Pinout live table with "Nối tới" column
    let pinRows = '';
    for (const p of pins) {
      const v = simResult.netVoltages.get(holeToBaseStrip(p.row, p.col));
      let stHtml = `<span class="pin-state-fl">—</span>`;
      if (v !== null && v !== undefined) {
        if (v >= 2.0) stHtml = `<span class="pin-state-hi">1</span>`;
        else if (v <= 0.8 && v >= -0.2) stHtml = `<span class="pin-state-lo">0</span>`;
        else stHtml = `<span style="color:#fde68a;font-weight:700">${v.toFixed(1)}V</span>`;
      }
      const connStr = this.describePinConnections(comp, p.num, netlist);
      pinRows += `<tr><td>${p.num}</td><td><b>${p.name}</b></td><td>${stHtml}</td><td style="color:var(--text-secondary);font-size:10px">${connStr}</td></tr>`;
    }

    box.innerHTML = `
      <div class="insp-section">
        <div class="insp-title">${def.name} ${comp.label ? `(${comp.label})` : ''}</div>
        <div class="insp-sub">${def.summary || def.desc}</div>
        ${extraProps}
        <div class="insp-actions">
          ${def.rotatable ? '<button id="insp-rot-btn" class="tool-btn">🔄 Xoay (R)</button>' : ''}
          <button id="insp-del-btn" class="tool-btn danger">🗑️ Xóa (Del)</button>
        </div>
      </div>
      <div>
        <div style="font-weight:700;font-size:11.5px;margin-bottom:4px;color:var(--crimson-main);font-family:var(--font-mono)">Sơ đồ chân & đấu nối thực:</div>
        <table class="pinout-table">
          <thead><tr><th>#</th><th>Tên</th><th>Mức</th><th>Nối tới</th></tr></thead>
          <tbody>${pinRows}</tbody>
        </table>
      </div>
    `;

    document.getElementById('insp-del-btn').addEventListener('click', () => this.deleteSelected());
    const rotBtn = document.getElementById('insp-rot-btn');
    if (rotBtn) {
      rotBtn.addEventListener('click', () => {
        this.pushHistory();
        comp.rotation = comp.rotation === 0 ? 90 : 0;
        this.simulateAndRender();
      });
    }
    const resSel = document.getElementById('insp-res-val');
    if (resSel) {
      resSel.addEventListener('change', (e) => {
        this.pushHistory();
        comp.resistance = Number(e.target.value);
        this.simulateAndRender();
      });
    }
    const spanSel = document.getElementById('insp-res-span');
    if (spanSel) {
      spanSel.addEventListener('change', (e) => {
        this.pushHistory();
        comp.span = Number(e.target.value);
        this.simulateAndRender();
      });
    }
    const lblInput = document.getElementById('insp-label');
    if (lblInput) {
      lblInput.addEventListener('input', (e) => {
        comp.label = e.target.value;
        this.renderer.renderCircuit(this.circuit, this.solver.lastResult, this.selectedId, this.mode === 'move');
      });
    }
  }

  // ==================== PRESETS ====================
  loadPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;
    this.stopClockTimer();
    this.clockRunning = false;
    document.getElementById('btn-clk-toggle').textContent = 'CHẠY';
    document.getElementById('btn-clk-toggle').classList.remove('running');

    this.solver.resetStates();
    const built = preset.build();
    this.circuit = {
      boardCount: built.boardCount || 1,
      linkBoardRails: built.linkBoardRails !== false,
      components: built.components || [],
      wires: built.wires || [],
      powerOn: true,
      bottomRailMode: built.bottomRailMode || 'digital',
      clockState: 0,
      clockTarget: built.clockTarget || null,
      probes: Object.assign(
        { dmm_pos: null, dmm_neg: null, ch1: null, ch2: null, ch3: null, ch4: null, ch5: null },
        built.probes || {}
      )
    };
    this.selectedId = null;
    this.checkedNets.clear();
    this.renderer.renderNetHighlight([]);
    this.scopeHistory = { ch1: [], ch2: [], ch3: [], ch4: [], ch5: [] };
    document.getElementById('preset-select').value = key;
    document.getElementById('btn-power-toggle').textContent = 'BẬT';
    document.getElementById('btn-power-toggle').classList.add('on');
    this.syncControlsFromCircuit();
    this.simulateAndRender();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.app = new BreadboardApp();
});
