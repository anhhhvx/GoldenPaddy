# Golden Paddy — Hương lúa

Bài tập lớn học phần **Computer Graphics (ET4730E)** — Đại học Bách khoa Hà Nội (HUST).  
Cảnh đồng quê Việt Nam 3D tương tác xây dựng hoàn toàn bằng **Three.js + Vite** từ các khối hình học nguyên thủy (không dùng model Blender bên ngoài).

## Thành viên & Phân công nhiệm vụ

| Thành viên | MSSV | Nhiệm vụ phụ trách |
| :--- | :---: | :--- |
| **Vũ Đức Minh** | `20233868` | Thiết lập Scene/Camera/Renderer/Shadow; Đế địa hình Diorama & đường làng; 3 ngôi nhà mái ngói (cửa sổ phát sáng ban đêm); 10 cây xanh; Hàng rào gỗ; 4 thửa ruộng lúa (**896 bụi**, `InstancedMesh` & sóng gió); Bù nhìn rơm |
| **Vũ Xuân Anh** | `20233832` | Kênh mương tưới tiêu & 24 vệt gợn sóng chuyển động; Cầu gỗ 13 ván & lan can; Con trâu đồng quê; Đàn cò 3 con bay vòng vỗ cánh (`THREE.Group`); 3 đám mây trôi; Mặt trời / Mặt trăng & hệ thống ánh sáng 4 buổi + Giao diện điều khiển |

---

## Tải về & Chạy trên máy (Windows / macOS / Linux)

Yêu cầu đã cài sẵn **Node.js** (khuyến nghị Node.js 18+ hoặc 20/24) và **Git**.

1. Clone dự án từ GitHub về máy:
   ```bash
   git clone https://github.com/anhhhvx/GoldenPaddy.git
   cd GoldenPaddy
   ```
2. Cài đặt thư viện (chỉ cần chạy lần đầu, cần kết nối mạng):
   ```bash
   npm ci
   ```
   *(Hoặc `npm install` nếu muốn cài lại từ `package.json`.)*
3. Khởi động server phát triển:
   ```bash
   npm run dev
   ```
   *(Nhấn `Ctrl + C` trong terminal khi muốn dừng server.)*

---

## Hướng dẫn mở theo từng nhu cầu

Sau khi chạy `npm run dev` (mặc định tại `http://localhost:5173`), mở trình duyệt theo đúng mục đích sử dụng:

### 1. Xem sản phẩm toàn cảnh (Interactive 3D App)
- **Đường dẫn:** `http://localhost:5173/` (file `index.html`)
- **Mục đích:** Trải nghiệm đầy đủ toàn cảnh đồng quê Việt Nam 3D.
- **Điều khiển:**
  - Kéo chuột trái: xoay camera · Cuộn chuột: zoom · Kéo chuột phải: pan.
  - Chọn **Bình minh / Ban ngày / Hoàng hôn / Ban đêm** hoặc bật **Tự động ngày đêm** (chuyển bước mỗi `8` giây).
  - Kéo thanh **Sức gió** (`0.0×` – `2.0×`) để chỉnh biên độ sóng gió trên 896 bụi lúa.
  - Bấm **Tạm dừng / Tiếp tục** hoặc **Đặt lại góc nhìn**.

### 2. Thuyết trình tương tác tách từng mô hình (3D Presentation Mode)
- **Đường dẫn:** `http://localhost:5173/models.html` (file `models.html`)
- **Mục đích:** Trình chiếu trực tiếp 14 slide tiếng Anh ngay trên trình duyệt, xoay/phóng to từng mô hình 3D độc lập kèm thông số gốc của đề tài (từ *Introduction* → 7 mô hình của Vũ Đức Minh → 5 cụm mô hình của Vũ Xuân Anh → *Full Scene Demo*).
- **Phím tắt & điều khiển khi thuyết trình:**
  - `←` / `→` (hoặc `PageUp` / `PageDown`): chuyển slide trước / sau.
  - Danh sách chọn nhanh ở góc dưới phải: nhảy thẳng tới bất kỳ mô hình nào khi hỏi đáp (Q&A).
  - `Morning / Day / Sunset / Night`: đổi ánh sáng trực tiếp trên từng mô hình (thử bấm `Night` ở slide **Village House** để xem đèn cửa sổ sáng, hoặc ở slide **Sky & Time-of-Day**).
  - `Space`: tạm dừng / tiếp tục animation.
  - `R`: đặt lại góc nhìn chuẩn cho mô hình hiện tại.
  - `F`: bật / tắt chế độ toàn màn hình (Fullscreen).
  - `H`: ẩn / hiện khung chữ thuyết trình để xem mô hình 3D sạch sẽ.
  - Nút `PNG`: xuất ảnh chụp màn hình 3D sạch (không dính UI) nếu cần chèn báo cáo.

### 3. Đóng gói bản build & chạy thử bản production
```powershell
npm run build
npm run preview
```
Cả hai trang `index.html` (sản phẩm) và `models.html` (thuyết trình) đều được đóng gói tự động nhờ `vite.config.js`.

---

## Cấu trúc dự án

- `index.html`: Giao diện ứng dụng toàn cảnh chính.
- `models.html`: Giao diện website thuyết trình 3D tương tác (14 slide tiếng Anh tách từng mô hình).
- `src/style.css`: Kiểu hiển thị bảng điều khiển của trang chính.
- `src/main.js`: Scene, Camera, Renderer, Lighting, OrbitControls, animation loop và input của trang chính.
- `src/world.js`: Mô hình hình học toàn cảnh, địa hình, nhà, 4 thửa ruộng lúa, kênh nước, cầu gỗ, trâu, cò, mây, bù nhìn và chuyển động.
- `src/models.js`: Logic dựng riêng từng mô hình (giữ 100% thông số gốc) và điều hướng 14 slide thuyết trình.
- `vite.config.js`: Cấu hình multi-page build cho cả `index.html` và `models.html`.

## Nội dung đồ họa cốt lõi

- 4 thửa ruộng, mỗi thửa `16 × 14 = 224` bụi lúa; tổng **896 bụi** tối ưu bằng `InstancedMesh` (cập nhật ma trận theo sóng gió dạng `sin` lệch pha trên CPU).
- Ánh sáng `HemisphereLight` + `DirectionalLight`, bóng đổ mềm `PCFSoftShadowMap` (`2048 × 2048`), `ACESFilmicToneMapping`.
- `OrthographicCamera` + `OrbitControls` có damping và giới hạn góc/zoom.
- 4 trạng thái ánh sáng/thời gian (*Bình minh, Ban ngày, Hoàng hôn, Ban đêm*), tự động bật đèn cửa sổ và đổi giao diện tối vào ban đêm.
- Toàn bộ mô hình (nhà, cây, cầu, hàng rào, bù nhìn, trâu, cò, mây, vệt gợn nước) tạo thủ tục bằng hình khối nguyên thủy Three.js.
