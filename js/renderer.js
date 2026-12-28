/* ============================================================================
 * IT2140 Breadboard Simulator — SVG Breadboard & Component Renderer
 * ============================================================================ */

const PITCH = 18;         // px between holes
const PAD_LEFT = 54;
const PAD_TOP = 38;
const BOARD_W = PAD_LEFT * 2 + (BOARD_COLS - 1) * PITCH;
const BOARD_H = PAD_TOP * 2 + 16 * PITCH;
const BOARD_GAP = 24;     // vertical gap between stacked breadboards

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, parent = null) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  if (parent) parent.appendChild(el);
  return el;
}

function holeXY(row, col) {
  const { board, base } = parseRow(row);
  const x = PAD_LEFT + (col - 1) * PITCH;
  const y = (board - 1) * (BOARD_H + BOARD_GAP) + PAD_TOP + ROW_Y_INDEX[base] * PITCH;
  return { x, y };
}

class BreadboardRenderer {
  constructor(svgElement) {
    this.svg = svgElement;
    this.boardCount = 1;
    this.linkBoardRails = true;
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this.lblBPs = [];
    this.lblBNs = [];
    this.initSVG();
  }

  getTotalH() {
    return this.boardCount * BOARD_H + (this.boardCount - 1) * BOARD_GAP;
  }

  setBoardCount(n, linkRails = true) {
    const next = Math.max(1, Math.min(3, n || 1));
    const nextLink = linkRails !== false;
    if (next === this.boardCount && nextLink === this.linkBoardRails) return;
    this.boardCount = next;
    this.linkBoardRails = nextLink;
    this.drawStaticBreadboard();
    this.applyViewTransform();
  }

  initSVG() {
    this.svg.innerHTML = '';
    this.svg.setAttribute('viewBox', `0 0 ${BOARD_W + 40} ${this.getTotalH() + 40}`);

    const defs = svgEl('defs', {}, this.svg);
    // Glow filter for LEDs
    const glow = svgEl('filter', { id: 'led-glow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
    svgEl('feGaussianBlur', { stdDeviation: '4', result: 'blur' }, glow);
    const merge = svgEl('feMerge', {}, glow);
    svgEl('feMergeNode', { in: 'blur' }, merge);
    svgEl('feMergeNode', { in: 'SourceGraphic' }, merge);

    // Drop shadow for components & wires
    const shadow = svgEl('filter', { id: 'comp-shadow', x: '-15%', y: '-15%', width: '130%', height: '140%' }, defs);
    svgEl('feDropShadow', { dx: '0', dy: '2', stdDeviation: '2', 'flood-color': '#000', 'flood-opacity': '0.35' }, shadow);

    this.rootGroup = svgEl('g', { id: 'board-root', transform: 'translate(20, 20)' }, this.svg);
    this.boardLayer = svgEl('g', { id: 'layer-board' }, this.rootGroup);
    this.highlightLayer = svgEl('g', { id: 'layer-highlight', 'pointer-events': 'none' }, this.rootGroup);
    this.netHighlightLayer = svgEl('g', { id: 'layer-net-highlight', 'pointer-events': 'none' }, this.rootGroup);
    this.holeLayer = svgEl('g', { id: 'layer-holes' }, this.rootGroup);
    this.compLayer = svgEl('g', { id: 'layer-components' }, this.rootGroup);
    this.wireLayer = svgEl('g', { id: 'layer-wires' }, this.rootGroup);
    this.probeLayer = svgEl('g', { id: 'layer-probes', 'pointer-events': 'none' }, this.rootGroup);
    this.ghostLayer = svgEl('g', { id: 'layer-ghost', 'pointer-events': 'none' }, this.rootGroup);

    this.drawStaticBreadboard();
  }

  applyViewTransform() {
    const baseW = BOARD_W + 40;
    const baseH = this.getTotalH() + 40;
    const vw = baseW / this.zoom;
    const vh = baseH / this.zoom;
    const maxPanX = baseW * 0.55;
    const maxPanY = baseH * 0.55;
    this.panX = Math.max(-maxPanX, Math.min(maxPanX, this.panX));
    this.panY = Math.max(-maxPanY, Math.min(maxPanY, this.panY));
    const cx = baseW / 2 - this.panX;
    const cy = baseH / 2 - this.panY;
    this.svg.setAttribute('viewBox', `${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}`);
  }

  drawStaticBreadboard() {
    const g = this.boardLayer;
    g.innerHTML = '';
    this.holeLayer.innerHTML = '';
    this.lblBPs = [];
    this.lblBNs = [];

    const addLabel = (x, y, text, color = '#64748b', size = 10, weight = '700') => {
      const t = svgEl('text', {
        x, y, fill: color, 'font-size': size, 'font-weight': weight,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-family': 'Consolas, monospace'
      }, g);
      t.textContent = text;
      return t;
    };

    const xStart = PAD_LEFT - 8;
    const xEnd = PAD_LEFT + (BOARD_COLS - 1) * PITCH + 8;

    for (let b = 1; b <= this.boardCount; b++) {
      const yOff = (b - 1) * (BOARD_H + BOARD_GAP);

      // Plastic body
      svgEl('rect', {
        x: 0, y: yOff, width: BOARD_W, height: BOARD_H, rx: 10, ry: 10,
        fill: '#f4efe2', stroke: '#cbbda0', 'stroke-width': 2.5,
        filter: 'url(#comp-shadow)'
      }, g);

      // Board number badge when > 1 board
      if (this.boardCount > 1) {
        svgEl('rect', { x: 8, y: yOff + 6, width: 34, height: 14, rx: 3, fill: '#334155' }, g);
        addLabel(25, yOff + 13, `BO ${b}`, '#f8fafc', 8.5, '700');
      }

      // Top & bottom rail dividers
      const topSepY = yOff + PAD_TOP + 2 * PITCH;
      const botSepY = yOff + PAD_TOP + 14 * PITCH;
      svgEl('line', { x1: 12, y1: topSepY, x2: BOARD_W - 12, y2: topSepY, stroke: '#d6ccb8', 'stroke-width': 1.5 }, g);
      svgEl('line', { x1: 12, y1: botSepY, x2: BOARD_W - 12, y2: botSepY, stroke: '#d6ccb8', 'stroke-width': 1.5 }, g);

      // Power rail colored lines
      svgEl('line', { x1: xStart, y1: yOff + PAD_TOP - 10, x2: xEnd, y2: yOff + PAD_TOP - 10, stroke: '#ef4444', 'stroke-width': 2.5 }, g);
      svgEl('line', { x1: xStart, y1: yOff + PAD_TOP + PITCH + 10, x2: xEnd, y2: yOff + PAD_TOP + PITCH + 10, stroke: '#2563eb', 'stroke-width': 2.5 }, g);

      svgEl('line', { x1: xStart, y1: yOff + PAD_TOP + 15 * PITCH - 10, x2: xEnd, y2: yOff + PAD_TOP + 15 * PITCH - 10, stroke: '#ef4444', 'stroke-width': 2.5 }, g);
      svgEl('line', { x1: xStart, y1: yOff + PAD_TOP + 16 * PITCH + 10, x2: xEnd, y2: yOff + PAD_TOP + 16 * PITCH + 10, stroke: '#2563eb', 'stroke-width': 2.5 }, g);

      addLabel(24, yOff + PAD_TOP, '+5V', '#dc2626', 10);
      addLabel(24, yOff + PAD_TOP + PITCH, 'GND', '#2563eb', 10);
      this.lblBPs.push(addLabel(24, yOff + PAD_TOP + 15 * PITCH, '+5V', '#dc2626', 10));
      this.lblBNs.push(addLabel(24, yOff + PAD_TOP + 16 * PITCH, 'GND', '#2563eb', 10));

      addLabel(BOARD_W - 24, yOff + PAD_TOP, '+', '#dc2626', 13);
      addLabel(BOARD_W - 24, yOff + PAD_TOP + PITCH, '−', '#2563eb', 13);
      addLabel(BOARD_W - 24, yOff + PAD_TOP + 15 * PITCH, '+', '#dc2626', 13);
      addLabel(BOARD_W - 24, yOff + PAD_TOP + 16 * PITCH, '−', '#2563eb', 13);

      // Center DIP trench
      svgEl('rect', {
        x: 16, y: yOff + PAD_TOP + 8 * PITCH - 6,
        width: BOARD_W - 32, height: 12, rx: 3,
        fill: '#dfd6c3', stroke: '#c7bca5', 'stroke-width': 1
      }, g);

      // Row letters a..j
      for (const r of ROW_LIST_MAIN) {
        const y = yOff + PAD_TOP + ROW_Y_INDEX[r] * PITCH;
        const lbl = b === 1 ? r : `${b}${r}`;
        addLabel(32, y, lbl, '#78716c', 9.5, '600');
        addLabel(BOARD_W - 32, y, lbl, '#78716c', 9.5, '600');
      }

      // Column numbers (1, 5, 10, ..., 60)
      for (let c = 1; c <= BOARD_COLS; c++) {
        if (c === 1 || c % 5 === 0) {
          const x = PAD_LEFT + (c - 1) * PITCH;
          addLabel(x, yOff + PAD_TOP + 2.38 * PITCH, String(c), '#78716c', 9, '600');
          addLabel(x, yOff + PAD_TOP + 13.68 * PITCH, String(c), '#78716c', 9, '600');
        }
      }

      // Interactive holes
      for (const baseR of BOARD_ROWS) {
        const r = makeRow(b, baseR);
        const isRail = isRailBase(baseR);
        for (let c = 1; c <= BOARD_COLS; c++) {
          const { x, y } = holeXY(r, c);
          const hit = svgEl('g', {
            class: 'bb-hole',
            'data-row': r,
            'data-col': c
          }, this.holeLayer);

          svgEl('rect', {
            x: x - 4.2, y: y - 4.2, width: 8.4, height: 8.4, rx: 1.8,
            fill: isRail ? '#334155' : '#292524',
            stroke: '#a8a29e', 'stroke-width': 0.8
          }, hit);

          svgEl('rect', {
            x: x - 2.4, y: y - 2.4, width: 4.8, height: 4.8, rx: 0.8,
            fill: '#0f172a'
          }, hit);

          svgEl('rect', {
            x: x - 8.5, y: y - 8.5, width: 17, height: 17,
            fill: 'transparent', cursor: 'crosshair'
          }, hit);
        }
      }

      // Draw visual bus bridge between stacked boards when linkBoardRails is enabled
      if (this.boardCount > 1 && this.linkBoardRails && b < this.boardCount) {
        const y1Top = yOff + PAD_TOP;
        const y2Top = yOff + (BOARD_H + BOARD_GAP) + PAD_TOP;
        // +5V red bus bar on left edge
        svgEl('path', {
          d: `M 8 ${y1Top} L -8 ${y1Top} L -8 ${y2Top} L 8 ${y2Top}`,
          fill: 'none', stroke: '#ef4444', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
        }, g);
        // GND blue bus bar slightly further left
        svgEl('path', {
          d: `M 8 ${y1Top + PITCH} L -14 ${y1Top + PITCH} L -14 ${y2Top + PITCH} L 8 ${y2Top + PITCH}`,
          fill: 'none', stroke: '#3b82f6', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
        }, g);
      }
    }
  }

  updateRailLabels(bottomRailMode) {
    const bpTxt = bottomRailMode === 'opamp' ? '+15V' : '+5V';
    const bnTxt = bottomRailMode === 'opamp' ? '−15V' : 'GND';
    this.lblBPs.forEach(el => { el.textContent = bpTxt; });
    this.lblBNs.forEach(el => { el.textContent = bnTxt; });
  }

  renderHighlight(hoverHole) {
    this.highlightLayer.innerHTML = '';
    if (!hoverHole) return;
    const { row, col } = hoverHole;
    const { board, base } = parseRow(row);

    if (isRailBase(base)) {
      const { y } = holeXY(row, 1);
      svgEl('rect', {
        x: PAD_LEFT - 7, y: y - 6,
        width: (BOARD_COLS - 1) * PITCH + 14, height: 12, rx: 4,
        fill: 'rgba(56, 189, 248, 0.25)', stroke: '#38bdf8', 'stroke-width': 1
      }, this.highlightLayer);
    } else {
      const topBase = (base === 'a' || base === 'b' || base === 'c' || base === 'd' || base === 'e') ? 'a' : 'f';
      const { x, y: yTop } = holeXY(makeRow(board, topBase), col);
      svgEl('rect', {
        x: x - 6.5, y: yTop - 6.5,
        width: 13, height: 4 * PITCH + 13, rx: 4,
        fill: 'rgba(56, 189, 248, 0.28)', stroke: '#38bdf8', 'stroke-width': 1.2
      }, this.highlightLayer);
    }
  }

  renderNetHighlight(holes = []) {
    this.netHighlightLayer.innerHTML = '';
    if (!holes || holes.length === 0) return;
    for (const h of holes) {
      const { x, y } = holeXY(h.row, h.col);
      svgEl('circle', {
        cx: x, cy: y, r: 8,
        fill: 'rgba(245, 158, 11, 0.32)',
        stroke: '#f59e0b',
        'stroke-width': 2.2
      }, this.netHighlightLayer);
    }
  }

  renderCircuit(circuit, simResult, selectedId, isMoveMode = false) {
    this.renderComponents(circuit.components, simResult, selectedId);
    this.renderWires(circuit.wires, simResult, selectedId, isMoveMode);
    this.renderProbes(circuit);
  }

  renderComponents(components, simResult, selectedId) {
    this.compLayer.innerHTML = '';
    for (const comp of components) {
      const def = CATALOG[comp.type];
      if (!def) continue;
      const isSelected = comp.id === selectedId;
      const g = svgEl('g', {
        class: 'bb-comp',
        'data-comp-id': comp.id,
        cursor: 'pointer'
      }, this.compLayer);

      if (def.kind === 'dip') {
        this.drawDipIC(g, comp, def, simResult, isSelected);
      } else if (def.kind === 'seg7') {
        this.drawSeg7(g, comp, def, simResult, isSelected);
      } else if (def.kind === 'resistor') {
        this.drawResistor(g, comp, def, isSelected);
      } else if (def.kind === 'led') {
        this.drawLED(g, comp, def, simResult, isSelected);
      } else if (def.kind === 'switch_spdt') {
        this.drawSwitchSPDT(g, comp, def, isSelected);
      } else if (def.kind === 'button') {
        this.drawButton(g, comp, def, isSelected);
      } else if (def.kind === 'dip4') {
        this.drawDip4(g, comp, def, isSelected);
      } else if (def.kind === 'logic_in') {
        this.drawLogicIn(g, comp, def, isSelected);
      }
    }
  }

  drawDipIC(g, comp, def, simResult, isSelected) {
    const half = def.pinCount / 2;
    const { board } = parseRow(comp.row || 'e');
    const rTop = makeRow(board, 'e');
    const rBot = makeRow(board, 'f');
    const pTopLeft = holeXY(rTop, comp.col);
    const pBotRight = holeXY(rBot, comp.col + half - 1);
    const x1 = pTopLeft.x - 6;
    const x2 = pBotRight.x + 6;
    const y1 = pTopLeft.y + 3;
    const y2 = pBotRight.y - 3;
    const w = x2 - x1;
    const h = y2 - y1;

    // Metallic IC legs
    for (let i = 0; i < half; i++) {
      const px = holeXY(rTop, comp.col + i).x;
      svgEl('rect', { x: px - 2, y: pTopLeft.y - 3, width: 4, height: 7, fill: '#cbd5e1', stroke: '#64748b', 'stroke-width': 0.5 }, g);
      svgEl('rect', { x: px - 2, y: pBotRight.y - 4, width: 4, height: 7, fill: '#cbd5e1', stroke: '#64748b', 'stroke-width': 0.5 }, g);
    }

    // IC plastic body
    svgEl('rect', {
      x: x1, y: y1, width: w, height: h, rx: 3,
      fill: '#1e293b',
      stroke: isSelected ? '#38bdf8' : '#0f172a',
      'stroke-width': isSelected ? 2.5 : 1.5,
      filter: 'url(#comp-shadow)'
    }, g);

    // Notch on left side
    svgEl('path', {
      d: `M ${x1} ${(y1 + y2) / 2 - 5} A 5 5 0 0 1 ${x1} ${(y1 + y2) / 2 + 5}`,
      fill: '#0f172a', stroke: '#475569', 'stroke-width': 0.8
    }, g);

    // Pin 1 dot (bottom-left)
    svgEl('circle', { cx: x1 + 8, cy: y2 - 6, r: 2.2, fill: '#94a3b8' }, g);

    // Power status indicator dot (top-right)
    const powered = simResult && simResult.icPowered.get(comp.id);
    svgEl('circle', {
      cx: x2 - 7, cy: y1 + 6, r: 2.5,
      fill: powered ? '#22c55e' : '#64748b'
    }, g);

    // Silkscreen label
    const txt = svgEl('text', {
      x: (x1 + x2) / 2, y: (y1 + y2) / 2 + 1,
      fill: '#e2e8f0', 'font-size': 10.5, 'font-weight': '700',
      'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-family': 'Consolas, monospace', 'pointer-events': 'none'
    }, g);
    txt.textContent = comp.label || def.name;
  }

  drawSeg7(g, comp, def, simResult, isSelected) {
    const { board } = parseRow(comp.row || 'e');
    const rTop = makeRow(board, 'e');
    const rBot = makeRow(board, 'f');
    const pTopLeft = holeXY(rTop, comp.col);
    const pBotRight = holeXY(rBot, comp.col + 4);
    const x1 = pTopLeft.x - 10;
    const x2 = pBotRight.x + 10;
    const y1 = pTopLeft.y - 18;
    const y2 = pBotRight.y + 18;
    const w = x2 - x1;
    const h = y2 - y1;

    // Legs
    for (let i = 0; i < 5; i++) {
      const px = holeXY(rTop, comp.col + i).x;
      svgEl('rect', { x: px - 1.5, y: pTopLeft.y - 4, width: 3, height: 8, fill: '#cbd5e1' }, g);
      svgEl('rect', { x: px - 1.5, y: pBotRight.y - 4, width: 3, height: 8, fill: '#cbd5e1' }, g);
    }

    // Display housing
    svgEl('rect', {
      x: x1, y: y1, width: w, height: h, rx: 4,
      fill: '#18181b',
      stroke: isSelected ? '#38bdf8' : '#3f3f46',
      'stroke-width': isSelected ? 2.5 : 1.5,
      filter: 'url(#comp-shadow)'
    }, g);

    // 7-segment geometry centered inside housing
    const cx = (x1 + x2) / 2 - 2;
    const cy = (y1 + y2) / 2;
    const sw = 24;
    const sh = 20;
    const state = (simResult && simResult.seg7States.get(comp.id)) || { segments: {} };
    const segColor = (on) => on ? '#ff2a2a' : '#2e1a1a';

    const drawSeg = (name, x, y, wSeg, hSeg) => {
      const on = Boolean(state.segments[name]);
      svgEl('rect', {
        x, y, width: wSeg, height: hSeg, rx: 2,
        fill: segColor(on),
        filter: on ? 'url(#led-glow)' : 'none'
      }, g);
    };

    drawSeg('a', cx - sw / 2 + 3, cy - sh - 2, sw - 6, 4.5);
    drawSeg('b', cx + sw / 2 - 2.5, cy - sh + 2, 4.5, sh - 3);
    drawSeg('c', cx + sw / 2 - 2.5, cy + 2, 4.5, sh - 3);
    drawSeg('d', cx - sw / 2 + 3, cy + sh - 2, sw - 6, 4.5);
    drawSeg('e', cx - sw / 2 - 2, cy + 2, 4.5, sh - 3);
    drawSeg('f', cx - sw / 2 - 2, cy - sh + 2, 4.5, sh - 3);
    drawSeg('g', cx - sw / 2 + 3, cy - 2.2, sw - 6, 4.5);

    // Decimal point
    const dpOn = Boolean(state.segments.dp);
    svgEl('circle', {
      cx: cx + sw / 2 + 8, cy: cy + sh, r: 2.8,
      fill: segColor(dpOn),
      filter: dpOn ? 'url(#led-glow)' : 'none'
    }, g);

    // CA / CC tiny tag
    const tag = svgEl('text', {
      x: x1 + 6, y: y1 + 9, fill: '#a1a1aa', 'font-size': 7.5, 'font-family': 'monospace'
    }, g);
    tag.textContent = def.commonType === 'anode' ? 'CA+' : 'CC−';
  }

  drawResistor(g, comp, def, isSelected) {
    const pins = getComponentPins(comp);
    const p1 = holeXY(pins[0].row, pins[0].col);
    const p2 = holeXY(pins[1].row, pins[1].col);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    const resistance = comp.resistance || def.defaultResistance;
    const bands = getResistorBands(resistance);

    // Leads
    svgEl('line', {
      x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
      stroke: isSelected ? '#38bdf8' : '#94a3b8',
      'stroke-width': isSelected ? 3.2 : 2.2,
      'stroke-linecap': 'round'
    }, g);

    // Lead pin dots
    svgEl('circle', { cx: p1.x, cy: p1.y, r: 2.5, fill: '#e2e8f0' }, g);
    svgEl('circle', { cx: p2.x, cy: p2.y, r: 2.5, fill: '#e2e8f0' }, g);

    // Ceramic body
    const body = svgEl('g', { transform: `translate(${mx},${my}) rotate(${angle})` }, g);
    svgEl('rect', {
      x: -15, y: -5.2, width: 30, height: 10.4, rx: 4,
      fill: '#e7cba0', stroke: isSelected ? '#38bdf8' : '#a17c47',
      'stroke-width': isSelected ? 1.8 : 1
    }, body);

    // Color bands
    const bandXs = [-10, -4.5, 1, 8.5];
    bandXs.forEach((bx, idx) => {
      svgEl('rect', { x: bx, y: -5, width: 3, height: 10, fill: bands[idx] }, body);
    });

    // Small value label
    const lbl = svgEl('text', {
      x: mx, y: my - 9, fill: '#1e293b', 'font-size': 8.5, 'font-weight': '700',
      'text-anchor': 'middle', 'font-family': 'Consolas, monospace',
      stroke: '#f4efe2', 'stroke-width': 2.2, 'paint-order': 'stroke'
    }, g);
    lbl.textContent = formatResistance(resistance);
  }

  drawLED(g, comp, def, simResult, isSelected) {
    const pins = getComponentPins(comp);
    const p1 = holeXY(pins[0].row, pins[0].col); // Anode
    const p2 = holeXY(pins[1].row, pins[1].col); // Cathode
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const st = (simResult && simResult.ledStates.get(comp.id)) || { on: false, brightness: 0, overcurrent: false };

    // Leads
    svgEl('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: '#94a3b8', 'stroke-width': 2 }, g);
    svgEl('circle', { cx: p1.x, cy: p1.y, r: 2.3, fill: '#f87171' }, g); // Anode +
    svgEl('circle', { cx: p2.x, cy: p2.y, r: 2.3, fill: '#94a3b8' }, g); // Cathode -

    // Glow halo when ON
    if (st.on) {
      svgEl('circle', {
        cx: mx, cy: my, r: 13,
        fill: def.color, opacity: 0.25 + 0.45 * st.brightness,
        filter: 'url(#led-glow)'
      }, g);
    }

    // LED Dome
    svgEl('circle', {
      cx: mx, cy: my, r: 7.5,
      fill: st.on ? def.color : '#334155',
      stroke: isSelected ? '#38bdf8' : (st.overcurrent ? '#facc15' : def.color),
      'stroke-width': isSelected ? 2.4 : 1.6,
      opacity: st.on ? 1 : 0.85
    }, g);

    // Inner specular highlight
    svgEl('circle', {
      cx: mx - 2.2, cy: my - 2.2, r: 2.2,
      fill: '#ffffff', opacity: st.on ? 0.75 : 0.25
    }, g);

    if (comp.label) {
      const t = svgEl('text', {
        x: mx, y: my - 11, fill: '#0f172a', 'font-size': 9, 'font-weight': '700',
        'text-anchor': 'middle', stroke: '#f4efe2', 'stroke-width': 2.5, 'paint-order': 'stroke'
      }, g);
      t.textContent = comp.label;
    }
  }

  drawSwitchSPDT(g, comp, def, isSelected) {
    const pins = getComponentPins(comp);
    const p1 = holeXY(pins[0].row, pins[0].col);
    const p2 = holeXY(pins[1].row, pins[1].col);
    const p3 = holeXY(pins[2].row, pins[2].col);
    const rot = comp.rotation || 0;
    const isOn = Boolean(comp.state);

    // Body
    const x1 = Math.min(p1.x, p3.x) - 6;
    const y1 = Math.min(p1.y, p3.y) - 6;
    const w = Math.abs(p3.x - p1.x) + 12;
    const h = Math.abs(p3.y - p1.y) + 12;

    svgEl('rect', {
      x: x1, y: y1, width: w, height: h, rx: 3,
      fill: '#334155', stroke: isSelected ? '#38bdf8' : '#0f172a',
      'stroke-width': isSelected ? 2.2 : 1.3,
      filter: 'url(#comp-shadow)'
    }, g);

    // Slide track
    svgEl('rect', {
      x: x1 + 4, y: y1 + 4, width: w - 8, height: h - 8, rx: 2,
      fill: '#0f172a'
    }, g);

    // Sliding knob
    if (rot === 0) {
      const kx = isOn ? p2.x + 2 : p1.x - 1;
      svgEl('rect', {
        x: kx, y: y1 + 3, width: 16, height: h - 6, rx: 2,
        fill: isOn ? '#22c55e' : '#ef4444'
      }, g);
    } else {
      const ky = isOn ? p2.y + 2 : p1.y - 1;
      svgEl('rect', {
        x: x1 + 3, y: ky, width: w - 6, height: 16, rx: 2,
        fill: isOn ? '#22c55e' : '#ef4444'
      }, g);
    }

    if (comp.label) {
      const t = svgEl('text', {
        x: p2.x, y: y1 - 5, fill: '#0f172a', 'font-size': 9.5, 'font-weight': '700',
        'text-anchor': 'middle', stroke: '#f4efe2', 'stroke-width': 2.5, 'paint-order': 'stroke'
      }, g);
      t.textContent = `${comp.label}=${isOn ? '1' : '0'}`;
    }
  }

  drawButton(g, comp, def, isSelected) {
    const pins = getComponentPins(comp);
    const p1 = holeXY(pins[0].row, pins[0].col);
    const p2 = holeXY(pins[1].row, pins[1].col);
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const pressed = Boolean(comp.pressed);

    svgEl('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: '#94a3b8', 'stroke-width': 2.5 }, g);
    svgEl('rect', {
      x: mx - 12, y: my - 12, width: 24, height: 24, rx: 4,
      fill: '#cbd5e1', stroke: isSelected ? '#38bdf8' : '#475569',
      'stroke-width': isSelected ? 2.2 : 1.4,
      filter: 'url(#comp-shadow)'
    }, g);
    svgEl('circle', {
      cx: mx, cy: my, r: 7.5,
      fill: pressed ? '#22c55e' : '#dc2626',
      stroke: '#0f172a', 'stroke-width': 1.2
    }, g);

    if (comp.label) {
      const t = svgEl('text', {
        x: mx, y: my - 16, fill: '#0f172a', 'font-size': 9, 'font-weight': '700',
        'text-anchor': 'middle', stroke: '#f4efe2', 'stroke-width': 2.5, 'paint-order': 'stroke'
      }, g);
      t.textContent = comp.label;
    }
  }

  drawDip4(g, comp, def, isSelected) {
    const { board } = parseRow(comp.row || 'e');
    const rTop = makeRow(board, 'e');
    const rBot = makeRow(board, 'f');
    const pTL = holeXY(rTop, comp.col);
    const pBR = holeXY(rBot, comp.col + 3);
    const x1 = pTL.x - 6;
    const y1 = pTL.y + 1;
    const w = (pBR.x - pTL.x) + 12;
    const h = (pBR.y - pTL.y) - 2;
    const bits = comp.bits || [0, 0, 0, 0];

    svgEl('rect', {
      x: x1, y: y1, width: w, height: h, rx: 3,
      fill: '#dc2626', stroke: isSelected ? '#38bdf8' : '#7f1d1d',
      'stroke-width': isSelected ? 2.4 : 1.4,
      filter: 'url(#comp-shadow)'
    }, g);

    for (let i = 0; i < 4; i++) {
      const sx = holeXY(rTop, comp.col + i).x;
      const on = Boolean(bits[i]);
      const sg = svgEl('g', { 'data-dip-bit': i, cursor: 'pointer' }, g);
      svgEl('rect', {
        x: sx - 5, y: y1 + 4, width: 10, height: h - 8, rx: 1.5,
        fill: '#450a0a'
      }, sg);
      svgEl('rect', {
        x: sx - 4, y: on ? y1 + 5 : y1 + h / 2, width: 8, height: (h - 10) / 2, rx: 1,
        fill: on ? '#4ade80' : '#f8fafc'
      }, sg);
    }
  }

  drawLogicIn(g, comp, def, isSelected) {
    const p = holeXY(comp.row, comp.col);
    const isOn = Boolean(comp.state);

    svgEl('rect', {
      x: p.x - 10, y: p.y - 10, width: 20, height: 20, rx: 5,
      fill: isOn ? '#16a34a' : '#334155',
      stroke: isSelected ? '#38bdf8' : (isOn ? '#86efac' : '#64748b'),
      'stroke-width': isSelected ? 2.4 : 1.5,
      filter: 'url(#comp-shadow)'
    }, g);

    const t = svgEl('text', {
      x: p.x, y: p.y + 0.5, fill: '#ffffff', 'font-size': 11, 'font-weight': '800',
      'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-family': 'Consolas, monospace', 'pointer-events': 'none'
    }, g);
    t.textContent = isOn ? '1' : '0';

    if (comp.label) {
      const lbl = svgEl('text', {
        x: p.x, y: p.y - 14, fill: '#0f172a', 'font-size': 9.5, 'font-weight': '700',
        'text-anchor': 'middle', stroke: '#f4efe2', 'stroke-width': 2.5, 'paint-order': 'stroke'
      }, g);
      lbl.textContent = comp.label;
    }
  }

  renderWires(wires, simResult, selectedId, isMoveMode = false) {
    this.wireLayer.innerHTML = '';
    for (const w of wires) {
      const p1 = holeXY(w.from.row, w.from.col);
      const p2 = holeXY(w.to.row, w.to.col);
      const isSelected = w.id === selectedId;
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      const arc = Math.min(28, dist * 0.16);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 - arc;
      const d = `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`;

      const wg = svgEl('g', { class: 'bb-wire', 'data-wire-id': w.id, cursor: 'pointer' }, this.wireLayer);
      // Selection / invisible hit halo
      svgEl('path', {
        d, fill: 'none',
        stroke: isSelected ? '#38bdf8' : 'transparent',
        'stroke-width': isSelected ? 7.5 : 9,
        'stroke-linecap': 'round',
        opacity: isSelected ? 0.65 : 1
      }, wg);

      // Subtle dark outline so white/yellow wires pop on cream board
      svgEl('path', {
        d, fill: 'none', stroke: 'rgba(15,23,42,0.45)',
        'stroke-width': 4.4, 'stroke-linecap': 'round'
      }, wg);

      // Actual wire insulation
      svgEl('path', {
        d, fill: 'none', stroke: w.color || '#ef4444',
        'stroke-width': 2.8, 'stroke-linecap': 'round'
      }, wg);

      // End pin caps (enlarged draggable handles in move mode)
      const capR = isMoveMode ? 5.2 : 3;
      const capStroke = isMoveMode ? '#f8fafc' : '#0f172a';
      const capSW = isMoveMode ? 1.6 : 0.8;
      svgEl('circle', {
        class: 'bb-wire-end', 'data-wire-id': w.id, 'data-end': 'from',
        cx: p1.x, cy: p1.y, r: capR,
        fill: w.color || '#ef4444', stroke: capStroke, 'stroke-width': capSW
      }, wg);
      svgEl('circle', {
        class: 'bb-wire-end', 'data-wire-id': w.id, 'data-end': 'to',
        cx: p2.x, cy: p2.y, r: capR,
        fill: w.color || '#ef4444', stroke: capStroke, 'stroke-width': capSW
      }, wg);
    }
  }

  renderProbes(circuit) {
    this.probeLayer.innerHTML = '';
    const drawPinMarker = (hole, label, color) => {
      if (!hole) return;
      const { x, y } = holeXY(hole.row, hole.col);
      svgEl('circle', { cx: x, cy: y, r: 6.5, fill: 'none', stroke: color, 'stroke-width': 2.2 }, this.probeLayer);
      svgEl('rect', {
        x: x - 14, y: y - 22, width: 28, height: 13, rx: 3,
        fill: color, stroke: '#0f172a', 'stroke-width': 0.8
      }, this.probeLayer);
      const t = svgEl('text', {
        x, y: y - 15.5, fill: '#0f172a', 'font-size': 8, 'font-weight': '800',
        'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Consolas, monospace'
      }, this.probeLayer);
      t.textContent = label;
    };

    drawPinMarker(circuit.clockTarget, 'CLK', '#38bdf8');
    drawPinMarker(circuit.probes.dmm_pos, 'V+', '#ef4444');
    drawPinMarker(circuit.probes.dmm_neg, 'V−', '#94a3b8');
    drawPinMarker(circuit.probes.ch1, 'CH1', '#facc15');
    drawPinMarker(circuit.probes.ch2, 'CH2', '#38bdf8');
    drawPinMarker(circuit.probes.ch3, 'CH3', '#4ade80');
    drawPinMarker(circuit.probes.ch4, 'CH4', '#f472b6');
    drawPinMarker(circuit.probes.ch5, 'CH5', '#fb923c');
  }

  renderGhost(mode, placeType, placeRotation, hoverHole, wireStart, wireColor) {
    this.ghostLayer.innerHTML = '';
    if (mode === 'wire' && wireStart && hoverHole) {
      const p1 = holeXY(wireStart.row, wireStart.col);
      const p2 = holeXY(hoverHole.row, hoverHole.col);
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 - Math.min(28, dist * 0.16);
      svgEl('path', {
        d: `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`,
        fill: 'none', stroke: wireColor, 'stroke-width': 3,
        'stroke-dasharray': '5 3', opacity: 0.85
      }, this.ghostLayer);
      svgEl('circle', { cx: p1.x, cy: p1.y, r: 4, fill: wireColor }, this.ghostLayer);
      return;
    }

    if (mode === 'place' && placeType && hoverHole) {
      const def = CATALOG[placeType];
      if (!def) return;
      const ghostComp = {
        id: '__ghost__',
        type: placeType,
        row: hoverHole.row,
        col: hoverHole.col,
        rotation: placeRotation,
        resistance: def.defaultResistance || 330,
        span: 3
      };
      // Clamp DIP/seg7/dip4 to valid cols on the hovered board
      const { board: hBoard, base: hBase } = parseRow(hoverHole.row);
      if (def.kind === 'dip' || def.kind === 'seg7' || def.kind === 'dip4') {
        const half = def.kind === 'dip' ? def.pinCount / 2 : (def.kind === 'seg7' ? 5 : 4);
        ghostComp.col = Math.max(1, Math.min(BOARD_COLS - half + 1, hoverHole.col));
        ghostComp.row = makeRow(hBoard, 'e');
      } else if (isRailBase(hBase)) {
        ghostComp.row = makeRow(hBoard, 'c');
      }

      const g = svgEl('g', { opacity: 0.65 }, this.ghostLayer);
      if (def.kind === 'dip') this.drawDipIC(g, ghostComp, def, null, true);
      else if (def.kind === 'seg7') this.drawSeg7(g, ghostComp, def, null, true);
      else if (def.kind === 'resistor') this.drawResistor(g, ghostComp, def, true);
      else if (def.kind === 'led') this.drawLED(g, ghostComp, def, null, true);
      else if (def.kind === 'switch_spdt') this.drawSwitchSPDT(g, ghostComp, def, true);
      else if (def.kind === 'button') this.drawButton(g, ghostComp, def, true);
      else if (def.kind === 'dip4') this.drawDip4(g, ghostComp, def, true);
      else if (def.kind === 'logic_in') this.drawLogicIn(g, ghostComp, def, true);
    }
  }
}
