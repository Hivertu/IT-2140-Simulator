# IT2140 Breadboard Lab Simulator

Ứng dụng web mô phỏng **bo mạch cắm (breadboard)** trực quan phục vụ học tập và thực hành môn **Thực hành Điện tử cho CNTT (IT2140)** — hỗ trợ cả **mạch số (họ IC 74LS)** và **mạch tương tự (Op-Amp LM741)** với bộ giải lai **MNA + Logic tuần tự** chạy hoàn toàn trên trình duyệt (không cần cài đặt, không cần server).

---

## Tính năng hiện có

### 1. Bo mạch cắm & Thao tác trực quan
- **Bo mạch chuẩn 830 lỗ (63 cột, dãy `a–e` | `f–j`, 2 thanh nguồn trên/dưới)**: tự động tô sáng hàng/cột nối điện bên trong khi di chuột và hiển thị **điện áp thực + mức logic + tên chân IC**.
- **Hỗ trợ ghép tối đa 3 bo mạch xếp tầng** (`+ Bo` / `− Bo`) với tùy chọn **`Nối chung 5V/GND`** giữa các bo (có cầu nối trực quan ở mép trái) hoặc tách độc lập từng bo để tự câu dây nguồn như mạch thật.
- **Đầy đủ công cụ thao tác**:
  - **🖱️ Chọn / Bấm (`V`)**: gạt công tắc, bấm nút, xem sơ đồ chân IC & dây nối; giữ chuột trái vùng trống để kéo bo.
  - **✥ Di chuyển (`M`)**: kéo thả trực tiếp IC, linh kiện và 2 đầu chân dây nối sang lỗ mới (kể cả giữa các bo).
  - **🖐️ Kéo (`H`)**: kéo bo mạch tự do (hoặc **giữ chuột phải + kéo**, **chuột giữa + kéo**, **`Space` + kéo** ở mọi chế độ).
  - **〰️ Đi dây (`W`)**: nối dây 8 màu phân biệt tín hiệu; nhấn **`R`** để xoay linh kiện; cuộn chuột để **zoom đúng vị trí con trỏ** (65%–350%).
  - **Hoàn tác / Làm lại (`Ctrl+Z` / `Ctrl+Y`)** và **Lưu / Mở mạch dạng JSON**.

### 2. Thư viện linh kiện chuẩn IT2140 (Labs 9–15)
- **IC cổng logic (74LS)**: `74LS00` (NAND), `74LS02` (NOR), `74LS04` (NOT), `74LS08` (AND), `74LS32` (OR), `74LS86` (XOR).
- **IC mạch tổ hợp**: `74LS157` (4× MUX 2-1), `74LS83` (Bộ cộng 4-bit, `VCC=5, GND=12`), `74LS283` (Bộ cộng 4-bit, `VCC=16, GND=8`), `74LS247` (Giải mã BCD → LED 7-thanh).
- **IC tuần tự (Flip-Flop)**: `74LS74` (2× D-FF sườn lên), `74LS76` (2× JK-FF sườn xuống, `VCC=5, GND=13`), `74LS73` (2× JK-FF sườn xuống, `VCC=4, GND=11`).
- **IC tương tự**: `LM741` (Op-Amp DIP-8, hỗ trợ nguồn đôi `±15V`).
- **Hiển thị & thụ động**: Điện trở (220Ω – 100kΩ, hiện đúng 4 vạch màu, tùy chỉnh độ dài chân 2–6 lỗ), LED đơn (Đỏ, Xanh lá, Vàng, Xanh dương), LED 7-thanh (`CA+` & `CC−`), Công tắc gạt 3-pin (`SPDT`), Nút bấm (`Pushbutton`), Công tắc `DIP 4-bit`, Nguồn Logic `0/1`.

### 3. Thiết bị phòng Lab tích hợp
- **🔋 Nguồn DC (Aditeg)**: bật/tắt nguồn, chuyển đổi thanh nguồn dưới giữa chế độ **Số (`+5V / GND`)** và **Op-Amp (`+15V / −15V`)**.
- **⏱️ Máy phát xung (CLK)**: tần số `0.5 – 10 Hz`, nút **CHẠY/DỪNG**, nút **⚡ 1 Xung** thủ công và gắn đầu ra `CLK` vào bất kỳ lỗ cắm nào.
- **📟 Đồng hồ đa năng (DMM)**: gắn que đỏ `(+)` / que đen `(−)` để đo điện áp DC chính xác đến mV và trạng thái logic (`HIGH / LOW / ANALOG / FLOAT`).
- **📈 Máy hiện sóng 5 kênh (`C1–C5`)**: quan sát đồng thời 5 dạng sóng (VD: `CLK + Q0 + Q1 + Q2 + Q3`) kèm nút tạm dừng.

### 4. Bảng đấu nối chân IC thực tế & Kiểm tra lỗi mạch (ERC)
- **Tab `🔌 Bảng đấu nối`**: tự động phân tích toàn bộ kết nối theo **tên IC & số chân** (gom thành 3 nhóm: *Nguồn & Mass*, *Xung CLK & Đầu vào*, *Tín hiệu giữa các linh kiện*), hỗ trợ **di chuột sáng chân trên bo**, **tick đánh dấu khi lắp mạch thật** và **Copy dạng text**.
- **10 nhóm cảnh báo lỗi thực tế (ERC)**: ngắn mạch nguồn, cắm ngược nguồn IC (`VCC < GND`), quá áp IC 74LS (> 5.5V), xung đột ngõ ra / nối tắt tín hiệu, cắm 2 chân điện trở/LED cùng 1 cột breadboard, quá tải công suất điện trở (> 0.25W), LED đơn & LED 7-thanh quá dòng (> 25mA / thiếu trở 330Ω), LED 7-thanh nối ngược cực `COM`, IC chưa cấp nguồn, trạng thái cấm Flip-Flop (`PRĒ = CLR̄ = 0`), và cảnh báo tắt màn hình `74LS247` (`BĪ = 0`).

### 5. 14 mạch mẫu dựng sẵn (Lab 9 – Lab 15 & Đề mẫu cuối kỳ)
- **Lab 9.1 & 9.2**: DAC 3-bit trọng số nhị phân & DAC 4-bit mạng R-2R (`LM741`).
- **Lab 10.1 & 10.2**: Cổng XOR từ cổng cơ bản & Bộ cộng đầy đủ 1-bit (Full Adder).
- **Lab 11.1 & 11.2**: Bộ chọn kênh MUX 2-1 & MUX 4-1.
- **Lab 12**: Bộ cộng-trừ 4-bit (`74LS83 + 74LS86`) + giải mã `74LS247` + LED 7-thanh.
- **Lab 13.1 & 13.2**: Flip-Flop D (`74LS00 + 74LS04`) & Flip-Flop J-K (`74LS08 + 74LS00`).
- **Lab 14.1 & 14.2**: Bộ đếm không đồng bộ 4-bit (`74LS74`) & Bộ đếm đồng bộ chẵn/lẻ 4-bit (`2× 74LS76 + 74LS00 + 74LS08`).
- **Lab 15.1 & 15.2**: Thanh ghi dịch 4-bit SISO & PISO (`74LS157 + 2× 74LS74`).
- **Đề mẫu Câu A**: Bãi gửi xe thông minh đếm xe vào/ra 0–6 xe (2 bo mạch, 7 IC, 4 LED trạng thái).

> **Ghi chú giới hạn hiện tại**: Bộ giải tương tự (MNA) giải mạch **DC xác lập** (đủ cho DAC LM741, điện trở, LED); chưa mô phỏng tụ điện, cuộn cảm, hay tín hiệu AC/tần số cao.

---

## Tech Stack & Cấu trúc thư mục

- **Frontend thuần (Zero-dependency)**: HTML5, CSS3, Vanilla JavaScript (ES6+), SVG (vẽ bo mạch & linh kiện), Canvas 2D (máy hiện sóng).
- **Yêu cầu môi trường**: Trình duyệt hiện đại bất kỳ (Chrome, Edge, Firefox, Safari). Không cần Node.js, không cần build step, không cần biến môi trường (`.env`).

```text
breadboard-simulator/
├── index.html          # Giao diện bàn thí nghiệm & thanh thiết bị đo
├── styles.css          # Giao diện dark workbench & bố cục breadboard
├── js/
│   ├── catalog.js      # Danh mục IC, linh kiện, sơ đồ chân & vạch màu điện trở
│   ├── solver.js       # Bộ giải lai MNA (tương tự) + Logic số 74LS + Kiểm tra lỗi ERC
│   ├── presets.js      # 14 mạch mẫu Lab 9–15 & Đề mẫu Câu A
│   ├── renderer.js     # Bộ vẽ SVG breadboard, linh kiện, dây nối & đầu đo
│   └── app.js          # Điều khiển tương tác, Zoom/Pan, Undo/Redo, Oscilloscope & Bảng đấu nối
├── README.md
└── .gitignore
```

---

## Cài đặt & Hướng dẫn sử dụng

### Cách chạy
1. **Chạy trực tiếp**: Mở file `index.html` bằng trình duyệt (nhấp đúp trực tiếp, không cần cài thêm gì).
2. *(Tùy chọn)* Chạy qua static server nội bộ nếu muốn phát triển thêm:
   ```bash
   npx serve .
   ```

### Luồng sử dụng thực tế
1. **Dùng mạch mẫu**: Chọn bài Lab ở menu **Mạch mẫu** trên thanh trên cùng → bấm **`CHẠY`** / **`⚡ 1 Xung`** ở khung **Máy phát xung (CLK)** hoặc click trực tiếp vào các đầu vào `0/1` để kiểm thử.
2. **Tự lắp mạch mới**:
   - Chọn **— Bo mạch trống —** (bấm **`+ Bo`** nếu cần 2–3 bo).
   - Click linh kiện ở cột trái → click lên bo mạch để cắm (nhấn **`R`** để xoay).
   - Chọn **Đi dây (`W`)** → chọn màu dây → click 2 lỗ cắm để nối.
   - Dùng **Di chuyển (`M`)** để chỉnh lại vị trí IC hoặc đầu dây; **giữ chuột phải + kéo** để di chuyển bo, **cuộn chuột** để zoom.
   - Theo dõi hộp cảnh báo phía dưới cột phải nếu có lỗi đấu nối / quá dòng / thiếu nguồn.
3. **Lắp ra mạch thật**: Mở tab **`🔌 Bảng đấu nối`** ở cột phải để xem danh sách chân IC nối với nhau, di chuột để đối chiếu chân trên bo, tick từng dòng đã cắm và bấm **`📋 Copy`** nếu cần đưa vào báo cáo.
4. **Lưu & Chia sẻ**: Dùng nút **`💾 Lưu`** để xuất file `.json` và **`📂 Mở`** để nạp lại mạch bất cứ lúc nào.

### Kiểm tra cú pháp (tùy chọn, nếu có Node.js)
```bash
node --check js/catalog.js
node --check js/solver.js
node --check js/presets.js
node --check js/renderer.js
node --check js/app.js
```
