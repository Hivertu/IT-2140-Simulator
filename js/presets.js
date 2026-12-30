/* ============================================================================
 * IT2140 Breadboard Simulator — Pre-wired Lab 9–15 Circuit Presets
 * ============================================================================ */

function _w(r1, c1, r2, c2, color = '#eab308') {
  return { id: uid('w'), from: { row: r1, col: c1 }, to: { row: r2, col: c2 }, color };
}

function _c(type, props = {}) {
  return Object.assign({ id: uid('c'), type, rotation: 0 }, props);
}

// Helper to get column of a DIP pin (for wiring into strips a-d or g-j)
function dipStrip(icCol, pinCount, pinNum) {
  const half = pinCount / 2;
  if (pinNum <= half) {
    return { row: 'g', col: icCol + pinNum - 1 };
  }
  return { row: 'd', col: icCol + (pinCount - pinNum) };
}

const PRESETS = {
  blank: {
    title: 'Bo mạch trống',
    note: 'Bo mạch trống sẵn sàng để bạn tự lắp mạch từ thư viện linh kiện bên trái.',
    build: () => ({ components: [], wires: [], bottomRailMode: 'digital' })
  },

  // ==================== LAB 9.1: DAC 3-BIT WEIGHTED ====================
  lab9_1: {
    title: 'Lab 9.1: DAC 3-bit trọng số nhị phân',
    note: 'Gạt các công tắc <b>S1, S2, S3</b> (0 ↔ 1) và xem điện áp ra <b>Vo</b> trên Đồng hồ đa năng (DMM). Công thức: <i>Vo = −(5·S1 + 2.5·S2 + 1.25·S3) V</i>.',
    build: () => {
      const components = [
        // 3 Logic inputs S1 (MSB 10k), S2 (20k), S3 (LSB 40k)
        _c('LOGIC_IN', { row: 'j', col: 8, state: 1, label: 'S1' }),
        _c('LOGIC_IN', { row: 'j', col: 15, state: 0, label: 'S2' }),
        _c('LOGIC_IN', { row: 'j', col: 22, state: 1, label: 'S3' }),
        // R1=10k, R2=20k, R3=40k
        _c('RESISTOR', { row: 'h', col: 8, span: 4, resistance: 10000 }),
        _c('RESISTOR', { row: 'h', col: 15, span: 4, resistance: 20000 }),
        _c('RESISTOR', { row: 'h', col: 22, span: 4, resistance: 40000 }),
        // LM741 at col 34 (1=f34, 2=IN-=f35, 3=IN+=f36, 4=V-=f37 | 8=e34, 7=V+=e35, 6=OUT=e36, 5=e37)
        _c('LM741', { row: 'e', col: 34, label: 'LM741' }),
        // RF = 10k from OUT (U_36) to U_41, then wired to IN- (L_35)
        _c('RESISTOR', { row: 'c', col: 36, span: 4, resistance: 10000 })
      ];
      const wires = [
        // Op-amp power (+15V on BP, -15V on BN) and IN+ to GND (TN)
        _w('a', 35, 'BP', 35, '#ef4444'), // Pin 7 V+ -> +15V
        _w('j', 37, 'BN', 37, '#3b82f6'), // Pin 4 V- -> -15V
        _w('j', 36, 'TN', 36, '#1e293b'), // Pin 3 IN+ -> GND
        // Summing node -> Pin 2 (IN- = L_35)
        _w('g', 12, 'g', 35, '#eab308'),
        _w('g', 19, 'g', 35, '#f97316'),
        _w('g', 26, 'g', 35, '#a855f7'),
        // Feedback RF end (U_40) -> IN- (L_35)
        _w('d', 40, 'g', 35, '#22c55e')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'opamp',
        probes: { dmm_pos: { row: 'a', col: 36 }, dmm_neg: null }
      };
    }
  },

  // ==================== LAB 9.2: DAC 4-BIT R-2R ====================
  lab9_2: {
    title: 'Lab 9.2: DAC 4-bit mạng R-2R',
    note: 'Gạt <b>S1..S4</b> (S4 là MSB) và đọc <b>Vo</b> trên DMM. Công thức: <i>Vo = −5·(S1 + 2S2 + 4S3 + 8S4)/16 V</i> (VD: 1111 → −4.688V).',
    build: () => {
      const components = [
        // 4 bit inputs S1..S4 on lower strip
        _c('LOGIC_IN', { row: 'j', col: 14, state: 1, label: 'S1' }),
        _c('LOGIC_IN', { row: 'j', col: 19, state: 0, label: 'S2' }),
        _c('LOGIC_IN', { row: 'j', col: 24, state: 1, label: 'S3' }),
        _c('LOGIC_IN', { row: 'j', col: 29, state: 1, label: 'S4' }),
        // Vertical 2R (20k) from lower strip (g) to upper strip (d)
        _c('RESISTOR', { row: 'd', col: 14, rotation: 90, span: 3, resistance: 20000 }),
        _c('RESISTOR', { row: 'd', col: 19, rotation: 90, span: 3, resistance: 20000 }),
        _c('RESISTOR', { row: 'd', col: 24, rotation: 90, span: 3, resistance: 20000 }),
        _c('RESISTOR', { row: 'd', col: 29, rotation: 90, span: 3, resistance: 20000 }),
        // Horizontal ladder on upper strip: 2R to GND, then R, R, R
        _c('RESISTOR', { row: 'b', col: 10, span: 4, resistance: 20000 }),
        _c('RESISTOR', { row: 'b', col: 14, span: 5, resistance: 10000 }),
        _c('RESISTOR', { row: 'b', col: 19, span: 5, resistance: 10000 }),
        _c('RESISTOR', { row: 'b', col: 24, span: 5, resistance: 10000 }),
        // LM741 at col 40
        _c('LM741', { row: 'e', col: 40, label: 'LM741' }),
        // RF = 10k from OUT (U_42) to U_46
        _c('RESISTOR', { row: 'b', col: 42, span: 4, resistance: 10000 })
      ];
      const wires = [
        _w('a', 10, 'TN', 10, '#1e293b'), // Leftmost 2R to GND
        _w('c', 29, 'g', 41, '#eab308'),  // Ladder output N4 -> IN- (f41)
        _w('c', 46, 'g', 41, '#22c55e'),  // RF -> IN- (f41)
        _w('a', 41, 'BP', 41, '#ef4444'), // V+ -> +15V
        _w('j', 43, 'BN', 43, '#3b82f6'), // V- -> -15V
        _w('j', 42, 'TN', 42, '#1e293b')  // IN+ -> GND
      ];
      return {
        components,
        wires,
        bottomRailMode: 'opamp',
        probes: { dmm_pos: { row: 'a', col: 42 }, dmm_neg: null }
      };
    }
  },

  // ==================== LAB 10.1: XOR FROM BASIC GATES ====================
  lab10_1: {
    title: 'Lab 10.1: Cổng XOR từ 74LS04 + 74LS08 + 74LS32',
    note: 'Mạch <i>Y = A̅·B + A·B̅</i>. Click vào <b>A</b>, <b>B</b> để kiểm tra bảng thật cổng XOR (LED Y sáng khi A ≠ B).',
    build: () => {
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 6, state: 1, label: 'A' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 0, label: 'B' }),
        _c('74LS04', { row: 'e', col: 15 }), // VCC=e15, GND=f21
        _c('74LS08', { row: 'e', col: 27 }), // VCC=e27, GND=f33
        _c('74LS32', { row: 'e', col: 39 }), // VCC=e39, GND=f45
        _c('RESISTOR', { row: 'h', col: 48, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 51, label: 'Y' })
      ];
      const wires = [
        // IC Power
        _w('a', 15, 'TP', 15, '#ef4444'), _w('j', 21, 'TN', 21, '#1e293b'),
        _w('a', 27, 'TP', 27, '#ef4444'), _w('j', 33, 'TN', 33, '#1e293b'),
        _w('a', 39, 'TP', 39, '#ef4444'), _w('j', 45, 'TN', 45, '#1e293b'),
        // A -> NOT1 (15) & AND2.2A (30)
        _w('i', 6, 'i', 15, '#eab308'),
        _w('h', 6, 'h', 30, '#eab308'),
        // B -> NOT2 (17) & AND1.1B (28)
        _w('i', 9, 'i', 17, '#3b82f6'),
        _w('g', 9, 'g', 28, '#3b82f6'),
        // NOT1 out (16 = Abar) -> AND1.1A (27)
        _w('g', 16, 'g', 27, '#f97316'),
        // NOT2 out (18 = Bbar) -> AND2.2B (31)
        _w('i', 18, 'i', 31, '#a855f7'),
        // AND1 out (29) -> OR1.1A (39); AND2 out (32) -> OR1.1B (40)
        _w('g', 29, 'g', 39, '#22c55e'),
        _w('h', 32, 'h', 40, '#22c55e'),
        // OR1 out (41) -> Resistor (48) -> LED Y (51,52) -> GND
        _w('g', 41, 'g', 48, '#22c55e'),
        _w('j', 52, 'BN', 52, '#1e293b')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        probes: { ch1: { row: 'g', col: 6 }, ch2: { row: 'g', col: 9 }, ch3: { row: 'g', col: 41 } }
      };
    }
  },

  // ==================== LAB 10.2: 1-BIT FULL ADDER ====================
  lab10_2: {
    title: 'Lab 10.2: Bộ cộng đầy đủ 1-bit (Full Adder)',
    note: 'Click <b>A, B, Cin</b> để thử 8 tổ hợp bảng thật. <b>S</b> (Xanh) = A⊕B⊕Cin, <b>Cout</b> (Đỏ) = A·B + Cin·(A⊕B).',
    build: () => {
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 5, state: 1, label: 'A' }),
        _c('LOGIC_IN', { row: 'j', col: 8, state: 1, label: 'B' }),
        _c('LOGIC_IN', { row: 'j', col: 11, state: 0, label: 'Cin' }),
        _c('74LS86', { row: 'e', col: 16 }), // XOR: 1A=16,1B=17->1Y=18; 2A=19,2B=20->2Y=21; GND=22
        _c('74LS08', { row: 'e', col: 28 }), // AND: 1A=28,1B=29->1Y=30; 2A=31,2B=32->2Y=33; GND=34
        _c('74LS32', { row: 'e', col: 40 }), // OR:  1A=40,1B=41->1Y=42; GND=46
        // Output S (Green LED)
        _c('RESISTOR', { row: 'c', col: 49, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: 'c', col: 52, label: 'S' }),
        // Output Cout (Red LED)
        _c('RESISTOR', { row: 'h', col: 49, span: 3, resistance: 330 }),
        _c('LED_RED', { row: 'h', col: 52, label: 'Cout' })
      ];
      const wires = [
        // Power
        _w('a', 16, 'TP', 16, '#ef4444'), _w('j', 22, 'BN', 22, '#1e293b'),
        _w('a', 28, 'TP', 28, '#ef4444'), _w('j', 34, 'BN', 34, '#1e293b'),
        _w('a', 40, 'TP', 40, '#ef4444'), _w('j', 46, 'BN', 46, '#1e293b'),
        // A -> XOR1.1A (16) & AND1.1A (28)
        _w('i', 5, 'i', 16, '#eab308'),
        _w('h', 5, 'h', 28, '#eab308'),
        // B -> XOR1.1B (17) & AND1.1B (29)
        _w('i', 8, 'i', 17, '#3b82f6'),
        _w('g', 8, 'g', 29, '#3b82f6'),
        // XOR1 out (18 = A^B) -> XOR2.2A (19) & AND2.2A (31)
        _w('g', 18, 'g', 19, '#f97316'),
        _w('h', 18, 'h', 31, '#f97316'),
        // Cin (11) -> XOR2.2B (20) & AND2.2B (32)
        _w('i', 11, 'i', 20, '#a855f7'),
        _w('j', 11, 'j', 32, '#a855f7'),
        // XOR2 out (21 = S) -> S LED resistor (U_49)
        _w('g', 21, 'd', 49, '#22c55e'),
        _w('a', 53, 'TN', 53, '#1e293b'), // LED S cathode -> GND
        // AND1 out (30) -> OR1.1A (40); AND2 out (33) -> OR1.1B (41)
        _w('g', 30, 'g', 40, '#f97316'),
        _w('h', 33, 'h', 41, '#a855f7'),
        // OR1 out (42 = Cout) -> Cout LED resistor (L_49)
        _w('g', 42, 'g', 49, '#ef4444'),
        _w('j', 53, 'BN', 53, '#1e293b')  // LED Cout cathode -> GND
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        probes: {
          dmm_pos: { row: 'g', col: 21 },
          ch1: { row: 'g', col: 5 },
          ch2: { row: 'g', col: 8 },
          ch3: { row: 'g', col: 21 },
          ch4: { row: 'g', col: 42 }
        }
      };
    }
  },

  // ==================== LAB 11.1: MUX 2-1 ====================
  lab11_1: {
    title: 'Lab 11.1: Bộ chọn kênh MUX 2-1',
    note: 'Khi <b>S = 0</b> thì <b>Y = I0</b>; khi <b>S = 1</b> thì <b>Y = I1</b>. Click S, I0, I1 để kiểm tra.',
    build: () => {
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 5, state: 0, label: 'S' }),
        _c('LOGIC_IN', { row: 'j', col: 8, state: 1, label: 'I0' }),
        _c('LOGIC_IN', { row: 'j', col: 11, state: 0, label: 'I1' }),
        _c('74LS04', { row: 'e', col: 16 }), // 1A=16 -> 1Y=17
        _c('74LS08', { row: 'e', col: 28 }), // 1A=28,1B=29->30; 2A=31,2B=32->33
        _c('74LS32', { row: 'e', col: 40 }), // 1A=40,1B=41->42
        _c('RESISTOR', { row: 'h', col: 48, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 51, label: 'Y' })
      ];
      const wires = [
        _w('a', 16, 'TP', 16, '#ef4444'), _w('j', 22, 'BN', 22, '#1e293b'),
        _w('a', 28, 'TP', 28, '#ef4444'), _w('j', 34, 'BN', 34, '#1e293b'),
        _w('a', 40, 'TP', 40, '#ef4444'), _w('j', 46, 'BN', 46, '#1e293b'),
        // S -> NOT(16) and AND2.2A(31)
        _w('i', 5, 'i', 16, '#eab308'),
        _w('h', 5, 'h', 31, '#eab308'),
        // Sbar(17) -> AND1.1A(28)
        _w('g', 17, 'g', 28, '#f97316'),
        // I0(8) -> AND1.1B(29)
        _w('g', 8, 'g', 29, '#3b82f6'),
        // I1(11) -> AND2.2B(32)
        _w('i', 11, 'i', 32, '#a855f7'),
        // AND1(30) & AND2(33) -> OR(40,41)
        _w('g', 30, 'g', 40, '#22c55e'),
        _w('h', 33, 'h', 41, '#22c55e'),
        // OR(42) -> LED Y
        _w('g', 42, 'g', 48, '#22c55e'),
        _w('j', 52, 'BN', 52, '#1e293b')
      ];
      return { components, wires, bottomRailMode: 'digital' };
    }
  },

  // ==================== LAB 11.2: MUX 4-1 ====================
  lab11_2: {
    title: 'Lab 11.2: Bộ chọn kênh MUX 4-1',
    note: 'Chọn kênh bằng <b>S1, S0</b>: <code>00→I0</code>, <code>01→I1</code>, <code>10→I2</code>, <code>11→I3</code>. Xây dựng từ 74LS04 (NOT), 2× 74LS08 (AND), và 74LS32 (OR 4 đầu vào).',
    build: () => {
      // 74LS04 at col 15: 1A=f15(S1)->1Y=f16(S1bar); 2A=f17(S0)->2Y=f18(S0bar); VCC=e15, GND=f21
      // 74LS08 #1 (AND1) at col 24: select minterms M0..M3
      //   G1: 1A=f24(S1bar), 1B=f25(S0bar) -> 1Y=f26 (M0)
      //   G2: 2A=f27(S1bar), 2B=f28(S0)    -> 2Y=f29 (M1)
      //   G3: 3A=e29(S1),    3B=e28(S0bar) -> 3Y=e30 (M2)
      //   G4: 4A=e26(S1),    4B=e25(S0)    -> 4Y=e27 (M3)
      // 74LS08 #2 (AND2) at col 34: M0..M3 AND I0..I3
      //   G1: 1A=f34(M0), 1B=f35(I0) -> 1Y=f36 (T0)
      //   G2: 2A=f37(M1), 2B=f38(I1) -> 2Y=f39 (T1)
      //   G3: 3A=e39(M2), 3B=e38(I2) -> 3Y=e40 (T2)
      //   G4: 4A=e36(M3), 4B=e35(I3) -> 4Y=e37 (T3)
      // 74LS32 (OR4) at col 44:
      //   G1: 1A=f44(T0), 1B=f45(T1) -> 1Y=f46 (O1)
      //   G2: 2A=f47(T2), 2B=f48(T3) -> 2Y=f49 (O2)
      //   G3: 3A=e49(O1), 3B=e48(O2) -> 3Y=e50 (Y)
      const components = [
        _c('LOGIC_IN', { row: 'a', col: 4, state: 0, label: 'S1' }),
        _c('LOGIC_IN', { row: 'a', col: 7, state: 1, label: 'S0' }),
        _c('LOGIC_IN', { row: 'j', col: 3, state: 0, label: 'I0' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 1, label: 'I1' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 0, label: 'I2' }),
        _c('LOGIC_IN', { row: 'j', col: 12, state: 1, label: 'I3' }),
        _c('74LS04', { row: 'e', col: 15 }),
        _c('74LS08', { row: 'e', col: 24, label: 'AND1' }),
        _c('74LS08', { row: 'e', col: 34, label: 'AND2' }),
        _c('74LS32', { row: 'e', col: 44, label: 'OR4' }),
        _c('RESISTOR', { row: 'c', col: 53, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: 'c', col: 56, label: 'Y' })
      ];
      const wires = [
        // Power
        _w('a', 15, 'TP', 15, '#ef4444'), _w('j', 21, 'BN', 21, '#1e293b'),
        _w('a', 24, 'TP', 24, '#ef4444'), _w('j', 30, 'BN', 30, '#1e293b'),
        _w('a', 34, 'TP', 34, '#ef4444'), _w('j', 40, 'BN', 40, '#1e293b'),
        _w('a', 44, 'TP', 44, '#ef4444'), _w('j', 50, 'BN', 50, '#1e293b'),

        // S1 (U_4) -> NOT1(f15), AND1.3A(e29), AND1.4A(e26)
        _w('b', 4, 'g', 15, '#eab308'),
        _w('c', 4, 'c', 26, '#eab308'),
        _w('c', 26, 'c', 29, '#eab308'),
        // S0 (U_7) -> NOT2(f17), AND1.2B(f28), AND1.4B(e25)
        _w('b', 7, 'g', 17, '#3b82f6'),
        _w('d', 7, 'd', 25, '#3b82f6'),
        _w('h', 17, 'h', 28, '#3b82f6'),
        // S1bar (f16) -> AND1.1A(f24), AND1.2A(f27)
        _w('g', 16, 'g', 24, '#f97316'),
        _w('g', 24, 'g', 27, '#f97316'),
        // S0bar (f18) -> AND1.1B(f25), AND1.3B(e28)
        _w('i', 18, 'i', 25, '#a855f7'),
        _w('g', 18, 'd', 28, '#a855f7'),

        // M0..M3 -> AND2
        _w('g', 26, 'g', 34, '#22c55e'), // M0
        _w('h', 29, 'h', 37, '#22c55e'), // M1
        _w('c', 30, 'c', 39, '#22c55e'), // M2
        _w('b', 27, 'b', 36, '#22c55e'), // M3

        // I0..I3 -> AND2
        _w('i', 3, 'i', 35, '#f8fafc'),  // I0
        _w('h', 6, 'h', 38, '#f8fafc'),  // I1
        _w('g', 9, 'd', 38, '#f8fafc'),  // I2
        _w('g', 12, 'd', 35, '#f8fafc'), // I3

        // T0..T3 -> OR4
        _w('g', 36, 'g', 44, '#eab308'), // T0
        _w('h', 39, 'h', 45, '#eab308'), // T1
        _w('d', 40, 'g', 47, '#3b82f6'), // T2
        _w('c', 37, 'g', 48, '#3b82f6'), // T3

        // O1(f46)->e49, O2(f49)->e48
        _w('g', 46, 'd', 49, '#22c55e'),
        _w('g', 49, 'd', 48, '#22c55e'),

        // Y(e50) -> Resistor(c53..56) -> LED(c56,57) -> GND
        _w('c', 50, 'c', 53, '#22c55e'),
        _w('a', 57, 'TN', 57, '#1e293b')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        probes: {
          ch1: { row: 'd', col: 4 },  // S1
          ch2: { row: 'c', col: 7 },  // S0
          ch3: { row: 'c', col: 50 }  // Y
        }
      };
    }
  },

  // ==================== LAB 12: 4-BIT ADDER-SUBTRACTOR + 7-SEG ====================
  lab12: {
    title: 'Lab 12: Bộ cộng-trừ 4-bit + LED 7-thanh',
    note: '<b>A = A3A2A1A0</b> (mặc định 0101 = 5), <b>B = B3B2B1B0</b> (0011 = 3). Click <b>Sub</b>: 0 = Cộng (5+3=<b>8</b>), 1 = Trừ (5−3=<b>2</b>)!',
    build: () => {
      // 74LS86 at col 14 (4 XOR for B0..B3 ^ Sub)
      // 74LS83 at col 26 (VCC=5->f30, GND=12->e30; A1=e32, A2=f33, A3=f28, A4=f26; B1=e31, B2=f32, B3=f29, B4=e26; C0=e29; S1=e33, S2=f31, S3=f27, S4=e27)
      // 74LS247 at col 39 (VCC=e39, GND=f46; A=f45, B=f39, C=f40, D=f44; a=e42, b=e43, c=e44, d=e45, e=e46, f=e40, g=e41)
      // SEG7_CA at col 53 (f53=e, f54=d, f55=COM, f56=c, f57=dp | e53=g, e54=f, e55=COM, e56=a, e57=b)
      const components = [
        // A0..A3 (top)
        _c('LOGIC_IN', { row: 'a', col: 3, state: 1, label: 'A0' }),
        _c('LOGIC_IN', { row: 'a', col: 5, state: 0, label: 'A1' }),
        _c('LOGIC_IN', { row: 'a', col: 7, state: 1, label: 'A2' }),
        _c('LOGIC_IN', { row: 'a', col: 9, state: 0, label: 'A3' }),
        // B0..B3 (bottom)
        _c('LOGIC_IN', { row: 'j', col: 3, state: 1, label: 'B0' }),
        _c('LOGIC_IN', { row: 'j', col: 5, state: 1, label: 'B1' }),
        _c('LOGIC_IN', { row: 'j', col: 7, state: 0, label: 'B2' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 0, label: 'B3' }),
        // Add/Sub mode (0=Add, 1=Sub)
        _c('LOGIC_IN', { row: 'j', col: 11, state: 0, label: 'Sub' }),
        // ICs
        _c('74LS86', { row: 'e', col: 14 }),
        _c('74LS83', { row: 'e', col: 26 }),
        _c('74LS247', { row: 'e', col: 39 }),
        _c('SEG7_CA', { row: 'e', col: 53 }),
        // 330 ohm resistor on SEG7 COM+ to +5V
        _c('RESISTOR', { row: 'b', col: 55, span: 3, resistance: 330 })
      ];
      const wires = [
        // Power for 74LS86 (VCC=e14, GND=f20)
        _w('a', 14, 'TP', 14, '#ef4444'), _w('j', 20, 'BN', 20, '#1e293b'),
        // Power for 74LS83 (VCC=pin5=f30, GND=pin12=e30)
        _w('j', 30, 'BP', 30, '#ef4444'), _w('a', 30, 'TN', 30, '#1e293b'),
        // Power for 74LS247 (VCC=e39, GND=f46)
        _w('a', 39, 'TP', 39, '#ef4444'), _w('j', 46, 'BN', 46, '#1e293b'),
        // SEG7 COM+ resistor (U_55 -> U_58 -> +5V)
        _w('a', 58, 'TP', 58, '#ef4444'),

        // Sub (L_11) -> all 4 XOR second inputs (f15, f18, e18, e15) + 74LS83 C0 (pin13 = e29)
        _w('i', 11, 'i', 15, '#a855f7'),
        _w('i', 15, 'i', 18, '#a855f7'),
        _w('h', 11, 'd', 18, '#a855f7'),
        _w('c', 18, 'c', 15, '#a855f7'),
        _w('b', 15, 'b', 29, '#a855f7'), // C0 = pin 13 (e29)

        // B0..B3 -> XOR gates: B0->1A(f14), B1->2A(f17), B2->3A(e19), B3->4A(e16)
        _w('i', 3, 'i', 14, '#3b82f6'),
        _w('h', 5, 'h', 17, '#3b82f6'),
        _w('g', 7, 'd', 19, '#3b82f6'),
        _w('g', 9, 'd', 16, '#3b82f6'),

        // XOR outs -> 74LS83 B1..B4:
        // 1Y(f16)->B1(pin11=e31), 2Y(f19)->B2(pin7=f32), 3Y(e20)->B3(pin4=f29), 4Y(e17)->B4(pin16=e26)
        _w('g', 16, 'c', 31, '#3b82f6'),
        _w('g', 19, 'g', 32, '#3b82f6'),
        _w('d', 20, 'g', 29, '#3b82f6'),
        _w('b', 17, 'b', 26, '#3b82f6'),

        // A0..A3 -> 74LS83 A1..A4:
        // A0(U_3)->A1(pin10=e32), A1(U_5)->A2(pin8=f33), A2(U_7)->A3(pin3=f28), A3(U_9)->A4(pin1=f26)
        _w('b', 3, 'b', 32, '#eab308'),
        _w('c', 5, 'h', 33, '#eab308'),
        _w('c', 7, 'h', 28, '#eab308'),
        _w('d', 9, 'h', 26, '#eab308'),

        // 74LS83 Sums -> 74LS247 BCD inputs (A=f45, B=f39, C=f40, D=f44)
        // S1(pin9=e33)->A(f45), S2(pin6=f31)->B(f39), S3(pin2=f27)->C(f40), S4(pin15=e27)->D(f44)
        _w('c', 33, 'g', 45, '#22c55e'),
        _w('i', 31, 'i', 39, '#22c55e'),
        _w('h', 27, 'h', 40, '#22c55e'),
        _w('c', 27, 'g', 44, '#22c55e'),

        // 74LS247 outputs (a=e42, b=e43, c=e44, d=e45, e=e46, f=e40, g=e41) -> SEG7_CA (col 53)
        // SEG7: a=e56, b=e57, c=f56, d=f54, e=f53, f=e54, g=e53
        _w('b', 42, 'b', 56, '#f97316'), // a
        _w('c', 43, 'c', 57, '#f97316'), // b
        _w('d', 44, 'g', 56, '#f97316'), // c
        _w('d', 45, 'g', 54, '#f97316'), // d
        _w('c', 46, 'g', 53, '#f97316'), // e
        _w('a', 40, 'a', 54, '#f97316'), // f
        _w('b', 41, 'b', 53, '#f97316')  // g
      ];
      return { components, wires, bottomRailMode: 'digital' };
    }
  },

  // ==================== LAB 13.1: D FLIP-FLOP FROM NAND + NOT ====================
  lab13_1: {
    title: 'Lab 13.1: Flip-Flop D từ 74LS00 + 74LS04',
    note: 'Đặt mức <b>D</b> (0 hoặc 1), sau đó click giữ nút <b>CLK</b> (hoặc đổi CLK lên 1) để chốt dữ liệu ra <b>Q</b> và <b>Q̅</b>.',
    build: () => {
      // 74LS04 at col 16: 1A=f16 (D), 1Y=f17 (Dbar)
      // 74LS00 at col 28:
      //   G1: 1A=f28(D), 1B=f29(CLK) -> 1Y=f30 (Sbar)
      //   G2: 2A=f31(Dbar), 2B=f32(CLK) -> 2Y=f33 (Rbar)
      //   G3: 3A=e33(Sbar), 3B=e32(Qbar) -> 3Y=e34 (Q)
      //   G4: 4A=e30(Rbar), 4B=e29(Q) -> 4Y=e31 (Qbar)
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 7, state: 1, label: 'D' }),
        _c('LOGIC_IN', { row: 'j', col: 11, state: 0, label: 'CLK' }),
        _c('74LS04', { row: 'e', col: 16 }),
        _c('74LS00', { row: 'e', col: 28 }),
        _c('RESISTOR', { row: 'c', col: 42, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: 'c', col: 45, label: 'Q' }),
        _c('RESISTOR', { row: 'h', col: 42, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: 'h', col: 45, label: 'Q̄' })
      ];
      const wires = [
        _w('a', 16, 'TP', 16, '#ef4444'), _w('j', 22, 'BN', 22, '#1e293b'),
        _w('a', 28, 'TP', 28, '#ef4444'), _w('j', 34, 'BN', 34, '#1e293b'),
        // D -> NOT(f16) & G1.1A(f28)
        _w('i', 7, 'i', 16, '#eab308'),
        _w('h', 7, 'h', 28, '#eab308'),
        // Dbar(f17) -> G2.2A(f31)
        _w('g', 17, 'g', 31, '#f97316'),
        // CLK(L_11) -> G1.1B(f29) & G2.2B(f32)
        _w('i', 11, 'i', 29, '#3b82f6'),
        _w('i', 29, 'i', 32, '#3b82f6'),
        // Sbar(f30) -> G3.3A(e33)
        _w('g', 30, 'd', 33, '#22c55e'),
        // Rbar(f33) -> G4.4A(e30)
        _w('g', 33, 'd', 30, '#a855f7'),
        // Cross-coupling: Q(e34) -> G4.4B(e29), Qbar(e31) -> G3.3B(e32)
        _w('b', 34, 'b', 29, '#22c55e'),
        _w('c', 31, 'c', 32, '#eab308'),
        // LEDs
        _w('c', 34, 'c', 42, '#22c55e'),
        _w('a', 46, 'TN', 46, '#1e293b'),
        _w('d', 31, 'g', 42, '#eab308'),
        _w('j', 46, 'BN', 46, '#1e293b')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        probes: { ch1: { row: 'g', col: 7 }, ch2: { row: 'g', col: 11 }, ch3: { row: 'c', col: 34 } }
      };
    }
  },

  // ==================== LAB 13.2: J-K FLIP-FLOP FROM 74LS08 + 74LS00 ====================
  lab13_2: {
    title: 'Lab 13.2: Flip-Flop J-K từ 74LS08 + 74LS00',
    note: 'Sơ đồ Hình 2 Lab 13: 2 cổng AND (74LS08) + 4 cổng NAND (74LS00). Đặt <b>J, K</b> rồi bật <b>CLK = 1</b> (rồi về 0) để kiểm tra bảng thật: <code>00</code> giữ, <code>10</code> Set (Q=1), <code>01</code> Reset (Q=0), <code>11</code> Toggle.',
    build: () => {
      // 74LS08 at col 17: 1A=f17(J), 1B=f18(Qbar)->1Y=f19; 2A=f20(K), 2B=f21(Q)->2Y=f22; VCC=e17, GND=f23
      // 74LS00 at col 29:
      //   G1: 1A=f29(J.Qbar), 1B=f30(CLK) -> 1Y=f31 (Sbar)
      //   G2: 2A=f32(K.Q),    2B=f33(CLK) -> 2Y=f34 (Rbar)
      //   G3: 3A=e34(Sbar),   3B=e33(Qbar)-> 3Y=e35 (Q)
      //   G4: 4A=e31(Rbar),   4B=e30(Q)   -> 4Y=e32 (Qbar)
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 5, state: 1, label: 'J' }),
        _c('LOGIC_IN', { row: 'j', col: 8, state: 0, label: 'CLK' }),
        _c('LOGIC_IN', { row: 'j', col: 11, state: 0, label: 'K' }),
        _c('74LS08', { row: 'e', col: 17 }),
        _c('74LS00', { row: 'e', col: 29 }),
        _c('RESISTOR', { row: 'c', col: 43, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: 'c', col: 46, label: 'Q' }),
        _c('RESISTOR', { row: 'h', col: 43, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: 'h', col: 46, label: 'Q̄' })
      ];
      const wires = [
        // Power
        _w('a', 17, 'TP', 17, '#ef4444'), _w('j', 23, 'BN', 23, '#1e293b'),
        _w('a', 29, 'TP', 29, '#ef4444'), _w('j', 35, 'BN', 35, '#1e293b'),

        // J -> AND1.1A(f17), K -> AND2.2A(f20)
        _w('i', 5, 'i', 17, '#eab308'),
        _w('h', 11, 'h', 20, '#f97316'),

        // CLK -> NAND1.1B(f30) & NAND2.2B(f33)
        _w('g', 8, 'g', 30, '#3b82f6'),
        _w('i', 30, 'i', 33, '#3b82f6'),

        // AND outs -> NAND1.1A(f29) & NAND2.2A(f32)
        _w('g', 19, 'g', 29, '#eab308'),
        _w('h', 22, 'h', 32, '#f97316'),

        // Sbar(f31) -> G3.3A(e34); Rbar(f34) -> G4.4A(e31)
        _w('g', 31, 'd', 34, '#22c55e'),
        _w('g', 34, 'd', 31, '#a855f7'),

        // Cross-coupling: Q(e35) -> G4.4B(e30) & AND2.2B(f21); Qbar(e32) -> G3.3B(e33) & AND1.1B(f18)
        _w('b', 35, 'b', 30, '#22c55e'),
        _w('a', 35, 'g', 21, '#22c55e'),
        _w('c', 32, 'c', 33, '#eab308'),
        _w('d', 32, 'g', 18, '#eab308'),

        // LEDs
        _w('c', 35, 'c', 43, '#22c55e'), _w('a', 47, 'TN', 47, '#1e293b'),
        _w('d', 32, 'g', 43, '#eab308'), _w('j', 47, 'BN', 47, '#1e293b')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        probes: {
          ch1: { row: 'g', col: 5 },  // J
          ch2: { row: 'g', col: 11 }, // K
          ch3: { row: 'h', col: 8 },  // CLK
          ch4: { row: 'c', col: 35 }, // Q
          ch5: { row: 'b', col: 32 }  // Qbar
        }
      };
    }
  },

  // ==================== LAB 14.1: 4-BIT ASYNC COUNTER (2x 74LS74 + 74LS247) ====================
  lab14_1: {
    title: 'Lab 14.1: Bộ đếm không đồng bộ 4-bit (74LS74)',
    note: 'Bấm nút <b>CHẠY</b> (hoặc <b>⚡ 1 Xung</b>) trên Máy phát xung (CLK) bên dưới để xem bộ đếm chạy 0 → 9 → ... trên LED 7-thanh!',
    build: () => {
      // IC1 74LS74 at col 8 (FF0: CLR=f8, D=f9, CLK=f10, PRE=f11, Q=f12, Qbar=f13; GND=f14; FF1: Qbar=e14, Q=e13, PRE=e12, CLK=e11, D=e10, CLR=e9; VCC=e8)
      // IC2 74LS74 at col 20 (FF2: CLR=f20, D=f21, CLK=f22, PRE=f23, Q=f24, Qbar=f25; GND=f26; FF3: Qbar=e26, Q=e25, PRE=e24, CLK=e23, D=e22, CLR=e21; VCC=e20)
      // 74LS247 at col 34 (VCC=e34, GND=f41; A=f40, B=f34, C=f35, D=f39; a=e37, b=e38, c=e39, d=e40, e=e41, f=e35, g=e36)
      // SEG7_CA at col 48
      const components = [
        _c('74LS74', { row: 'e', col: 8, label: 'FF0/1' }),
        _c('74LS74', { row: 'e', col: 20, label: 'FF2/3' }),
        _c('74LS247', { row: 'e', col: 34 }),
        _c('SEG7_CA', { row: 'e', col: 48 }),
        _c('RESISTOR', { row: 'b', col: 50, span: 3, resistance: 330 })
      ];
      const wires = [
        // Power
        _w('a', 8, 'TP', 8, '#ef4444'), _w('j', 14, 'BN', 14, '#1e293b'),
        _w('a', 20, 'TP', 20, '#ef4444'), _w('j', 26, 'BN', 26, '#1e293b'),
        _w('a', 34, 'TP', 34, '#ef4444'), _w('j', 41, 'BN', 41, '#1e293b'),
        _w('a', 53, 'TP', 53, '#ef4444'),

        // Tie all PREbar & CLRbar to +5V
        _w('j', 8, 'BP', 8, '#ef4444'), _w('j', 11, 'BP', 11, '#ef4444'),
        _w('a', 9, 'TP', 9, '#ef4444'), _w('a', 12, 'TP', 12, '#ef4444'),
        _w('j', 20, 'BP', 20, '#ef4444'), _w('j', 23, 'BP', 23, '#ef4444'),
        _w('a', 21, 'TP', 21, '#ef4444'), _w('a', 24, 'TP', 24, '#ef4444'),

        // Toggle feedback D = Qbar for all 4 FFs
        _w('g', 13, 'g', 9, '#eab308'),  // FF0: Qbar(f13) -> D(f9)
        _w('c', 14, 'c', 10, '#eab308'), // FF1: Qbar(e14) -> D(e10)
        _w('g', 25, 'g', 21, '#eab308'), // FF2: Qbar(f25) -> D(f21)
        _w('c', 26, 'c', 22, '#eab308'), // FF3: Qbar(e26) -> D(e22)

        // Ripple clocks: Q0bar(f13) -> FF1.CLK(e11), Q1bar(e14) -> FF2.CLK(f22), Q2bar(f25) -> FF3.CLK(e23)
        _w('h', 13, 'd', 11, '#3b82f6'),
        _w('d', 14, 'g', 22, '#3b82f6'),
        _w('h', 25, 'd', 23, '#3b82f6'),

        // Q0(f12)->A(f40), Q1(e13)->B(f34), Q2(f24)->C(f35), Q3(e25)->D(f39)
        _w('i', 12, 'i', 40, '#22c55e'),
        _w('b', 13, 'g', 34, '#22c55e'),
        _w('h', 24, 'h', 35, '#22c55e'),
        _w('b', 25, 'g', 39, '#22c55e'),

        // 74LS247 -> SEG7_CA
        _w('b', 37, 'b', 51, '#f97316'), // a
        _w('c', 38, 'c', 52, '#f97316'), // b
        _w('d', 39, 'g', 51, '#f97316'), // c
        _w('d', 40, 'g', 49, '#f97316'), // d
        _w('c', 41, 'g', 48, '#f97316'), // e
        _w('a', 35, 'a', 49, '#f97316'), // f
        _w('b', 36, 'b', 48, '#f97316')  // g
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 10 }, // FF0.CLK (chân 3 của FF0/1)
        probes: {
          ch1: { row: 'j', col: 10 }, // CLK (cùng cột 10, không che nhãn CLK)
          ch2: { row: 'g', col: 12 }, // Q0
          ch3: { row: 'b', col: 13 }, // Q1
          ch4: { row: 'g', col: 24 }, // Q2
          ch5: { row: 'c', col: 25 }  // Q3 (chân 9 của FF2/3)
        }
      };
    }
  },

  // ==================== LAB 14.2: EVEN / ODD COUNTER (2x 74LS76 + 74LS00 + 74LS08 + 74LS247) ====================
  lab14_2: {
    title: 'Lab 14.2: Bộ đếm đồng bộ chẵn/lẻ 4-bit (2× 74LS76)',
    note: 'Thiết kế đồng bộ đủ <b>4 J-K FF (2× 74LS76)</b> + <b>74LS00</b> + <b>74LS08</b> (đúng bộ linh kiện Lab 14):<br>• <b>FF0 chốt M (Lẻ/Ch)</b>: <i>J0 = M, K0 = M̅ (74LS00)</i> — cả 4 bit Q3Q2Q1Q0 chỉ đổi theo xung <b>CLK</b> chung!<br>• <b>FF1–FF3 đếm MOD-5</b>: <i>J1=Q3̄, K1=1; J2=K2=Q1; J3=Q1·Q2 (74LS08), K3=1</i>.<br>• <b>Lẻ/Ch = 0</b>: <code>0→2→4→6→8→0</code> | <b>Lẻ/Ch = 1</b>: <code>1→3→5→7→9→1</code>.',
    build: () => {
      // IC1 74LS76 (JK0/1) at col 8 (cols 8..15):
      //   f: 1=1CLK(8), 2=1PRE(9), 3=1CLR(10), 4=1J(11), 5=VCC(12), 6=2CLK(13), 7=2PRE(14), 8=2CLR(15)
      //   e: 16=1K(8), 15=1Q=Q0(9), 14=1Qbar(10), 13=GND(11), 12=2K(12), 11=2Q=Q1(13), 10=2Qbar(14), 9=2J(15)
      // IC2 74LS76 (JK2/3) at col 18 (cols 18..25):
      //   f: 1=1CLK(18), 2=1PRE(19), 3=1CLR(20), 4=1J(21), 5=VCC(22), 6=2CLK(23), 7=2PRE(24), 8=2CLR(25)
      //   e: 16=1K(18), 15=1Q=Q2(19), 14=1Qbar(20), 13=GND(21), 12=2K(22), 11=2Q=Q3(23), 10=2Qbar=Q3bar(24), 9=2J(25)
      // IC3 74LS00 (NAND -> Mbar) at col 27: VCC=e27, GND=f33; 1A=f27, 1B=f28 -> 1Y=f29
      // IC4 74LS08 (AND -> Q1.Q2) at col 35: VCC=e35, GND=f41; 1A=f35, 1B=f36 -> 1Y=f37
      // IC5 74LS247 at col 43: VCC=e43, GND=f50; B=f43, C=f44, D=f48, A=f49; f=e44, g=e45, a=e46, b=e47, c=e48, d=e49, e=e50
      // SEG7_CA at col 53: f53=e, f54=d, f55=COM, f56=c, f57=dp | e53=g, e54=f, e55=COM, e56=a, e57=b
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 4, state: 0, label: 'Lẻ/Ch' }),
        _c('74LS76', { row: 'e', col: 8, label: 'JK0/1' }),
        _c('74LS76', { row: 'e', col: 18, label: 'JK2/3' }),
        _c('74LS00', { row: 'e', col: 27 }),
        _c('74LS08', { row: 'e', col: 35 }),
        _c('74LS247', { row: 'e', col: 43 }),
        _c('SEG7_CA', { row: 'e', col: 53 }),
        _c('RESISTOR', { row: 'b', col: 55, span: 3, resistance: 330 })
      ];
      const wires = [
        // Power
        _w('j', 12, 'BP', 12, '#ef4444'), _w('a', 11, 'TN', 11, '#1e293b'),
        _w('j', 22, 'BP', 22, '#ef4444'), _w('a', 21, 'TN', 21, '#1e293b'),
        _w('a', 27, 'TP', 27, '#ef4444'), _w('j', 33, 'BN', 33, '#1e293b'),
        _w('a', 35, 'TP', 35, '#ef4444'), _w('j', 41, 'BN', 41, '#1e293b'),
        _w('a', 43, 'TP', 43, '#ef4444'), _w('j', 50, 'BN', 50, '#1e293b'),
        _w('a', 58, 'TP', 58, '#ef4444'),

        // Tie all PREbar, CLRbar, K1(e12), K3(e22) to +5V
        _w('j', 9, 'BP', 9, '#ef4444'), _w('j', 10, 'BP', 10, '#ef4444'),
        _w('j', 14, 'BP', 14, '#ef4444'), _w('j', 15, 'BP', 15, '#ef4444'),
        _w('j', 19, 'BP', 19, '#ef4444'), _w('j', 20, 'BP', 20, '#ef4444'),
        _w('j', 24, 'BP', 24, '#ef4444'), _w('j', 25, 'BP', 25, '#ef4444'),
        _w('a', 12, 'TP', 12, '#ef4444'), // K1 = 1
        _w('a', 22, 'TP', 22, '#ef4444'), // K3 = 1

        // Synchronous common CLK to all 4 J-K FFs: f8 -> f13 -> f18 -> f23
        _w('h', 8, 'h', 13, '#3b82f6'),
        _w('h', 13, 'h', 18, '#3b82f6'),
        _w('h', 18, 'h', 23, '#3b82f6'),

        // FF0 (chốt M): J0(f11) = M(L_4); M -> NAND(f27,f28) -> Mbar(f29) -> K0(e8)
        _w('i', 4, 'i', 11, '#f8fafc'),
        _w('i', 11, 'i', 27, '#f8fafc'),
        _w('g', 27, 'g', 28, '#f8fafc'),
        _w('g', 29, 'd', 8, '#a855f7'),

        // FF1: J1(e15) = Q3bar(e24)
        _w('c', 24, 'c', 15, '#a855f7'),

        // FF2: J2(f21) = K2(e18) = Q1(e13)
        _w('c', 13, 'c', 18, '#eab308'),
        _w('d', 18, 'g', 21, '#eab308'),

        // FF3: J3(e25) = Q1(e13) AND Q2(e19) via 74LS08 (1A=f35, 1B=f36 -> 1Y=f37)
        _w('d', 13, 'g', 35, '#eab308'),
        _w('d', 19, 'g', 36, '#22c55e'),
        _w('g', 37, 'd', 25, '#f97316'),

        // BCD outputs Q0..Q3 -> 74LS247 (A=f49, B=f43, C=f44, D=f48)
        _w('d', 9, 'g', 49, '#22c55e'),  // Q0 -> A
        _w('h', 35, 'h', 43, '#22c55e'), // Q1 -> B
        _w('i', 36, 'i', 44, '#22c55e'), // Q2 -> C
        _w('d', 23, 'g', 48, '#22c55e'), // Q3 -> D

        // 74LS247 -> SEG7_CA (col 53)
        _w('b', 46, 'b', 56, '#f97316'), // a
        _w('c', 47, 'c', 57, '#f97316'), // b
        _w('d', 48, 'g', 56, '#f97316'), // c
        _w('d', 49, 'g', 54, '#f97316'), // d
        _w('c', 50, 'g', 53, '#f97316'), // e
        _w('a', 44, 'a', 54, '#f97316'), // f
        _w('b', 45, 'b', 53, '#f97316')  // g
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 8 }, // Common CLK
        probes: {
          ch1: { row: 'j', col: 8 },  // CLK
          ch2: { row: 'b', col: 9 },  // Q0 (FF0)
          ch3: { row: 'b', col: 13 }, // Q1 (FF1)
          ch4: { row: 'b', col: 19 }, // Q2 (FF2)
          ch5: { row: 'b', col: 23 }  // Q3 (FF3)
        }
      };
    }
  },

  // ==================== LAB 15.1: 4-BIT SISO SHIFT REGISTER ====================
  lab15_1: {
    title: 'Lab 15.1: Thanh ghi dịch 4-bit SISO (74LS74)',
    note: 'Chọn bit <b>Data</b> (0/1) rồi nhấn <b>⚡ 1 Xung</b> (hoặc <b>CHẠY</b>) trên máy phát xung CLK để quan sát bit dịch từ <b>Q0 → Q1 → Q2 → Q3</b>. Bấm <b>CLR̄ = 0</b> để xóa.',
    build: () => {
      const components = [
        _c('LOGIC_IN', { row: 'j', col: 5, state: 1, label: 'Data' }),
        _c('LOGIC_IN', { row: 'a', col: 5, state: 1, label: 'CLR̄' }),
        _c('74LS74', { row: 'e', col: 11, label: 'FF0/1' }),
        _c('74LS74', { row: 'e', col: 23, label: 'FF2/3' }),
        // 4 output LEDs Q0..Q3
        _c('RESISTOR', { row: 'h', col: 36, span: 2, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 38, label: 'Q0' }),
        _c('RESISTOR', { row: 'h', col: 42, span: 2, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 44, label: 'Q1' }),
        _c('RESISTOR', { row: 'h', col: 48, span: 2, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 50, label: 'Q2' }),
        _c('RESISTOR', { row: 'h', col: 54, span: 2, resistance: 330 }),
        _c('LED_RED', { row: 'h', col: 56, label: 'Q3' })
      ];
      const wires = [
        // Power
        _w('a', 11, 'TP', 11, '#ef4444'), _w('j', 17, 'BN', 17, '#1e293b'),
        _w('a', 23, 'TP', 23, '#ef4444'), _w('j', 29, 'BN', 29, '#1e293b'),
        // PREbar = +5V
        _w('j', 14, 'BP', 14, '#ef4444'), _w('a', 15, 'TP', 15, '#ef4444'),
        _w('j', 26, 'BP', 26, '#ef4444'), _w('a', 27, 'TP', 27, '#ef4444'),
        // Common CLRbar (U_5) -> f11, e12, f23, e24
        _w('b', 5, 'b', 12, '#a855f7'),
        _w('c', 12, 'g', 11, '#a855f7'),
        _w('b', 12, 'b', 24, '#a855f7'),
        _w('c', 24, 'g', 23, '#a855f7'),
        // Common CLK: FF0.CLK(f13), FF1.CLK(e14), FF2.CLK(f25), FF3.CLK(e26)
        _w('h', 13, 'd', 14, '#3b82f6'),
        _w('c', 14, 'g', 25, '#3b82f6'),
        _w('h', 25, 'd', 26, '#3b82f6'),
        // Data chain: Data(L_5)->FF0.D(f12), FF0.Q(f15)->FF1.D(e13), FF1.Q(e16)->FF2.D(f24), FF2.Q(f27)->FF3.D(e25)
        _w('i', 5, 'i', 12, '#eab308'),
        _w('g', 15, 'd', 13, '#22c55e'),
        _w('d', 16, 'g', 24, '#22c55e'),
        _w('g', 27, 'd', 25, '#22c55e'),
        // Q0..Q3 to LEDs
        _w('h', 15, 'g', 36, '#22c55e'), _w('j', 39, 'BN', 39, '#1e293b'),
        _w('c', 16, 'g', 42, '#22c55e'), _w('j', 45, 'BN', 45, '#1e293b'),
        _w('h', 27, 'g', 48, '#22c55e'), _w('j', 51, 'BN', 51, '#1e293b'),
        _w('c', 28, 'g', 54, '#ef4444'), _w('j', 57, 'BN', 57, '#1e293b')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 13 },
        probes: {
          ch1: { row: 'j', col: 13 }, // CLK
          ch2: { row: 'g', col: 15 }, // Q0
          ch3: { row: 'c', col: 16 }, // Q1
          ch4: { row: 'g', col: 27 }, // Q2
          ch5: { row: 'c', col: 28 }  // Q3
        }
      };
    }
  },

  // ==================== LAB 15.2: 4-BIT PISO SHIFT REGISTER (74LS157 + 2x 74LS74) ====================
  lab15_2: {
    title: 'Lab 15.2: Thanh ghi dịch 4-bit PISO (74LS157 + 74LS74)',
    note: '• Đặt <b>Sh/Ld = 0</b> (Nạp song song), chọn <b>D0..D3</b> rồi nhấn <b>⚡ 1 Xung</b> để nạp cả 4 bit vào Q0..Q3.<br>• Đổi <b>Sh/Ld = 1</b> (Dịch), nhấn <b>⚡ 1 Xung</b> để dịch nối tiếp từ <b>Ser → Q0 → Q1 → Q2 → Q3 (Out)</b>.',
    build: () => {
      // 74LS157 at col 14 (cols 14..21):
      //   f: 1=S(14), 2=I0a(15), 3=I1a(16), 4=Za(17), 5=I0b(18), 6=I1b(19), 7=Zb(20), 8=GND(21)
      //   e: 16=VCC(14), 15=Ebar(15), 14=I0c(16), 13=I1c(17), 12=Zc(18), 11=I0d(19), 10=I1d(20), 9=Zd(21)
      // 74LS74 #1 (FF0/1) at col 24 (cols 24..30):
      //   f: CLR0=24, D0=25, CLK0=26, PRE0=27, Q0=28, Q0bar=29, GND=30
      //   e: VCC=24, CLR1=25, D1=26, CLK1=27, PRE1=28, Q1=29, Q1bar=30
      // 74LS74 #2 (FF2/3) at col 33 (cols 33..39):
      //   f: CLR2=33, D2=34, CLK2=35, PRE2=36, Q2=37, Q2bar=38, GND=39
      //   e: VCC=33, CLR3=34, D3=35, CLK3=36, PRE3=37, Q3=38, Q3bar=39
      const components = [
        // Parallel inputs D0..D3 (top)
        _c('LOGIC_IN', { row: 'a', col: 3, state: 1, label: 'D0' }),
        _c('LOGIC_IN', { row: 'a', col: 5, state: 0, label: 'D1' }),
        _c('LOGIC_IN', { row: 'a', col: 7, state: 1, label: 'D2' }),
        _c('LOGIC_IN', { row: 'a', col: 9, state: 1, label: 'D3' }),
        // Control & Serial inputs (bottom)
        _c('LOGIC_IN', { row: 'j', col: 3, state: 0, label: 'Sh/Ld' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 0, label: 'Ser' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 1, label: 'CLR̄' }),
        // ICs
        _c('74LS157', { row: 'e', col: 14, label: 'MUX' }),
        _c('74LS74', { row: 'e', col: 24, label: 'FF0/1' }),
        _c('74LS74', { row: 'e', col: 33, label: 'FF2/3' }),
        // 4 Output LEDs Q0..Q3
        _c('RESISTOR', { row: 'h', col: 42, span: 2, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 44, label: 'Q0' }),
        _c('RESISTOR', { row: 'h', col: 47, span: 2, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 49, label: 'Q1' }),
        _c('RESISTOR', { row: 'h', col: 52, span: 2, resistance: 330 }),
        _c('LED_GREEN', { row: 'h', col: 54, label: 'Q2' }),
        _c('RESISTOR', { row: 'h', col: 57, span: 2, resistance: 330 }),
        _c('LED_RED', { row: 'h', col: 59, label: 'Out' })
      ];
      const wires = [
        // Power
        _w('a', 14, 'TP', 14, '#ef4444'), _w('j', 21, 'BN', 21, '#1e293b'),
        _w('a', 15, 'TN', 15, '#1e293b'), // 74LS157 Ebar = GND (enabled)
        _w('a', 24, 'TP', 24, '#ef4444'), _w('j', 30, 'BN', 30, '#1e293b'),
        _w('a', 33, 'TP', 33, '#ef4444'), _w('j', 39, 'BN', 39, '#1e293b'),

        // Tie all PREbar to +5V
        _w('j', 27, 'BP', 27, '#ef4444'), _w('a', 28, 'TP', 28, '#ef4444'),
        _w('j', 36, 'BP', 36, '#ef4444'), _w('a', 37, 'TP', 37, '#ef4444'),

        // Sh/Ld(L_3) -> 74LS157 S(f14)
        _w('i', 3, 'i', 14, '#f97316'),
        // Serial In(L_6) -> 74LS157 I1a(f16)
        _w('h', 6, 'h', 16, '#eab308'),

        // Parallel D0..D3 -> 74LS157 I0a(f15), I0b(f18), I0c(e16), I0d(e19)
        _w('b', 3, 'g', 15, '#3b82f6'),  // D0 -> I0a
        _w('c', 5, 'g', 18, '#3b82f6'),  // D1 -> I0b
        _w('b', 7, 'b', 16, '#3b82f6'),  // D2 -> I0c
        _w('c', 9, 'c', 19, '#3b82f6'),  // D3 -> I0d

        // Shift chain Q0..Q2 -> 74LS157 I1b(f19), I1c(e17), I1d(e20)
        _w('h', 28, 'h', 19, '#22c55e'), // Q0(f28) -> I1b(f19)
        _w('b', 29, 'b', 17, '#22c55e'), // Q1(e29) -> I1c(e17)
        _w('g', 37, 'd', 20, '#22c55e'), // Q2(f37) -> I1d(e20)

        // MUX outputs Za..Zd -> FF0..FF3 D pins
        _w('g', 17, 'g', 25, '#eab308'), // Za(f17) -> FF0.D(f25)
        _w('g', 20, 'd', 26, '#eab308'), // Zb(f20) -> FF1.D(e26)
        _w('d', 18, 'g', 34, '#eab308'), // Zc(e18) -> FF2.D(f34)
        _w('c', 21, 'c', 35, '#eab308'), // Zd(e21) -> FF3.D(e35)

        // Common CLRbar (L_9) -> f24, e25, f33, e34
        _w('i', 9, 'i', 24, '#a855f7'),
        _w('g', 24, 'c', 25, '#a855f7'),
        _w('b', 25, 'b', 34, '#a855f7'),
        _w('d', 34, 'g', 33, '#a855f7'),

        // Common CLK: FF0.CLK(f26) -> FF1.CLK(e27) -> FF2.CLK(f35) -> FF3.CLK(e36)
        _w('h', 26, 'd', 27, '#3b82f6'),
        _w('c', 27, 'g', 35, '#3b82f6'),
        _w('h', 35, 'd', 36, '#3b82f6'),

        // Q0..Q3 to LEDs
        _w('i', 28, 'g', 42, '#22c55e'), _w('j', 45, 'BN', 45, '#1e293b'),
        _w('c', 29, 'g', 47, '#22c55e'), _w('j', 50, 'BN', 50, '#1e293b'),
        _w('i', 37, 'g', 52, '#22c55e'), _w('j', 55, 'BN', 55, '#1e293b'),
        _w('c', 38, 'g', 57, '#ef4444'), _w('j', 60, 'BN', 60, '#1e293b')
      ];
      return {
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 26 }, // Common CLK
        probes: {
          ch1: { row: 'j', col: 26 }, // CLK
          ch2: { row: 'g', col: 28 }, // Q0
          ch3: { row: 'd', col: 29 }, // Q1
          ch4: { row: 'h', col: 37 }, // Q2
          ch5: { row: 'b', col: 38 }  // Q3 (Out)
        }
      };
    }
  },

  // ==================== ĐỀ MẪU CÂU A: BÃI GỬI XE THÔNG MINH (0–6 XE) ====================
  ck_cau_a: {
    title: 'Đề mẫu Câu A: Bãi gửi xe thông minh (0–6 xe)',
    note: '• Giữ <b>¬RST = 1</b> để chạy (bấm 0 rồi về 1 để xóa về 0).<br>• <b>Xe vào (A B)</b>: <code>10 → 11 → 01 → 00</code> (tăng 0→6, chặn ở 6).<br>• <b>Xe ra (A B)</b>: <code>01 → 11 → 10 → 00</code> (giảm 6→0, chặn ở 0).<br>• 4 LED phải (Bo 2): <b>CV</b> (Chiều vào), <b>ĐẦY</b> (6 xe), <b>CÒN</b> (chưa đầy), <b>TRỐNG</b> (0 xe).',
    build: () => {
      // ===== BO 1 =====
      // Inputs: A(j3), B(j6), ¬RST(j9)
      // 74LS08 (AND) at col 14 (14..20): VCC=e14, GND=f20
      //   G1: 1A=f14(A),    1B=f15(B)       -> 1Y=f16 (CLK_CNT = A·B)
      //   G2: 2A=f17(VAO),  2B=f18(¬ĐẦY)    -> 2Y=f19 (EN_UP)
      //   G3: 3A=e19(Q1),   3B=e18(Q2)      -> 3Y=e20 (ĐẦY = Q1·Q2)
      //   G4: 4A=e16(¬VAO), 4B=e15(¬TRỐNG)  -> 4Y=e17 (EN_DN)
      // 74LS32 (OR) at col 24 (24..30): VCC=e24, GND=f30
      //   G1: 1A=f24(A),     1B=f25(B)      -> 1Y=f26 (VAO.CLK = A+B)
      //   G2: 2A=f27(EN_UP), 2B=f28(EN_DN)  -> 2Y=f29 (B0 = EN_UP + EN_DN)
      //   G3: 3A=e29(Q0),    3B=e28(Q1)     -> 3Y=e30 (Q0+Q1)
      //   G4: 4A=e26(Q0+Q1), 4B=e25(Q2)     -> 4Y=e27 (¬TRỐNG = Q0+Q1+Q2)
      // 74LS04 (NOT) at col 34 (34..40): VCC=e34, GND=f40
      //   G1: 1A=f34(¬TRỐNG) -> 1Y=f35 (TRỐNG)
      //   G2: 2A=f36(ĐẦY)    -> 2Y=f37 (¬ĐẦY = CÒN CHỖ)
      // 74LS283 (4-bit Adder) at col 44 (44..51): VCC=e44, GND=f51
      //   f: 1=Σ2(44), 2=B2(45), 3=A2(46), 4=Σ1(47), 5=A1(48), 6=B1(49), 7=C0(50), 8=GND(51)
      //   e: 16=VCC(44), 15=B3(45), 14=A3(46), 13=Σ3(47), 12=A4(48), 11=B4(49), 10=Σ4(50), 9=C4(51)
      //
      // ===== BO 2 =====
      // 74LS74 #1 (VAO/Q0) at 2e col 6 (6..12): VCC=2e6, GND=2f12
      //   FF1 (VAO): 1CLR=2f6, 1D=2f7(A), 1CLK=2f8(A+B), 1PRE=2f9, 1Q=2f10(VAO), 1Qbar=2f11(¬VAO)
      //   FF2 (Q0):  2CLR=2e7, 2D=2e8(Σ1), 2CLK=2e9(A·B), 2PRE=2e10, 2Q=2e11(Q0), 2Qbar=2e12
      // 74LS74 #2 (Q1/Q2) at 2e col 16 (16..22): VCC=2e16, GND=2f22
      //   FF1 (Q1):  1CLR=2f16, 1D=2f17(Σ2), 1CLK=2f18(A·B), 1PRE=2f19, 1Q=2f20(Q1), 1Qbar=2f21
      //   FF2 (Q2):  2CLR=2e17, 2D=2e18(Σ3), 2CLK=2e19(A·B), 2PRE=2e20, 2Q=2e21(Q2), 2Qbar=2e22
      // 74LS247 (BCD) at 2e col 26 (26..33): VCC=2e26, GND=2f33
      //   f: 1=B(26), 2=C(27), 3=LT(28), 4=BI(29), 5=RBI(30), 6=D(31), 7=A(32), 8=GND(33)
      //   e: 16=VCC(26), 15=f(27), 14=g(28), 13=a(29), 12=b(30), 11=c(31), 10=d(32), 9=e(33)
      // SEG7_CA at 2e col 38 (38..42): f38=e, f39=d, f40=COM, f41=c, f42=dp | e38=g, e39=f, e40=COM, e41=a, e42=b
      // 4 Status LEDs on Bo 2 right (cols 46..58)
      const components = [
        // Bo 1: Inputs & Combinational Logic
        _c('LOGIC_IN', { row: 'j', col: 3, state: 0, label: 'A' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 0, label: 'B' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 1, label: '¬RST' }),
        _c('74LS08', { row: 'e', col: 14, label: 'AND' }),
        _c('74LS32', { row: 'e', col: 24, label: 'OR' }),
        _c('74LS04', { row: 'e', col: 34, label: 'NOT' }),
        _c('74LS283', { row: 'e', col: 44, label: 'ADDER' }),
        // Bo 2: Registers, BCD Decoder, 7-Seg & 4 Status LEDs
        _c('74LS74', { row: '2e', col: 6, label: 'VAO/Q0' }),
        _c('74LS74', { row: '2e', col: 16, label: 'Q1/Q2' }),
        _c('74LS247', { row: '2e', col: 26 }),
        _c('SEG7_CA', { row: '2e', col: 38 }),
        _c('RESISTOR', { row: '2b', col: 40, span: 3, resistance: 330 }),
        // Status LEDs (top: CV, ĐẦY | bottom: CÒN, TRỐNG)
        _c('RESISTOR', { row: '2c', col: 46, span: 3, resistance: 330 }),
        _c('LED_BLUE', { row: '2c', col: 49, label: 'CV' }),
        _c('RESISTOR', { row: '2c', col: 53, span: 3, resistance: 330 }),
        _c('LED_RED', { row: '2c', col: 56, label: 'ĐẦY' }),
        _c('RESISTOR', { row: '2h', col: 46, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2h', col: 49, label: 'CÒN' }),
        _c('RESISTOR', { row: '2h', col: 53, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 56, label: 'TRỐNG' })
      ];
      const wires = [
        // === 1. POWER & GND ===
        // Bo 1 ICs
        _w('a', 14, 'TP', 14, '#ef4444'), _w('j', 20, 'BN', 20, '#1e293b'),
        _w('a', 24, 'TP', 24, '#ef4444'), _w('j', 30, 'BN', 30, '#1e293b'),
        _w('a', 34, 'TP', 34, '#ef4444'), _w('j', 40, 'BN', 40, '#1e293b'),
        _w('a', 44, 'TP', 44, '#ef4444'), _w('j', 51, 'BN', 51, '#1e293b'),
        // Bo 2 ICs
        _w('2a', 6, '2TP', 6, '#ef4444'),   _w('2j', 12, '2BN', 12, '#1e293b'),
        _w('2a', 16, '2TP', 16, '#ef4444'), _w('2j', 22, '2BN', 22, '#1e293b'),
        _w('2a', 26, '2TP', 26, '#ef4444'), _w('2j', 33, '2BN', 33, '#1e293b'),
        // Tie all PREbar of 74LS74 to +5V
        _w('2j', 9, '2BP', 9, '#ef4444'),   _w('2a', 10, '2TP', 10, '#ef4444'),
        _w('2j', 19, '2BP', 19, '#ef4444'), _w('2a', 20, '2TP', 20, '#ef4444'),
        // Tie 74LS247 LT/BI/RBI to +5V and D(pin6=2f31) to GND
        _w('2j', 28, '2BP', 28, '#ef4444'), _w('2j', 29, '2BP', 29, '#ef4444'), _w('2j', 30, '2BP', 30, '#ef4444'),
        _w('2j', 31, '2BN', 31, '#1e293b'),
        // Tie 74LS283 unused inputs A4(e48), B4(e49), C0(f50) to GND
        _w('a', 48, 'TN', 48, '#1e293b'), _w('a', 49, 'TN', 49, '#1e293b'), _w('j', 50, 'BN', 50, '#1e293b'),
        // SEG7 COM+ resistor (2b40..2b43 -> +5V at col 43!)
        _w('2a', 43, '2TP', 43, '#ef4444'),
        // 4 Status LED cathodes -> GND
        _w('2a', 50, '2TN', 50, '#1e293b'), _w('2a', 57, '2TN', 57, '#1e293b'),
        _w('2j', 50, '2BN', 50, '#1e293b'), _w('2j', 57, '2BN', 57, '#1e293b'),

        // === 2. INPUTS A, B, ¬RST ===
        // A(j3) -> AND1.1A(f14), OR1.1A(f24), VAO.1D(2f7)
        _w('i', 3, 'i', 14, '#eab308'),
        _w('h', 14, 'h', 24, '#eab308'),
        _w('g', 3, '2g', 7, '#eab308'),
        // B(j6) -> AND1.1B(f15), OR1.1B(f25)
        _w('i', 6, 'i', 15, '#f97316'),
        _w('h', 15, 'h', 25, '#f97316'),
        // ¬RST(j9) -> all 4 CLRbar (2f6, 2e7, 2f16, 2e17)
        _w('g', 9, '2g', 6, '#a855f7'),
        _w('2h', 6, '2d', 7, '#a855f7'),
        _w('2i', 6, '2i', 16, '#a855f7'),
        _w('2h', 16, '2d', 17, '#a855f7'),

        // === 3. CLOCKS ===
        // VAO.CLK = A+B: OR1.1Y(f26) -> VAO.1CLK(2f8)
        _w('g', 26, '2g', 8, '#3b82f6'),
        // Counter CLK = A·B: AND1.1Y(f16) -> Q0.2CLK(2e9), Q1.1CLK(2f18), Q2.2CLK(2e19)
        _w('g', 16, '2c', 9, '#3b82f6'),
        _w('2b', 9, '2g', 18, '#3b82f6'),
        _w('2h', 18, '2c', 19, '#3b82f6'),

        // === 4. DIRECTION (VAO / ¬VAO) & ENABLE UP/DOWN ===
        // VAO(2f10) -> AND2.2A(f17) & LED CV(2b46)
        _w('2g', 10, 'g', 17, '#3b82f6'),
        _w('2i', 10, '2b', 46, '#3b82f6'),
        // ¬VAO(2f11) -> AND4.4A(e16)
        _w('2g', 11, 'd', 16, '#a855f7'),
        // ĐẦY = Q1·Q2: AND3.3Y(e20) -> NOT2.2A(f36) & LED ĐẦY(2b53)
        _w('c', 20, 'g', 36, '#ef4444'),
        _w('d', 20, '2b', 53, '#ef4444'),
        // ¬ĐẦY (CÒN CHỖ): NOT2.2Y(f37) -> AND2.2B(f18) & LED CÒN(2g46)
        _w('h', 37, 'h', 18, '#22c55e'),
        _w('g', 37, '2g', 46, '#22c55e'),
        // ¬TRỐNG = Q0+Q1+Q2: OR3(e29=Q0, e28=Q1 -> e30) -> OR4(e26, e25=Q2 -> e27)
        _w('c', 30, 'c', 26, '#eab308'),
        // ¬TRỐNG(e27) -> NOT1.1A(f34) & AND4.4B(e15)
        _w('d', 27, 'g', 34, '#eab308'),
        _w('b', 27, 'b', 15, '#eab308'),
        // TRỐNG: NOT1.1Y(f35) -> LED TRỐNG(2g53)
        _w('g', 35, '2g', 53, '#eab308'),

        // === 5. ADDER B INPUTS (B0 = EN_UP + EN_DN, B1 = B2 = EN_DN) ===
        // EN_UP(f19) -> OR2.2A(f27)
        _w('g', 19, 'g', 27, '#eab308'),
        // EN_DN(e17) -> OR2.2B(f28), ADDER B2(f45), ADDER B3(e45)
        _w('c', 17, 'g', 28, '#f97316'),
        _w('b', 17, 'b', 45, '#f97316'), // B3 = e45
        _w('d', 45, 'g', 45, '#f97316'), // B2 = f45
        // B1 (LSB of B) = OR2.2Y(f29) -> ADDER B1(f49)
        _w('h', 29, 'h', 49, '#eab308'),

        // === 6. ADDER SUMS Σ1..Σ3 -> Q0..Q2 D INPUTS ===
        _w('g', 47, '2d', 8, '#22c55e'),  // Σ1(f47) -> Q0.2D(2e8)
        _w('g', 44, '2g', 17, '#22c55e'), // Σ2(f44) -> Q1.1D(2f17)
        _w('d', 47, '2d', 18, '#22c55e'), // Σ3(e47) -> Q2.2D(2e18)

        // === 7. REGISTER OUTPUTS Q0, Q1, Q2 -> ADDER A, LOGIC, 74LS247 ===
        // Q0(2e11) -> 74LS247 A(2f32), ADDER A1(f48), OR3.3A(e29)
        _w('2c', 11, '2g', 32, '#22c55e'),
        _w('2d', 11, 'g', 48, '#22c55e'),
        _w('h', 48, 'd', 29, '#22c55e'),
        // Q1(2f20) -> 74LS247 B(2f26), ADDER A2(f46), OR3.3B(e28), AND3.3A(e19)
        _w('2g', 20, '2g', 26, '#22c55e'),
        _w('2h', 20, 'g', 46, '#22c55e'),
        _w('h', 46, 'd', 28, '#22c55e'),
        _w('b', 28, 'b', 19, '#22c55e'),
        // Q2(2e21) -> 74LS247 C(2f27), ADDER A3(e46), OR4.4B(e25), AND3.3B(e18)
        _w('2c', 21, '2g', 27, '#22c55e'),
        _w('2d', 21, 'c', 46, '#22c55e'),
        _w('b', 46, 'b', 25, '#22c55e'),
        _w('c', 25, 'c', 18, '#22c55e'),

        // === 8. 74LS247 -> SEG7_CA (col 38) ===
        _w('2b', 29, '2b', 41, '#f97316'), // a
        _w('2c', 30, '2c', 42, '#f97316'), // b
        _w('2d', 31, '2g', 41, '#f97316'), // c
        _w('2d', 32, '2g', 39, '#f97316'), // d
        _w('2c', 33, '2g', 38, '#f97316'), // e
        _w('2a', 27, '2a', 39, '#f97316'), // f
        _w('2b', 28, '2b', 38, '#f97316')  // g
      ];
      return {
        boardCount: 2,
        linkBoardRails: true,
        components,
        wires,
        bottomRailMode: 'digital',
        probes: {
          ch1: { row: 'g', col: 3 },   // A
          ch2: { row: 'g', col: 6 },   // B
          ch3: { row: '2b', col: 11 }, // Q0
          ch4: { row: '2i', col: 20 }, // Q1
          ch5: { row: '2b', col: 21 }  // Q2
        }
      };
    }
  },

  // ==================== ĐỀ 07 A: ĐẾM ĐẾN N=24, XUẤT MÃ NHỊ PHÂN & MÃ GRAY ====================
  de_07_a: {
    title: 'Đề 07 A: Đếm đến N=24, xuất Nhị phân & mã Gray',
    note: '• Đếm không đồng bộ 5-bit (<code>3× 74LS74</code>) từ <b>0 → 24 (11000₂)</b> rồi <b>DỪNG</b> (<code>ĐỦ = Q4·Q3</code> sáng đỏ, chặn xung CLK qua <code>74LS04 + 74LS08</code>).<br>• Hàng trên Bo 2: 5 LED xanh <b>Q4 Q3 Q2 Q1 Q0</b> (Mã nhị phân, MSB→LSB).<br>• Hàng dưới Bo 2: 4 LED vàng <b>G3 G2 G1 G0</b> (Mã Gray qua <code>74LS86</code>; <b>G4 = Q4</b>).<br>• Bấm <b>CHẠY</b> (hoặc <b>⚡ 1 Xung</b>) ở Máy phát xung CLK; đổi <b>¬RST = 0</b> rồi về <b>1</b> để reset về 0. <i>(Đổi N=20: nối chân 2A của AND sang Q2; N=12: nối 2A, 2B sang Q3, Q2.)</i>',
    build: () => {
      // ===== BO 1: Control + 5-bit Ripple Counter + LED ĐỦ =====
      // ¬RST at j3 (default 1)
      // 74LS08 (AND) at col 6 (6..12): VCC=e6, GND=f12
      //   G1: 1A=f6(CLK), 1B=f7(¬ĐỦ) -> 1Y=f8(CLK_EN)
      //   G2: 2A=f9(Q3),  2B=f10(Q4) -> 2Y=f11(ĐỦ)
      // 74LS04 (NOT) at col 15 (15..21): VCC=e15, GND=f21
      //   G1: 1A=f15(ĐỦ) -> 1Y=f16(¬ĐỦ)
      // 74LS74 #1 (Q0/Q1) at col 24 (24..30): VCC=e24, GND=f30
      //   Q0: 1CLR=f24, 1D=f25, 1CLK=f26, 1PRE=f27, 1Q=f28, 1Qbar=f29
      //   Q1: 2CLR=e25, 2D=e26, 2CLK=e27, 2PRE=e28, 2Q=e29, 2Qbar=e30
      // 74LS74 #2 (Q2/Q3) at col 34 (34..40): VCC=e34, GND=f40
      //   Q2: 1CLR=f34, 1D=f35, 1CLK=f36, 1PRE=f37, 1Q=f38, 1Qbar=f39
      //   Q3: 2CLR=e35, 2D=e36, 2CLK=e37, 2PRE=e38, 2Q=e39, 2Qbar=e40
      // 74LS74 #3 (Q4) at col 44 (44..50): VCC=e44, GND=f50
      //   Q4: 1CLR=f44, 1D=f45, 1CLK=f46, 1PRE=f47, 1Q=f48, 1Qbar=f49
      //   Unused FF2: 2CLR=e45, 2PRE=e48 tied to +5V
      // LED ĐỦ (Red) at c57, R 330Ω at c54..57, cathode a58->TN58
      //
      // ===== BO 2: Binary->Gray (74LS86) + Aligned Binary & Gray LEDs =====
      // 74LS86 (XOR) at 2e col 8 (8..14): VCC=2e8, GND=2f14
      //   G1: 1A=2f8(Q0),  1B=2f9(Q1)  -> 1Y=2f10(G0)
      //   G2: 2A=2f11(Q1), 2B=2f12(Q2) -> 2Y=2f13(G1)
      //   G3: 3A=2e13(Q2), 3B=2e12(Q3) -> 3Y=2e14(G2)
      //   G4: 4A=2e10(Q3), 4B=2e9(Q4)  -> 4Y=2e11(G3)
      // Top row (2c):    Q4(24), Q3(31), Q2(38), Q1(45), Q0(52) [Green LEDs]
      // Bottom row (2h):         G3(31), G2(38), G1(45), G0(52) [Yellow LEDs]
      const components = [
        // Bo 1
        _c('LOGIC_IN', { row: 'j', col: 3, state: 1, label: '¬RST' }),
        _c('74LS08', { row: 'e', col: 6, label: 'AND' }),
        _c('74LS04', { row: 'e', col: 15, label: 'NOT' }),
        _c('74LS74', { row: 'e', col: 24, label: 'FF0/1' }),
        _c('74LS74', { row: 'e', col: 34, label: 'FF2/3' }),
        _c('74LS74', { row: 'e', col: 44, label: 'FF4' }),
        _c('RESISTOR', { row: 'c', col: 54, span: 3, resistance: 330 }),
        _c('LED_RED', { row: 'c', col: 57, label: 'ĐỦ' }),
        // Bo 2: 74LS86 + 5 Binary LEDs (Q4..Q0) + 4 Gray LEDs (G3..G0)
        _c('74LS86', { row: '2e', col: 8, label: 'GRAY' }),
        // Binary row Q4..Q0 (MSB left -> LSB right)
        _c('RESISTOR', { row: '2c', col: 21, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 24, label: 'Q4' }),
        _c('RESISTOR', { row: '2c', col: 28, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 31, label: 'Q3' }),
        _c('RESISTOR', { row: '2c', col: 35, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 38, label: 'Q2' }),
        _c('RESISTOR', { row: '2c', col: 42, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 45, label: 'Q1' }),
        _c('RESISTOR', { row: '2c', col: 49, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 52, label: 'Q0' }),
        // Gray row G3..G0 aligned under Q3..Q0 (G4 = Q4)
        _c('RESISTOR', { row: '2h', col: 28, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 31, label: 'G3' }),
        _c('RESISTOR', { row: '2h', col: 35, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 38, label: 'G2' }),
        _c('RESISTOR', { row: '2h', col: 42, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 45, label: 'G1' }),
        _c('RESISTOR', { row: '2h', col: 49, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 52, label: 'G0' })
      ];
      const wires = [
        // === 1. POWER & GND ===
        _w('a', 6, 'TP', 6, '#ef4444'),   _w('j', 12, 'BN', 12, '#1e293b'),
        _w('a', 15, 'TP', 15, '#ef4444'), _w('j', 21, 'BN', 21, '#1e293b'),
        _w('a', 24, 'TP', 24, '#ef4444'), _w('j', 30, 'BN', 30, '#1e293b'),
        _w('a', 34, 'TP', 34, '#ef4444'), _w('j', 40, 'BN', 40, '#1e293b'),
        _w('a', 44, 'TP', 44, '#ef4444'), _w('j', 50, 'BN', 50, '#1e293b'),
        _w('2a', 8, '2TP', 8, '#ef4444'), _w('2j', 14, '2BN', 14, '#1e293b'),

        // Tie all PREbar of 74LS74 (and unused FF2 CLRbar e45) to +5V
        _w('j', 27, 'BP', 27, '#ef4444'), _w('a', 28, 'TP', 28, '#ef4444'),
        _w('j', 37, 'BP', 37, '#ef4444'), _w('a', 38, 'TP', 38, '#ef4444'),
        _w('j', 47, 'BP', 47, '#ef4444'), _w('a', 48, 'TP', 48, '#ef4444'),
        _w('a', 45, 'TP', 45, '#ef4444'),

        // LED cathodes -> GND
        _w('a', 58, 'TN', 58, '#1e293b'), // LED ĐỦ
        _w('2a', 25, '2TN', 25, '#1e293b'), _w('2a', 32, '2TN', 32, '#1e293b'),
        _w('2a', 39, '2TN', 39, '#1e293b'), _w('2a', 46, '2TN', 46, '#1e293b'),
        _w('2a', 53, '2TN', 53, '#1e293b'),
        _w('2j', 32, '2BN', 32, '#1e293b'), _w('2j', 39, '2BN', 39, '#1e293b'),
        _w('2j', 46, '2BN', 46, '#1e293b'), _w('2j', 53, '2BN', 53, '#1e293b'),

        // === 2. COMMON ¬RST -> ALL 5 ACTIVE FLIP-FLOP CLRbar ===
        _w('i', 3, 'i', 24, '#a855f7'),   // Q0.1CLR(f24)
        _w('g', 24, 'd', 25, '#a855f7'),  // Q1.2CLR(e25)
        _w('i', 24, 'i', 34, '#a855f7'),  // Q2.1CLR(f34)
        _w('g', 34, 'd', 35, '#a855f7'),  // Q3.2CLR(e35)
        _w('i', 34, 'i', 44, '#a855f7'),  // Q4.1CLR(f44)

        // === 3. 5-BIT RIPPLE COUNTER (D_i = Qbar_i, Qbar_i -> CLK_{i+1}) ===
        // Toggle feedbacks D = Qbar
        _w('g', 29, 'g', 25, '#eab308'), // Q0: Qbar(f29) -> D(f25)
        _w('c', 30, 'c', 26, '#eab308'), // Q1: Qbar(e30) -> D(e26)
        _w('g', 39, 'g', 35, '#eab308'), // Q2: Qbar(f39) -> D(f35)
        _w('c', 40, 'c', 36, '#eab308'), // Q3: Qbar(e40) -> D(e36)
        _w('g', 49, 'g', 45, '#eab308'), // Q4: Qbar(f49) -> D(f45)

        // Ripple clock chain
        _w('g', 8, 'g', 26, '#3b82f6'),  // CLK_EN(f8) -> Q0.1CLK(f26)
        _w('h', 29, 'd', 27, '#3b82f6'), // Q0bar(f29) -> Q1.2CLK(e27)
        _w('d', 30, 'g', 36, '#3b82f6'), // Q1bar(e30) -> Q2.1CLK(f36)
        _w('h', 39, 'd', 37, '#3b82f6'), // Q2bar(f39) -> Q3.2CLK(e37)
        _w('d', 40, 'g', 46, '#3b82f6'), // Q3bar(e40) -> Q4.1CLK(f46)

        // === 4. STOP AT N=24 (ĐỦ = Q4·Q3, ¬ĐỦ -> AND1.1B) ===
        _w('c', 39, 'g', 9, '#ef4444'),   // Q3(e39) -> AND2.2A(f9)
        _w('h', 48, 'h', 10, '#ef4444'),  // Q4(f48) -> AND2.2B(f10)
        _w('g', 11, 'g', 15, '#ef4444'),  // ĐỦ(f11) -> NOT1.1A(f15)
        _w('h', 11, 'd', 54, '#ef4444'),  // ĐỦ(f11) -> LED ĐỦ(c54)
        _w('g', 16, 'g', 7, '#f97316'),   // ¬ĐỦ(f16) -> AND1.1B(f7)

        // === 5. BINARY OUTPUTS Q0..Q4 -> BO 2 LEDs & 74LS86 ===
        // Q0(f28) -> LED Q0(2b49) & XOR1.1A(2f8)
        _w('g', 28, '2b', 49, '#22c55e'),
        _w('2d', 49, '2g', 8, '#22c55e'),
        // Q1(e29) -> LED Q1(2b42) & XOR1.1B(2f9) & XOR2.2A(2f11)
        _w('d', 29, '2b', 42, '#22c55e'),
        _w('2d', 42, '2g', 9, '#22c55e'),
        _w('2h', 9, '2h', 11, '#22c55e'),
        // Q2(f38) -> LED Q2(2b35) & XOR2.2B(2f12) & XOR3.3A(2e13)
        _w('g', 38, '2b', 35, '#22c55e'),
        _w('2d', 35, '2g', 12, '#22c55e'),
        _w('2h', 12, '2d', 13, '#22c55e'),
        // Q3(e39) -> LED Q3(2b28) & XOR3.3B(2e12) & XOR4.4A(2e10)
        _w('d', 39, '2b', 28, '#22c55e'),
        _w('2d', 28, '2d', 12, '#22c55e'),
        _w('2c', 12, '2c', 10, '#22c55e'),
        // Q4(f48) -> LED Q4(2b21) & XOR4.4B(2e9)
        _w('g', 48, '2b', 21, '#22c55e'),
        _w('2d', 21, '2d', 9, '#22c55e'),

        // === 6. GRAY OUTPUTS G0..G3 (74LS86) -> BO 2 YELLOW LEDs ===
        _w('2g', 10, '2g', 49, '#eab308'), // G0(2f10) -> LED G0(2h49)
        _w('2i', 13, '2i', 42, '#eab308'), // G1(2f13) -> LED G1(2h42)
        _w('2c', 14, '2g', 35, '#eab308'), // G2(2e14) -> LED G2(2h35)
        _w('2b', 11, '2g', 28, '#eab308')  // G3(2e11) -> LED G3(2h28)
      ];
      return {
        boardCount: 2,
        linkBoardRails: true,
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 6 }, // CLK -> AND1.1A
        probes: {
          ch1: { row: 'j', col: 6 },   // CLK
          ch2: { row: '2a', col: 49 }, // Q0
          ch3: { row: '2a', col: 42 }, // Q1
          ch4: { row: '2a', col: 35 }, // Q2
          ch5: { row: '2a', col: 21 }  // Q4
        }
      };
    }
  },

  // ==================== ĐỀ 03 A: ĐỔI NHỊ PHÂN 4-BIT SANG THẬP PHÂN 2 CHỮ SỐ ====================
  de_03_a: {
    title: 'Đề 03 A: Đổi nhị phân 4-bit sang thập phân 2 chữ số (0–15)',
    note: '• Mạch tổ hợp (không dùng CLK). Chọn 4 bit nhị phân <b>V3 V2 V1 V0</b> (V3 là MSB; mặc định <code>1100 = 12</code>).<br>• Khi <b>V ≥ 10</b>: <code>GE10 = V3·(V2 + V1) = 1</code> → cộng thêm <b>+6</b> qua <code>74LS283</code> để ra hàng đơn vị (0–5), đồng thời bật chữ số <b>1</b> ở LED 7-thanh hàng chục (qua 2 cổng NOT <code>74LS04</code> vào thanh <code>b, c</code>) và sáng <b>LED ≥10</b>.<br>• <b>LED CHẴN</b> sáng khi <code>V0 = 0</code> (số chẵn).',
    build: () => {
      // ===== BO 1: Inputs V3..V0 + GE10 logic + 74LS283 (+6) =====
      // V3(j3), V2(j6), V1(j9), V0(j12)
      // 74LS32 (OR) at col 16 (16..22): VCC=e16, GND=f22
      //   G1: 1A=f16(V1), 1B=f17(V2) -> 1Y=f18 (V1+V2)
      // 74LS08 (AND) at col 26 (26..32): VCC=e26, GND=f32
      //   G1: 1A=f26(V3), 1B=f27(V1+V2) -> 1Y=f28 (GE10)
      // 74LS04 (NOT) at col 36 (36..42): VCC=e36, GND=f42
      //   G1: 1A=f36(V0)   -> 1Y=f37 (CHẴN)
      //   G2: 2A=f38(GE10) -> 2Y=f39 (¬GE10 -> thanh b chục)
      //   G3: 3A=f40(GE10) -> 3Y=f41 (¬GE10 -> thanh c chục)
      // 74LS283 (+6) at col 46 (46..53): VCC=e46, GND=f53
      //   f: 1=Σ2(46), 2=B2(47), 3=A2(48), 4=Σ1(49), 5=A1(50), 6=B1(51), 7=C0(52), 8=GND(53)
      //   e: 16=VCC(46), 15=B3(47), 14=A3(48), 13=Σ3(49), 12=A4(50), 11=B4(51), 10=Σ4(52), 9=C4(53)
      //
      // ===== BO 2: 74LS247 + 2x SEG7_CA (Chục & Đơn vị) + LED CHẴN & ≥10 =====
      // 74LS247 at 2e col 14 (14..21): VCC=2e14, GND=2f21
      //   f: 1=B(14), 2=C(15), 3=LT(16), 4=BI(17), 5=RBI(18), 6=D(19), 7=A(20), 8=GND(21)
      //   e: 16=VCC(14), 15=f(15), 14=g(16), 13=a(17), 12=b(18), 11=c(19), 10=d(20), 9=e(21)
      // SEG7_CA Chục at 2e col 28 (28..32): f28=e, f29=d, f30=COM, f31=c, f32=dp | e28=g, e29=f, e30=COM, e31=a, e32=b
      // SEG7_CA Đơn vị at 2e col 36 (36..40): f36=e, f37=d, f38=COM, f39=c, f40=dp | e36=g, e37=f, e38=COM, e39=a, e40=b
      const components = [
        // Bo 1
        _c('LOGIC_IN', { row: 'j', col: 3, state: 1, label: 'V3' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 1, label: 'V2' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 0, label: 'V1' }),
        _c('LOGIC_IN', { row: 'j', col: 12, state: 0, label: 'V0' }),
        _c('74LS32', { row: 'e', col: 16, label: 'OR' }),
        _c('74LS08', { row: 'e', col: 26, label: 'AND' }),
        _c('74LS04', { row: 'e', col: 36, label: 'NOT' }),
        _c('74LS283', { row: 'e', col: 46, label: '+6' }),
        // Bo 2
        _c('74LS247', { row: '2e', col: 14 }),
        _c('SEG7_CA', { row: '2e', col: 28, label: 'Chục' }),
        _c('RESISTOR', { row: '2b', col: 30, span: 3, resistance: 330 }),
        _c('SEG7_CA', { row: '2e', col: 36, label: 'Đơn vị' }),
        _c('RESISTOR', { row: '2b', col: 38, span: 3, resistance: 330 }),
        // 2 Status LEDs
        _c('RESISTOR', { row: '2c', col: 46, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 49, label: 'CHẴN' }),
        _c('RESISTOR', { row: '2h', col: 46, span: 3, resistance: 330 }),
        _c('LED_RED', { row: '2h', col: 49, label: '≥10' })
      ];
      const wires = [
        // === 1. POWER & GND ===
        _w('a', 16, 'TP', 16, '#ef4444'), _w('j', 22, 'BN', 22, '#1e293b'),
        _w('a', 26, 'TP', 26, '#ef4444'), _w('j', 32, 'BN', 32, '#1e293b'),
        _w('a', 36, 'TP', 36, '#ef4444'), _w('j', 42, 'BN', 42, '#1e293b'),
        _w('a', 46, 'TP', 46, '#ef4444'), _w('j', 53, 'BN', 53, '#1e293b'),
        _w('2a', 14, '2TP', 14, '#ef4444'), _w('2j', 21, '2BN', 21, '#1e293b'),
        // 74LS247 LT/BI/RBI -> +5V
        _w('2j', 16, '2BP', 16, '#ef4444'), _w('2j', 17, '2BP', 17, '#ef4444'), _w('2j', 18, '2BP', 18, '#ef4444'),
        // 74LS283 B1(f51), B4(e51), C0(f52) -> GND (0V)
        _w('j', 51, 'BN', 51, '#1e293b'), _w('a', 51, 'TN', 51, '#1e293b'), _w('j', 52, 'BN', 52, '#1e293b'),
        // SEG7 COM+ resistors -> +5V (Chục at col 33, Đơn vị at col 41)
        _w('2a', 33, '2TP', 33, '#ef4444'),
        _w('2a', 41, '2TP', 41, '#ef4444'),
        // Status LED cathodes -> GND
        _w('2a', 50, '2TN', 50, '#1e293b'),
        _w('2j', 50, '2BN', 50, '#1e293b'),

        // === 2. INPUTS V3..V0 -> LOGIC & 74LS283 A4..A1 ===
        // V3(j3) -> AND.1A(f26) & ADDER A4(e50)
        _w('i', 3, 'i', 26, '#eab308'),
        _w('g', 3, 'b', 50, '#eab308'),
        // V2(j6) -> OR.1B(f17) & ADDER A3(e48)
        _w('i', 6, 'i', 17, '#eab308'),
        _w('g', 6, 'c', 48, '#eab308'),
        // V1(j9) -> OR.1A(f16) & ADDER A2(f48)
        _w('h', 9, 'h', 16, '#eab308'),
        _w('g', 9, 'g', 48, '#eab308'),
        // V0(j12) -> NOT1.1A(f36) & ADDER A1(f50)
        _w('h', 12, 'h', 36, '#3b82f6'),
        _w('g', 12, 'g', 50, '#3b82f6'),

        // === 3. GE10 = V3·(V1+V2) ===
        // OR1.1Y(f18) -> AND1.1B(f27)
        _w('g', 18, 'g', 27, '#f97316'),
        // GE10 = AND1.1Y(f28) -> NOT2(f38), NOT3(f40), ADDER B2(f47) & B3(e47), LED ≥10(2g46)
        _w('g', 28, 'g', 38, '#ef4444'),
        _w('h', 38, 'h', 40, '#ef4444'),
        _w('i', 40, 'i', 47, '#ef4444'), // B2 = f47
        _w('g', 47, 'd', 47, '#ef4444'), // B3 = e47
        _w('h', 28, '2g', 46, '#ef4444'), // LED ≥10

        // === 4. CHẴN & LED 7-THANH CHỤC (b, c) ===
        // NOT1.1Y(f37) -> LED CHẴN(2b46)
        _w('g', 37, '2b', 46, '#22c55e'),
        // NOT2.2Y(f39) -> SEG7 Chục b(2e32)
        _w('g', 39, '2c', 32, '#f97316'),
        // NOT3.3Y(f41) -> SEG7 Chục c(2f31)
        _w('g', 41, '2g', 31, '#f97316'),

        // === 5. ADDER SUMS Σ1..Σ4 -> 74LS247 A, B, C, D ===
        _w('g', 49, '2g', 20, '#22c55e'), // Σ1(f49) -> A(2f20)
        _w('g', 46, '2g', 14, '#22c55e'), // Σ2(f46) -> B(2f14)
        _w('d', 49, '2g', 15, '#22c55e'), // Σ3(e49) -> C(2f15)
        _w('d', 52, '2g', 19, '#22c55e'), // Σ4(e52) -> D(2f19)

        // === 6. 74LS247 -> SEG7 Đơn vị (col 36) ===
        _w('2b', 17, '2b', 39, '#f97316'), // a
        _w('2c', 18, '2c', 40, '#f97316'), // b
        _w('2d', 19, '2g', 39, '#f97316'), // c
        _w('2d', 20, '2g', 37, '#f97316'), // d
        _w('2c', 21, '2g', 36, '#f97316'), // e
        _w('2a', 15, '2a', 37, '#f97316'), // f
        _w('2b', 16, '2b', 36, '#f97316')  // g
      ];
      return {
        boardCount: 2,
        linkBoardRails: true,
        components,
        wires,
        bottomRailMode: 'digital'
      };
    }
  },

  // ==================== ĐỀ 02 A: KHỐI TÍNH TOÁN 4-BIT (CỘNG, TRỪ, XOR) ====================
  de_02_a: {
    title: 'Đề 02 A: Khối tính toán 4-bit (Cộng, Trừ, XOR)',
    note: '• Mạch tổ hợp 4-bit (không dùng CLK). Chọn 2 số <b>A3..A0</b> (mặc định <code>0101 = 5</code>) và <b>B3..B0</b> (mặc định <code>0011 = 3</code>).<br>• <b>SEL = 0, SUB = 0</b>: Cộng <code>Y = A + B</code> (<code>C4</code> = cờ nhớ).<br>• <b>SEL = 0, SUB = 1</b>: Trừ bù 2 <code>Y = A − B</code> (<code>C4 = 1</code> khi <code>A ≥ B</code>).<br>• <b>SEL = 1</b>: Phép XOR từng bit <code>Y = A ⊕ B</code> (qua <code>74LS86</code> thứ 2 & <code>74LS157</code>).',
    build: () => {
      // ===== BO 1: Inputs A3..A0, B3..B0, SUB, SEL + 2x 74LS86 + 74LS283 =====
      // A3(a3), A2(a6), A1(a9), A0(a12), SEL(a15)
      // B3(j3), B2(j6), B1(j9), B0(j12), SUB(j15)
      // 74LS86 #1 (XOR_SUB) at col 20 (20..26): VCC=e20, GND=f26
      //   G1: 1A=f20(B0), 1B=f21(SUB) -> 1Y=f22 (B0^SUB)
      //   G2: 2A=f23(B1), 2B=f24(SUB) -> 2Y=f25 (B1^SUB)
      //   G3: 3A=e25(B2), 3B=e24(SUB) -> 3Y=e26 (B2^SUB)
      //   G4: 4A=e22(B3), 4B=e21(SUB) -> 4Y=e23 (B3^SUB)
      // 74LS283 (ADDER) at col 31 (31..38): VCC=e31, GND=f38
      //   f: 1=Σ2(31), 2=B2(32), 3=A2(33), 4=Σ1(34), 5=A1(35), 6=B1(36), 7=C0(37), 8=GND(38)
      //   e: 16=VCC(31), 15=B3(32), 14=A3(33), 13=Σ3(34), 12=A4(35), 11=B4(36), 10=Σ4(37), 9=C4(38)
      // 74LS86 #2 (XOR_AB) at col 43 (43..49): VCC=e43, GND=f49
      //   G1: 1A=f43(A0), 1B=f44(B0) -> 1Y=f45 (X0)
      //   G2: 2A=f46(A1), 2B=f47(B1) -> 2Y=f48 (X1)
      //   G3: 3A=e48(A2), 3B=e47(B2) -> 3Y=e49 (X2)
      //   G4: 4A=e45(A3), 4B=e44(B3) -> 4Y=e46 (X3)
      //
      // ===== BO 2: 74LS157 (MUX) + Output LEDs C4, Y3, Y2, Y1, Y0 =====
      // 74LS157 at 2e col 14 (14..21): VCC=2e14, GND=2f21, Ebar=2e15(GND)
      //   f: 1=S(14), 2=I0a(15)=Σ1, 3=I1a(16)=X0, 4=Za(17)=Y0, 5=I0b(18)=Σ2, 6=I1b(19)=X1, 7=Zb(20)=Y1, 8=GND(21)
      //   e: 16=VCC(14), 15=Ebar(15), 14=I0c(16)=Σ3, 13=I1c(17)=X2, 12=Zc(18)=Y2, 11=I0d(19)=Σ4, 10=I1d(20)=X3, 9=Zd(21)=Y3
      const components = [
        // Bo 1 inputs
        _c('LOGIC_IN', { row: 'a', col: 3, state: 0, label: 'A3' }),
        _c('LOGIC_IN', { row: 'a', col: 6, state: 1, label: 'A2' }),
        _c('LOGIC_IN', { row: 'a', col: 9, state: 0, label: 'A1' }),
        _c('LOGIC_IN', { row: 'a', col: 12, state: 1, label: 'A0' }),
        _c('LOGIC_IN', { row: 'a', col: 15, state: 0, label: 'SEL' }),
        _c('LOGIC_IN', { row: 'j', col: 3, state: 0, label: 'B3' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 0, label: 'B2' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 1, label: 'B1' }),
        _c('LOGIC_IN', { row: 'j', col: 12, state: 1, label: 'B0' }),
        _c('LOGIC_IN', { row: 'j', col: 15, state: 0, label: 'SUB' }),
        // Bo 1 ICs
        _c('74LS86', { row: 'e', col: 20, label: 'XOR_SUB' }),
        _c('74LS283', { row: 'e', col: 31, label: 'ADDER' }),
        _c('74LS86', { row: 'e', col: 43, label: 'XOR_AB' }),
        // Bo 2 MUX + 5 Output LEDs (C4 + Y3..Y0)
        _c('74LS157', { row: '2e', col: 14, label: 'MUX' }),
        _c('RESISTOR', { row: '2c', col: 26, span: 3, resistance: 330 }),
        _c('LED_RED', { row: '2c', col: 29, label: 'C4' }),
        _c('RESISTOR', { row: '2c', col: 34, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 37, label: 'Y3' }),
        _c('RESISTOR', { row: '2c', col: 40, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 43, label: 'Y2' }),
        _c('RESISTOR', { row: '2c', col: 46, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 49, label: 'Y1' }),
        _c('RESISTOR', { row: '2c', col: 52, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 55, label: 'Y0' })
      ];
      const wires = [
        // === 1. POWER & GND ===
        _w('a', 20, 'TP', 20, '#ef4444'), _w('j', 26, 'BN', 26, '#1e293b'),
        _w('a', 31, 'TP', 31, '#ef4444'), _w('j', 38, 'BN', 38, '#1e293b'),
        _w('a', 43, 'TP', 43, '#ef4444'), _w('j', 49, 'BN', 49, '#1e293b'),
        _w('2a', 14, '2TP', 14, '#ef4444'), _w('2j', 21, '2BN', 21, '#1e293b'),
        _w('2a', 15, '2TN', 15, '#1e293b'), // 74LS157 Ebar = GND (enabled)
        // LED cathodes -> GND
        _w('2a', 30, '2TN', 30, '#1e293b'),
        _w('2a', 38, '2TN', 38, '#1e293b'),
        _w('2a', 44, '2TN', 44, '#1e293b'),
        _w('2a', 50, '2TN', 50, '#1e293b'),
        _w('2a', 56, '2TN', 56, '#1e293b'),

        // === 2. CONTROL SIGNALS SUB & SEL ===
        // SUB(j15) -> XOR_SUB 1B(f21), 2B(f24), 3B(e24), 4B(e21) & ADDER C0(f37)
        _w('i', 15, 'i', 21, '#a855f7'),
        _w('i', 21, 'i', 24, '#a855f7'),
        _w('h', 21, 'd', 21, '#a855f7'),
        _w('c', 21, 'c', 24, '#a855f7'),
        _w('i', 24, 'i', 37, '#a855f7'),
        // SEL(a15) -> MUX S(2f14)
        _w('b', 15, '2g', 14, '#f97316'),

        // === 3. INPUTS A3..A0 -> ADDER A4..A1 & XOR_AB ===
        // A0(a12) -> ADDER A1(f35) & XOR_AB 1A(f43)
        _w('d', 12, 'g', 35, '#eab308'),
        _w('h', 35, 'h', 43, '#eab308'),
        // A1(a9)  -> ADDER A2(f33) & XOR_AB 2A(f46)
        _w('d', 9, 'g', 33, '#eab308'),
        _w('h', 33, 'h', 46, '#eab308'),
        // A2(a6)  -> ADDER A3(e33) & XOR_AB 3A(e48)
        _w('c', 6, 'c', 33, '#eab308'),
        _w('c', 33, 'c', 48, '#eab308'),
        // A3(a3)  -> ADDER A4(e35) & XOR_AB 4A(e45)
        _w('b', 3, 'b', 35, '#eab308'),
        _w('b', 35, 'b', 45, '#eab308'),

        // === 4. INPUTS B3..B0 -> XOR_SUB & XOR_AB ===
        // B0(j12) -> XOR_SUB 1A(f20) & XOR_AB 1B(f44)
        _w('g', 12, 'g', 20, '#3b82f6'),
        _w('h', 20, 'h', 44, '#3b82f6'),
        // B1(j9)  -> XOR_SUB 2A(f23) & XOR_AB 2B(f47)
        _w('g', 9, 'g', 23, '#3b82f6'),
        _w('h', 23, 'h', 47, '#3b82f6'),
        // B2(j6)  -> XOR_SUB 3A(e25) & XOR_AB 3B(e47)
        _w('g', 6, 'd', 25, '#3b82f6'),
        _w('d', 25, 'd', 47, '#3b82f6'),
        // B3(j3)  -> XOR_SUB 4A(e22) & XOR_AB 4B(e44)
        _w('g', 3, 'd', 22, '#3b82f6'),
        _w('d', 22, 'd', 44, '#3b82f6'),

        // === 5. XOR_SUB OUTPUTS -> ADDER B1..B4 ===
        _w('g', 22, 'g', 36, '#3b82f6'), // B0^SUB -> B1(f36)
        _w('g', 25, 'g', 32, '#3b82f6'), // B1^SUB -> B2(f32)
        _w('b', 26, 'b', 32, '#3b82f6'), // B2^SUB -> B3(e32)
        _w('a', 23, 'a', 36, '#3b82f6'), // B3^SUB -> B4(e36)

        // === 6. ADDER SUMS Σ1..Σ4 -> MUX I0a..I0d, AND C4 -> LED C4 ===
        _w('g', 34, '2g', 15, '#22c55e'), // Σ1(f34) -> I0a(2f15)
        _w('g', 31, '2g', 18, '#22c55e'), // Σ2(f31) -> I0b(2f18)
        _w('d', 34, '2d', 16, '#22c55e'), // Σ3(e34) -> I0c(2e16)
        _w('d', 37, '2d', 19, '#22c55e'), // Σ4(e37) -> I0d(2e19)
        _w('c', 38, '2b', 26, '#ef4444'), // C4(e38) -> LED C4(2c26)

        // === 7. XOR_AB OUTPUTS X0..X3 -> MUX I1a..I1d ===
        _w('g', 45, '2g', 16, '#f97316'), // X0(f45) -> I1a(2f16)
        _w('g', 48, '2g', 19, '#f97316'), // X1(f48) -> I1b(2f19)
        _w('d', 49, '2d', 17, '#f97316'), // X2(e49) -> I1c(2e17)
        _w('c', 46, '2d', 20, '#f97316'), // X3(e46) -> I1d(2e20)

        // === 8. MUX OUTPUTS Za..Zd -> LEDs Y0..Y3 ===
        _w('2g', 17, '2b', 52, '#22c55e'), // Za -> Y0
        _w('2g', 20, '2b', 46, '#22c55e'), // Zb -> Y1
        _w('2c', 18, '2b', 40, '#22c55e'), // Zc -> Y2
        _w('2c', 21, '2b', 34, '#22c55e')  // Zd -> Y3
      ];
      return {
        boardCount: 2,
        linkBoardRails: true,
        components,
        wires,
        bottomRailMode: 'digital'
      };
    }
  },

  // ==================== ĐỀ 07 A (2): BỘ SINH DÃY KHÓA RING / JOHNSON ====================
  de_07_a_2: {
    title: 'Đề 07 A (2): Bộ sinh dãy khóa Ring / Johnson',
    note: '• <b>¬NẠP = 0 → 1</b>: Nạp <code>Q0–Q3 = 1000</code> (dùng cho chế độ Ring). <b>¬XÓA = 0 → 1</b>: Xóa về <code>0000</code> (dùng cho Johnson).<br>• <b>MODE = 0 (Ring)</b>: <code>1000 → 0100 → 0010 → 0001 → 1000</code>.<br>• <b>MODE = 1 (Johnson)</b>: <code>0000 → 1000 → 1100 → 1110 → 1111 → 0111 → 0011 → 0001 → 0000</code>.<br>• Hàng trên Bo 2: <b>Q0–Q3</b> (xanh, dãy gốc). Hàng dưới Bo 2: <b>Y0–Y3 = Q ⊕ K</b> (vàng, dãy mã hóa theo khóa <b>K0–K3</b>). Bấm <b>CHẠY</b> hoặc <b>⚡ 1 Xung</b> trên Máy phát xung CLK!',
    build: () => {
      // ===== BO 1: MODE, ¬NẠP, ¬XÓA + 74LS08 + 74LS86 (FB) + 2x 74LS74 =====
      // MODE(j3), ¬NẠP(j6), ¬XÓA(j9)
      // 74LS08 (AND) at col 13 (13..19): VCC=e13, GND=f19; G1: 1A=f13(¬NẠP), 1B=f14(¬XÓA) -> 1Y=f15 (CLR123)
      // 74LS86 #1 (FB_XOR) at col 23 (23..29): VCC=e23, GND=f29; G1: 1A=f23(MODE), 1B=f24(Q3) -> 1Y=f25 (D0)
      // 74LS74 #1 (FF0/1) at col 33 (33..39): VCC=e33, GND=f39
      //   FF0: 1CLR=f33(¬XÓA),   1D=f34(D0), 1CLK=f35(CLK), 1PRE=f36(¬NẠP), 1Q=f37(Q0), 1Qbar=f38
      //   FF1: 2CLR=e34(CLR123), 2D=e35(Q0), 2CLK=e36(CLK), 2PRE=e37(+5V),  2Q=e38(Q1), 2Qbar=e39
      // 74LS74 #2 (FF2/3) at col 43 (43..49): VCC=e43, GND=f49
      //   FF2: 1CLR=f43(CLR123), 1D=f44(Q1), 1CLK=f45(CLK), 1PRE=f46(+5V),  1Q=f47(Q2), 1Qbar=f48
      //   FF3: 2CLR=e44(CLR123), 2D=e45(Q2), 2CLK=e46(CLK), 2PRE=e47(+5V),  2Q=e48(Q3), 2Qbar=e49
      //
      // ===== BO 2: K0..K3 + 74LS86 #2 (ENC) + Q0..Q3 (Green) & Y0..Y3 (Yellow) =====
      // K0(2j3), K1(2j6), K2(2j9), K3(2j12)
      // 74LS86 #2 (ENC) at 2e col 16 (16..22): VCC=2e16, GND=2f22
      //   G1: 1A=2f16(Q0), 1B=2f17(K0) -> 1Y=2f18(Y0)
      //   G2: 2A=2f19(Q1), 2B=2f20(K1) -> 2Y=2f21(Y1)
      //   G3: 3A=2e21(Q2), 3B=2e20(K2) -> 3Y=2e22(Y2)
      //   G4: 4A=2e18(Q3), 4B=2e17(K3) -> 4Y=2e19(Y3)
      const components = [
        // Bo 1
        _c('LOGIC_IN', { row: 'j', col: 3, state: 1, label: 'MODE' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 1, label: '¬NẠP' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 1, label: '¬XÓA' }),
        _c('74LS08', { row: 'e', col: 13, label: 'AND' }),
        _c('74LS86', { row: 'e', col: 23, label: 'FB_XOR' }),
        _c('74LS74', { row: 'e', col: 33, label: 'FF0/1' }),
        _c('74LS74', { row: 'e', col: 43, label: 'FF2/3' }),
        // Bo 2
        _c('LOGIC_IN', { row: '2j', col: 3, state: 1, label: 'K0' }),
        _c('LOGIC_IN', { row: '2j', col: 6, state: 0, label: 'K1' }),
        _c('LOGIC_IN', { row: '2j', col: 9, state: 1, label: 'K2' }),
        _c('LOGIC_IN', { row: '2j', col: 12, state: 0, label: 'K3' }),
        _c('74LS86', { row: '2e', col: 16, label: 'ENC' }),
        // Row Q0..Q3 (Green)
        _c('RESISTOR', { row: '2c', col: 28, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 31, label: 'Q0' }),
        _c('RESISTOR', { row: '2c', col: 35, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 38, label: 'Q1' }),
        _c('RESISTOR', { row: '2c', col: 42, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 45, label: 'Q2' }),
        _c('RESISTOR', { row: '2c', col: 49, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 52, label: 'Q3' }),
        // Row Y0..Y3 (Yellow) aligned directly underneath
        _c('RESISTOR', { row: '2h', col: 28, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 31, label: 'Y0' }),
        _c('RESISTOR', { row: '2h', col: 35, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 38, label: 'Y1' }),
        _c('RESISTOR', { row: '2h', col: 42, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 45, label: 'Y2' }),
        _c('RESISTOR', { row: '2h', col: 49, span: 3, resistance: 330 }),
        _c('LED_YELLOW', { row: '2h', col: 52, label: 'Y3' })
      ];
      const wires = [
        // === 1. POWER & GND ===
        _w('a', 13, 'TP', 13, '#ef4444'), _w('j', 19, 'BN', 19, '#1e293b'),
        _w('a', 23, 'TP', 23, '#ef4444'), _w('j', 29, 'BN', 29, '#1e293b'),
        _w('a', 33, 'TP', 33, '#ef4444'), _w('j', 39, 'BN', 39, '#1e293b'),
        _w('a', 43, 'TP', 43, '#ef4444'), _w('j', 49, 'BN', 49, '#1e293b'),
        _w('2a', 16, '2TP', 16, '#ef4444'), _w('2j', 22, '2BN', 22, '#1e293b'),
        // Tie FF1, FF2, FF3 PREbar to +5V
        _w('a', 37, 'TP', 37, '#ef4444'),
        _w('j', 46, 'BP', 46, '#ef4444'),
        _w('a', 47, 'TP', 47, '#ef4444'),
        // LED cathodes -> GND
        _w('2a', 32, '2TN', 32, '#1e293b'), _w('2a', 39, '2TN', 39, '#1e293b'),
        _w('2a', 46, '2TN', 46, '#1e293b'), _w('2a', 53, '2TN', 53, '#1e293b'),
        _w('2j', 32, '2BN', 32, '#1e293b'), _w('2j', 39, '2BN', 39, '#1e293b'),
        _w('2j', 46, '2BN', 46, '#1e293b'), _w('2j', 53, '2BN', 53, '#1e293b'),

        // === 2. CONTROL SIGNALS MODE, ¬NẠP, ¬XÓA ===
        // MODE(j3) -> FB_XOR 1A(f23)
        _w('i', 3, 'i', 23, '#f97316'),
        // ¬NẠP(j6) -> AND 1A(f13) & FF0.1PRE(f36)
        _w('h', 6, 'h', 13, '#a855f7'),
        _w('g', 13, 'g', 36, '#a855f7'),
        // ¬XÓA(j9) -> AND 1B(f14) & FF0.1CLR(f33)
        _w('i', 9, 'i', 14, '#ef4444'),
        _w('h', 14, 'h', 33, '#ef4444'),
        // CLR123 = AND 1Y(f15) -> FF1.2CLR(e34), FF2.1CLR(f43), FF3.2CLR(e44)
        _w('g', 15, 'd', 34, '#a855f7'),
        _w('c', 34, 'c', 44, '#a855f7'),
        _w('d', 44, 'g', 43, '#a855f7'),

        // === 3. COMMON SYNCHRONOUS CLK ===
        // FF0.1CLK(f35) -> FF1.2CLK(e36) -> FF2.1CLK(f45) -> FF3.2CLK(e46)
        _w('h', 35, 'd', 36, '#3b82f6'),
        _w('c', 36, 'g', 45, '#3b82f6'),
        _w('h', 45, 'd', 46, '#3b82f6'),

        // === 4. RING / JOHNSON SHIFT CHAIN ===
        // FB_XOR 1Y(f25) -> FF0.1D(f34)
        _w('g', 25, 'g', 34, '#eab308'),
        // Q0(f37) -> FF1.2D(e35)
        _w('g', 37, 'd', 35, '#22c55e'),
        // Q1(e38) -> FF2.1D(f44)
        _w('d', 38, 'g', 44, '#22c55e'),
        // Q2(f47) -> FF3.2D(e45)
        _w('g', 47, 'd', 45, '#22c55e'),
        // Q3(e48) -> FB_XOR 1B(f24)
        _w('b', 48, 'g', 24, '#eab308'),

        // === 5. Q0..Q3 -> BO 2 LEDs & ENC (74LS86 #2) ===
        // Q0(f37) -> LED Q0(2b28) & ENC 1A(2f16)
        _w('h', 37, '2b', 28, '#22c55e'),
        _w('2d', 28, '2g', 16, '#22c55e'),
        // Q1(e38) -> LED Q1(2b35) & ENC 2A(2f19)
        _w('c', 38, '2b', 35, '#22c55e'),
        _w('2d', 35, '2g', 19, '#22c55e'),
        // Q2(f47) -> LED Q2(2b42) & ENC 3A(2e21)
        _w('h', 47, '2b', 42, '#22c55e'),
        _w('2d', 42, '2d', 21, '#22c55e'),
        // Q3(e48) -> LED Q3(2b49) & ENC 4A(2e18)
        _w('c', 48, '2b', 49, '#22c55e'),
        _w('2d', 49, '2d', 18, '#22c55e'),

        // === 6. KEYS K0..K3 -> ENC 1B..4B ===
        _w('2i', 3, '2i', 17, '#3b82f6'),  // K0 -> 1B(2f17)
        _w('2h', 6, '2h', 20, '#3b82f6'),  // K1 -> 2B(2f20)
        _w('2g', 9, '2c', 20, '#3b82f6'),  // K2 -> 3B(2e20)
        _w('2g', 12, '2c', 17, '#3b82f6'), // K3 -> 4B(2e17)

        // === 7. ENCODED OUTPUTS Y0..Y3 -> BO 2 YELLOW LEDs ===
        _w('2g', 18, '2g', 28, '#eab308'), // Y0(2f18) -> 2h28
        _w('2h', 21, '2i', 35, '#eab308'), // Y1(2f21) -> 2h35
        _w('2b', 22, '2g', 42, '#eab308'), // Y2(2e22) -> 2h42
        _w('2b', 19, '2g', 49, '#eab308')  // Y3(2e19) -> 2h49
      ];
      return {
        boardCount: 2,
        linkBoardRails: true,
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 35 }, // Common CLK
        probes: {
          ch1: { row: 'j', col: 35 },  // CLK
          ch2: { row: '2a', col: 28 }, // Q0
          ch3: { row: '2a', col: 35 }, // Q1
          ch4: { row: '2a', col: 42 }, // Q2
          ch5: { row: '2a', col: 49 }  // Q3
        }
      };
    }
  },

  // ==================== ĐỀ 12 A: BỘ HẸN GIỜ ĐẾM LÙI CÓ NẠP GIÁ TRỊ ====================
  de_12_a: {
    title: 'Đề 12 A: Bộ hẹn giờ đếm lùi có nạp giá trị',
    note: '• Chọn giá trị nạp <b>S2 S1 S0</b> (mặc định <code>101 = 5</code>), click <b>NẠP = 1</b> rồi về <b>0</b> để nạp bất đồng bộ vào <b>Q2 Q1 Q0</b> (qua 6 cổng NAND <code>74LS00</code>).<br>• Bấm <b>CHẠY</b> hoặc <b>⚡ 1 Xung</b> ở Máy phát xung <b>CLK</b> (sườn dương): đếm lùi <code>101 → 100 → 011 → 010 → 001 → 000</code>.<br>• Khi về <b>000</b>: <b>LED HẾT GIỜ</b> (đỏ) sáng và khóa xung CLK qua <code>74LS32 + 74LS08</code> nên mọi xung sau đó đều giữ nguyên <code>000</code>.',
    build: () => {
      // ===== BO 1: S2..S0, NẠP + 2x 74LS00 + 74LS32 + 74LS08 =====
      // S2(j3), S1(j6), S0(j9), NẠP(j12)
      // 74LS00 #1 (NAND1) at col 16 (16..22): VCC=e16, GND=f22
      //   G1: 1A=f16(S0),    1B=f17(NẠP) -> 1Y=f18 (¬PRE0)
      //   G2: 2A=f19(¬PRE0), 2B=f20(NẠP) -> 2Y=f21 (¬CLR0)
      //   G3: 3A=e21(S1),    3B=e20(NẠP) -> 3Y=e22 (¬PRE1)
      //   G4: 4A=e18(¬PRE1), 4B=e17(NẠP) -> 4Y=e19 (¬CLR1)
      // 74LS00 #2 (NAND2) at col 26 (26..32): VCC=e26, GND=f32
      //   G1: 1A=f26(S2),    1B=f27(NẠP) -> 1Y=f28 (¬PRE2)
      //   G2: 2A=f29(¬PRE2), 2B=f30(NẠP) -> 2Y=f31 (¬CLR2)
      //   G3: 3A=e31(NZ),    3B=e30(NZ)  -> 3Y=e32 (HẾT_GIỜ)
      // 74LS32 (OR) at col 36 (36..42): VCC=e36, GND=f42
      //   G1: 1A=f36(Q0),    1B=f37(Q1)  -> 1Y=f38 (Q0+Q1)
      //   G2: 2A=f39(Q0+Q1), 2B=f40(Q2)  -> 2Y=f41 (NZ = Q0+Q1+Q2)
      // 74LS08 (AND) at col 46 (46..52): VCC=e46, GND=f52
      //   G1: 1A=f46(CLK),   1B=f47(NZ)  -> 1Y=f48 (CLK_EN)
      //
      // ===== BO 2: 2x 74LS74 (Down Counter) + LEDs Q2, Q1, Q0, HẾT GIỜ =====
      // 74LS74 #1 (FF0/1) at 2e col 12 (12..18): VCC=2e12, GND=2f18
      //   Q0: 1CLR=2f12(¬CLR0), 1D=2f13(Q0bar), 1CLK=2f14(CLK_EN), 1PRE=2f15(¬PRE0), 1Q=2f16(Q0), 1Qbar=2f17
      //   Q1: 2CLR=2e13(¬CLR1), 2D=2e14(Q1bar), 2CLK=2e15(Q0),     2PRE=2e16(¬PRE1), 2Q=2e17(Q1), 2Qbar=2e18
      // 74LS74 #2 (FF2) at 2e col 22 (22..28): VCC=2e22, GND=2f28
      //   Q2: 1CLR=2f22(¬CLR2), 1D=2f23(Q2bar), 1CLK=2f24(Q1),     1PRE=2f25(¬PRE2), 1Q=2f26(Q2), 1Qbar=2f27
      //   Unused FF2: 2CLR=2e23, 2PRE=2e26 -> +5V
      const components = [
        // Bo 1
        _c('LOGIC_IN', { row: 'j', col: 3, state: 1, label: 'S2' }),
        _c('LOGIC_IN', { row: 'j', col: 6, state: 0, label: 'S1' }),
        _c('LOGIC_IN', { row: 'j', col: 9, state: 1, label: 'S0' }),
        _c('LOGIC_IN', { row: 'j', col: 12, state: 0, label: 'NẠP' }),
        _c('74LS00', { row: 'e', col: 16, label: 'NAND1' }),
        _c('74LS00', { row: 'e', col: 26, label: 'NAND2' }),
        _c('74LS32', { row: 'e', col: 36, label: 'OR' }),
        _c('74LS08', { row: 'e', col: 46, label: 'AND' }),
        // Bo 2
        _c('74LS74', { row: '2e', col: 12, label: 'FF0/1' }),
        _c('74LS74', { row: '2e', col: 22, label: 'FF2' }),
        // 3 Binary remaining LEDs Q2..Q0 (Green) + HẾT GIỜ (Red)
        _c('RESISTOR', { row: '2c', col: 34, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 37, label: 'Q2' }),
        _c('RESISTOR', { row: '2c', col: 40, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 43, label: 'Q1' }),
        _c('RESISTOR', { row: '2c', col: 46, span: 3, resistance: 330 }),
        _c('LED_GREEN', { row: '2c', col: 49, label: 'Q0' }),
        _c('RESISTOR', { row: '2c', col: 53, span: 3, resistance: 330 }),
        _c('LED_RED', { row: '2c', col: 56, label: 'HẾT GIỜ' })
      ];
      const wires = [
        // === 1. POWER & GND ===
        _w('a', 16, 'TP', 16, '#ef4444'), _w('j', 22, 'BN', 22, '#1e293b'),
        _w('a', 26, 'TP', 26, '#ef4444'), _w('j', 32, 'BN', 32, '#1e293b'),
        _w('a', 36, 'TP', 36, '#ef4444'), _w('j', 42, 'BN', 42, '#1e293b'),
        _w('a', 46, 'TP', 46, '#ef4444'), _w('j', 52, 'BN', 52, '#1e293b'),
        _w('2a', 12, '2TP', 12, '#ef4444'), _w('2j', 18, '2BN', 18, '#1e293b'),
        _w('2a', 22, '2TP', 22, '#ef4444'), _w('2j', 28, '2BN', 28, '#1e293b'),
        // Unused FF2 PRE/CLR -> +5V
        _w('2a', 23, '2TP', 23, '#ef4444'),
        _w('2a', 26, '2TP', 26, '#ef4444'),
        // LED cathodes -> GND
        _w('2a', 38, '2TN', 38, '#1e293b'),
        _w('2a', 44, '2TN', 44, '#1e293b'),
        _w('2a', 50, '2TN', 50, '#1e293b'),
        _w('2a', 57, '2TN', 57, '#1e293b'),

        // === 2. ASYNC LOAD NETWORK (6 NAND GATES) ===
        // NẠP(j12) -> NAND1 1B(f17), 2B(f20), 3B(e20), 4B(e17) & NAND2 1B(f27), 2B(f30)
        _w('i', 12, 'i', 17, '#a855f7'),
        _w('i', 17, 'i', 20, '#a855f7'),
        _w('h', 17, 'd', 17, '#a855f7'),
        _w('c', 17, 'c', 20, '#a855f7'),
        _w('i', 20, 'i', 27, '#a855f7'),
        _w('i', 27, 'i', 30, '#a855f7'),
        // S0(j9) -> NAND1 1A(f16), S1(j6) -> NAND1 3A(e21), S2(j3) -> NAND2 1A(f26)
        _w('h', 9, 'h', 16, '#eab308'),
        _w('g', 6, 'd', 21, '#eab308'),
        _w('h', 3, 'h', 26, '#eab308'),
        // Internal ¬PRE_i -> second NAND input for ¬CLR_i
        _w('g', 18, 'g', 19, '#f97316'), // ¬PRE0(f18) -> 2A(f19)
        _w('b', 22, 'b', 18, '#f97316'), // ¬PRE1(e22) -> 4A(e18)
        _w('g', 28, 'g', 29, '#f97316'), // ¬PRE2(f28) -> 2A(f29)
        // ¬PRE / ¬CLR -> FF0, FF1, FF2
        _w('h', 18, '2g', 15, '#f97316'), // ¬PRE0 -> FF0.1PRE(2f15)
        _w('g', 21, '2g', 12, '#a855f7'), // ¬CLR0 -> FF0.1CLR(2f12)
        _w('c', 22, '2b', 16, '#f97316'), // ¬PRE1 -> FF1.2PRE(2e16)
        _w('d', 19, '2b', 13, '#a855f7'), // ¬CLR1 -> FF1.2CLR(2e13)
        _w('h', 28, '2g', 25, '#f97316'), // ¬PRE2 -> FF2.1PRE(2f25)
        _w('g', 31, '2g', 22, '#a855f7'), // ¬CLR2 -> FF2.1CLR(2f22)

        // === 3. 3-BIT ASYNC DOWN COUNTER (D_i = Qbar_i, Q_i -> CLK_{i+1}) ===
        _w('2g', 17, '2g', 13, '#eab308'), // Q0: Qbar(2f17) -> D(2f13)
        _w('2c', 18, '2c', 14, '#eab308'), // Q1: Qbar(2e18) -> D(2e14)
        _w('2g', 27, '2g', 23, '#eab308'), // Q2: Qbar(2f27) -> D(2f23)
        // Clocks: CLK_EN(f48) -> Q0.1CLK(2f14); Q0(2f16) -> Q1.2CLK(2e15); Q1(2e17) -> Q2.1CLK(2f24)
        _w('g', 48, '2g', 14, '#3b82f6'),
        _w('2h', 16, '2d', 15, '#3b82f6'),
        _w('2d', 17, '2g', 24, '#3b82f6'),

        // === 4. ZERO DETECTION (NZ = Q0+Q1+Q2), STOP CLK & LED HẾT GIỜ ===
        // Q0(2f16) -> LED Q0(2b46) & OR1.1A(f36)
        _w('2g', 16, '2b', 46, '#22c55e'),
        _w('2i', 16, 'g', 36, '#22c55e'),
        // Q1(2e17) -> LED Q1(2b40) & OR1.1B(f37)
        _w('2c', 17, '2b', 40, '#22c55e'),
        _w('2b', 17, 'g', 37, '#22c55e'),
        // Q2(2f26) -> LED Q2(2b34) & OR2.2B(f40)
        _w('2g', 26, '2b', 34, '#22c55e'),
        _w('2h', 26, 'g', 40, '#22c55e'),
        // OR1.1Y(f38) -> OR2.2A(f39)
        _w('g', 38, 'g', 39, '#22c55e'),
        // NZ = OR2.2Y(f41) -> AND1.1B(f47) & NAND2 G3 (e31, e30)
        _w('g', 41, 'g', 47, '#3b82f6'),
        _w('h', 41, 'd', 31, '#ef4444'),
        _w('c', 31, 'c', 30, '#ef4444'),
        // HẾT GIỜ = NAND2 3Y(e32) -> LED HẾT GIỜ(2b53)
        _w('b', 32, '2b', 53, '#ef4444')
      ];
      return {
        boardCount: 2,
        linkBoardRails: true,
        components,
        wires,
        bottomRailMode: 'digital',
        clockTarget: { row: 'g', col: 46 }, // CLK -> AND1.1A
        probes: {
          ch1: { row: 'j', col: 46 },  // CLK
          ch2: { row: '2a', col: 46 }, // Q0
          ch3: { row: '2a', col: 40 }, // Q1
          ch4: { row: '2a', col: 34 }, // Q2
          ch5: { row: '2a', col: 53 }  // HẾT GIỜ
        }
      };
    }
  }
};
