# 02. Hướng Dẫn Sử Dụng / User Guide — Veritas Legal Chambers

> **VN:** Hướng dẫn từng bước khai thác trọn vẹn không gian **Phòng Luật Sống 3D**, 4 pha điều phối của **Luật Sư Trưởng & Luật Sư Cộng Sự**, Bàn Luật Sư 4 chế độ (Thác Vốn M&A, Redline LCS, Nghị Định 13, Xung Đột 409) và Tổ hợp Pháp chế Chuyên sâu.
>
> **EN:** Step-by-step interactive walkthrough of the **Living 3D Law Chambers**, the 4-phase choreography of the **Managing Partner & Senior Associate**, the 4-tab Counsel Workbench (M&A Waterfall, Pure-LCS Redline, Decree 13 PDPD, Conflict 409), and the deferred Deep Legal Suite.

---

## 1. Thanh Điều Hướng & Phím Tắt Nhanh / Header Controls & Studio Hotkeys

Thanh điều hướng cố định phía trên (`Header.tsx`, chiều cao `52px`) cung cấp đầy đủ công cụ tác nghiệp không che khuất sân khấu 3D:

- **Điều hướng phân khu (Quick Jump):** `3D Chambers`, `Closing RFC`, `Contracts`, `Redline`, `Cap-Table`, `Consult`.
- **Chuyển ngôn ngữ (`EN | VI`):** Chuyển đổi tức thì toàn bộ giao diện, nhãn 3D, hồ sơ hợp đồng và thanh pha phiên tòa giữa Tiếng Anh và Tiếng Việt.
- **Chuyển đơn vị tiền tệ (`USD | VND`):** Quy đổi đồng bộ theo tỷ giá `25,400 VNĐ/USD` trong Contract Studio, Cap-Table và Retainer Estimator.
- **Chế độ ánh sáng (`Daylight Chambers` / `Evening Salon`):** Chuyển đổi giữa tông giấy pháp chế ban ngày (`#f8f5ee`) và phòng tư vấn tối (`#0d1320`), đồng thời thay đổi môi trường phản xạ PMREM 3D.
- **Tài Liệu Dự Án (`Docs & Tech`):** Mở trình đọc tài liệu kỹ thuật 4 phần tích hợp ngay trong ứng dụng (tự động tạm dừng WebGL nền về `0%` GPU khi đọc).
- **Kho Bản Nháp (`Drafts`):** Mở ngăn kéo quản lý hợp đồng đã lưu cục bộ trong `localStorage`.

### Bảng Phím Tắt Toàn Cục / Global Keyboard Shortcuts
*(Tự động bỏ qua khi con trỏ đang nhập liệu trong `input`, `textarea` hoặc `select` qua `shouldIgnoreKeyboardEvent`)*

| Phím / Key | Chức Năng (VI) | Action (EN) |
| :--- | :--- | :--- |
| `1` – `5` | Chuyển nhanh tới Phòng 3D (`1`), Hồ Sơ RFC (`2`), Hợp Đồng (`3`), Redline (`4`), Đặt Lịch (`5`) | Jump to 3D Chambers (`1`), Closing RFC (`2`), Contracts (`3`), Redline (`4`), Consult (`5`) |
| `Space` | Tạm dừng / tiếp tục dòng chảy vàng lỏng 3D và hoạt cảnh nhân vật | Play / pause 3D liquid-gold conduits and Living Chambers actors |
| `R` | Đặt lại góc nhìn camera 3D và mức thu phóng về `1.0x` | Reset 3D camera orbit yaw/pitch and zoom scale to `1.0x` |
| `L` | Đổi nhanh song ngữ `EN <-> VI` | Toggle `EN <-> VI` chambers locale |
| `?` | Mở / đóng bảng tra cứu phím tắt (`StudioShortcutLegend`) | Toggle the Studio Shortcut Legend |
| `Esc` | Đóng mọi hộp thoại, Kho Bản Nháp và Trình đọc Tài Liệu | Dismiss open modals, Drafts Vault, and Docs Reader |

---

## 2. Khai Thác Sân Khấu 3D & Phòng Luật Sống / 3D Stage & Living Chambers Choreography

### A. Điều Khiển Camera & Tương Tác Trực Tiếp 5 Bồn Thác Vốn
1. **Xoay góc nhìn (Orbit):** Giữ chuột trái và kéo trực tiếp trên khung 3D để xoay ngang (`yaw` giới hạn `[-0.78, +0.78]` rad) và nghiêng dọc (`pitch` giới hạn `[-0.28, +0.32]` rad).
2. **Thu phóng không cản cuộn trang (Modifier-Gated Zoom):** Cuộn chuột thông thường luôn ưu tiên cuộn trang mượt mà (`0` chặn cuộn). Để thu phóng 3D (`0.72x` tới `1.42x`), giữ **`Ctrl + Lăn chuột`** hoặc bấm các nút **`+` / `-` / `Reset`** ở góc dưới phải sân khấu.
3. **Chọn tầng thanh khoản (Raycast Vessel Picking):** Nhấp trực tiếp lên bất kỳ bồn cẩm thạch nào trong 3D (hoặc dãy 5 nút `1. Debt` .. `5. Founders` ngay dưới khung 3D). Thẻ nổi 3D (`calloutOverlayRef`) sẽ tự động chiếu tọa độ theo bồn được chọn, hiển thị số tiền chi trả, `%` tổng giá trị thoái vốn và trạng thái pháp lý.
4. **4 Góc Camera Tự Động Theo Tab & Mặt Cắt 3D (`veritasChambersScene.ts`):**
   - Mỗi tab ở Bàn Luật Sư (`waterfall`, `redline`, `pdpd`, `conflict`) tự động nội suy camera mượt tới góc tối ưu tương ứng.
   - Bấm **`Section Cutaway / Mặt Cắt 3D`** ở góc dưới trái để cắt mặt đứng bệ đá và 5 bồn cẩm thạch, quan sát trục dẫn thủy lực bằng đồng và ống tràn định giá bên trong.
   - Bấm **`Deep Workbench / Bàn Chuyên Sâu`** để mở toàn bộ Tổ hợp Pháp chế phía dưới và kích hoạt kịch bản kiểm thử sốc (`$38M` thoái vốn + chế độ `2x Toxic Double-Dip` + cảnh báo đỏ).

### B. 4 Pha Phiên Phòng Luật Sống (Managing Partner & Senior Associate Choreography)
Ngay bên dưới khung WebGL2 là thanh **`CHAMBERS PROCEEDING / PHIÊN PHÒNG LUẬT SỐNG`** (`data-testid="chambers-proceeding-bar"`). Bạn có thể bật **`Auto-Cycle: ON`** để tự động luân chuyển mỗi `8.0` giây, hoặc nhấp trực tiếp vào từng pha để khóa và quan sát chi tiết:

1. **`01 · Brief Review (Thẩm Định Hồ Sơ)`:**
   - **Luật Sư Trưởng** cúi nhẹ về phía bàn Mahogany, ánh mắt lia theo bộ hồ sơ `VERITAS M&A BRIEF` phát sáng, tay trái rà soát điều khoản trong khi tay phải giữ búa ở tư thế nghỉ.
   - **Luật Sư Cộng Sự** chỉnh góc cặp hồ sơ da cạnh bục chứng cứ; Cán Cân Công Lý đung đưa nhẹ và vòng kiểm định xoay tốc độ nền (`0.55 rad/s`).
2. **`02 · Clause Audit (Soát Xét Điều Khoản)`:**
   - Chùm tia quét kiểm định màu vàng đồng (`auditBeamOpacity`) tăng cường độ chiếu xuống bàn hội nghị, vòng quét hiệu chuẩn dịch chuyển lên xuống quanh Cán Cân, vòng tròn kiểm định tăng tốc (`1.85 rad/s`) và 6 gói tin chứng cứ dọc cung Bezier tăng tốc lên `1.45x`.
   - Cán Cân Công Lý dao động tắt dần theo hàm mũ (`exp(-pt * 0.38) * sin(pt * 3.4)`) rồi hội tụ về trạng thái cân bằng.
3. **`03 · Arbitration (Tranh Tụng Trọng Tài)`:**
   - **Luật Sư Cộng Sự** bước nghiêng thân về phía trước, tay phải vung cao thuyết trình lập luận (`associateRightArmRaise` lên tới `0.98`, quét ngang `0.62`), tay trái nghiêng cặp chứng cứ hướng về bàn chủ tọa.
   - **Luật Sư Trưởng** xoay đầu lắng nghe, nâng chân mày và cân nhắc hồ sơ trong khi hai đĩa Cán Cân chao đảo mạnh (`0.21 rad`) theo nhịp tranh tụng.
4. **`04 · Final Award (Tuyên Phán Quyết)`:**
   - **Luật Sư Trưởng** thực hiện nhịp gõ búa kép uy nghiêm lặp lại mỗi `3.2` giây (`computeGavelStrikeCadence`): nâng búa lên đỉnh, hạ dứt khoát xuống đế gỗ hai nhịp liên tiếp, phát ra vòng sóng xung kích vàng (`gavelImpactRing`) trên mặt bàn.
   - Cán Cân Công Lý khóa cứng về cân bằng tuyệt đối (`~0.008 rad`) và huy hiệu **`VERITAS AWARD — VERIFIED SEAL`** bừng sáng phía trên bàn đàm phán.

---

## 3. Hướng Dẫn Tác Nghiệp Trên Bàn Luật Sư 4 Chế Độ / 4-Tab Counsel Workbench

### Tab 1: Thác Vốn M&A (`Waterfall / Thác Vốn`)
1. Kéo thanh trượt **`Exit Valuation Proceeds`** từ `$15M` đến `$120M` (hoặc chọn nhanh mốc `$15M`, `$45M`, `$65M`, `$120M`). Quan sát mực vàng lỏng trong 5 bồn 3D và tốc độ đổ tràn thay đổi theo thời gian thực.
2. Chuyển đổi giữa 3 chế độ điều lệ (**Charter Liquidation Regime**):
   - **`NVCA Std (Chuẩn NVCA)`:** Series B hưởng `1.0x` không tham gia; Series A hưởng `1.0x` tham gia kèm trần `3.0x`.
   - **`Clean 1x (1x Thuần)`:** Cả Series B và Series A đều `1.0x` không tham gia (bảo vệ tối đa nhà sáng lập).
   - **`2x Toxic (Bẫy 2x)`:** Series B `2.0x` tham gia không trần + Series A `1.5x` tham gia không trần — vương miện 3D và dòng chảy lập tức chuyển đỏ cảnh báo rủi ro Double-Dip.
3. Khi chọn bồn **`Series B`** hoặc **`Series A`**, bạn có thể ghi đè trực tiếp **Hệ số ưu đãi (`1.0x / 1.5x / 2.0x`)** và **Trần tham gia Series A (`2x / 3x / 5x Cap`)**.
4. Kiểm tra thanh xanh dưới cùng: **`Exact $0.01 Conservation · Drift: $0.00`** xác nhận tổng 5 tầng khớp tuyệt đối với giá trị thoái vốn.

### Tab 2: Đối Chiếu Hợp Đồng Pure-LCS (`Redline / Đối Chiếu`)
1. Chọn 1 trong 5 mẫu điều khoản thương mại trọng yếu:
   - `RDL-PDPD-01`: Chuyển dữ liệu xuyên biên giới (Nghị định 13/2023 Điều 11, 23, 24, 25).
   - `RDL-LOL-02`: Giới hạn trách nhiệm bồi thường (Bộ luật Dân sự 2015 Điều 360 & 419).
   - `RDL-IP-03`: Quyền sở hữu trí tuệ & Work-for-Hire (Luật SHTT 2022 Điều 39 & 41).
   - `RDL-TRM-04`: Chấm dứt hợp đồng & thời hạn khắc phục (Bộ luật Dân sự 2015 Điều 428).
   - `RDL-ARB-05`: Luật điều chỉnh & Trọng tài VIAC (Luật Trọng tài Thương mại 2010).
2. Chuyển lập trường giữa **`Vendor (Bên Bán)`**, **`Balanced (Cân Bằng)`** và **`Protective (Bảo Vệ)`** để so sánh trực tiếp điểm phơi nhiễm rủi ro (`Risk Score: Baseline -> Proposed`) và dòng token xóa (gạch ngang đỏ) / thêm (nền xanh).
3. Bấm **`Test XSS Guard / Thử XSS Guard`** để chèn thử một chuỗi chứa thẻ kịch bản vào văn bản đề xuất và xác nhận React hiển thị nguyên văn an toàn tuyệt đối, không thực thi mã.

### Tab 3: Kiểm Toán Nghị Định 13/2023 (`Decree 13 / Nghị Định 13`)
1. Chọn ngưỡng SLA báo cáo sự cố dữ liệu theo **Điều 23** (`24h`, `48h`, `72h`, `73h`, `120h`). Lưu ý quy tắc hai chiều:
   - `<= 48h`: Đạt tối đa `20/20` điểm (đủ bộ đệm gửi Mẫu 03 cho Cục A05 trước hạn 72h).
   - `49h - 72h`: Cảnh báo `17/20` điểm.
   - `> 72h` (ví dụ `73h` hoặc `120h`): `0/20` điểm và **tự động hạ hạng khỏi `compliant`** ngay cả khi tổng điểm các mục khác cao.
2. Bật/tắt 6 nhóm kiểm soát: `Art. 11 Consent (15)`, `Art. 24 DPIA (20)`, `Art. 25 X-Border TIA (20)`, `Art. 26 Encryption (10)`, `Art. 28 DPO (15)` và cờ `Cross-Border Flow`.
3. Chọn **Ngày bắt đầu xử lý (`Start Date`)** để động cơ tính ngày đáo hạn nộp hồ sơ DPIA/TIA (`+60` ngày lịch chuẩn UTC).

### Tab 4: Kiểm Tra Xung Đột & Khóa Lịch (`Conflict / Xung Đột`)
1. Chọn Luật sư thành viên (`Ls. Minh Quan`, `Ls. Thao Vy`, `Ls. Hoang Khang`, `Ls. Ngoc Linh`), khung giờ (`09:00` – `15:30 ICT`), mã `Idempotency-Key`, Tên doanh nghiệp và Bên đối lập (`Opposing Party`).
2. **Thử nghiệm 4 kịch bản thực chiến:**
   - *Đặt mới hợp lệ:* Trả về **`201 Created`** kèm mã hồ sơ định danh SHA-256 (`VRT-2026-XXXX`).
   - *Gửi lặp cùng `Idempotency-Key` và cùng dữ liệu:* Trả về **`200 OK`** (`idempotent_replay: true`), không tạo trùng lịch.
   - *Dùng lại `Idempotency-Key` nhưng sửa khung giờ/dữ liệu:* Bị chặn **`409 Conflict` (`PAYLOAD_MISMATCH`)**.
   - *Nhập Bên đối lập trùng khách hàng đang đại diện* (ví dụ `Apex Meridian Ventures` hoặc `Saigon Fintech Holdings`): Bị chặn **`409 Conflict` (`CONFLICT_OF_INTEREST`)** theo Điều 9.1(a) Luật Luật sư và kích hoạt đèn đỏ trên sân khấu 3D.

---

## 4. Tổ Hợp Pháp Chế Chuyên Sâu / Deferred Deep Workbench Suite

Cuộn trang xuống dưới (tự động nạp mượt sau `280ms` khi dừng cuộn) hoặc bấm **`Mount Full Closing Suite`** để mở 5 phân hệ chuyên sâu:

1. **`01 · Closing Memo & A4 RFC`:** Tạo và tải xuống Hồ sơ Khóa sổ M&A định dạng A4 HTML chuẩn Strict-CSP (sẵn sàng in PDF) hoặc Architecture RFC Markdown kèm thông số telemetry WebGL2 và kiểm toán Nghị định 13 hiện tại.
2. **`02 · Bilingual Contract Builder`:** Chọn 4 mẫu hợp đồng song ngữ (SaaS MSA, M&A NDA, IP Assignment, Executive Employment), bật/tắt 8 điều khoản bảo vệ, chấm điểm bảo vệ `0-100`, lưu vào Kho Bản Nháp cục bộ (`localStorage`), tải `.md` hoặc in A4 trực tiếp.
3. **`03 · Full-Text Redline Studio`:** Soạn thảo song song hai khung văn bản tùy chỉnh, xem bảng trích dẫn từng điều luật Việt Nam (Nghị định 13, Bộ luật Dân sự 2015, Luật SHTT 2022, Luật Thương mại 2005) và xuất biên bản Redline `.md`/`.txt`.
4. **`04 · Post-Money SAFE & Cap-Table Studio`:** Chọn 3 kịch bản chuẩn (`M&A-01 VN-SG Series A`, `M&A-02 Participating Trap`, `M&A-03 Discount Bridge`) hoặc tự chỉnh thông số SAFE (`$500K-$3M`, Cap `$5M-$20M`, Discount `0%-30%`), Series A (`$3M-$15M` trên `$15M-$60M` Pre-Money), ESOP Refresh (`10%-15%`), và quan sát biểu đồ SVG thác vốn `$5M-$150M` cùng vùng thiệt hại Double-Dip của nhà sáng lập.
5. **`05 · Practice, Retainer & VietQR Consultation Desk`:** Dự toán phí pháp chế theo 4 nhóm thực hành (`PRAC-01` đến `PRAC-04`) gồm 10% VAT và mức tạm ứng 30%, hiển thị mã **Techcombank VietQR** (`BIN 970407`) sinh cục bộ 100% không gọi API ngoài và xuất lịch họp **`.ics` (RFC 5545)**.
