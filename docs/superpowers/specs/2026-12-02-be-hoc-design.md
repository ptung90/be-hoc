# Bé Học — Thiết kế (bản đầu: Toán 1 · Bảng cộng 10)

Ngày: 2026-12-02
Trạng thái: chờ duyệt

## 1. Mục đích và lý do

Web app giúp **các bé tiểu học (bắt đầu từ lớp 1, 6–7 tuổi) học qua trò chơi**, và **cùng lúc tập dùng máy tính**: rê và bấm chuột, kéo thả, gõ phím số, Enter, Backspace.

- Không chỉ có toán. App chia theo **Lớp → Môn → Bài**, đi theo **khung chương trình** lớp 1 (chương trình GDPT 2018), **không bám** một bộ sách giáo khoa cụ thể.
- Bản đầu chỉ có **một bài**: Toán lớp 1, **bảng cộng trong phạm vi 10** (40 phép như bảng in: 1+0 … 1+9, 2+0 … 2+8, 3+0 … 3+7, 4+0 … 4+6, 5+0 … 5+5).
- Có **nhiều bé** dùng chung máy (bố mẹ có hơn một con), nên mỗi bé có hồ sơ riêng như Cube Coach.
- Mô hình tham khảo là Cube Coach (`D:\github\cube-coach`): cùng bộ công cụ, giọng đọc ghi âm sẵn, phong cách giao diện, cách deploy.

Thành công = bé tự mở app bằng chuột, chọn tên mình, đi tới bài Bảng cộng 10 và chơi hết một lượt mà không cần người lớn đọc giúp. Sau vài tuần, bảng cộng trong app tô xanh gần hết (bé thuộc), và bé dùng thành thạo chuột, kéo thả, phím số và Enter.

## 2. Mục tiêu / Không làm / Phản mục tiêu

**Mục tiêu (bản đầu)**
- Khung app: hồ sơ bé, Lớp → Môn → Bài, màn bài học, màn kết quả. Thêm bài hoặc thêm trò về sau chỉ là thêm dữ liệu hoặc module, **không sửa khung**.
- Ba trò cho bài Bảng cộng 10, mỗi trò luyện một kỹ năng máy tính, xếp từ dễ đến khó:
  1. **Đếm rồi chọn**: bấm chuột.
  2. **Bỏ vào giỏ**: kéo thả.
  3. **Gõ đáp án**: bàn phím.
- Giọng tiếng Việt đọc đề bài và lời khen hoặc nhắc.
- **Tính giờ** mỗi lượt và lưu **kỷ lục** riêng của từng bé cho từng trò.
- Theo dõi phép nào **đã thuộc** và phép nào **hay sai**. Ưu tiên hỏi lại phép chưa thuộc.
- Thiết bị chính là **máy tính có chuột và bàn phím**. iPad Safari vẫn **chơi được** bằng cách chạm.
- Deploy lên GitHub Pages giống Cube Coach (chỉ làm khi bố đồng ý, xem mục 7).

**Không làm (bản đầu)**
- Các bài khác: phép trừ, phạm vi 20 hay 100, các môn khác. Khung phải sẵn chỗ cho chúng, nhưng chưa làm nội dung.
- Các trò khác: điền bảng bằng Tab, lật thẻ, bóng bay, bạn của 10. Để bản sau.
- Không backend, không tài khoản, không đồng bộ giữa các máy.
- Không PWA hay offline.
- Không theo thứ tự bài của sách giáo khoa nào.
- Không có phép đổi chỗ ngoài bảng (ví dụ 9+1 hay 4+3). Chỉ dùng đúng 40 phép của bảng in.

**Phản mục tiêu** (chạy được nhưng vẫn coi là hỏng)
- Bé trả lời sai thì bị phạt, bị trừ sao, có âm thanh chê, hoặc màn hình đỏ đáng sợ.
- Đồng hồ **đếm ngược** làm bé thua vì hết giờ.
- Màn hình nhiều chữ, bé phải đọc mới biết làm gì.
- Chỉ chơi được bằng chạm, hoặc chỉ chơi được bằng chuột. Thiếu bàn phím số trên iPad cũng tính là hỏng.
- Dùng hình vẽ giả nút hay ô nhập (canvas), khiến hover, Tab, Enter không hoạt động như trên web thật.

## 3. Ràng buộc

- Máy chạy: trình duyệt máy tính (Chrome/Edge trên Windows là chính) có chuột và bàn phím. iPad Safari là phụ.
- Bố quen TypeScript. Bộ công cụ giống Cube Coach: Vite, TypeScript, vitest (jsdom), npm.
- Không có bàn phím thật trên iPad, nên trò gõ phím phải tự hiện bàn phím số trên màn hình.
- iPad Safari có thể tắt `speechSynthesis`, nên giọng đọc phải dùng **file mp3 thu sẵn** (giống Cube Coach, `npm run voice` với edge-tts `vi-VN-HoaiMyNeural`).
- Trình duyệt chỉ cho phát âm thanh sau lần chạm hoặc bấm đầu tiên (unlock), giống Cube Coach.
- Mã nguồn dùng LF. Commit dùng danh tính noreply: `git -c user.email=9713728+ptung90@users.noreply.github.com -c user.name=ptung90 commit -m "type: description"`.
- Hỏi bố trước khi tạo repo GitHub hoặc push/deploy lần đầu.

## 4. Các cách đã cân nhắc

| Cách | Ưu | Nhược |
|---|---|---|
| **A. Vite + TypeScript thuần + vitest, DOM thật** ✅ bố đã chọn | Dùng nút và ô nhập thật nên hover, Tab, Enter, Backspace chạy đúng như web thật (chính là kỹ năng cần dạy). Chép lại được hồ sơ bé, giọng đọc, deploy, font, màu từ Cube Coach. Nhẹ, dễ test. | Hiệu ứng (táo bay, pháo hoa) phải tự viết bằng CSS. |
| B. Game engine canvas (Phaser/PixiJS) | Hiệu ứng đẹp, làm bóng bay rất dễ. | Mọi thứ là hình vẽ, không có hover, Tab, focus thật. Khó test, nặng, khác hẳn Cube Coach. |
| C. Svelte/Preact + thư viện kéo thả | Chia thành phần gọn khi có nhiều trò. | Lệch khỏi Cube Coach, phải học thêm. Thư viện kéo thả thường chập chờn trên iPad. |

## 5. Những gì đã quyết

Ghi chú: **(bố)** là điều bố đã chốt, **(đề xuất, bố đã đồng ý)** là đề xuất bố đã gật, **(người làm quyết)** là chỗ để người làm tự chọn.

### 5.1 Cấu trúc nội dung (bố)

- Ba tầng: **Lớp → Môn → Bài**. Bài khai báo những **trò** nó dùng.
- Bản đầu chỉ có: Lớp 1 → Toán → Bảng cộng trong phạm vi 10.
- Khi mỗi tầng chỉ có một lựa chọn, **vẫn hiện màn chọn**, để bé quen cấu trúc và tập bấm (đề xuất, bố đã đồng ý). Không hiện lớp hay môn "sắp có".
- Nội dung là dữ liệu (ví dụ `src/curriculum.ts`). Trò là module đăng ký trong một danh sách (ví dụ `src/games/index.ts`) với cùng một giao diện: nhận vùng màn hình, danh sách câu hỏi, giọng đọc và cách báo kết quả. Một trò chạy được với **bất kỳ bài nào** có câu hỏi dạng "a + b = ?" (sau này dùng được cho bài khác).

### 5.2 Luồng màn hình (đề xuất, bố đã đồng ý)

```
[Chọn bé] → [Lớp]   → [Môn]  → [Bài]            → [Màn bài học]              → [Chơi]       → [Kết quả]
 Bin | Na    Lớp 1     Toán     Bảng cộng 10 ⭐12/40   bảng 40 phép tô màu          10 câu, đồng   ⭐⭐⭐ 1:42
 + thêm bé                                             [1 🖱️ Đếm rồi chọn]           hồ đếm lên     🏆 Kỷ lục mới!
                                                       [2 ✋ Bỏ vào giỏ]                             [Chơi lại] [Về bài]
                                                       [3 ⌨️ Gõ đáp án]
```

- **Chọn bé**: nút to có tên và ảnh đại diện (emoji). Thêm, sửa, xoá bé như Cube Coach.
- **Màn bài học**: hiện **bảng cộng 40 phép theo đúng bố cục bảng in** (5 cột: cột 1+… đến cột 5+…). Phép **đã thuộc** tô xanh, phép **hay sai** có chấm cam, còn lại để trắng. Dưới bảng là 3 nút trò, đánh số 1-2-3 làm gợi ý thứ tự nhưng **không khoá trò nào**. Kỷ lục thời gian của bé ghi nhỏ trên mỗi nút trò.
- Mọi màn đều có nút **quay lại** to ở góc trên trái, và nút bật/tắt **âm thanh**.
- Router dùng hash giống Cube Coach, để bấm Back của trình duyệt cũng quay lại được.

### 5.3 Lượt chơi (đề xuất, bố đã đồng ý)

- Mỗi lượt có **10 câu**, mỗi câu là một phép trong 40 phép.
- **Chọn câu hỏi**: ưu tiên phép **hay sai**, rồi đến phép **chưa thuộc**, cuối cùng mới tới phép đã thuộc. Trong một lượt không lặp lại phép nào, trừ phép bé trả lời sai (xem dưới). Hai câu liền nhau không trùng phép. Cách chọn có chút ngẫu nhiên để mỗi lượt mỗi khác (người làm quyết trọng số).
- Mỗi câu, giọng đọc đề bài, ví dụ "Ba cộng bốn bằng mấy?". Có nút 🔊 để nghe lại.
- **Trả lời đúng**: hiệu ứng vui và giọng khen (vài câu khen khác nhau, xoay vòng). Giọng đọc lại nguyên phép, ví dụ "Ba cộng bốn bằng bảy", rồi qua câu sau.
- **Trả lời sai**: không phạt. Giọng nói "Chưa đúng, bé thử lại nhé" và bé được thử lại. Sai **lần hai** thì app hiện đáp án đúng (có hình táo), đọc nguyên phép, và đưa phép này vào lại **cuối lượt** một lần nữa. Lượt khi đó có thể dài hơn 10 câu.
- **"Đúng ngay lần đầu"** là trả lời đúng mà không sai lần nào ở câu đó. Đây là số liệu dùng để tính sao và tính "thuộc".
- **Câu hỏi lại cuối lượt chỉ để luyện** (người làm quyết): khi một phép được hỏi lại ở cuối lượt, chỉ **lần xuất hiện đầu tiên** trong lượt mới được tính cho sao, cho chuỗi "thuộc" và cho cờ "hay sai". Lý do: bé vừa được xem đáp án cách đó một phút. Nếu tính cả lần hỏi lại thì cờ hay sai sẽ mất ngay trong lượt, và việc ưu tiên hỏi phép hay sai gần như không còn tác dụng.

### 5.4 Tính giờ và kỷ lục (bố: có tính giờ ngay bản đầu; cách làm: đề xuất)

- **Đồng hồ đếm lên** (mm:ss), hiện ở góc trên phải màn chơi. **Không đếm ngược, không có hết giờ.**
- Đồng hồ **chỉ đo thời gian bé suy nghĩ và làm** (người làm quyết):
  - Đồng hồ chạy khi một câu hiện ra và sẵn sàng cho bé trả lời. Bé được trả lời ngay mà không cần chờ giọng đọc xong.
  - Đồng hồ **dừng** trong lúc khen, đọc lại nguyên phép, hiện đáp án sau hai lần sai, và chuyển câu. Trong lúc đó bé cũng không trả lời được.
  - Lý do: nhờ vậy bật hay tắt âm thanh thì kỷ lục vẫn so được với nhau. Nếu không, thời gian giọng đọc sẽ chiếm phần lớn một lượt.
  - Kỷ lục không tách theo thiết bị (máy tính hay iPad), vì bé chơi chủ yếu trên máy tính.
- Màn kết quả hiện **thời gian** của lượt và **kỷ lục** (thời gian ngắn nhất) của bé ở trò đó. Phá kỷ lục thì có hiệu ứng ăn mừng 🏆 và giọng "Kỷ lục mới!".
- Kỷ lục lưu theo **bé × bài × trò**. Chỉ lượt chơi trọn vẹn mới được tính. Bỏ ngang giữa chừng thì không lưu gì về thời gian.
- Sai rồi thử lại thì không cộng thêm giờ phạt (bản thân việc sai đã làm chậm hơn).

### 5.5 Sao và "thuộc" (đề xuất, bố đã đồng ý)

- **Sao mỗi lượt** tính trên số câu (khác nhau) đúng ngay lần đầu, ít nhất 1 sao:
  - 10/10 → ⭐⭐⭐
  - 8–9 → ⭐⭐
  - còn lại → ⭐
- **Thuộc**: một phép được coi là thuộc khi bé **đúng ngay lần đầu 3 lần liên tiếp ở trò Gõ đáp án**, tính qua nhiều lượt. Trò Gõ đáp án bắt bé tự nhớ ra đáp án, trong khi hai trò kia có hình để đếm hoặc có số cho sẵn để chọn. Sai ở trò Gõ đáp án thì chuỗi về 0, nên phép đó có thể mất trạng thái "thuộc".
- **Hay sai**: phép bị sai lần đầu ở **bất kỳ trò nào** thì được đánh dấu hay sai. Dấu này mất khi bé đúng ngay lần đầu phép đó ở bất kỳ trò nào.
- Màn chọn bài hiện tiến độ ⭐ số phép đã thuộc/40.

### 5.6 Ba trò

**Trò 1 — Đếm rồi chọn** 🖱️ (bấm chuột)
```
        🍎🍎🍎   +   🍎🍎🍎🍎          3 + 4 = ?
            [ 6 ]   [ 7 ]   [ 8 ]
```
- Hai nhóm táo (hai màu khác nhau cho hai số hạng), nhóm có 0 quả thì để chỗ trống, kèm phép tính bằng số.
- **3 nút đáp án**: một nút đúng và hai nút gần đúng, các số đều trong khoảng 0–10, không trùng nhau, thứ tự ngẫu nhiên (người làm quyết cách chọn số gần đúng).
- Rê chuột lên nút thì nút sáng lên và con trỏ đổi thành bàn tay.
- **Gợi ý khi sai**: các quả táo sáng lên lần lượt kèm giọng đếm "một, hai, ba…" để bé đếm theo.

**Trò 2 — Bỏ vào giỏ** ✋ (kéo thả)
```
   🌳 cây táo đỏ (a quả)   🌳 cây táo xanh (b quả)        🧺 giỏ
   3 + 4 = [ ? ]          thẻ số:  [6] [7] [8] [9]
```
- Bước 1: kéo **từng quả táo đỏ** từ cây vào giỏ, cho đủ **a** quả. Bước 2: kéo **b** quả táo xanh. Số hạng nào bằng 0 thì bỏ qua bước đó.
- Thả ngoài giỏ thì quả táo bay về chỗ cũ. Cây chỉ có đúng số quả cần kéo nên không thể kéo dư.
- Bước 3: kéo **thẻ số** đúng vào ô `?`. Có 4 thẻ: một đúng, ba gần đúng. Thẻ sai thả vào thì bật về chỗ cũ và tính là một lần sai.
- Có hướng dẫn hình động hoặc giọng "Kéo táo bỏ vào giỏ nào" ở câu đầu mỗi lượt.
- Dùng **Pointer Events** để chuột và ngón tay đều kéo được (có `touch-action: none` trên vùng kéo).

**Trò 3 — Gõ đáp án** ⌨️ (bàn phím)
```
              2 + 5 = [   ]
        Gõ số rồi nhấn  Enter ↵
```
- Ô nhập thật (`<input>`), tự focus khi câu hiện ra. Chỉ nhận chữ số, tối đa 2 chữ số. **Enter** để trả lời, **Backspace** để xoá.
- Ô trống mà nhấn Enter thì không tính là sai, chỉ nhắc nhẹ bằng hình hoặc giọng.
- Có dòng nhắc với hình phím Enter. Ở vài câu đầu của bé, phím nào vừa nhấn thì sáng lên trên hình bàn phím nhỏ (người làm quyết có làm hình bàn phím nhỏ hay không).
- **Trên máy không có bàn phím thật** (`pointer: coarse`, như iPad): hiện **bàn phím số to** trên màn hình gồm 0–9, ⌫ và ↵, và không bật bàn phím hệ thống. Trên máy tính, bàn phím số trên màn hình **không hiện** để bé phải dùng bàn phím thật.

### 5.7 Giọng đọc

- Dùng lại cách của Cube Coach: `src/voice/phrases.json` (id → câu), `npm run voice` thu mp3 vào `public/voice/`, `speech.ts` phát qua một thẻ `<audio>` dùng chung.
- Thu **nguyên câu** cho từng phép để giọng liền mạch, không ghép từng chữ:
  - 40 câu hỏi ("Ba cộng bốn bằng mấy?")
  - 40 câu trả lời ("Ba cộng bốn bằng bảy.")
  - Các số đếm "một" … "mười" để gợi ý đếm
  - Lời khen, lời nhắc, hướng dẫn mỗi trò, "Kỷ lục mới!", tên các màn
- Nếu thiếu file mp3 thì im lặng, không báo lỗi.

### 5.8 Lưu trữ

- `localStorage`, một khoá (ví dụ `be-hoc:v1`). Đọc lỗi thì bắt đầu lại từ đầu, không làm app chết (giống Cube Coach).
- Gồm:
  - Danh sách bé
  - Tiến độ theo **bé × bài × phép**: chuỗi đúng ở trò gõ, cờ hay sai
  - Kỷ lục theo **bé × bài × trò**
  - Cài đặt: âm thanh bật/tắt
- Khoá của phép, của bài và của trò phải **ổn định**, ví dụ `toan1-cong10`, `3+4`, `dem-chon`, để thêm bài hay trò về sau không làm hỏng dữ liệu cũ.

### 5.9 Giao diện

- Lấy từ Cube Coach:
  - Font **Baloo 2**
  - Màu nền `--bg #fff8ec`, chữ `--ink #2b2140`, nhấn `--accent #ff7a45`
  - Nút to, bo tròn, chữ ít
- Icon mới cho app: favicon và apple-touch-icon (người làm quyết hình, ví dụ "1+1" hoặc cây bút chì).
- Màn chơi phải vừa một màn hình laptop (khoảng 1366×768) và iPad ngang/dọc mà **không phải cuộn**.

### 5.10 Kiểm thử

- vitest + jsdom, giống Cube Coach. Có test cho:
  - Danh sách 40 phép đúng như bảng in
  - Chọn câu hỏi (ưu tiên, không trùng liền nhau, đưa phép sai vào lại cuối lượt)
  - Tạo đáp án gần đúng (trong 0–10, không trùng)
  - Tính sao, tính thuộc, tính hay sai
  - Kỷ lục
  - Store (lưu, đọc dữ liệu hỏng)
  - Logic từng trò (chọn đúng/sai, đếm táo trong giỏ, nhập phím, Enter khi ô trống)
  - Router
- Kiểm tra trên trình duyệt thật bằng chuột và bàn phím trước khi coi là xong.

## 6. Để người làm tự quyết

- Cấu trúc thư mục, cách tách module (theo tinh thần mục 5.1).
- Cách chọn số gần đúng, trọng số khi chọn câu hỏi.
- Hiệu ứng và hoạt hình (CSS), hình táo, giỏ, cây (emoji hoặc SVG tự vẽ, không dùng hình có bản quyền).
- Lời khen cụ thể, câu chữ hướng dẫn (ngắn, tiếng Việt, hợp với trẻ 6–7 tuổi).
- Có hình bàn phím nhỏ ở trò gõ hay không.

## 7. Deploy

- Dự án nằm ở `D:\github\be-hoc`, nhánh `main`.
- Đề xuất repo GitHub `ptung90/be-hoc`, GitHub Pages tự deploy khi push lên `main` bằng workflow giống Cube Coach (`npm ci`, `npm test`, `npm run build`, upload `dist`). Vite `base` là `/be-hoc/`.
- **Hỏi bố trước** khi tạo repo và trước lần push/deploy đầu tiên.
