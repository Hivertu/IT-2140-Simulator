/* ============================================================================
 * IT2140 Breadboard Simulator — Hybrid Analog (MNA) + Digital (74LS) Solver
 * ============================================================================ */

// 74LS247 active-low segment patterns [a, b, c, d, e, f, g] (1 = segment ON)
const BCD_74LS247_TABLE = [
  [1, 1, 1, 1, 1, 1, 0], // 0
  [0, 1, 1, 0, 0, 0, 0], // 1
  [1, 1, 0, 1, 1, 0, 1], // 2
  [1, 1, 1, 1, 0, 0, 1], // 3
  [0, 1, 1, 0, 0, 1, 1], // 4
  [1, 0, 1, 1, 0, 1, 1], // 5
  [1, 0, 1, 1, 1, 1, 1], // 6 (with top tail on 74LS247)
  [1, 1, 1, 0, 0, 0, 0], // 7
  [1, 1, 1, 1, 1, 1, 1], // 8
  [1, 1, 1, 1, 0, 1, 1], // 9 (with bottom tail on 74LS247)
  [0, 0, 0, 1, 1, 0, 1], // 10
  [0, 0, 1, 1, 0, 0, 1], // 11
  [0, 1, 0, 0, 0, 1, 1], // 12
  [1, 0, 0, 1, 0, 1, 1], // 13
  [0, 0, 0, 1, 1, 1, 1], // 14
  [0, 0, 0, 0, 0, 0, 0]  // 15 (blank)
];

function holeToBaseStrip(row, col) {
  const { board, base } = parseRow(row);
  const bPref = board <= 1 ? '' : `B${board}_`;
  if (base === 'TP') return `${bPref}RAIL_TP`;
  if (base === 'TN') return `${bPref}RAIL_TN`;
  if (base === 'BP') return `${bPref}RAIL_BP`;
  if (base === 'BN') return `${bPref}RAIL_BN`;
  if (base === 'a' || base === 'b' || base === 'c' || base === 'd' || base === 'e') {
    return `${bPref}U_${col}`;
  }
  return `${bPref}L_${col}`;
}

class UnionFind {
  constructor() {
    this.parent = new Map();
  }
  find(x) {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      return x;
    }
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root);
    }
    let curr = x;
    while (curr !== root) {
      const next = this.parent.get(curr);
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

// Gaussian elimination with partial pivoting for Ax = b
function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  // Clone
  const M = new Array(n);
  const rhs = new Float64Array(b);
  for (let i = 0; i < n; i++) {
    M[i] = new Float64Array(A[i]);
  }

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        maxRow = r;
      }
    }
    if (maxVal < 1e-14) continue;
    if (maxRow !== col) {
      const tmp = M[col]; M[col] = M[maxRow]; M[maxRow] = tmp;
      const tr = rhs[col]; rhs[col] = rhs[maxRow]; rhs[maxRow] = tr;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      if (Math.abs(factor) < 1e-16) continue;
      M[r][col] = 0;
      for (let c = col + 1; c < n; c++) {
        M[r][c] -= factor * M[col][c];
      }
      rhs[r] -= factor * rhs[col];
    }
  }

  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    for (let c = i + 1; c < n; c++) {
      sum -= M[i][c] * x[c];
    }
    const diag = M[i][i];
    x[i] = Math.abs(diag) > 1e-14 ? sum / diag : 0;
  }
  return x;
}

class CircuitSolver {
  constructor() {
    this.icStates = new Map(); // comp.id -> internal sequential state
    this.lastResult = {
      netVoltages: new Map(), // stripId -> voltage | null (floating)
      netDriven: new Map(),   // stripId -> boolean
      ledStates: new Map(),   // comp.id -> { on, brightness, currentMa, overcurrent }
      seg7States: new Map(),  // comp.id -> { segments: {a..dp: bool}, overcurrent }
      icPowered: new Map(),   // comp.id -> boolean
      warnings: []
    };
  }

  resetStates() {
    this.icStates.clear();
  }

  getICState(comp) {
    if (!this.icStates.has(comp.id)) {
      this.icStates.set(comp.id, {
        q1: 0, q2: 0,
        prevClk1: null, prevClk2: null,
        outputs: {} // pinNum -> 0 | 1 | null
      });
    }
    return this.icStates.get(comp.id);
  }

  solve(circuit) {
    const { components, wires, powerOn, bottomRailMode, clockState, clockTarget } = circuit;
    const boardCount = Math.max(1, circuit.boardCount || 1);
    const uf = new UnionFind();

    // Ensure rails exist for all boards
    for (let b = 1; b <= boardCount; b++) {
      const bPref = b <= 1 ? '' : `B${b}_`;
      [`${bPref}RAIL_TP`, `${bPref}RAIL_TN`, `${bPref}RAIL_BP`, `${bPref}RAIL_BN`].forEach(r => uf.find(r));
    }

    // Union wires
    for (const w of wires) {
      const s1 = holeToBaseStrip(w.from.row, w.from.col);
      const s2 = holeToBaseStrip(w.to.row, w.to.col);
      uf.union(s1, s2);
    }

    // Union closed switches & internal connections
    const compPinsMap = new Map();
    for (const c of components) {
      const pins = getComponentPins(c);
      compPinsMap.set(c.id, pins);
      for (const p of pins) {
        uf.find(holeToBaseStrip(p.row, p.col));
      }
      const def = CATALOG[c.type];
      if (!def) continue;

      if (def.kind === 'switch_spdt') {
        const s1 = holeToBaseStrip(pins[0].row, pins[0].col);
        const s2 = holeToBaseStrip(pins[1].row, pins[1].col);
        const s3 = holeToBaseStrip(pins[2].row, pins[2].col);
        if (c.state) {
          uf.union(s2, s3);
        } else {
          uf.union(s1, s2);
        }
      } else if (def.kind === 'button') {
        if (c.pressed) {
          const s1 = holeToBaseStrip(pins[0].row, pins[0].col);
          const s2 = holeToBaseStrip(pins[1].row, pins[1].col);
          uf.union(s1, s2);
        }
      } else if (def.kind === 'dip4') {
        const bits = c.bits || [0, 0, 0, 0];
        for (let i = 0; i < 4; i++) {
          if (bits[i]) {
            const pBot = pins[i];         // 1A..4A on f
            const pTop = pins[7 - i];     // 1B..4B on e
            uf.union(
              holeToBaseStrip(pBot.row, pBot.col),
              holeToBaseStrip(pTop.row, pTop.col)
            );
          }
        }
      } else if (def.kind === 'seg7') {
        // Pin 3 and Pin 8 are internally connected COM
        const p3 = pins.find(p => p.num === 3);
        const p8 = pins.find(p => p.num === 8);
        if (p3 && p8) {
          uf.union(
            holeToBaseStrip(p3.row, p3.col),
            holeToBaseStrip(p8.row, p8.col)
          );
        }
      }
    }

    if (clockTarget) {
      uf.find(holeToBaseStrip(clockTarget.row, clockTarget.col));
    }

    // Build contiguous net index map
    const rootToIdx = new Map();
    const allStrips = Array.from(uf.parent.keys());
    for (const s of allStrips) {
      const root = uf.find(s);
      if (!rootToIdx.has(root)) {
        rootToIdx.set(root, rootToIdx.size);
      }
    }
    const numNets = rootToIdx.size;
    const netIdxOf = (row, col) => {
      const s = holeToBaseStrip(row, col);
      const root = uf.find(s);
      return rootToIdx.get(root);
    };
    const railIdx = (railName) => rootToIdx.get(uf.find(railName));

    // Track which nets are driven (reach a voltage source through finite impedance)
    const adj = Array.from({ length: numNets }, () => []);
    const addEdge = (u, v) => {
      if (u !== undefined && v !== undefined && u !== v) {
        adj[u].push(v);
        adj[v].push(u);
      }
    };

    // Collect passive/active components
    const resistors = [];
    const leds = [];
    const seg7s = [];
    const opamps = [];
    const digitalICs = [];
    const logicIns = [];

    for (const c of components) {
      const def = CATALOG[c.type];
      if (!def) continue;
      const pins = compPinsMap.get(c.id);
      if (def.kind === 'resistor') {
        const n1 = netIdxOf(pins[0].row, pins[0].col);
        const n2 = netIdxOf(pins[1].row, pins[1].col);
        resistors.push({ comp: c, n1, n2, R: Math.max(1, c.resistance || def.defaultResistance) });
        addEdge(n1, n2);
      } else if (def.kind === 'led') {
        const nA = netIdxOf(pins[0].row, pins[0].col);
        const nK = netIdxOf(pins[1].row, pins[1].col);
        leds.push({ comp: c, def, nA, nK, conducting: false });
        addEdge(nA, nK);
      } else if (def.kind === 'seg7') {
        const pinMap = {};
        for (const p of pins) pinMap[p.name] = netIdxOf(p.row, p.col);
        const nCom = netIdxOf(pins[2].row, pins[2].col);
        const segNets = {};
        ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'].forEach(seg => {
          const p = pins.find(x => x.name === seg);
          if (p) {
            segNets[seg] = netIdxOf(p.row, p.col);
            addEdge(nCom, segNets[seg]);
          }
        });
        seg7s.push({ comp: c, def, nCom, segNets, conducting: {} });
      } else if (c.type === 'LM741') {
        const pNet = (num) => {
          const p = pins.find(x => x.num === num);
          return p ? netIdxOf(p.row, p.col) : -1;
        };
        opamps.push({
          comp: c,
          inM: pNet(2),
          inP: pNet(3),
          vNeg: pNet(4),
          out: pNet(6),
          vPos: pNet(7),
          clamp: null // null | number
        });
      } else if (def.kind === 'dip') {
        const pinNets = {};
        for (const p of pins) pinNets[p.num] = netIdxOf(p.row, p.col);
        digitalICs.push({ comp: c, def, pinNets });
      } else if (def.kind === 'logic_in') {
        logicIns.push({ comp: c, net: netIdxOf(pins[0].row, pins[0].col) });
      }
    }

    // Power rail voltages
    // If linkBoardRails !== false, all stacked boards share the Aditeg supply automatically;
    // otherwise only Board 1 is powered directly (Board 2/3 rails require jumper wires from Board 1).
    const linkRails = circuit.linkBoardRails !== false;
    const poweredBoards = linkRails ? boardCount : 1;
    const railSources = [];
    if (powerOn) {
      for (let b = 1; b <= poweredBoards; b++) {
        const bPref = b <= 1 ? '' : `B${b}_`;
        railSources.push({ net: railIdx(`${bPref}RAIL_TP`), v: 5.0, r: 0.05 });
        railSources.push({ net: railIdx(`${bPref}RAIL_TN`), v: 0.0, r: 0.05 });
        if (bottomRailMode === 'opamp') {
          railSources.push({ net: railIdx(`${bPref}RAIL_BP`), v: 15.0, r: 0.05 });
          railSources.push({ net: railIdx(`${bPref}RAIL_BN`), v: -15.0, r: 0.05 });
        } else {
          railSources.push({ net: railIdx(`${bPref}RAIL_BP`), v: 5.0, r: 0.05 });
          railSources.push({ net: railIdx(`${bPref}RAIL_BN`), v: 0.0, r: 0.05 });
        }
      }
    }

    // Helper: Solve MNA given current digital IC outputs, LED conducting states, and op-amp clamps
    const runMNA = (icDrivers) => {
      const G = Array.from({ length: numNets }, () => new Float64Array(numNets));
      const I = new Float64Array(numNets);

      // Tiny leakage to ground so matrix is never singular
      for (let i = 0; i < numNets; i++) {
        G[i][i] += 1e-9;
      }

      const stampVoltageSource = (net, v, r) => {
        if (net < 0 || net === undefined) return;
        const g = 1 / r;
        G[net][net] += g;
        I[net] += v * g;
      };

      const stampResistor = (n1, n2, r) => {
        if (n1 === n2 || n1 < 0 || n2 < 0) return;
        const g = 1 / r;
        G[n1][n1] += g;
        G[n2][n2] += g;
        G[n1][n2] -= g;
        G[n2][n1] -= g;
      };

      // Rails
      for (const rs of railSources) {
        stampVoltageSource(rs.net, rs.v, rs.r);
      }

      // Clock generator output
      if (powerOn && clockTarget) {
        const cNet = netIdxOf(clockTarget.row, clockTarget.col);
        stampVoltageSource(cNet, clockState ? 5.0 : 0.0, 40);
      }

      // Logic_IN modules (low-impedance 5V/0V ideal switch source)
      if (powerOn) {
        for (const li of logicIns) {
          stampVoltageSource(li.net, li.comp.state ? 5.0 : 0.0, 1);
        }
      }

      // Digital IC outputs
      for (const drv of icDrivers) {
        stampVoltageSource(drv.net, drv.v, drv.r || 60);
      }

      // Resistors
      for (const res of resistors) {
        stampResistor(res.n1, res.n2, res.R);
      }

      // Conducting LEDs (piecewise linear: Vf + Rd)
      const LED_RD = 25;
      for (const led of leds) {
        if (led.conducting && led.nA !== led.nK) {
          const g = 1 / LED_RD;
          G[led.nA][led.nA] += g;
          G[led.nK][led.nK] += g;
          G[led.nA][led.nK] -= g;
          G[led.nK][led.nA] -= g;
          I[led.nA] += led.def.vf * g;
          I[led.nK] -= led.def.vf * g;
        }
      }

      // Conducting 7-seg LEDs
      const SEG_VF = 2.0;
      const SEG_RD = 30;
      for (const s7 of seg7s) {
        for (const seg of Object.keys(s7.segNets)) {
          if (s7.conducting[seg]) {
            const nA = s7.def.commonType === 'anode' ? s7.nCom : s7.segNets[seg];
            const nK = s7.def.commonType === 'anode' ? s7.segNets[seg] : s7.nCom;
            if (nA !== nK) {
              const g = 1 / SEG_RD;
              G[nA][nA] += g;
              G[nK][nK] += g;
              G[nA][nK] -= g;
              G[nK][nA] -= g;
              I[nA] += SEG_VF * g;
              I[nK] -= SEG_VF * g;
            }
          }
        }
      }

      // Op-Amps (LM741)
      const A_OL = 1e5;
      const R_OUT = 10;
      for (const oa of opamps) {
        if (!oa.powered) continue;
        if (oa.clamp !== null) {
          stampVoltageSource(oa.out, oa.clamp, R_OUT);
        } else {
          const g = 1 / R_OUT;
          G[oa.out][oa.out] += g;
          G[oa.out][oa.inP] -= A_OL * g;
          G[oa.out][oa.inM] += A_OL * g;
        }
      }

      return solveLinearSystem(G, I);
    };

    // Build initial digital IC drivers from previous tick states
    const collectICDrivers = () => {
      const drivers = [];
      for (const ic of digitalICs) {
        const st = this.getICState(ic.comp);
        if (!st.powered) continue;
        for (const [pinNumStr, val] of Object.entries(st.outputs)) {
          if (val === 0 || val === 1) {
            const pNum = Number(pinNumStr);
            const net = ic.pinNets[pNum];
            if (net !== undefined) {
              const pDef = ic.def.pins.find(p => p.num === pNum);
              const name = ic.comp.label ? `${ic.comp.label} (${ic.comp.type})` : ic.comp.type;
              drivers.push({
                net,
                v: val ? 5.0 : 0.08,
                r: 50,
                label: `${name} chân ${pNum}${pDef ? `(${pDef.name})` : ''}=${val}`
              });
            }
          }
        }
      }
      return drivers;
    };

    // Iterative hybrid simulation (handles combinational cascades, NAND latches, ripple counters, LEDs, Op-Amps)
    let V = new Float64Array(numNets);
    const drivenSet = new Set();

    const computeDriven = (icDrivers) => {
      drivenSet.clear();
      const q = [];
      const mark = (n) => {
        if (n !== undefined && n >= 0 && !drivenSet.has(n)) {
          drivenSet.add(n);
          q.push(n);
        }
      };
      for (const rs of railSources) mark(rs.net);
      if (powerOn && clockTarget) mark(netIdxOf(clockTarget.row, clockTarget.col));
      if (powerOn) for (const li of logicIns) mark(li.net);
      for (const d of icDrivers) mark(d.net);
      for (const oa of opamps) if (oa.powered) mark(oa.out);

      while (q.length > 0) {
        const u = q.shift();
        for (const v of adj[u]) {
          if (!drivenSet.has(v)) {
            drivenSet.add(v);
            q.push(v);
          }
        }
      }
    };

    const MAX_SUBSTEPS = 14;
    const icPoweredMap = new Map();

    for (let step = 0; step < MAX_SUBSTEPS; step++) {
      const icDrivers = collectICDrivers();

      // Check Op-Amp power first using previous V (or rails on step 0)
      if (step === 0) {
        V = runMNA(icDrivers);
      }
      for (const oa of opamps) {
        const vp = V[oa.vPos];
        const vn = V[oa.vNeg];
        oa.powered = powerOn && (vp - vn >= 4.0);
        oa.vMax = vp - 1.2;
        oa.vMin = vn + 1.2;
        oa.clamp = null;
      }

      // Solve analog MNA (with op-amp saturation check & LED diode iteration)
      for (let dIter = 0; dIter < 4; dIter++) {
        V = runMNA(icDrivers);
        let diodeChanged = false;

        for (const oa of opamps) {
          if (!oa.powered) continue;
          const vo = V[oa.out];
          if (oa.clamp === null) {
            if (vo > oa.vMax) { oa.clamp = oa.vMax; diodeChanged = true; }
            else if (vo < oa.vMin) { oa.clamp = oa.vMin; diodeChanged = true; }
          }
        }

        for (const led of leds) {
          const vDiff = V[led.nA] - V[led.nK];
          const shouldConduct = vDiff > (led.def.vf - 0.05);
          if (shouldConduct !== led.conducting) {
            led.conducting = shouldConduct;
            diodeChanged = true;
          }
        }

        for (const s7 of seg7s) {
          for (const seg of Object.keys(s7.segNets)) {
            const nA = s7.def.commonType === 'anode' ? s7.nCom : s7.segNets[seg];
            const nK = s7.def.commonType === 'anode' ? s7.segNets[seg] : s7.nCom;
            const vDiff = V[nA] - V[nK];
            const shouldConduct = vDiff > 1.95;
            if (shouldConduct !== Boolean(s7.conducting[seg])) {
              s7.conducting[seg] = shouldConduct;
              diodeChanged = true;
            }
          }
        }

        if (!diodeChanged) break;
      }

      computeDriven(icDrivers);

      // Evaluate all Digital ICs
      let anyOutputChanged = false;
      for (const ic of digitalICs) {
        const st = this.getICState(ic.comp);
        const vccNet = ic.pinNets[ic.def.vccPin];
        const gndNet = ic.pinNets[ic.def.gndPin];
        const vccDriven = drivenSet.has(vccNet);
        const gndDriven = drivenSet.has(gndNet);
        const vVcc = vccDriven ? V[vccNet] : null;
        const vGnd = gndDriven ? V[gndNet] : null;
        const powered = powerOn &&
          vccDriven && gndDriven &&
          vVcc >= 3.5 && vVcc <= 5.5 &&
          vGnd >= -0.5 && vGnd <= 0.8;
        st.powered = powered;
        st.vVcc = vVcc;
        st.vGnd = vGnd;
        st.forbidden = false;
        st.blanked = false;
        icPoweredMap.set(ic.comp.id, powered);

        const prevOutputs = { ...st.outputs };
        if (!powered) {
          st.outputs = {};
        } else {
          // Helper to read TTL logic level at a pin
          // In real 74LS TTL, unconnected inputs float HIGH (1)
          const readPin = (pinNum, defaultIfFloat = 1) => {
            const net = ic.pinNets[pinNum];
            if (!drivenSet.has(net)) return defaultIfFloat;
            return V[net] >= 1.8 ? 1 : 0;
          };

          const newOut = this.evalDigitalIC(ic.comp.type, st, readPin);
          st.outputs = newOut;
        }

        // Compare outputs
        const keys = new Set([...Object.keys(prevOutputs), ...Object.keys(st.outputs)]);
        for (const k of keys) {
          if (prevOutputs[k] !== st.outputs[k]) {
            anyOutputChanged = true;
            break;
          }
        }
      }

      if (!anyOutputChanged && step >= 1) break;
    }

    // Final MNA pass with settled outputs
    const finalDrivers = collectICDrivers();
    V = runMNA(finalDrivers);
    computeDriven(finalDrivers);

    // Build output result
    const netVoltages = new Map();
    const netDriven = new Map();
    for (const s of allStrips) {
      const idx = rootToIdx.get(uf.find(s));
      const isDrv = drivenSet.has(idx);
      netDriven.set(s, isDrv);
      netVoltages.set(s, isDrv ? V[idx] : null);
    }

    const warnings = [];
    const seenWarn = new Set();
    const addWarn = (msg) => {
      if (!seenWarn.has(msg)) {
        seenWarn.add(msg);
        warnings.push(msg);
      }
    };

    // 1. Check short circuits between ANY power rails & bus contention (2 opposing strong drivers on same net)
    if (powerOn) {
      const allDriversByNet = new Map();
      const pushDrv = (net, v, label, isRail = false) => {
        if (net === undefined || net < 0) return;
        if (!allDriversByNet.has(net)) allDriversByNet.set(net, []);
        allDriversByNet.get(net).push({ v, label, isRail });
      };

      for (const rs of railSources) {
        const vLabel = rs.v === 0 ? 'GND (0V)' : (rs.v > 0 ? `+${rs.v}V` : `${rs.v}V`);
        pushDrv(rs.net, rs.v, `Nguồn ${vLabel}`, true);
      }
      if (clockTarget) {
        pushDrv(netIdxOf(clockTarget.row, clockTarget.col), clockState ? 5.0 : 0.0, `CLK (${clockState ? '1' : '0'})`);
      }
      for (const li of logicIns) {
        pushDrv(li.net, li.comp.state ? 5.0 : 0.0, `Đầu vào ${li.comp.label || (li.comp.row + li.comp.col)} (${li.comp.state ? '1' : '0'})`);
      }
      for (const d of finalDrivers) {
        pushDrv(d.net, d.v, d.label);
      }
      for (const oa of opamps) {
        if (oa.powered) {
          pushDrv(oa.out, V[oa.out], `LM741 (cột ${oa.comp.col}) OUT`);
        }
      }

      for (const [net, drvs] of allDriversByNet.entries()) {
        if (drvs.length < 2) continue;
        // Find max voltage difference among drivers on this net
        let minD = drvs[0], maxD = drvs[0];
        for (const d of drvs) {
          if (d.v < minD.v) minD = d;
          if (d.v > maxD.v) maxD = d;
        }
        if (maxD.v - minD.v > 1.5) {
          if (minD.isRail && maxD.isRail) {
            addWarn(`🔥 NGẮN MẠCH NGUỒN: ${maxD.label} và ${minD.label} đang nối trực tiếp với nhau!`);
          } else {
            addWarn(`⚡ XUNG ĐỘT NGÕ RA / NGẮN MẠCH: ${maxD.label} đang đấu trực tiếp vào ${minD.label}!`);
          }
        }
      }
    }

    // 2. Check 2-pin components shorted across the same breadboard strip (e.g., both legs in same column a-e)
    for (const res of resistors) {
      const pins = compPinsMap.get(res.comp.id);
      if (holeToBaseStrip(pins[0].row, pins[0].col) === holeToBaseStrip(pins[1].row, pins[1].col)) {
        addWarn(`⚠️ NỐI TẮT LINH KIỆN: Điện trở ${formatResistance(res.R)} tại (${res.comp.row}${res.comp.col}) cắm 2 chân vào cùng 1 hàng nối điện!`);
      } else if (powerOn && drivenSet.has(res.n1) && drivenSet.has(res.n2)) {
        const dv = V[res.n1] - V[res.n2];
        const powerW = (dv * dv) / res.R;
        if (powerW > 0.25) {
          addWarn(`🔥 QUÁ TẢI ĐIỆN TRỞ: R ${formatResistance(res.R)} tại (${res.comp.row}${res.comp.col}) đang tiêu tán ${powerW.toFixed(2)}W (> 0.25W — nguy cơ cháy)!`);
        }
      }
    }

    // 3. Compute LED states (safe rated current = 20mA -> warn if > 25mA, shorted, or Anode tied directly to GND)
    const ledStates = new Map();
    for (const led of leds) {
      const pins = compPinsMap.get(led.comp.id);
      if (holeToBaseStrip(pins[0].row, pins[0].col) === holeToBaseStrip(pins[1].row, pins[1].col)) {
        addWarn(`⚠️ NỐI TẮT LINH KIỆN: LED ${led.comp.label || ''} tại (${led.comp.row}${led.comp.col}) cắm 2 chân vào cùng 1 hàng nối điện!`);
      }
      const vDiff = V[led.nA] - V[led.nK];
      let currentMa = 0;
      if (led.conducting && vDiff > led.def.vf) {
        currentMa = ((vDiff - led.def.vf) / 25) * 1000;
      }
      const on = currentMa >= 0.8;
      const brightness = Math.min(1, currentMa / 12);
      const overcurrent = currentMa > 25;
      if (overcurrent) {
        addWarn(`🔥 LED ${led.comp.label || ''} tại (${led.comp.row}${led.comp.col}) quá dòng (~${Math.round(currentMa)}mA > 20mA)! Cần mắc nối tiếp điện trở 330Ω.`);
      } else if (powerOn && drivenSet.has(led.nA) && drivenSet.has(led.nK) && (V[led.nK] - V[led.nA]) >= 4.2 && V[led.nA] <= 0.2) {
        addWarn(`💡 LED ${led.comp.label || ''} tại (${led.comp.row}${led.comp.col}) có cực Dương (+) nối 0V và cực Âm (−) nối +5V — kiểm tra xem có bị cắm ngược cực không.`);
      }
      ledStates.set(led.comp.id, { on, brightness, currentMa, overcurrent });
    }

    // 4. Compute 7-segment display states (warn if > 25mA/segment or COM pin reversed)
    const seg7States = new Map();
    for (const s7 of seg7s) {
      const segments = {};
      let overcurrent = false;
      let maxSegMa = 0;
      for (const seg of Object.keys(s7.segNets)) {
        const nA = s7.def.commonType === 'anode' ? s7.nCom : s7.segNets[seg];
        const nK = s7.def.commonType === 'anode' ? s7.segNets[seg] : s7.nCom;
        const vDiff = V[nA] - V[nK];
        const currentMa = (s7.conducting[seg] && vDiff > 2.0) ? ((vDiff - 2.0) / 30) * 1000 : 0;
        segments[seg] = currentMa >= 0.8;
        if (currentMa > maxSegMa) maxSegMa = currentMa;
        if (currentMa > 25) overcurrent = true;
      }
      if (overcurrent) {
        addWarn(`🔥 LED 7-thanh tại cột ${s7.comp.col} quá dòng (~${Math.round(maxSegMa)}mA/thanh)! Hãy mắc điện trở 330Ω nối tiếp chân COM (không nối tắt lên +5V).`);
      }
      if (powerOn && drivenSet.has(s7.nCom)) {
        if (s7.def.commonType === 'anode' && V[s7.nCom] <= 0.8) {
          addWarn(`⚠️ LED 7-thanh (CA+) tại cột ${s7.comp.col} đang nối chân COM+ xuống GND! Cần nối qua điện trở 330Ω lên +5V.`);
        } else if (s7.def.commonType === 'cathode' && V[s7.nCom] >= 3.5) {
          addWarn(`⚠️ LED 7-thanh (CC−) tại cột ${s7.comp.col} đang nối chân COM− lên +5V! Cần nối qua điện trở 330Ω xuống GND.`);
        }
      }
      seg7States.set(s7.comp.id, { segments, overcurrent });
    }

    // 5. Check IC power polarity, overvoltage, unpowered, and forbidden FF states
    if (powerOn) {
      for (const ic of digitalICs) {
        const st = this.getICState(ic.comp);
        const name = ic.comp.label ? `${ic.comp.label} (${ic.comp.type})` : ic.comp.type;
        if (!icPoweredMap.get(ic.comp.id)) {
          if (st.vVcc !== null && st.vGnd !== null && st.vVcc < st.vGnd - 1.0) {
            addWarn(`🔥 CẮM NGƯỢC NGUỒN IC: ${name} (cột ${ic.comp.col}) có VCC (${st.vVcc.toFixed(1)}V) < GND (${st.vGnd.toFixed(1)}V)! Nguy cơ cháy IC!`);
          } else if ((st.vVcc !== null && st.vVcc > 5.5) || (st.vGnd !== null && st.vGnd < -0.5)) {
            addWarn(`🔥 QUÁ ÁP IC SỐ: ${name} (cột ${ic.comp.col}) đang nhận nguồn ngoài vùng 0–5V (VCC=${st.vVcc !== null ? st.vVcc.toFixed(1) + 'V' : 'hở'}, GND=${st.vGnd !== null ? st.vGnd.toFixed(1) + 'V' : 'hở'})! IC 74LS chỉ chịu tối đa 5V!`);
          } else {
            addWarn(`🔌 IC ${name} (cột ${ic.comp.col}) chưa được cấp đủ nguồn VCC (chân ${ic.def.vccPin} = +5V) / GND (chân ${ic.def.gndPin} = 0V).`);
          }
        } else {
          if (st.forbidden) {
            addWarn(`⚠️ TRẠNG THÁI CẤM: ${name} (cột ${ic.comp.col}) đang có cả PRĒ = 0 và CLR̄ = 0 cùng lúc (Q = Q̄ = 1)!`);
          }
          if (st.blanked) {
            addWarn(`ℹ️ ${name} (cột ${ic.comp.col}) có chân 4 (BĪ/RBŌ) = 0 nên toàn bộ LED 7-thanh bị tắt.`);
          }
        }
      }
      for (const oa of opamps) {
        icPoweredMap.set(oa.comp.id, oa.powered);
        if (!oa.powered) {
          const vp = drivenSet.has(oa.vPos) ? V[oa.vPos] : null;
          const vn = drivenSet.has(oa.vNeg) ? V[oa.vNeg] : null;
          if (vp !== null && vn !== null && vp < vn - 1.0) {
            addWarn(`🔥 CẮM NGƯỢC NGUỒN LM741 (cột ${oa.comp.col}): chân 7 (V+) < chân 4 (V−)!`);
          } else {
            addWarn(`🔌 LM741 (cột ${oa.comp.col}) chưa được cấp nguồn V+ (chân 7 = +15V) / V− (chân 4 = −15V).`);
          }
        }
      }
    }

    this.lastResult = {
      netVoltages,
      netDriven,
      ledStates,
      seg7States,
      icPowered: icPoweredMap,
      warnings
    };
    return this.lastResult;
  }

  evalDigitalIC(type, st, r) {
    const out = {};
    switch (type) {
      case '74LS00': // Quad NAND
        out[3] = (r(1) & r(2)) ? 0 : 1;
        out[6] = (r(4) & r(5)) ? 0 : 1;
        out[8] = (r(9) & r(10)) ? 0 : 1;
        out[11] = (r(12) & r(13)) ? 0 : 1;
        return out;

      case '74LS02': // Quad NOR
        out[1] = (r(2) | r(3)) ? 0 : 1;
        out[4] = (r(5) | r(6)) ? 0 : 1;
        out[10] = (r(8) | r(9)) ? 0 : 1;
        out[13] = (r(11) | r(12)) ? 0 : 1;
        return out;

      case '74LS04': // Hex NOT
        out[2] = r(1) ? 0 : 1;
        out[4] = r(3) ? 0 : 1;
        out[6] = r(5) ? 0 : 1;
        out[8] = r(9) ? 0 : 1;
        out[10] = r(11) ? 0 : 1;
        out[12] = r(13) ? 0 : 1;
        return out;

      case '74LS08': // Quad AND
        out[3] = (r(1) & r(2)) ? 1 : 0;
        out[6] = (r(4) & r(5)) ? 1 : 0;
        out[8] = (r(9) & r(10)) ? 1 : 0;
        out[11] = (r(12) & r(13)) ? 1 : 0;
        return out;

      case '74LS32': // Quad OR
        out[3] = (r(1) | r(2)) ? 1 : 0;
        out[6] = (r(4) | r(5)) ? 1 : 0;
        out[8] = (r(9) | r(10)) ? 1 : 0;
        out[11] = (r(12) | r(13)) ? 1 : 0;
        return out;

      case '74LS86': // Quad XOR
        out[3] = (r(1) ^ r(2)) ? 1 : 0;
        out[6] = (r(4) ^ r(5)) ? 1 : 0;
        out[8] = (r(9) ^ r(10)) ? 1 : 0;
        out[11] = (r(12) ^ r(13)) ? 1 : 0;
        return out;

      case '74LS157': { // Quad 2-to-1 MUX
        const s = r(1, 0);
        const enBar = r(15, 0); // active low
        if (enBar === 1) {
          out[4] = 0; out[7] = 0; out[9] = 0; out[12] = 0;
        } else {
          out[4] = s ? r(3, 0) : r(2, 0);   // Za
          out[7] = s ? r(6, 0) : r(5, 0);   // Zb
          out[9] = s ? r(10, 0) : r(11, 0); // Zd
          out[12] = s ? r(13, 0) : r(14, 0);// Zc
        }
        return out;
      }

      case '74LS83': { // 4-bit Full Adder (VCC=5, GND=12)
        const a = (r(10, 0) << 0) | (r(8, 0) << 1) | (r(3, 0) << 2) | (r(1, 0) << 3);
        const b = (r(11, 0) << 0) | (r(7, 0) << 1) | (r(4, 0) << 2) | (r(16, 0) << 3);
        const c0 = r(13, 0);
        const sum = a + b + c0;
        out[9] = (sum >> 0) & 1;  // Σ1
        out[6] = (sum >> 1) & 1;  // Σ2
        out[2] = (sum >> 2) & 1;  // Σ3
        out[15] = (sum >> 3) & 1; // Σ4
        out[14] = (sum >> 4) & 1; // C4
        return out;
      }

      case '74LS283': { // 4-bit Full Adder (VCC=16, GND=8)
        const a = (r(5, 0) << 0) | (r(3, 0) << 1) | (r(14, 0) << 2) | (r(12, 0) << 3);
        const b = (r(6, 0) << 0) | (r(2, 0) << 1) | (r(15, 0) << 2) | (r(11, 0) << 3);
        const c0 = r(7, 0);
        const sum = a + b + c0;
        out[4] = (sum >> 0) & 1;  // Σ1
        out[1] = (sum >> 1) & 1;  // Σ2
        out[13] = (sum >> 2) & 1; // Σ3
        out[10] = (sum >> 3) & 1; // Σ4
        out[9] = (sum >> 4) & 1;  // C4
        return out;
      }

      case '74LS247': { // BCD to 7-Seg (active-low outputs)
        const A = r(7, 0);
        const B = r(1, 0);
        const C = r(2, 0);
        const D = r(6, 0);
        const ltBar = r(3, 1);
        const biBar = r(4, 1);
        const rbiBar = r(5, 1);
        const val = (D << 3) | (C << 2) | (B << 1) | A;
        let segs;
        if (biBar === 0) {
          st.blanked = true;
          segs = [0, 0, 0, 0, 0, 0, 0];
        } else if (ltBar === 0) {
          segs = [1, 1, 1, 1, 1, 1, 1];
        } else if (rbiBar === 0 && val === 0) {
          segs = [0, 0, 0, 0, 0, 0, 0];
        } else {
          segs = BCD_74LS247_TABLE[val] || [0, 0, 0, 0, 0, 0, 0];
        }
        // Active low outputs: 1 (lit) -> 0V, 0 (off) -> 5V
        out[13] = segs[0] ? 0 : 1; // a
        out[12] = segs[1] ? 0 : 1; // b
        out[11] = segs[2] ? 0 : 1; // c
        out[10] = segs[3] ? 0 : 1; // d
        out[9] = segs[4] ? 0 : 1;  // e
        out[15] = segs[5] ? 0 : 1; // f
        out[14] = segs[6] ? 0 : 1; // g
        return out;
      }

      case '74LS74': { // Dual D Flip-Flop (rising-edge CLK)
        // FF1: CLR=1, D=2, CLK=3, PRE=4, Q=5, Qbar=6
        const clr1 = r(1, 1), d1 = r(2, 0), clk1 = r(3, null), pre1 = r(4, 1);
        if (pre1 === 0 && clr1 === 0) {
          st.forbidden = true;
          out[5] = 1; out[6] = 1;
        } else if (pre1 === 0) {
          st.q1 = 1; out[5] = 1; out[6] = 0;
        } else if (clr1 === 0) {
          st.q1 = 0; out[5] = 0; out[6] = 1;
        } else {
          if (clk1 !== null && st.prevClk1 === 0 && clk1 === 1) {
            st.q1 = d1;
          }
          out[5] = st.q1;
          out[6] = st.q1 ? 0 : 1;
        }
        if (clk1 !== null) st.prevClk1 = clk1;

        // FF2: CLR=13, D=12, CLK=11, PRE=10, Q=9, Qbar=8
        const clr2 = r(13, 1), d2 = r(12, 0), clk2 = r(11, null), pre2 = r(10, 1);
        if (pre2 === 0 && clr2 === 0) {
          st.forbidden = true;
          out[9] = 1; out[8] = 1;
        } else if (pre2 === 0) {
          st.q2 = 1; out[9] = 1; out[8] = 0;
        } else if (clr2 === 0) {
          st.q2 = 0; out[9] = 0; out[8] = 1;
        } else {
          if (clk2 !== null && st.prevClk2 === 0 && clk2 === 1) {
            st.q2 = d2;
          }
          out[9] = st.q2;
          out[8] = st.q2 ? 0 : 1;
        }
        if (clk2 !== null) st.prevClk2 = clk2;
        return out;
      }

      case '74LS76': { // Dual JK Flip-Flop (falling-edge CLK, VCC=5, GND=13)
        // FF1: CLK=1, PRE=2, CLR=3, J=4, K=16, Q=15, Qbar=14
        const clk1 = r(1, null), pre1 = r(2, 1), clr1 = r(3, 1), j1 = r(4, 1), k1 = r(16, 1);
        if (pre1 === 0 && clr1 === 0) {
          st.forbidden = true;
          out[15] = 1; out[14] = 1;
        } else if (pre1 === 0) {
          st.q1 = 1; out[15] = 1; out[14] = 0;
        } else if (clr1 === 0) {
          st.q1 = 0; out[15] = 0; out[14] = 1;
        } else {
          if (clk1 !== null && st.prevClk1 === 1 && clk1 === 0) {
            if (j1 === 1 && k1 === 0) st.q1 = 1;
            else if (j1 === 0 && k1 === 1) st.q1 = 0;
            else if (j1 === 1 && k1 === 1) st.q1 = st.q1 ? 0 : 1;
          }
          out[15] = st.q1;
          out[14] = st.q1 ? 0 : 1;
        }
        if (clk1 !== null) st.prevClk1 = clk1;

        // FF2: CLK=6, PRE=7, CLR=8, J=9, K=12, Q=11, Qbar=10
        const clk2 = r(6, null), pre2 = r(7, 1), clr2 = r(8, 1), j2 = r(9, 1), k2 = r(12, 1);
        if (pre2 === 0 && clr2 === 0) {
          st.forbidden = true;
          out[11] = 1; out[10] = 1;
        } else if (pre2 === 0) {
          st.q2 = 1; out[11] = 1; out[10] = 0;
        } else if (clr2 === 0) {
          st.q2 = 0; out[11] = 0; out[10] = 1;
        } else {
          if (clk2 !== null && st.prevClk2 === 1 && clk2 === 0) {
            if (j2 === 1 && k2 === 0) st.q2 = 1;
            else if (j2 === 0 && k2 === 1) st.q2 = 0;
            else if (j2 === 1 && k2 === 1) st.q2 = st.q2 ? 0 : 1;
          }
          out[11] = st.q2;
          out[10] = st.q2 ? 0 : 1;
        }
        if (clk2 !== null) st.prevClk2 = clk2;
        return out;
      }

      case '74LS73': { // Dual JK Flip-Flop (CLR only, falling-edge CLK, VCC=4, GND=11)
        // FF1: CLK=1, CLR=2, K=3, J=14, Q=12, Qbar=13
        const clk1 = r(1, null), clr1 = r(2, 1), k1 = r(3, 1), j1 = r(14, 1);
        if (clr1 === 0) {
          st.q1 = 0;
        } else if (clk1 !== null && st.prevClk1 === 1 && clk1 === 0) {
          if (j1 === 1 && k1 === 0) st.q1 = 1;
          else if (j1 === 0 && k1 === 1) st.q1 = 0;
          else if (j1 === 1 && k1 === 1) st.q1 = st.q1 ? 0 : 1;
        }
        if (clk1 !== null) st.prevClk1 = clk1;
        out[12] = st.q1;
        out[13] = st.q1 ? 0 : 1;

        // FF2: CLK=5, CLR=6, J=7, K=10, Q=9, Qbar=8
        const clk2 = r(5, null), clr2 = r(6, 1), j2 = r(7, 1), k2 = r(10, 1);
        if (clr2 === 0) {
          st.q2 = 0;
        } else if (clk2 !== null && st.prevClk2 === 1 && clk2 === 0) {
          if (j2 === 1 && k2 === 0) st.q2 = 1;
          else if (j2 === 0 && k2 === 1) st.q2 = 0;
          else if (j2 === 1 && k2 === 1) st.q2 = st.q2 ? 0 : 1;
        }
        if (clk2 !== null) st.prevClk2 = clk2;
        out[9] = st.q2;
        out[8] = st.q2 ? 0 : 1;
        return out;
      }

      default:
        return out;
    }
  }
}
