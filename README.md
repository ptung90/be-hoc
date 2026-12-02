# Bé Học

Web app giúp bé lớp 1 học qua trò chơi, đồng thời tập dùng máy tính (chuột, kéo thả, bàn phím).
Bài đầu tiên: **Toán lớp 1 — Bảng cộng trong phạm vi 10**, với 3 trò:

1. 🖱️ **Đếm rồi chọn** — đếm táo, bấm số đúng.
2. ✋ **Bỏ vào giỏ** — kéo táo vào giỏ, kéo số vào ô trống.
3. ⌨️ **Gõ đáp án** — gõ số rồi nhấn Enter (iPad: bàn phím số trên màn hình).

Mỗi bé có hồ sơ riêng (lưu trong trình duyệt), đồng hồ đếm lên, kỷ lục, sao và bảng cộng tô màu theo phép đã thuộc.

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

- Thiết kế: `docs/superpowers/specs/2026-12-02-be-hoc-design.md`
- Kế hoạch: `docs/superpowers/plans/2026-12-02-be-hoc.md`
