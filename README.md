# Bé Học

Web app giúp bé lớp 1 học qua trò chơi, đồng thời tập dùng máy tính (chuột, kéo thả, bàn phím).
Bài đầu tiên: **Toán lớp 1 — Bảng cộng trong phạm vi 10**, với 3 trò:

1. 🖱️ **Đếm rồi chọn** — đếm táo, bấm số đúng.
2. ✋ **Bỏ vào giỏ** — kéo táo vào giỏ, kéo số vào ô trống.
3. ⌨️ **Gõ đáp án** — gõ số rồi nhấn Enter (iPad: bàn phím số trên màn hình).

Mỗi bé có hồ sơ riêng (lưu trong trình duyệt), đồng hồ đếm lên, kỷ lục, sao và bảng cộng tô màu theo phép đã thuộc.

## Nuôi thú

- Mỗi bé chọn một quả trứng (mèo, cún hoặc khủng long) và đặt tên. Chơi xong một lượt thì trứng nở.
- Mỗi câu đúng ngay lần đầu được **1.000đ**, trả bằng tờ tiền Việt Nam (1.000, 2.000, 5.000, 10.000) khi xong lượt.
- **Tiệm cô Lan**: bé chọn món, kéo hoặc bấm từng tờ tiền lên khay rồi trả. Thiếu thì cô nhắc, thừa thì cô thối lại.
- **Nhà của thú**: kéo đồ ăn cho thú ăn, tối đa 3 bữa một ngày. Ăn đủ thì thú lớn: con non → thú nhỏ → thú lớn, rồi có trứng mới.

## Bố mẹ và đồng bộ nhiều máy

- Ở màn "Ai học hôm nay?", **nhấn giữ nút ⚙️ 2 giây** để vào khu của bố mẹ: xoá bé, tạo gia đình hoặc vào gia đình.
- Đồng bộ dùng Firebase (Firestore) của nhà mình. Cách cài: [`docs/firebase-setup.md`](docs/firebase-setup.md). Chưa cài thì app chạy riêng trên từng máy.
- Máy đầu tiên **Tạo gia đình** và hiện mã kèm mã QR; máy khác quét mã hoặc nhập mã. Bé trùng tên được gộp làm một.
- Tiền, giỏ đồ ăn và điểm lớn của thú được cộng dồn, nên chơi trên hai máy cùng lúc hoặc lúc mất mạng vẫn không mất tiền.

## Chạy

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Giọng đọc

Mọi câu nói nằm trong `src/voice/phrases.ts`. Sau khi sửa câu, thu lại bằng
`npm run voice` (cần `pip install edge-tts`); file mp3 nằm trong `public/voice/`.

## Thiết kế

- Bản đầu: `docs/superpowers/specs/2026-12-02-be-hoc-design.md`, kế hoạch `docs/superpowers/plans/2026-12-02-be-hoc.md`
- Nuôi thú, tiền và đồng bộ: `docs/superpowers/specs/2026-12-02-be-hoc-thu-cung-design.md`, kế hoạch `docs/superpowers/plans/2026-12-02-be-hoc-thu-cung.md`
