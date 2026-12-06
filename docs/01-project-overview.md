# 01. Tổng Quan Dự Án / Project Overview — Veritas Legal Chambers (v4.0.0)

> **VN:** Hồ sơ tổng quan kiến trúc và nghiệp vụ của **Veritas Legal Chambers** — nền tảng pháp chế doanh nghiệp & thẩm định giao dịch M&A xuyên biên giới (TP. Hồ Chí Minh — Singapore), kết hợp Phòng Đàm Phán 3D WebGL2 sống động, Động cơ Thác Thanh Khoản 5 Tầng chuẩn xác đến từng cent (`$0.01`), Đối chiếu Redline Pure-LCS không `innerHTML`, Kiểm toán Nghị định 13/2023/NĐ-CP và Khóa lịch Luật sư chống xung đột lợi ích.
>
> **EN:** Executive and engineering overview of **Veritas Legal Chambers** — a cross-border corporate law and M&A transaction workbench (Ho Chi Minh City Deutsches Haus — Singapore MBFC Tower 2), combining a living WebGL2 3D Chambers stage, a cent-exact (`$0.01`) 5-Vessel Liquidation Preference Waterfall engine, an XSS-free Pure-LCS Contract Redline engine, a deterministic Vietnam Decree 13/2023/ND-CP compliance matrix, and an idempotent conflict-of-interest consultation engine.

---

## 1. Bài Toán Thực Tiễn & Bối Cảnh Pháp Lý / Real-World Domain Problem

Trong các thương vụ gọi vốn Series A/B và mua bán sáp nhập (M&A) xuyên biên giới giữa Việt Nam và Singapore, ban điều hành doanh nghiệp và luật sư tư vấn thường xuyên đối mặt với 4 rủi ro cốt lõi:

1. **Sai lệch mô hình Cap-Table & Thác ưu đãi thanh khoản (M&A Waterfall Opacity & Drift):**
   - Các bảng tính Excel truyền thống dễ phát sinh lỗi tham chiếu vòng (circular reference) khi tính chuyển đổi **YC Post-Money SAFE** (`min(capPrice, discountPrice)`) đồng thời với **ESOP Pool Refresh** trước vòng Series A.
   - Khi đàm phán giữa điều khoản **1x Non-Participating** (chuẩn NVCA), **1x Participating** (bẫy Double-Dip) và **2x Participating không trần**, việc làm tròn số thực dấu phẩy động gây thất thoát sai số cộng dồn giữa tổng tiền thoái vốn và tổng tiền chi trả cho các nhóm cổ đông.
2. **Rủi ro lộ lọt thông tin mật & XSS khi đối chiếu hợp đồng (Confidential Redline & XSS Risk):**
   - Dán điều khoản M&A hoặc DPA nhạy cảm lên công cụ AI đám mây bên thứ ba vi phạm nghĩa vụ bảo mật khách hàng (attorney-client privilege).
   - Các thư viện diff web cũ xuất chuỗi HTML thô vào DOM có nguy cơ gây tấn công chèn mã độc (XSS) khi văn bản đối tác chứa ký tự đánh dấu độc hại.
3. **Áp lực tuân thủ Nghị định 13/2023/NĐ-CP (Vietnam Decree 13 PDPD Exposure):**
   - Cục An ninh mạng và phòng, chống tội phạm sử dụng công nghệ cao (**Cục A05 — Bộ Công an**) quy định chặt chẽ: sự đồng ý tách bạch (Điều 11), thông báo vi phạm dữ liệu trong **72 giờ** theo Mẫu 03 (Điều 23), nộp hồ sơ đánh giá tác động xử lý dữ liệu **DPIA** trong **60 ngày** theo Mẫu 04 (Điều 24), hồ sơ chuyển dữ liệu xuyên biên giới **TIA** trong **60 ngày** theo Mẫu 06 (Điều 25), và bổ nhiệm **DPO** bắt buộc khi xử lý dữ liệu nhạy cảm (Điều 28).
4. **Xung đột lợi ích & Trùng lịch tư vấn (Conflict of Interest & Idempotency):**
   - **Điều 9.1(a) Luật Luật sư Việt Nam** nghiêm cấm việc đồng thời đại diện cho hai bên đối lập lợi ích. Khi nhiều pháp nhân sử dụng hậu tố khác nhau (`JSC`, `Ltd`, `LLC`, `Pte`, `Group`) hoặc thao tác đặt lịch bị gửi lặp do mạng không ổn định, hệ thống thiếu khóa chống trùng (Idempotency-Key) dễ vi phạm đạo đức nghề nghiệp.

---

## 2. Mục Tiêu Hệ Thống / System Engineering Goals

- **Toán học tất định & Song trùng FE/BE (Deterministic Dual-Language Parity):** Mọi kết quả tài chính - pháp lý trên trình duyệt TypeScript (`src/engines/`) khớp 100% bit-for-bit với API Python FastAPI (`backend/app/`) thông qua bộ chuẩn vàng dùng chung `tests/golden_vectors.json`.
- **Bảo toàn tuyệt đối `$0.01` (Exact Cent Conservation):** Mô phỏng thác vốn 5 tầng từ `$0` đến `$500M` tính toán trên số nguyên cent kết hợp phân bổ phần dư lớn nhất (Largest-Remainder), đảm bảo sai số bảo toàn `conservation_error_usd === 0.00`.
- **100% Xử lý cục bộ, 0 Telemetry hợp đồng (Zero External Data Leakage):** Toàn bộ quá trình soạn thảo, đối chiếu Redline LCS, kiểm toán Nghị định 13 và tạo mã VietQR vận hành cục bộ trên trình duyệt theo Strict CSP; hỗ trợ triển khai Docker Compose đầy đủ với FastAPI + PostgreSQL 16 + Redis 7 khi cần lưu trữ tập trung.
- **Trực quan hóa 3D 60 FPS chống giật lag (60 FPS Tactile Legal Visualization):** Chuyển hóa các khái niệm pháp lý trừu tượng (ưu đãi thanh khoản, cắt mặt bằng cấu trúc vốn, quy trình tố tụng trọng tài) thành không gian Phòng Đàm Phán 3D WebGL2 sắc nét, đạt 60 FPS trên GPU thực và vận hành êm ái trên SwiftShader.

---

## 3. Các Năng Lực Chủ Lực / Flagship Capabilities

| Module / Phân Hệ | Nghiệp Vụ Cốt Lõi (VI) | Core Engineering Capability (EN) | Nguồn Thực Thi / Source Proof |
| :--- | :--- | :--- | :--- |
| **1. 5-Vessel M&A Waterfall** | Thác thanh khoản 5 tầng (`Debt`, `Series B`, `Series A`, `ESOP`, `Founders`) với 3 chế độ điều lệ | Integer-cent rational conversion solver (`NVCA Std`, `Clean 1x`, `2x Toxic`), `$0.00` drift across `$0-$500M` | `src/engines/fiveVesselWaterfallEngine.ts` + `backend/app/five_vessel_engine.py` |
| **2. Pure-LCS Redline & Risk** | Đối chiếu từng từ 5 điều khoản thương mại, chấm điểm phơi nhiễm `0-100`, trích dẫn Nghị định 13 | Word-level `Uint32Array` LCS DP (`250K` cell cap + multiset fallback), pure React JSX tokens, zero `innerHTML` | `src/engines/contractRedlineEngine.ts` + `backend/app/redline_engine.py` |
| **3. Decree 13 PDPD Audit** | Ma trận chấm điểm 100 điểm theo 6 nhóm điều khoản + tính hạn nộp A05 `+60 ngày` chuẩn UTC | Deterministic 100-pt matrix (`Art. 11/23/24/25/26-27/28`), leap-year-safe UTC `+60d`, biconditional `>=80 & <=72h` gate | `src/engines/pdpdEngine.ts` + `backend/app/pdpd_engine.py` |
| **4. Conflict & Slot Locker** | Kiểm tra xung đột đối lập theo Điều 9.1(a) Luật Luật sư và khóa khung giờ duy nhất | Synchronous FIPS 180-4 SHA-256 payload fingerprint, corporate suffix stripping, `201/200/409` idempotent ledger | `src/engines/conflictBookingEngine.ts` + `backend/app/main.py` |
| **5. Post-Money SAFE Studio** | Mô phỏng pha loãng YC SAFE + Series A + ESOP Refresh và đồ thị thác vốn `$5M-$150M` | Closed-form zero-iteration SAFE conversion (`ADR-003`), inline SVG curve with exact inflection knots & Double-Dip band | `src/engines/capTableWaterfallEngine.ts` + `src/components/CapTableWaterfallStudio.tsx` |
| **6. Contract & Retainer Desk** | Soạn hợp đồng song ngữ 8 điều khoản, kho bản nháp cục bộ, báo giá VAT/đặt cọc 30%, VietQR & `.ics` | 4 EN/VI contract templates, A4 print stylesheet, offline EMVCo NAPAS 247 Techcombank VietQR (`970407`), RFC 5545 `.ics` | `src/engines/contractEngine.ts` + `src/engines/retainer.ts` |
| **7. Strict-CSP A4 RFC Export** | Xuất Hồ sơ Khóa sổ A4 HTML độc lập và tài liệu Architecture RFC Markdown | Self-contained Strict-CSP HTML (`default-src 'none'`), HTML entity escaping + `sanitizeSafeHref` | `src/engines/interactiveArchitectureRfcExporter.ts` |

---

## 4. Phòng Luật Sống 3D & Các Nhân Vật / Living Law Chambers 3D Actors

Sân khấu 3D trung tâm (`src/stage3d/VeritasChambersStage3D.tsx`, `veritasChambersScene.ts`, `livingChambersActors.ts`) tái hiện một phòng đàm phán M&A cao cấp bằng đá cẩm thạch Carrara, gỗ óc chó và đồng kiến trúc, kết hợp hai thành phần đồng bộ:

### A. Tượng Đài Thác Vốn 5 Tầng (5-Vessel Liquidation Waterfall Monument)
- **Vòm Treo Đồng & Vương Miện Định Giá (Sovereign Arch & Exit Valuation Crown):** Xoay hai vòng đồng trục với shader ánh kim bất đẳng hướng (`BronzeCrownAnisotropicGLSL`), đổi sắc đỏ cảnh báo khi kích hoạt chế độ `2x Toxic Double-Dip` hoặc phát hiện xung đột `409`.
- **5 Bồn Cẩm Thạch Xếp Tầng (`VESSEL_PLACEMENTS`):** Xếp bậc thang từ trái sang phải đại diện cho thứ tự ưu tiên chi trả: `1. Senior Debt & Fees` -> `2. Series B Liquidation Pref` -> `3. Series A Participating` -> `4. Employee ESOP Pool` -> `5. Common Founders`. Dòng vàng lỏng (`LiquidGoldWaterfallGLSL`) đổ theo đường cong parabol giữa các vòi đồng tương ứng trực tiếp với tỷ trọng chi trả thực tế.
- **Mặt Cắt Kiến Trúc 3D (Section Cutaway):** Cắt ngang bệ đá và thành bồn bằng mặt phẳng clipping GLSL để lộ trục ống dẫn định giá bằng đồng và van tràn bên trong.

### B. Hệ Thống Nhân Vật & Phiên Tòa Sống (Living Chambers Actors & Proceeding Director)
Được điều phối bởi bộ giải động học thuần túy `src/engines/chambersActivityDirector.ts` (4 pha, mỗi pha `8.0` giây, tự động chuyển vòng hoặc chọn thủ công):

- **Luật Sư Trưởng (Senior Managing Partner):** Ngồi sau bàn gỗ Mahogany lớn (`deskGroup`), mặc vest charcoal Savile Row kèm cà vạt lụa đỏ rượu, tóc điểm bạc hai bên thái dương, chớp mắt tự nhiên và tay phải cầm búa gỗ óc chó bọc đồng đặt trên đế gõ (`Sounding Block`), trước mặt là bộ hồ sơ phát sáng `VERITAS M&A BRIEF`.
- **Luật Sư Cộng Sự / Đại Diện Tranh Tụng (Senior Associate / Opposing Counsel):** Đứng cạnh Bục Chứng Cứ Phát Sáng (`EXHIBIT DECK · ART. 23 · DECREE 13 PDPD`) trong bộ blazer xanh navy, tay trái ôm cặp hồ sơ da oxblood và tay phải cử chỉ linh hoạt hướng về phía Cán Cân Công Lý.
- **Cán Cân Đồng Công Lý & Ấn Chứng 3D (Brass Scales, Audit Scan Beam & VERITAS AWARD Seal):** Hai đĩa cân treo bằng 3 thanh đồng luôn giữ phương thẳng đứng khi đòn cân nghiêng; bên trên là hai vòng tròn kiểm định điều khoản xoay ngược chiều, chùm tia quét vàng, 6 gói tin chứng cứ chạy dọc hai cung Bezier (`ARC_SAMPLES = 48`) và huy hiệu `VERITAS AWARD` bừng sáng khi tuyên phán quyết.

---

## 5. Giá Trị Kinh Doanh & Hiệu Quả Kỹ Thuật / Business & Engineering ROI

| Chỉ Số Giá Trị / Value Metric | Kết Quả Định Lượng Trong Dự Án / Measurable Project Impact |
| :--- | :--- |
| **Độ chính xác kế toán M&A** | Bảo toàn `$0.00` sai số (`<= $0.01`) trên toàn dải thoái vốn `$0 - $500M`, loại trừ lỗi vòng lặp bảng tính |
| **Bảo vệ dữ liệu & Pháp lý** | `0` byte dữ liệu hợp đồng rời trình duyệt ở chế độ tĩnh; `0` `innerHTML` / `dangerouslySetInnerHTML` trên toàn bộ mã nguồn |
| **Tốc độ kiểm toán Nghị định 13** | Chấm điểm tức thì 6 nhóm điều khoản (100 điểm) + tính lịch hạn nộp Cục A05 (`+60 ngày`) chính xác theo năm nhuận |
| **Kiểm soát xung đột đạo đức** | Chặn tự động `409 Conflict` đối với khách hàng đang đại diện và ngăn đặt trùng lịch bằng `Idempotency-Key` SHA-256 |
| **Tối ưu hiệu năng WebGL2** | `0` PointLights, tách chunk lazy (`vendor-three`, `vendor-react`, `workbench-deep`), tạm dừng 3D `0%` GPU khi mở hộp thoại |
| **Độ tin cậy kiểm thử** | `127+` unit test Vitest + `46` integration/parity test Pytest + xác minh Playwright đa thiết bị (`1440x900` & `390x844`) |
