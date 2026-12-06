# 04. Kỹ Năng Kỹ Thuật Đã Dùng / Engineering Skills Matrix — Veritas Legal Chambers

> **VN:** Bản đồ năng lực Solution Architect & Senior/Master Engineering được chứng minh trực tiếp qua từng mô-đun mã nguồn thực tế trong dự án **Veritas Legal Chambers (v4.0.0)** — từ thiết kế kiến trúc song trùng FE/BE, toán học tài chính - đồ họa 3D GLSL, kỹ thuật tối ưu 60 FPS chống lag trình duyệt cho tới bảo mật OWASP, kiểm thử Golden Vector và CI/CD đa container.
>
> **EN:** Concrete Solution Architect & Senior/Master Engineering Skills Matrix demonstrated directly in the **Veritas Legal Chambers (v4.0.0)** codebase — spanning dual-language deterministic architecture, financial mathematics, procedural WebGL2/GLSL graphics, 60 FPS anti-lag engineering, OWASP security, cross-language golden-vector testing, and containerized CI/CD.

---

## 1. Kiến Trúc Hệ Thống & Thiết Kế Nghiệp Vụ / Solution Architecture & Domain Design

- **Kiến trúc Song trùng Đa Ngôn Ngữ (Dual-Language Deterministic Parity):** Thiết kế đồng nhất 4 động cơ cốt lõi bằng cả **TypeScript (`src/engines/`)** và **Python 3.12 FastAPI (`backend/app/`)**, khóa chặt bằng hợp đồng kiểm chứng chung `tests/golden_vectors.json` và đặc tả **OpenAPI 3.1.0 (`docs/openapi.yaml`)** giúp ứng dụng vừa chạy offline bảo mật 100% trên trình duyệt, vừa mở rộng được sang dịch vụ doanh nghiệp.
- **Tư duy Tài liệu Kiến trúc Chuẩn Doanh Nghiệp (ADR & RFC Rigor):** Biên soạn 3 Architecture Decision Records (`ADR-001`, `ADR-002`, `ADR-003`) phân tích rõ bối cảnh pháp lý, phương án thay thế bị bác bỏ và đánh đổi kỹ thuật; đồng thời xây dựng trình xuất Hồ sơ Khóa sổ A4 & Architecture RFC (`interactiveArchitectureRfcExporter.ts`).
- **Kiến trúc Chống Trùng & Toàn Vẹn Giao Dịch (Idempotency & Concurrency Control):** Triển khai cơ chế `Idempotency-Key` kết hợp băm mật mã **SHA-256** trên payload JSON chuẩn hóa khóa (`201 Created`, `200 OK` replay, `409 Conflict` payload mismatch / slot lock / conflict-of-interest) kèm khóa đồng bộ luồng `threading.Lock` — phản ánh trực tiếp kinh nghiệm hệ thống doanh nghiệp chịu tải cao.
- **Kế toán Số Nguyên Bảo Toàn Tuyệt Đối (Exact Integer-Cent Accounting):** Loại trừ hoàn toàn sai số dấu phẩy động IEEE-754 bằng tính toán trên đơn vị cent và phân bổ phần dư lớn nhất (**Largest-Remainder Method**), bảo chứng `conservation_error_usd === 0.00` trên mọi giá trị thoái vốn từ `$0` tới `$500M`.

---

## 2. Toán Học Ứng Dụng, Đồ Họa 3D & GLSL / Applied Math, Real-Time 3D & Shaders

- **Mô Hình Hóa Tài Chính Đại Số (Closed-Form Venture Finance Math):**
  - Giải nghiệm đóng không cần vòng lặp cho bài toán chuyển đổi **YC Post-Money SAFE** (`min(capPrice, discountPrice)`) kèm **Pre-Money ESOP Pool Refresh** (`capTableWaterfallEngine.ts`), giữ liên tục đại số tại biên Cap/Discount và tổng sở hữu chính xác `100.00%`.
  - Mô hình hóa quyết định chuyển đổi hợp lý (rational preferred conversion) giữa nhiều tầng ưu đãi có trần tham gia (`fiveVesselWaterfallEngine.ts`).
- **Kỹ Thuật Shader WebGL2 GLSL Chuyên Sâu (`veritasShadersAndPbr.ts`):**
  - Viết 4 custom `ShaderMaterial` không phụ thuộc gói ngoài: đạo hàm sóng giải tích cho dòng vàng lỏng (`LiquidGoldWaterfallGLSL`), vân đá Calacatta 3D + cắt mặt phẳng clipping kèm mặt cắt poche (`CarraraMarbleVesselGLSL`, `SectionCutawayGLSL`), và phản xạ kim loại xước bất đẳng hướng **Kajiya-Kay** (`BronzeCrownAnisotropicGLSL`).
- **Tổng Hợp PBR Thủ Tục & Studio IBL:**
  - Tự cài đặt hàm băm 2D tuần hoàn, nhiễu fBM đa quãng tám, đạo hàm normal Sobel có trần biên độ, chiếu UV hộp theo không gian thế giới (`normalizeWorldBoxUVs`), và nướng môi trường phản xạ **PMREM** kép cho Daylight và Evening Salon.
- **Động Học Nhân Vật 3D & Điều Phối Thuần Túy (`chambersActivityDirector.ts`, `livingChambersActors.ts`):**
  - Tách biệt hoàn toàn bộ giải động học thuần túy (pure deterministic state machine + `evaluateChambersChoreography`) khỏi WebGL để kiểm thử 100% trong Node Vitest.
  - Ứng dụng dao động điều hòa tắt dần theo hàm mũ cho Cán Cân Công Lý, quỹ đạo gõ búa kép chu kỳ `3.2s` (`computeGavelStrikeCadence`), lọc mượt độc lập tốc độ khung hình (`1 - exp(-k * dt)`), và lấy mẫu tiền cấp phát cung Bezier bậc hai (`ARC_SAMPLES = 48`).

---

## 3. Kỹ Thuật Hiệu Năng & Chống Giật Lag / Performance & Anti-Lag Engineering

- **Kiến Trúc WebGL2 Thích Ứng Phần Cứng (GPU Tiering & SwiftShader Resilience):**
  - Tự động phân tầng GPU (`software`, `integrated`, `discrete`) qua `WEBGL_debug_renderer_info`, áp mức DPR tối ưu (`0.85 / 1.25 / 1.5`), bước hạ DPR tự động khi GPU thực bị nghẽn (`>24ms` liên tiếp 6 khung), `preserveDrawingBuffer: false` và **0 PointLights**.
  - Triển khai hàng rào đồng bộ không chặn **WebGL2 `fenceSync`**, điều tiết nhịp `130ms` trên SwiftShader, và nhường GPU `220ms` trong đợt cuộn chuột.
- **Kỹ Thuật Không Tái Kết Xuất Trong Vòng Lặp Animation (Zero-GC / Zero-React-Render Hot Path):**
  - `ClientPerfTelemetryGuard` sử dụng `Float32Array` ring buffer, bỏ qua 5 khung làm nóng và cập nhật trực tiếp `textContent` theo bước nhảy 4 khung; thẻ tọa độ 3D dùng `translate3d` trực tiếp trên DOM ref, hoàn toàn không gọi `setState` trong `rAF`.
- **Tối Ưu Tải Ban Đầu & Điều Độ Ngắt Nguồn (Code-Splitting & Power Gating):**
  - Phân tách chunk chủ động trong Vite 6 (`manualChunks` + lọc `modulePreload.resolveDependencies`), nạp trì hoãn `WorkbenchDeepSuite` bằng `React.lazy`, `startTransition`, `useDeferredValue` và `280ms` post-scroll settle mount.
  - Kết hợp `IntersectionObserver`, `visibilitychange`, `prefers-reduced-motion`, và bus sự kiện `tvt:pause-bg-webgl` đưa tải GPU về `0%` mỗi khi mở hộp thoại hoặc đọc tài liệu.

---

## 4. Bảo Mật Ứng Dụng, Thuật Toán & UI/UX / AppSec, Algorithms & UX Craft

- **Bảo Mật OWASP & Strict CSP:** Thiết lập chính sách `Content-Security-Policy` chặt tại cả `index.html` và `nginx.conf` (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), bổ sung đầy đủ `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy`, `Referrer-Policy` và `Cache-Control: no-store`.
- **Thuật Toán Thuần & Không Chèn HTML:**
  - Quy hoạch động **LCS hậu tố trên `Uint32Array`** với cắt tỉa tiền tố/hậu tố và bộ chắn bộ nhớ `250,000` ô (`contractRedlineEngine.ts`).
  - Triển khai **FIPS 180-4 SHA-256** đồng bộ không phụ thuộc WebCrypto async (`conflictBookingEngine.ts`).
  - Triển khai bộ phân tích **Markdown -> React JSX thuần** (zero `dangerouslySetInnerHTML`, chỉ cho phép liên kết an toàn `https://`, `./`, `#`) trong `ProjectDocsDrawer.tsx`.
- **Tiêu Chuẩn Kỹ Thuật Pháp Lý Việt Nam & UX Song Ngữ:**
  - Nắm vững nghiệp vụ thực tiễn Nghị định 13/2023/NĐ-CP (Cục A05), Luật Luật sư Điều 9.1(a), Luật SHTT 2022 Điều 39, Bộ luật Dân sự 2015, Trọng tài VIAC, chuẩn thanh toán **EMVCo NAPAS 247 VietQR** (CRC-16/CCITT-FALSE), và định dạng lịch **RFC 5545 `.ics`**.
  - Hệ thống giao diện song ngữ EN/VI hỗ trợ hai chủ đề độ tương phản cao, số dạng bảng (`tabular-nums`), phím tắt bàn phím chuẩn tiếp cận và stylesheet in A4 (`@media print`).

---

## 5. Kiểm Thử Tự Động, Đóng Gói & CI/CD / Testing Rigor, DevOps & CI/CD

- **Kiểm Thử Đơn Vị & Tương Đương Đa Ngôn Ngữ (Vitest + Pytest):**
  - **Frontend (`vitest run`):** `10` tệp kiểm thử (`130+` test cases) bao phủ 5-Vessel Waterfall, Cap-Table 3D & SAFE, Redline LCS + XSS, Contract Builder, Retainer & VietQR, Studio Runtime, Telemetry/RFC, Golden Vectors Parity, Living Chambers Director và Documentation Dossier.
  - **Backend (`pytest`):** `46` integration & parity tests qua FastAPI `TestClient` xác minh mã trạng thái HTTP (`200`, `201`, `409`, `422`), ranh giới SLA (`48h / 72h / 73h`), và đối khớp từng cent trên `tests/golden_vectors.json`.
- **Xác Minh Trình Duyệt Thực Bằng Playwright (Zero-Proxy Visual QA):**
  - Chạy tự động trên Chromium với SwiftShader ở cả độ phân giải Desktop (`1440x900`) và Mobile (`390x844`), kiểm soát nghiêm ngặt `0` console error, `0` page error, `0px` tràn ngang, và kiểm định ảnh chụp thực tế.
- **Đóng Gói Container & Quy Trình CI/CD:**
  - `docker-compose.yml` điều phối 4 dịch vụ (`web` Nginx 1.27, `api` FastAPI Python 3.12, `postgres` 16 Alpine, `redis` 7 Alpine) với healthcheck phụ thuộc chuẩn sản xuất.
  - `.github/workflows/ci-and-deploy.yml` tự động chạy trên Node 22: `npm ci` -> `npm test` -> `npm run build` -> tạo SPA fallback `404.html` -> phát hành GitHub Pages qua OIDC.

---

## 6. Ma Trận Tổng Hợp Năng Lực / Compact Skills-to-Codebase Proof Matrix

| Nhóm Năng Lực / Skill Domain | Mức Độ / Level | Minh Chứng Mã Nguồn Trực Tiếp / Direct Codebase Proof |
| :--- | :--- | :--- |
| **Solution Architecture & ADRs** | Solution Architect | `docs/ADR-001..003`, `docs/openapi.yaml`, `tests/golden_vectors.json` |
| **High-Concurrency & Idempotency** | Master / Senior | `src/engines/conflictBookingEngine.ts`, `backend/app/main.py` |
| **Financial & Algebraic Modeling** | Master / Senior | `src/engines/fiveVesselWaterfallEngine.ts`, `src/engines/capTableWaterfallEngine.ts` |
| **WebGL2, Three.js & Custom GLSL** | Senior / Master | `src/stage3d/veritasShadersAndPbr.ts`, `veritasChambersScene.ts`, `livingChambersActors.ts` |
| **60 FPS Performance & Anti-Lag** | Master / Senior | `src/stage3d/VeritasChambersStage3D.tsx`, `src/engines/clientPerfTelemetryGuard.ts`, `vite.config.ts` |
| **OWASP Security & Zero-XSS** | Senior / Master | `index.html`, `nginx.conf`, `contractRedlineEngine.ts`, `ProjectDocsDrawer.tsx` |
| **Full-Stack React 19 + FastAPI** | Senior / Master | `src/App.tsx`, `src/components/*`, `backend/app/*` |
| **Testing, Docker & GitHub Actions** | Senior / Master | `src/**/__tests__/*.test.ts`, `backend/tests/*.py`, `docker-compose.yml`, `.github/workflows/ci-and-deploy.yml` |
