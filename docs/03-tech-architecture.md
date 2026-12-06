# 03. Công Nghệ Bên Trong / Tech Stack & Architecture — Veritas Legal Chambers

> **VN:** Phân tích kiến trúc kỹ thuật thực tế từ mã nguồn **Veritas Legal Chambers v4.0.0**: phiên bản thư viện xác thực từ `package.json` và `backend/requirements.txt`, cấu trúc tách chunk Vite 6, hệ thống 4 shader GLSL tùy chỉnh, chiến lược 60 FPS không PointLight trên GPU thực & SwiftShader, song trùng FE/BE qua Golden Vectors và lá chắn bảo mật OWASP Strict CSP.
>
> **EN:** Ground-truth technical architecture dossier for **Veritas Legal Chambers v4.0.0**: exact dependency versions from `package.json` and `backend/requirements.txt`, Vite 6 code-splitting topology, 4 custom WebGL2 GLSL shaders, zero-PointLight 60 FPS GPU & SwiftShader pacing, FE/BE Golden Vector parity, and OWASP Strict CSP hardening.

---

## 1. Công Nghệ & Phiên Bản Thực Tế / Verified Tech Stack & Versions

### Frontend SPA (`package.json` · v4.0.0)
| Thành Phần / Layer | Công Nghệ & Phiên Bản / Package & Version | Vai Trò Kiến Trúc / Architectural Role |
| :--- | :--- | :--- |
| **UI Runtime** | `react` `^19.0.0` · `react-dom` `^19.0.0` | Concurrent transitions (`startTransition`, `useDeferredValue`), `React.lazy`, `createPortal` |
| **Ngôn Ngữ** | `typescript` `~5.8.2` | `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` |
| **Build & Bundler** | `vite` `^6.2.2` · `@vitejs/plugin-react` `^4.3.4` | Target `es2022`, `manualChunks`, custom `modulePreload.resolveDependencies` |
| **Styling System** | `tailwindcss` `^4.0.14` · `@tailwindcss/vite` `^4.0.14` | CSS variables Daylight Parchment / Evening Salon, `@custom-variant dark`, `@media print` A4 |
| **3D WebGL2 Engine** | `three` `^0.187.0` · `@types/three` `^0.187.0` | Procedural PBR textures, Studio PMREM IBL, 4 custom GLSL shaders, articulated actor rigs |
| **Offline VietQR** | `qrcode` `^1.5.4` · `@types/qrcode` `^1.5.5` | Offline EMVCo NAPAS 247 Techcombank QR rendering inside lazy Consultation chunk |
| **Unit Testing** | `vitest` `^3.0.9` | Pure Node test runner covering financial math, LCS diff, Decree 13, choreography & docs |

### Backend Legal API & Hạ Tầng Container (`backend/requirements.txt` & `docker-compose.yml`)
| Thành Phần / Layer | Công Nghệ & Phiên Bản / Package & Version | Vai Trò Kiến Trúc / Architectural Role |
| :--- | :--- | :--- |
| **API Framework** | `Python 3.12` · `fastapi` `>=0.115.0,<1.0.0` | REST API OpenAPI 3.1.0 (`docs/openapi.yaml`), strict CORS & HTTP security headers |
| **ASGI Server & Schema** | `uvicorn[standard]` `>=0.32.0` · `pydantic` `>=2.9.0` | Strict request/response validation (`422` guards) and canonical JSON serialization |
| **Backend Tests** | `pytest` `>=8.3.0` · `httpx` `>=0.27.0` | FastAPI `TestClient` integration tests + Golden Vector parity suite |
| **Production Stack** | `Nginx 1.27 Alpine` · `PostgreSQL 16 Alpine` · `Redis 7 Alpine` | Reverse proxy `/api/*` with Strict CSP, immutable `/assets/` cache, DB/Redis healthchecks |

---

## 2. Kiến Trúc Mô-Đun & Tách Chunk Chống Trễ T=0 / Modular Architecture & Code-Splitting

```text
+-----------------------------------------------------------------------------+
|  Browser SPA (React 19 + Strict CSP + Zero innerHTML)                       |
|  +- Entry Chunk: Header, CounselHeroWorkbench, Footer, Hotkeys              |
|  +- vendor-react: react, react-dom, scheduler                               |
|  +- vendor-three (lazy): VeritasChambersStage3D + Scene + Shaders + Actors  |
|  +- ProjectDocsDrawer (lazy): 4x docs/*.md?raw + Pure JSX Markdown Parser   |
|  +- workbench-deep (280ms post-scroll / idle prefetch):                     |
|       Closing A4 RFC | Contract Studio | Redline Studio | SAFE Cap-Table    |
|       Practice & Retainer | Partners | VietQR Consultation | Drafts Vault   |
+------------------------------------+----------------------------------------+
                                     | Shared Contract: tests/golden_vectors.json
                                     v
+-----------------------------------------------------------------------------+
|  Pure Deterministic Domain Engines (FE TypeScript <-> BE Python FastAPI)    |
|  +- 5-Vessel Waterfall   : fiveVesselWaterfallEngine.ts <-> five_vessel_engine.py
|  +- SAFE & Cap-Table     : capTableWaterfallEngine.ts   <-> cap_table_engine.py
|  +- Pure-LCS Redline     : contractRedlineEngine.ts     <-> redline_engine.py
|  +- Decree 13 PDPD Audit : pdpdEngine.ts                <-> pdpd_engine.py
|  +- Conflict & Booking   : conflictBookingEngine.ts     <-> main.py (Lock)
|  +- Living Chambers Rig  : chambersActivityDirector.ts  (pure kinematic solver)
+------------------------------------+----------------------------------------+
                                     | Production Docker Compose (Nginx :8080 -> API :8000)
                                     v
+-----------------------------------------------------------------------------+
|  Persistence & Edge Security                                                |
|  +- PostgreSQL 16 Alpine (veritas_legal) + Redis 7 Alpine (AOF locks)       |
+-----------------------------------------------------------------------------+
```

### Chiến Lược Tách Chunk & Tải Trì Hoãn (`vite.config.ts` & `src/App.tsx`)
- **`manualChunks` chuẩn hóa đường dẫn Windows (`id.split('\\').join('/')`):** Tách rõ `vendor-three`, `vendor-react`, và `workbench-deep`.
- **Bộ lọc `modulePreload.resolveDependencies`:** Loại bỏ hoàn toàn `workbench-deep`, `Contract`, `CapTable`, `Practice`, `Partners`, `Consultation`, và `SavedDrafts` khỏi preload T=0 để giữ băng thông ban đầu cực nhẹ.
- **Wave 15 Post-Scroll Settle Mount (`src/App.tsx`):** Chỉ nạp `WorkbenchDeepSuite` sau `280ms` khi người dùng dừng cuộn (`window.scrollY > 28`) bọc trong `startTransition`, kèm prefetch nhàn rỗi (`requestIdleCallback` sau `2800ms`) — tuyệt đối không mount nặng giữa nhịp lăn chuột.

---

## 3. Đồ Họa WebGL2, PBR Thủ Tục & 4 Shader GLSL / 3D Rendering & Custom GLSL Shaders

Toàn bộ tài sản đồ họa 3D được tổng hợp 100% theo thuật toán (procedural), không tải texture mạng ngoài:

1. **Tổng hợp PBR & Chuẩn hóa UV (`src/stage3d/veritasShadersAndPbr.ts`):**
   - `normalizeWorldBoxUVs`: Chiếu tọa độ UV theo mặt phẳng không gian thực (`uv` + `uv2`) loại bỏ triệt để lỗi kéo vệt xuyên tâm trên hình hộp và hình tiện.
   - `createChambersTextureBundle`: Sinh 5 bộ PBR (Carrara Calacatta, Travertine Floor khớp đồng, Fluted Bronze, Champagne Gold, Walnut Wood) ở độ phân giải `128x128` trên SwiftShader và `256x256` trên GPU thực, dùng nhiễu fBM tuần hoàn + bộ lọc đạo hàm Sobel có giới hạn biên độ (`strength <= 0.55`, `normalScale <= 0.22`).
   - `createChambersPmremPair`: Nướng sẵn hai môi trường studio IBL bằng `THREE.PMREMGenerator` (**AtelierSoftboxPMREM** ban ngày và **Evening Counsel Salon** ban đêm), chỉ gán `scene.environment` khi thực sự đổi chế độ sáng.
2. **4 Shader GLSL Tùy Chỉnh (`userData.tvtCustomShader`):**
   - **`LiquidGoldWaterfallGLSL`:** Dòng vàng lỏng trong 5 bồn và 5 luồng đổ parabol sử dụng 1 lượt `fbm2` 2-octave kết hợp đạo hàm sóng giải tích (`dh/du`, `dh/dv` từ `cos`, không lấy mẫu sai phân hữu hạn tốn GPU), ánh Fresnel, hai thùy specular và pha màu đỏ cảnh báo khi kích hoạt `uAlertFactor`.
   - **`CarraraMarbleVesselGLSL`:** Vân đá Calacatta 3D theo tọa độ thực, tích hợp cắt mặt phẳng `uCutZ - vLocalPos.z` (`discard`) và lớp mặt cắt poche màu đồng-đá ở mặt sau (`!gl_FrontFacing`).
   - **`BronzeCrownAnisotropicGLSL`:** Phản xạ kim loại xước bất đẳng hướng theo mô hình **Kajiya-Kay** (`sinTH = sqrt(1 - (T.H)^2)`), khắc vạch chia định giá xuyên tâm và nhịp xung đỏ cảnh báo xung đột.
   - **`SectionCutawayGLSL`:** Mặt cắt bệ bậc thang cẩm thạch phơi bày trục ống dẫn thủy lực bằng đồng bên trong khi bật **Section Cutaway**.
3. **Nhân Vật Phòng Luật Sống & Quản Lý Bộ Nhớ (`livingChambersActors.ts`):**
   - Đầu nhân vật điêu khắc đa chi tiết (`buildSculptedHead`): mái tóc nghiêng sau (`rotation.x = -0.64`) không bao giờ che trán và mắt, tròng trắng/mống mắt/điểm sáng mắt 3D kèm chớp mắt chu kỳ `4.15s` và nâng chân mày theo pha.
   - Cột hành lang 6 trụ gộp thành 1 lệnh vẽ duy nhất (`THREE.InstancedMesh`).
   - Toàn bộ 6 gói tin chứng cứ dọc cung Bezier dùng bảng lấy mẫu tiền cấp phát (`ARC_SAMPLES = 48`) -> **0 cấp phát bộ nhớ (zero GC) trong vòng lặp animation**.
   - `StageDisposableRegistry` theo dõi và giải phóng 100% geometry, material, texture và PMREM render target khi unmount.

---

## 4. Chiến Lược 60 FPS, 0 PointLight & Chống Lag SwiftShader / 60 FPS & Anti-Lag Strategy

| Cơ Chế Tối Ưu / Optimization Guard | Triển Khai Thực Tế Trong Mã Nguồn / Actual Code Implementation |
| :--- | :--- |
| **0 PointLights (Zero PointLight Budget)** | Chỉ dùng `1 HemisphereLight` + `2 DirectionalLight` (`keyLight` & `rimLight`). Đèn bàn ngân hàng dùng vật liệu emissive + mặt sáng cộng, triệt tiêu chi phí chiếu sáng đa nguồn trên SwiftShader. |
| **Shadow Map Dirty-Checked** | `renderer.shadowMap.autoUpdate = false`; chỉ đặt `needsUpdate = true` khi resize hoặc đổi chế độ sáng/mặt cắt. Độ phân giải `512px PCFShadowMap` (SwiftShader) / `1024px PCFSoftShadowMap` (GPU). |
| **Phân Tầng Phần Cứng & DPR Động** | `classifyGpuContext` nhận diện `software` (`maxDpr = 0.85`, `antialias = false`), `integrated` (`1.25`) và `discrete` (`1.5`). GPU thực tự hạ bước DPR (`1.5 -> 1.25 -> 1.0 -> 0.85`) sau 6 khung chậm `>24ms`. |
| **Không Khóa Compositor** | `preserveDrawingBuffer: false` ngăn copy buffer toàn khung mỗi tick trên trình duyệt headless và SwiftShader. |
| **WebGL2 `fenceSync` & Nhịp 130ms** | Dùng `gl2.fenceSync` + `clientWaitSync(..., 0)` nhường tối đa 2 rAF khi GPU bận; điều tiết SwiftShader ở nhịp `130ms` sau khi khởi động xong (`steadyReady`). |
| **Nhường GPU Khi Cuộn (220ms Yield)** | Lắng nghe `scroll`/`wheel` ở chế độ `{ passive: true }`, tuyệt đối không gọi `preventDefault()` trên lăn chuột trần; nhường GPU `220ms` trong đợt cuộn. |
| **Ngắt 0% GPU Khi Ẩn Hoặc Mở Hộp Thoại** | `IntersectionObserver({ threshold: 0.05 })`, `visibilitychange`, `prefers-reduced-motion`, và sự kiện `tvt:pause-bg-webgl` (kích hoạt từ Drafts Vault, Hotkeys và Project Docs Drawer). |
| **Zero-Re-Render Telemetry** | `ClientPerfTelemetryGuard` bỏ qua 5 khung khởi động (`skipFirstN: 5`), dùng `Float32Array(16)`, kiểm chứng bất biến `assertRule14Consistency` và ghi trực tiếp vào `fpsPillRef.current.textContent` mỗi 4 khung. |

---

## 5. Động Cơ Pháp Lý - Tài Chính & Song Trùng FE/BE / Core Legal-Financial Engines

1. **5-Vessel Waterfall (`fiveVesselWaterfallEngine.ts` <-> `five_vessel_engine.py`):**
   - Giải trò chơi chuyển đổi hợp lý giữa Series B và Series A (đánh giá đồng thời giữ ưu đãi vs chuyển sang cổ phần phổ thông theo kịch bản tốt nhất), tính trần tham gia (`capA`), sau đó dùng thuật toán **Largest-Remainder** quy đổi về số nguyên cent sao cho tổng 5 bồn luôn bằng chính xác `exit_proceeds_cents`.
2. **Closed-Form YC Post-Money SAFE (`capTableWaterfallEngine.ts` <-> `cap_table_engine.py`):**
   - Giải nghiệm đóng đại số cho `min(capPrice, discountPrice)` cùng pre-money ESOP refresh (`ADR-003`), loại bỏ hoàn toàn sai số hội tụ lặp và tính điểm gãy chuyển đổi chính xác cho từng hạng cổ phiếu.
3. **Pure-LCS Redline Engine (`contractRedlineEngine.ts` <-> `redline_engine.py`):**
   - Cắt tiền tố/hậu tố chung $O(\min(m, n))$, quy hoạch động LCS hậu tố bằng `Uint32Array` với giới hạn bộ nhớ `MAX_EXACT_DP_CELLS = 250_000` (tự chuyển sang đối sánh multiset tuyến tính với văn bản siêu dài), chuẩn hóa khối `delete` trước `insert` (`ADR-002`).
4. **Decree 13 PDPD Engine (`pdpdEngine.ts` <-> `pdpd_engine.py`):**
   - Chấm điểm trọng số 6 điều khoản (`15 + 20 + 20 + 20 + 10 + 15 = 100`), cộng lịch `+60` ngày bằng `Date.UTC` (không lệch múi giờ DST, khớp 1:1 với Python `timedelta(days=60)`), áp cổng hai chiều `compliant <=> score >= 80 && breachSlaHours <= 72` (`ADR-001`).
5. **Idempotent Conflict-Check Engine (`conflictBookingEngine.ts` <-> `main.py`):**
   - Cài đặt thuật toán **FIPS 180-4 SHA-256** đồng bộ không thư viện ngoài để băm payload JSON đã chuẩn hóa khóa, chuẩn hóa pháp nhân loại hậu tố công ty (`JSC`, `Ltd`, `LLC`, `Co`, `Corp`, `Inc`, `Pte`, `Group`), khóa khe thời gian độc quyền `partner_id::date_iso::time_slot` bằng `threading.Lock` trên backend.

---

## 6. Bảo Mật OWASP & Strict CSP / Security Hardening

- **Strict Content Security Policy (`index.html` & `nginx.conf`):**
  ```http
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
  ```
- **HTTP Hardening Headers:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, và `Cache-Control: no-store` trên mọi phản hồi FastAPI.
- **Zero DOM Injection Surface:** Tuyệt đối `0` lệnh `dangerouslySetInnerHTML`, `innerHTML` hay `eval` trên toàn dự án — bao gồm cả Redline Studio, Trình đọc Tài liệu Markdown tích hợp (`ProjectDocsDrawer.tsx`) và bộ xuất A4 HTML độc lập (`escapeHtml` + `sanitizeSafeHref` + CSP `default-src 'none'`).
