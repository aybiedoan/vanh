# vanh

Góc học lofi: đồng hồ Pomodoro, playlist YouTube và một phòng quà nhỏ. Viết bằng Next.js, xuất ra trang tĩnh.

Trang chạy tại https://aybiedoan.github.io/vanh/

## Chạy trên máy

```bash
npm install
npm run dev
```

Mở http://localhost:3000. Khi dev, trang nằm ở `/`; bản production nằm ở `/vanh`.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy bản phát triển |
| `npm test` | Chạy test trong `tests/` (cần Node 22.18 trở lên) |
| `npm run build` | Xuất trang tĩnh ra `out/`; thư mục này không đưa vào git |

## Deploy

Mỗi lần `main` thay đổi, `.github/workflows/deploy.yml` build rồi đưa trang lên GitHub Pages.

Trong **Settings → Pages**, mục **Source** phải là **GitHub Actions**. Nếu để "Deploy from a branch", GitHub sẽ đưa chính file README này lên thay cho trang web.

## Sửa nội dung

- Ảnh và chú thích: `data/showroom-data.ts`, ảnh đặt trong `public/assets/img/` dạng `.webp`. `scripts/compress_images.py` giúp đổi và nén ảnh.
- Các dịp trong năm: `lib/occasions.ts`, tính theo giờ Việt Nam.
- Ý đồ hình ảnh của từng cảnh: `docs/treatment.md`.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `app/` | Trang chính, màu và hiệu ứng dùng chung |
| `components/lofi/` | Các cảnh và thẻ trên màn hình |
| `lib/`, `hooks/` | Luật Pomodoro, hàng đợi nhạc, âm thanh, cách rải sao |
| `tests/` | Test cho các phần trong `lib/` |
