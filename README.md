# Bản đồ 3D Mỹ Tho

Năm phường Mỹ Tho, Đạo Thạnh, Mỹ Phong, Thới Sơn, Trung An (tỉnh Đồng Tháp).

- **Trang và dữ liệu nền**: Cloudflare Workers (thư mục `public/`).
- **Địa điểm do quản trị thêm**: Cloudflare D1, sao sang Google Sheet qua Apps Script (`apps-script/`). Sửa trong Sheet rồi chọn *Bản đồ 3D › Đẩy bảng tính lên bản đồ* để cập nhật ngược lại.
- **Nền Google Maps**: dùng khi quản trị viên đã nhập khóa API trong *Quản trị › Cài đặt Google*. Không có khóa thì dùng bản đồ mở.

## Chạy thử trên máy
Tạo `.dev.vars` có `SESSION_SECRET`, `SYNC_KEY`, `SHEET_URL`, rồi `npm install` và `npm run dev`.

Chưa có Apps Script thì đặt `SHEET_URL=none`: bản đồ vẫn chạy, mã đăng nhập quản trị được in ra cửa sổ lệnh thay vì gửi email. `SESSION_SECRET` và `SYNC_KEY` là hai chuỗi ngẫu nhiên tự đặt.

Trên Windows, nếu thư mục có đường dẫn quá dài, thêm `--persist-to <đường dẫn ngắn>` cho các lệnh wrangler.

## Triển khai
1. `npx wrangler d1 create my-tho-3d`, chép `database_id` vào `wrangler.jsonc`, rồi `npx wrangler d1 migrations apply my-tho-3d --remote`.
2. Trong `apps-script/`: `clasp create --type sheets --title "Bản đồ 3D Mỹ Tho"`, `clasp push`, `clasp deploy`. Mở tập lệnh một lần để cấp quyền bằng cách chạy hàm `capQuyen`; đặt `SYNC_KEY` và `MAP_URL` trong `Secret.js` hoặc thuộc tính tập lệnh.
3. Đặt ba bí mật (`SESSION_SECRET`, `SYNC_KEY`, `SHEET_URL`) bằng `npx wrangler secret put <TÊN>`; `SHEET_URL` là địa chỉ `/exec` của Apps Script.
4. `npm run deploy`.

## Khóa Google Maps
Bật Maps JavaScript API, Places API (New), Routes API. Giới hạn khóa theo tên miền của trang và đặt hạn mức mỗi ngày.

## Kiểm tra
`node tools/test_router.mjs` (tìm đường), `node tools/test_api.mjs <thư mục --persist-to>` (API, cần máy chủ thử đang chạy), `npm run check` (kiểu dữ liệu).

## Nguồn dữ liệu
OpenStreetMap (ODbL), Overture Maps, Google Open Buildings, Microsoft Building Footprints. Diện tích và dân số: Wikipedia tiếng Việt.
Chiều cao nhà là ước lượng; hai cầu Rạch Miễu là mô hình minh họa. Tìm đường nội bộ không xét biển cấm rẽ và giao thông.

## Tài khoản quản trị
Super Admin là email trong biến `SUPER_ADMIN` của `wrangler.jsonc`. Đăng nhập bằng mã 6 số gửi qua email (Apps Script gửi). Super Admin cấp hoặc gỡ quyền quản trị viên ngay trong trang.

## Tự cập nhật
2 giờ sáng ngày 15 và 29 hằng tháng, trang tải địa điểm mới từ OpenStreetMap. Khi có khóa Google, địa điểm và ảnh vệ tinh lấy trực tiếp từ Google mỗi lần mở; điều khoản Google không cho sao chép dữ liệu này về lưu trữ.

## Cảnh 3D
- Dựng lại dữ liệu cảnh, theo thứ tự: `tools/clean_places.py` (lọc địa điểm sai vị trí, vùng cấm xe), `tools/build_scenery.py` (nhà, cây, dải phân cách), `tools/build_fences.py` (hàng rào, cổng), rồi `node build.mjs`.
- Hàng rào: ranh khuôn viên từ OpenStreetMap/Overture, nơi thiếu ranh thì suy ra từ chân nhà nên là gần đúng. Vincom, UBND tỉnh dựng riêng trong `web/landmarks.js`.
- Người đi bộ chỉ đi trên lề và qua đường ở vạch trắng khi xe dừng đèn đỏ; `banDo.life.audit()` đếm người đang ở dưới lòng đường.
- Định vị dùng Geolocation của trình duyệt, không cần khóa Google và không mất phí.
- Chiều cao nhà: Google Open Buildings 2.5D Temporal, năm 2023 (`tools/build_heights.py`, CC BY 4.0). Màu mái, cây, mặt đất: Sentinel-2 (`tools/build_satellite.py`, `tools/build_scenery.py`).
- Tượng đài, chùa, nhà thờ: `web/landmarks.js`, dựng khối theo hình dáng thật; vị trí từ OpenStreetMap và Overture.
- Đèn giao thông: 5 nút có trong OpenStreetMap, các nút lớn còn lại suy ra từ cấp đường (`web/life-worker.js`). Người, xe, ghe là mô phỏng.
- Địa chỉ chính: https://mytho3dmap.pages.dev (`pages/`), phần `/api` chuyển sang Worker `ban-do-3d-my-tho`. Trang chủ ở địa chỉ workers.dev cũ tự chuyển sang đây; `/api` ở đó vẫn giữ cho Apps Script. `npm run deploy` đưa cả hai lên.

## Game Unity và mô hình Blender
- Game chở khách nằm ngay trong bản đồ: vào Dạo phố rồi bấm G, hoặc mở `/#cho-khach` (`web/gta.js`, phần "ca chở khách"). Địa chỉ `/game/` chuyển về đây. Bản Unity cũ còn ở `/game/unity.html`, mã nguồn trong `unity/`.
- Ánh sáng và hiệu ứng: `web/hau-ky.js` (HDRI nướng từ bầu trời đang vẽ, phản chiếu mặt nước, quầng sáng, tia nắng, xóa phông, nhòe chuyển động, bóng khe), `web/hat.js` (bụi, khói), `web/do-pho.js` (cột điện, dây võng, vết mặt đường, đồ đạc). Mức đồ họa Thấp bỏ hầu hết hiệu ứng, Cao bật đủ. Vị trí cột điện và đồ đạc là ước lượng theo mạng đường.
- Normal map tạo bằng `python3 tools/anh/phap_tuyen.py`.
- Dựng lại sau khi sửa đường, nhà hoặc công trình: `node tools/unity/xuat_khu_pho.mjs`, rồi `sh unity/anh.sh Dung.TatCa && sh tools/unity/dua_len_web.sh`.
- `tools/unity/pho_that.mjs`: bề rộng đường, lề và vật liệu từng phố, ước lượng bằng mắt từ Street View (2019–2025). Bước xuất ghi ra `public/data/pho_that.json` để bản đồ chính dùng chung. Lề cao 15 cm là ước lượng (`tools/unity/via_he.mjs`).
- Ảnh vân bề mặt của game (`unity/Assets/Anh`, `Sinh`, `DuLieu`) không nằm trong kho mã, nên máy khác chưa dựng lại được game nếu thiếu các thư mục này.
- Chợ Mỹ Tho: `tools/blender/cho_my_tho.py`, xuất ra `public/models/`.
- Nhà thờ Chánh tòa, nhà Bạch Công Tử, Cầu Quay, THPT Nguyễn Đình Chiểu, Bảo tàng: `tools/blender/{nha_tho,bach_cong_tu,cau_quay,truong_ndc,bao_tang}.py`, dùng chung `thu_vien.py`. Chạy bằng `Blender -b -P <tệp>`; thêm `XEM_THU=<tiền tố>` để xuất ảnh xem thử.
- Vị trí và góc đo từ ảnh vệ tinh, chi tiết mặt tiền theo Street View và mục Ảnh trên Google Maps. Chiều cao, mặt sau và mặt bên không có ảnh là ước lượng.
