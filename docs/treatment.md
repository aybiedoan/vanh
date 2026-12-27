# Bản đạo diễn: "Ánh sáng từ trang sách"

**Một câu:** Vanh đang ngồi học một mình thì ánh sáng trong quyển sách mở ra một nơi có người đang nghĩ về mình.

**Ý chính:** mọi món quà đều bước ra từ quyển sách đang phát sáng. Không có gì hiện ra từ khoảng không.

## Đạo diễn: Makoto Shinkai, *Your Name* (2016)

Phim có khoảnh khắc *kataware-doki*: lúc chạng vạng, hai thế giới chạm vào nhau. Trang học vốn đã là lúc đó.
Shinkai [cố ý giảm tương phản](https://www.bfi.org.uk/sight-and-sound/interviews/trading-places-makoto-shinkai-your-name) ở cảnh này, nên hợp với tông hồng trong suốt.

| Thói quen của đạo diễn | Trên trang |
|---|---|
| Chạng vạng, ít tương phản | Cả ba cảnh chung một bầu trời hồng tím, không về đen |
| Ánh sáng có nguồn thật | Nguồn sáng chính là quyển sách, màu kem `rgb(254 233 188)` |
| Người nhỏ dưới bầu trời lớn | Giữ trống phần trời; card ở rìa, không che cô gái |
| Hai thế giới nối nhau | Cắt cảnh bằng ánh sáng, không mờ qua màn đen |

Đã cân nhắc và bỏ: **Sofia Coppola** (hợp sự tĩnh lặng nhưng không có cơ chế nối hai thế giới), **Vương Gia Vệ** (cần nền tối và màu gắt).

## Vấn đề hiện tại

- Bấm hộp quà là rơi từ hoàng hôn hồng sang tím đen. Trên điện thoại có lúc màn hình gần như đen trống.
- Hộp quà nằm ở góc, không liên quan gì tới quyển sách phát sáng.
- Phong thư mở trên nền tối che mất cô gái, và cần ba lần chạm mới đọc được.
- Chưa có chế độ giảm chuyển động cho người đã bật cài đặt đó.

## Danh sách cảnh

| | 1. Góc học | 2. Bước vào ánh sáng | 3. Lá thư |
|---|---|---|---|
| **Cỡ cảnh** | Toàn cảnh, máy đứng yên | Từ toàn cảnh tiến vào quyển sách, rồi mở ra trời sao | Cận cảnh phong thư |
| **Diễn biến** | Chỉ cánh hoa và ánh sách thở nhẹ. Nút quà không lắc nữa, chỉ sáng nhẹ theo ánh sách | Chạm quà → sách sáng lên → máy tiến vào → ánh kem phủ khung → tan ra thành sao | Phong thư bay lên từ quyển sách, dừng, mở nắp, thư trượt ra, chữ bắt đầu gõ |
| **Màu** | Giữ nguyên | Trời chuyển từ hồng `rgb(191 112 134)` lên tím hoa cà; sao màu kem | Cảnh học mờ đi sau một lớp sương hồng sáng, không nền tối |
| **Âm thanh** | Playlist như cũ | Nhạc phòng quà lên dần trong 1,2 giây, trước khi thấy sao | Không đổi |
| **Thời lượng** | Vô hạn | Lần đầu 1,8 giây; các lần sau 0,8 giây | 1,6 giây tới chữ đầu tiên, một lần chạm |
| **Năng lượng** | 1/10 | 8/10, cảnh đắt nhất | 4/10 |
| **Khung hình phải đẹp khi đứng yên** | Cô gái và trời | Ánh kem vừa tan, những ngôi sao đầu tiên hiện ra | Thư mở, cô gái mờ phía sau |
| **Điện thoại** | Card thu gọn như hiện nay | Tâm sáng tính lại theo phần video bị cắt | Thư rộng 88% màn hình |

**Đường về:** bấm "Trở về" thì sao gom lại thành ánh sách, 0,8 giây, và cô gái vẫn ngồi đó. Khung cuối trùng khung đầu.

### Nhịp cảnh 2, lần đầu

| Giây | Trên màn hình |
|---|---|
| 0,0 | Nút phản hồi ngay, ánh sách sáng lên |
| 0,1–0,9 | Máy tiến vào sách, chậm rồi nhanh; các card lùi ra rìa |
| 0,9–1,1 | Ánh kem phủ kín, giữ một nhịp. Đổi cảnh ở đây, khi mắt không thấy |
| 1,1–1,8 | Ánh sáng tan, trời hoa cà hiện ra, sao sáng dần từ tâm |

## Luật không được phá

1. Tông hồng, nền card trong suốt, không đổ bóng tối, không nền tối sau thư.
2. Trang học phải tĩnh: không thêm chuyển động lặp, đồng hồ luôn bấm được và không bao giờ bị che khi đang học.
3. Mỗi lúc chỉ một thứ chuyển động chính.
4. Bật "giảm chuyển động" thì bỏ tiến máy, chỉ chuyển sáng trong 0,2 giây.
5. Không dùng Three.js, không thêm thư viện hay ảnh mới. Dùng `framer-motion` và CSS có sẵn.

## Cách dựng và cách kiểm tra

- Tâm sáng: quyển sách nằm ở 56% ngang, 72% dọc của video (đo trên một khung hình). Quy đổi theo `object-cover` cho từng cỡ màn hình.
- Chỉ làm chuyển động bằng `transform` và `opacity` để điện thoại chạy mượt.
- Thứ tự: cảnh 2 → cảnh 3 → tinh chỉnh cảnh 1. Mỗi cảnh xong là một commit riêng.
- Đạt khi: không khung hình nào trong lúc chuyển cảnh bị đen; đồng hồ vẫn chạy khi đi và về; tâm sáng trúng quyển sách trên màn 390, 768 và 1440 px; bản giảm chuyển động vẫn dùng được đầy đủ.

## Ngoài phạm vi

Luồng sinh nhật và thư tỏ tình giữ nguyên. Nếu cảnh 2 và 3 ổn thì áp dụng cùng cách cắt cảnh sau.

## Đã chốt: 1A, 2A

1. **Trời sao:** (A) hoàng hôn tím hồng, sáng hơn hiện nay *(tôi khuyên)*, hay (B) giữ đêm tím đậm và chỉ đổi cách chuyển cảnh. A hợp tông hơn, nhưng sao sẽ kém nổi.
2. **Lá thư:** (A) một lần chạm rồi tự mở *(tôi khuyên)*, hay (B) giữ cảm giác tự tay mở từng bước.

## Bầu trời sao sau khi vào phòng quà

- **Mời gọi:** khi chưa xem tấm nào, ngôi sao gần quyển sách nhất sáng hơn hẳn.
- **Mở ảnh:** một lần chạm. Ảnh tải xong mới bay ra từ ngôi sao; trong lúc chờ, ngôi sao sáng lên. Đóng thì ảnh thu về đúng ngôi sao của tấm đang xem.
- **Nền khi xem ảnh:** sương hồng, vẫn thấy hoàng hôn và sao phía sau, không phủ mảng tím.
- **Hành trình:** sao đã xem chuyển màu kem. Vuốt, bấm mũi tên hoặc phím ← → để sang ảnh kế.
- **Chuột:** rê vào sao thì có ảnh xem trước. Sao đứng yên, không chạy theo con trỏ.
- **Hình sao:** đốm sáng mềm, ánh trắng, kem, hồng, tím nhạt. Chỉ 6 sao sáng nhất có tia; sao khác mọc tia khi rê chuột tới hoặc khi đang tải ảnh.
- **Bố cục:** vùng chạm 44 px, không đè nhau từ màn 320 px trở lên (`lib/star-layout.ts`).
- **Trái tim:** xem đủ mọi tấm rồi đóng ảnh, các sao cùng bụi sao tụ thành khối trái tim 3D, xoay nhẹ và đập 8 nhịp rồi tan về trời. Chạm để kết thúc sớm. Sau đó có nút trái tim cạnh nút loa để xem lại. Vẽ bằng canvas 2D, không thêm thư viện. Giảm chuyển động thì trái tim hiện dần và đứng yên.
