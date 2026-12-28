/* ============================================================================
 * IT2140 Breadboard Simulator — Component Catalog & Pinout Definitions
 * Covers all ICs and components in Labs 9–15 (HUST IT2140)
 * ============================================================================ */

const BOARD_COLS = 63;

// Row indices in SVG grid:
// Top rail:    'TP' (+), 'TN' (-)
// Upper strip: 'a', 'b', 'c', 'd', 'e'
// Lower strip: 'f', 'g', 'h', 'i', 'j'
// Bottom rail: 'BP' (+), 'BN' (-)
const BOARD_ROWS = ['TP', 'TN', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'BP', 'BN'];

const ROW_Y_INDEX = {
  TP: 0,
  TN: 1,
  a: 3,
  b: 4,
  c: 5,
  d: 6,
  e: 7,
  // trench at 8
  f: 9,
  g: 10,
  h: 11,
  i: 12,
  j: 13,
  BP: 15,
  BN: 16
};

const ROW_LIST_MAIN = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

// Multi-breadboard row helpers (Board 1: 'a'..'j','TP'..; Board 2: '2a'..'2j','2TP'..; Board 3: '3a'..)
function parseRow(row) {
  const s = String(row || 'e');
  const m = s.match(/^([2-9])(.+)$/);
  if (m) {
    return { board: Number(m[1]), base: m[2], prefix: m[1] };
  }
  return { board: 1, base: s, prefix: '' };
}

function makeRow(board, base) {
  return board <= 1 ? base : `${board}${base}`;
}

function isRailBase(base) {
  return base === 'TP' || base === 'TN' || base === 'BP' || base === 'BN';
}

// Helper to build standard DIP pinout (straddling center trench e & f)
// Bottom row 'f': pins 1..N/2 (dx = 0..N/2-1)
// Top row 'e': pins N..N/2+1 (dx = 0..N/2-1)
function makeDipPins(pinNames) {
  const n = pinNames.length;
  const half = n / 2;
  const pins = [];
  // Pins 1..half on row 'f'
  for (let i = 0; i < half; i++) {
    pins.push({
      num: i + 1,
      name: pinNames[i],
      row: 'f',
      dx: i
    });
  }
  // Pins half+1..n on row 'e' (right to left)
  for (let i = half; i < n; i++) {
    const dx = n - 1 - i;
    pins.push({
      num: i + 1,
      name: pinNames[i],
      row: 'e',
      dx
    });
  }
  return pins;
}

const CATALOG = {
  // ==================== LOGIC GATES (74LS) ====================
  '74LS00': {
    id: '74LS00',
    name: '74LS00',
    category: 'IC Cổng Logic (74LS)',
    desc: '4× cổng NAND 2 đầu vào',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1A', '1B', '1Y', '2A', '2B', '2Y', 'GND',
      '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'
    ]),
    summary: '4 cổng NAND 2 đầu vào độc lập. Dùng trong Lab 13 (Flip-Flop) & Lab 14.'
  },
  '74LS02': {
    id: '74LS02',
    name: '74LS02',
    category: 'IC Cổng Logic (74LS)',
    desc: '4× cổng NOR 2 đầu vào',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1Y', '1A', '1B', '2Y', '2A', '2B', 'GND',
      '3A', '3B', '3Y', '4A', '4B', '4Y', 'VCC'
    ]),
    summary: '4 cổng NOR 2 đầu vào độc lập (lưu ý chân Y ở chân 1, 4, 10, 13).'
  },
  '74LS04': {
    id: '74LS04',
    name: '74LS04',
    category: 'IC Cổng Logic (74LS)',
    desc: '6× cổng NOT (đảo)',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1A', '1Y', '2A', '2Y', '3A', '3Y', 'GND',
      '4Y', '4A', '5Y', '5A', '6Y', '6A', 'VCC'
    ]),
    summary: '6 cổng đảo (Inverter). Dùng trong Lab 10, 11, 12, 13.'
  },
  '74LS08': {
    id: '74LS08',
    name: '74LS08',
    category: 'IC Cổng Logic (74LS)',
    desc: '4× cổng AND 2 đầu vào',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1A', '1B', '1Y', '2A', '2B', '2Y', 'GND',
      '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'
    ]),
    summary: '4 cổng AND 2 đầu vào. Dùng trong Lab 10, 11, 13, 14, 15.'
  },
  '74LS32': {
    id: '74LS32',
    name: '74LS32',
    category: 'IC Cổng Logic (74LS)',
    desc: '4× cổng OR 2 đầu vào',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1A', '1B', '1Y', '2A', '2B', '2Y', 'GND',
      '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'
    ]),
    summary: '4 cổng OR 2 đầu vào. Dùng trong Lab 10, 11.'
  },
  '74LS86': {
    id: '74LS86',
    name: '74LS86',
    category: 'IC Cổng Logic (74LS)',
    desc: '4× cổng XOR 2 đầu vào',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1A', '1B', '1Y', '2A', '2B', '2Y', 'GND',
      '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'
    ]),
    summary: '4 cổng XOR 2 đầu vào. Dùng trong Lab 10 (Full Adder) & Lab 12 (Bộ cộng-trừ).'
  },

  // ==================== COMBINATIONAL MSI ICs ====================
  '74LS157': {
    id: '74LS157',
    name: '74LS157',
    category: 'IC Mạch Tổ Hợp',
    desc: '4× MUX 2-1 (chọn kênh)',
    badge: 'DIP-16',
    kind: 'dip',
    pinCount: 16,
    vccPin: 16,
    gndPin: 8,
    pins: makeDipPins([
      'S', 'I0a', 'I1a', 'Za', 'I0b', 'I1b', 'Zb', 'GND',
      'Zd', 'I1d', 'I0d', 'Zc', 'I1c', 'I0c', 'Ē', 'VCC'
    ]),
    summary: '4 bộ chọn kênh 2-1 chung đường chọn S (chân 1) và Enable Ē tích cực thấp (chân 15). Dùng trong Lab 12 & 15.'
  },
  '74LS83': {
    id: '74LS83',
    name: '74LS83',
    category: 'IC Mạch Tổ Hợp',
    desc: 'Bộ cộng 4-bit (VCC=5, GND=12)',
    badge: 'DIP-16',
    kind: 'dip',
    pinCount: 16,
    vccPin: 5,
    gndPin: 12,
    pins: makeDipPins([
      'A4', 'Σ3', 'A3', 'B3', 'VCC', 'Σ2', 'B2', 'A2',
      'Σ1', 'A1', 'B1', 'GND', 'C0', 'C4', 'Σ4', 'B4'
    ]),
    summary: 'Bộ cộng toàn phần 4-bit. LƯU Ý: VCC ở chân 5, GND ở chân 12! (Lab 12)'
  },
  '74LS283': {
    id: '74LS283',
    name: '74LS283',
    category: 'IC Mạch Tổ Hợp',
    desc: 'Bộ cộng 4-bit (VCC=16, GND=8)',
    badge: 'DIP-16',
    kind: 'dip',
    pinCount: 16,
    vccPin: 16,
    gndPin: 8,
    pins: makeDipPins([
      'Σ2', 'B2', 'A2', 'Σ1', 'A1', 'B1', 'C0', 'GND',
      'C4', 'Σ4', 'B4', 'A4', 'Σ3', 'A3', 'B3', 'VCC'
    ]),
    summary: 'Bộ cộng toàn phần 4-bit chuẩn nguồn góc (VCC=16, GND=8). (Lab 12)'
  },
  '74LS247': {
    id: '74LS247',
    name: '74LS247',
    category: 'IC Mạch Tổ Hợp',
    desc: 'Giải mã BCD → LED 7-thanh',
    badge: 'DIP-16',
    kind: 'dip',
    pinCount: 16,
    vccPin: 16,
    gndPin: 8,
    pins: makeDipPins([
      'B', 'C', 'LT̄', 'BĪ/RBŌ', 'RBĪ', 'D', 'A', 'GND',
      'e', 'd', 'c', 'b', 'a', 'g', 'f', 'VCC'
    ]),
    summary: 'Giải mã BCD (D C B A = MSB..LSB) ra LED 7-thanh chung cực dương (đầu ra a..g tích cực mức thấp). (Lab 12, 14, 15)'
  },

  // ==================== SEQUENTIAL ICs (FLIP-FLOPS) ====================
  '74LS74': {
    id: '74LS74',
    name: '74LS74',
    category: 'IC Tuần Tự (Flip-Flop)',
    desc: '2× D Flip-Flop (sườn lên)',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 14,
    gndPin: 7,
    pins: makeDipPins([
      '1CLR̄', '1D', '1CLK', '1PRĒ', '1Q', '1Q̄', 'GND',
      '2Q̄', '2Q', '2PRĒ', '2CLK', '2D', '2CLR̄', 'VCC'
    ]),
    summary: '2 Flip-Flop loại D xúc phát sườn lên (↑), có PRĒ & CLR̄ bất đồng bộ tích cực thấp. (Lab 14, 15)'
  },
  '74LS76': {
    id: '74LS76',
    name: '74LS76',
    category: 'IC Tuần Tự (Flip-Flop)',
    desc: '2× J-K FF (có PRĒ & CLR̄)',
    badge: 'DIP-16',
    kind: 'dip',
    pinCount: 16,
    vccPin: 5,
    gndPin: 13,
    pins: makeDipPins([
      '1CLK', '1PRĒ', '1CLR̄', '1J', 'VCC', '2CLK', '2PRĒ', '2CLR̄',
      '2J', '2Q̄', '2Q', '2K', 'GND', '1Q̄', '1Q', '1K'
    ]),
    summary: '2 J-K Flip-Flop xúc phát sườn xuống (↓), có PRĒ & CLR̄. LƯU Ý: VCC=5, GND=13! (Lab 14)'
  },
  '74LS73': {
    id: '74LS73',
    name: '74LS73',
    category: 'IC Tuần Tự (Flip-Flop)',
    desc: '2× J-K FF (chỉ có CLR̄)',
    badge: 'DIP-14',
    kind: 'dip',
    pinCount: 14,
    vccPin: 4,
    gndPin: 11,
    pins: makeDipPins([
      '1CLK', '1CLR̄', '1K', 'VCC', '2CLK', '2CLR̄', '2J',
      '2Q̄', '2Q', '2K', 'GND', '1Q', '1Q̄', '1J'
    ]),
    summary: '2 J-K Flip-Flop xúc phát sườn xuống (↓), có CLR̄. LƯU Ý: VCC=4, GND=11! (Lab 14)'
  },

  // ==================== ANALOG IC (LAB 9) ====================
  'LM741': {
    id: 'LM741',
    name: 'LM741',
    category: 'IC Tương Tự (Lab 9)',
    desc: 'Op-Amp khuếch đại thuật toán',
    badge: 'DIP-8',
    kind: 'dip',
    pinCount: 8,
    vccPin: 7,
    gndPin: 4,
    pins: makeDipPins([
      'NULL1', 'IN−', 'IN+', 'V−',
      'NULL2', 'OUT', 'V+', 'NC'
    ]),
    summary: 'Op-Amp LM741 cho mạch DAC (Lab 9). Cấp nguồn V+ (chân 7) = +15V, V− (chân 4) = −15V.'
  },

  // ==================== DISPLAYS & OUTPUTS ====================
  'LED_RED': {
    id: 'LED_RED',
    name: 'LED Đỏ',
    category: 'Hiển Thị (LED)',
    desc: 'LED đơn 2V, 20mA (A → K)',
    badge: '2-pin',
    kind: 'led',
    color: '#ef4444',
    vf: 2.0,
    rotatable: true,
    summary: 'LED đỏ: chân dài (+) Anode, chân vát (−) Cathode. Nên mắc nối tiếp điện trở 330Ω.'
  },
  'LED_GREEN': {
    id: 'LED_GREEN',
    name: 'LED Xanh lá',
    category: 'Hiển Thị (LED)',
    desc: 'LED đơn 2.2V, 20mA (A → K)',
    badge: '2-pin',
    kind: 'led',
    color: '#22c55e',
    vf: 2.2,
    rotatable: true,
    summary: 'LED xanh lá: chân (+) Anode, chân (−) Cathode.'
  },
  'LED_YELLOW': {
    id: 'LED_YELLOW',
    name: 'LED Vàng',
    category: 'Hiển Thị (LED)',
    desc: 'LED đơn 2.1V, 20mA (A → K)',
    badge: '2-pin',
    kind: 'led',
    color: '#eab308',
    vf: 2.1,
    rotatable: true,
    summary: 'LED vàng: chân (+) Anode, chân (−) Cathode.'
  },
  'LED_BLUE': {
    id: 'LED_BLUE',
    name: 'LED Xanh dương',
    category: 'Hiển Thị (LED)',
    desc: 'LED đơn 2.8V, 20mA (A → K)',
    badge: '2-pin',
    kind: 'led',
    color: '#3b82f6',
    vf: 2.8,
    rotatable: true,
    summary: 'LED xanh dương: chân (+) Anode, chân (−) Cathode.'
  },
  'SEG7_CA': {
    id: 'SEG7_CA',
    name: 'LED 7-thanh (CA +)',
    category: 'Hiển Thị (LED)',
    desc: 'Chung cực dương (dùng 74LS247)',
    badge: '10-pin',
    kind: 'seg7',
    commonType: 'anode',
    pins: makeDipPins([
      'e', 'd', 'COM+', 'c', 'dp',
      'b', 'a', 'COM+', 'f', 'g'
    ]),
    summary: 'LED 7-thanh chung cực dương (Common Anode). Nối chân 3 hoặc 8 lên +5V (qua 330Ω), các chân a–g nối tới 74LS247.'
  },
  'SEG7_CC': {
    id: 'SEG7_CC',
    name: 'LED 7-thanh (CC −)',
    category: 'Hiển Thị (LED)',
    desc: 'Chung cực âm (tích cực cao)',
    badge: '10-pin',
    kind: 'seg7',
    commonType: 'cathode',
    pins: makeDipPins([
      'e', 'd', 'COM−', 'c', 'dp',
      'b', 'a', 'COM−', 'f', 'g'
    ]),
    summary: 'LED 7-thanh chung cực âm (Common Cathode). Nối chân 3 hoặc 8 xuống GND (qua 330Ω).'
  },

  // ==================== INPUTS & PASSIVES ====================
  'RESISTOR': {
    id: 'RESISTOR',
    name: 'Điện trở',
    category: 'Thụ Động & Công Tắc',
    desc: '330Ω, 1kΩ, 10kΩ, 20kΩ, 40kΩ',
    badge: '2-pin',
    kind: 'resistor',
    defaultResistance: 330,
    rotatable: true,
    summary: 'Điện trở cắm lỗ. Có thể đổi giá trị (330Ω cho LED, 10k/20k/40kΩ cho DAC Lab 9) ở bảng bên phải.'
  },
  'SWITCH_SPDT': {
    id: 'SWITCH_SPDT',
    name: 'Công tắc gạt 3-pin',
    category: 'Thụ Động & Công Tắc',
    desc: 'SPDT (Trái — Chung — Phải)',
    badge: '3-pin',
    kind: 'switch_spdt',
    rotatable: true,
    summary: 'Công tắc gạt 3 chân: chân giữa (COM) nối sang chân 1 (khi gạt 0) hoặc chân 3 (khi gạt 1). Click để gạt.'
  },
  'BUTTON': {
    id: 'BUTTON',
    name: 'Nút bấm (Pushbutton)',
    category: 'Thụ Động & Công Tắc',
    desc: 'Nút nhấn nhả (tạo xung CLK)',
    badge: '2-pin',
    kind: 'button',
    rotatable: true,
    summary: 'Nút nhấn nhả thường hở (NO). Nhấn giữ hoặc click để đóng mạch tạo xung Clock / Reset.'
  },
  'DIP4': {
    id: 'DIP4',
    name: 'Công tắc DIP 4-bit',
    category: 'Thụ Động & Công Tắc',
    desc: '4 công tắc gạt gọn (trên ↔ dưới)',
    badge: '8-pin',
    kind: 'dip4',
    pins: makeDipPins(['1A', '2A', '3A', '4A', '4B', '3B', '2B', '1B']),
    summary: '4 công tắc gạt độc lập bắc qua rãnh giữa. Click từng công tắc 1–4 để bật/tắt.'
  },
  'LOGIC_IN': {
    id: 'LOGIC_IN',
    name: 'Nguồn Logic 0/1',
    category: 'Thụ Động & Công Tắc',
    desc: 'Đầu vào số 0V / 5V tiện lợi',
    badge: '1-pin',
    kind: 'logic_in',
    summary: 'Mô-đun đầu vào logic tiện lợi (click để đổi mức 0 ↔ 1, xuất trực tiếp 0V hoặc 5V vào lỗ cắm).'
  }
};

// Resistor color band helper (4-band standard)
const RESISTOR_COLORS = [
  '#111827', // 0 Black
  '#78350f', // 1 Brown
  '#dc2626', // 2 Red
  '#ea580c', // 3 Orange
  '#eab308', // 4 Yellow
  '#16a34a', // 5 Green
  '#2563eb', // 6 Blue
  '#9333ea', // 7 Violet
  '#64748b', // 8 Grey
  '#f8fafc'  // 9 White
];

function getResistorBands(ohms) {
  let val = Math.max(10, Math.round(ohms));
  let exp = 0;
  while (val >= 100) {
    val = Math.round(val / 10);
    exp++;
  }
  const d1 = Math.floor(val / 10) % 10;
  const d2 = val % 10;
  return [
    RESISTOR_COLORS[d1] || '#78350f',
    RESISTOR_COLORS[d2] || '#111827',
    RESISTOR_COLORS[Math.min(exp, 9)] || '#dc2626',
    '#d4af37' // Gold 5%
  ];
}

function formatResistance(ohms) {
  if (ohms >= 1000000) return (ohms / 1000000) + 'MΩ';
  if (ohms >= 1000) return (ohms / 1000) + 'kΩ';
  return ohms + 'Ω';
}

// Compute actual board holes occupied by a component instance
function getComponentPins(comp) {
  const def = CATALOG[comp.type];
  if (!def) return [];
  const { board, base } = parseRow(comp.row || 'e');

  if (def.kind === 'dip' || def.kind === 'seg7' || def.kind === 'dip4') {
    return def.pins.map(p => ({
      num: p.num,
      name: p.name,
      row: makeRow(board, p.row),
      col: comp.col + p.dx
    }));
  }

  const rot = comp.rotation || 0; // 0 = horizontal, 90 = vertical
  if (def.kind === 'resistor') {
    const span = comp.span || 3;
    if (rot === 0) {
      return [
        { num: 1, name: 'P1', row: comp.row, col: comp.col },
        { num: 2, name: 'P2', row: comp.row, col: comp.col + span }
      ];
    } else {
      const idx = ROW_LIST_MAIN.indexOf(base);
      const r2 = makeRow(board, ROW_LIST_MAIN[Math.min(idx + span, ROW_LIST_MAIN.length - 1)] || base);
      return [
        { num: 1, name: 'P1', row: comp.row, col: comp.col },
        { num: 2, name: 'P2', row: r2, col: comp.col }
      ];
    }
  }

  if (def.kind === 'led') {
    if (rot === 0) {
      return [
        { num: 1, name: 'A (+)', row: comp.row, col: comp.col },
        { num: 2, name: 'K (−)', row: comp.row, col: comp.col + 1 }
      ];
    } else {
      const idx = ROW_LIST_MAIN.indexOf(base);
      const r2 = makeRow(board, ROW_LIST_MAIN[Math.min(idx + 1, ROW_LIST_MAIN.length - 1)] || base);
      return [
        { num: 1, name: 'A (+)', row: comp.row, col: comp.col },
        { num: 2, name: 'K (−)', row: r2, col: comp.col }
      ];
    }
  }

  if (def.kind === 'switch_spdt') {
    if (rot === 0) {
      return [
        { num: 1, name: '0 (Trái)', row: comp.row, col: comp.col },
        { num: 2, name: 'COM', row: comp.row, col: comp.col + 1 },
        { num: 3, name: '1 (Phải)', row: comp.row, col: comp.col + 2 }
      ];
    } else {
      const idx = ROW_LIST_MAIN.indexOf(base);
      const r2 = makeRow(board, ROW_LIST_MAIN[Math.min(idx + 1, ROW_LIST_MAIN.length - 1)] || base);
      const r3 = makeRow(board, ROW_LIST_MAIN[Math.min(idx + 2, ROW_LIST_MAIN.length - 1)] || base);
      return [
        { num: 1, name: '0 (Trên)', row: comp.row, col: comp.col },
        { num: 2, name: 'COM', row: r2, col: comp.col },
        { num: 3, name: '1 (Dưới)', row: r3, col: comp.col }
      ];
    }
  }

  if (def.kind === 'button') {
    if (rot === 0) {
      return [
        { num: 1, name: 'P1', row: comp.row, col: comp.col },
        { num: 2, name: 'P2', row: comp.row, col: comp.col + 2 }
      ];
    } else {
      const idx = ROW_LIST_MAIN.indexOf(base);
      const r2 = makeRow(board, ROW_LIST_MAIN[Math.min(idx + 2, ROW_LIST_MAIN.length - 1)] || base);
      return [
        { num: 1, name: 'P1', row: comp.row, col: comp.col },
        { num: 2, name: 'P2', row: r2, col: comp.col }
      ];
    }
  }

  if (def.kind === 'logic_in') {
    return [
      { num: 1, name: 'OUT', row: comp.row, col: comp.col }
    ];
  }

  return [];
}
