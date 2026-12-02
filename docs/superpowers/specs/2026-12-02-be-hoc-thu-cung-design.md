# Bé Học — Thiết kế đợt 2: Nuôi thú, tiền Việt Nam, đồng bộ 3 máy

Ngày: 2026-12-02
Trạng thái: chờ duyệt
Nền: bản đầu (`2026-12-02-be-hoc-design.md`) đã chạy ở https://ptung90.github.io/be-hoc/

## 1. Mục đích và lý do

Bé chơi bản đầu **một lượt rồi không muốn chơi nữa**, vì màn kết quả (sao ⭐ + đồng hồ) trông như "xong nhiệm vụ". App thiếu **đích dài hơn một lượt** để bé muốn quay lại.

Đợt này thêm một vòng lặp lâu dài: **học → kiếm tiền → đi chợ mua đồ ăn → nuôi thú lớn lên**.
- Mỗi câu trả lời đúng ngay lần đầu được **tiền Việt Nam** (vẽ thành tờ tiền).
- Bé ra **tiệm** chọn đồ ăn và **tự đếm tiền để trả** (cô bán hàng thối lại nếu thừa). Đây cũng là bài luyện cộng trong phạm vi 10 bằng tiền thật, và giúp bé làm quen tờ tiền.
- Bé **cho thú ăn**, thú lớn dần qua các giai đoạn. Mỗi ngày thú ăn có hạn, nên ngày nào bé cũng có lý do quay lại một chút.

Nhà bố có **3 máy**, bé đổi máy qua lại, nên thú, ví và tiến độ phải **giống nhau trên cả 3 máy**.

Thành công = sau lượt đầu bé **tự đòi chơi tiếp** để có tiền mua đồ cho thú. Trong 2–3 tuần bé quay lại gần như mỗi ngày, và dù chơi máy nào cũng thấy đúng con thú của mình.

## 2. Mục tiêu / Không làm / Phản mục tiêu

**Mục tiêu**
- **Nhà của thú** là màn chính của mỗi bé (sau khi chọn tên), và là nơi quay về sau mỗi lượt chơi.
- **Trứng → nở → lớn**: 3 loài, mỗi loài 4 giai đoạn, vẽ SVG riêng, có chuyển động.
- **Ví tiền** bằng tờ tiền Việt Nam vẽ cách điệu. **Tiệm** với 8 món, bé tự đếm tiền trả, có thối tiền.
- **Giới hạn 3 bữa mỗi ngày.** Thú no thì đi ngủ, mai lại đói.
- **Đồng bộ 3 máy** qua "mã gia đình" (Firebase), vẫn chơi được khi mất mạng.
- Giọng đọc cho mọi câu mới (thu sẵn mp3 như bản đầu).

**Không làm (đợt này)**
- Trò có lối chơi mới (phép tính rơi, đua xe, lật thẻ…). Để đợt sau.
- Đồ trang trí, quần áo, nhà cửa cho thú. Thêm loài thứ 4 trở đi.
- Tài khoản, mật khẩu, đăng nhập Google. Không có tiền thật, quảng cáo hay mua bán thật.
- Bảng điều khiển cho bố mẹ (thống kê, giới hạn giờ chơi).

**Phản mục tiêu** (chạy được nhưng vẫn coi là hỏng)
- Thú **ốm, chết, buồn bã, bỏ đi, hay bị trừ gì** khi bé không chơi. Thú chỉ đói vào ngày mới, và vui khi gặp lại bé.
- Bé có tiền mà **không cần học**: bấm bừa vẫn được tiền, hoặc tiền đến từ việc khác ngoài trả lời đúng.
- Bé **mất tiền, mất đồ ăn hay mất tiến độ** khi đổi máy, khi mất mạng, hoặc khi hai máy cùng chơi.
- Thú lớn hết trong 1–2 ngày rồi app lại "xong".
- Màn hình đầy chữ, bé phải đọc mới biết làm gì.
- Tờ tiền trông y hệt tiền thật (chép ảnh hoặc chép thiết kế).

## 3. Ràng buộc

- Giữ nguyên mọi ràng buộc của bản đầu: Vite + TypeScript thuần + vitest, DOM thật, chuột và bàn phím trước, iPad Safari vẫn phải chơi được, giọng mp3 thu sẵn, LF, danh tính commit noreply, hỏi trước khi push hay deploy.
- **Firebase gói miễn phí (Spark).** Bố tự tạo dự án Firebase. Người làm viết hướng dẫn từng bước (`docs/firebase-setup.md`) và file luật bảo mật (`firestore.rules`), nhưng **không tạo tài khoản hay dự án thay bố**.
- **Dữ liệu trên mạng chỉ gồm tên gọi ở nhà và hình đại diện (emoji) của bé**, cùng tiến độ chơi. Không có email, ngày sinh hay ảnh.
- App vẫn phải chạy đầy đủ **khi chưa có Firebase**: chỉ lưu trong máy như hiện tại. Thú, ví và tiệm không phụ thuộc vào việc đồng bộ.
- Mọi dữ liệu cũ (`be-hoc:v1`) của bé được giữ khi nâng cấp.

## 4. Các cách đã cân nhắc

**Cách làm thú và tiệm**

| Cách | Ưu | Nhược |
|---|---|---|
| **A. Làm tiếp trên code hiện có: SVG + CSS animation, DOM thật** ✅ (bố đồng ý) | Dùng lại kéo thả (chuột + iPad), giọng đọc, store và test. Nhẹ. | Hoạt hình chỉ ở mức nhún, chớp mắt, nhai, ngủ, nở. |
| B. Phaser/Pixi cho nhà thú và tiệm | Chuyển động mượt hơn. | Hai kiểu vẽ song song, nặng khi tải trên iPad, khó test. |
| C. File hoạt hình Lottie/Rive | Đẹp. | Cần người vẽ hoạt hình, sửa thú phải làm lại file. |

**Cách giữ dữ liệu giống nhau trên 3 máy**

| Cách | Ưu | Nhược |
|---|---|---|
| **1. Firebase (Firestore) + mã gia đình** ✅ (bố chọn) | Miễn phí, tự đồng bộ, chơi được khi mất mạng. Không cần đăng nhập. | Bố phải tạo dự án Firebase. App nặng thêm thư viện Firebase. |
| 2. Chuyển tay bằng mã QR, không có máy chủ | Không cần dịch vụ ngoài. | Dễ quên, dễ ghi đè nhầm. Không hợp với thú thay đổi mỗi ngày. |
| 3. Mỗi bé dùng cố định một máy | Không phải làm gì. | Nhà bố bé đổi máy, nên không dùng được. |

## 5. Những gì đã quyết

Ghi chú: **(bố)** là điều bố đã chốt. **(đề xuất, bố đã đồng ý)** là bố đã gật khi xem bản phác. **(mình quyết)** là lựa chọn của người viết thiết kế; bố sửa được khi duyệt.

### 5.1 Luồng màn hình (đề xuất, bố đã đồng ý)

```
Ai học hôm nay? ──► Nhà của thú (màn chính của bé)
                       ├─ 🎮 Chơi kiếm tiền ─► Lớp → Môn → Bài → Trò ─► Kết quả ─► về Nhà của thú
                       └─ 🏪 Đi chợ ─► Tiệm cô Lan ─► về Nhà của thú
```
- Bé mới (chưa có thú) vào Nhà sẽ **chọn trứng** trước (mục 5.3).
- Màn kết quả của lượt chơi vẫn có sao ⭐, thời gian và kỷ lục, và thêm **"+8.000đ"** với các tờ tiền bay vào ví. Nút chính là **"Về nhà Bông"** (tên thú). Nút "Chơi lại" vẫn còn.
- Thanh trên cùng ở các màn của bé luôn có **ví** (tờ tiền + tổng).

### 5.2 Kiếm tiền (bố: có tiền, dùng tiền Việt Nam; con số: mình quyết)

- Mỗi câu **trả lời đúng ngay lần đầu** được **1.000đ**. Câu phải thử lại, câu bị hiện đáp án, và câu hỏi lại ở cuối lượt đều không được tiền.
- Tiền được tính khi bé **chơi xong cả lượt**. Bỏ ngang thì không được, để kết quả, sao và tiền luôn đi cùng nhau.
- Tiền trả bằng **ít tờ nhất** từ các mệnh giá 10.000, 5.000, 2.000, 1.000. Ví dụ 8.000đ = 5.000 + 2.000 + 1.000.
- Ví giữ **số tờ của từng mệnh giá**, không chỉ giữ tổng. Đó là lý do khi trả tiền ở tiệm, bé phải chọn tờ và có khi phải nhận tiền thối.
- Mệnh giá dùng trong app: 1.000, 2.000, 5.000, 10.000đ.

### 5.3 Thú (bố: nuôi thú, kiểu vẽ riêng B; chi tiết: mình quyết trừ chỗ ghi khác)

- **3 loài**: mèo, cún, khủng long. Mỗi loài có 4 giai đoạn: **trứng → con non → con nhỡ → con lớn**. Hình mẫu là bản phác bố đã chọn: thân tròn, mắt to, má hồng; lớn thì có nơ hoặc phụ kiện riêng.
- Mỗi giai đoạn là SVG vẽ tay trong code (không dùng ảnh), với các trạng thái:
  - **đứng** (nhún nhẹ, chớp mắt),
  - **đói** (mắt nhìn lên, bong bóng lời "đói rồi"),
  - **nhai** (há miệng, khi được cho ăn),
  - **vui** (nhảy, má đỏ),
  - **ngủ** (mắt nhắm, "z z z").
- **Chọn trứng**: bé mới vào Nhà thì chọn 1 trong 3 quả trứng (mỗi quả có màu và đốm riêng; bé chưa biết trong trứng là con gì). Sau đó bé chọn **tên** cho thú từ khoảng 8 tên gợi ý: Bông, Mướp, Đốm, Mít, Na, Bi, Kem, Xoài. Chọn từ danh sách để giọng đọc gọi được đúng tên; bé 6 tuổi gõ tên tự do cũng khó.
- **Nở**: trứng nở khi bé **chơi xong lượt đầu tiên** sau khi chọn trứng. Màn kết quả dẫn về Nhà, và bé xem trứng rung, nứt rồi nở. Trứng không ăn.
- **Lớn lên** (mình quyết, sau vòng review): mỗi món cho **điểm lớn theo bậc giá**, không bằng đúng giá, để món đắt có lợi nhưng không làm thú lớn vọt.
  - Món 1.000–3.000đ cho 1 điểm, món 4.000–6.000đ cho 2 điểm, món 7.000–9.000đ cho 3 điểm.
  - Con non lên con nhỡ: **15 điểm**. Con nhỡ lên con lớn: **50 điểm** (cộng dồn).
  - Với 3 bữa mỗi ngày: toàn món đắt thì 9 điểm/ngày, lớn hết sau khoảng 6 ngày. Trung bình 6 điểm/ngày thì khoảng 8–9 ngày. Toàn cà rốt thì khoảng 17 ngày. Muốn mua toàn món đắt, bé phải chơi khoảng 2–3 lượt mỗi ngày.
  - Bậc điểm và mốc giai đoạn để trong một file cấu hình cho dễ chỉnh.
  - Mỗi lần lên giai đoạn có màn ăn mừng (pháo giấy + giọng nói).
  - Thanh lớn lên ghi kiểu: "Còn 4 bữa nữa là thành mèo lớn". Số bữa tính theo món 2 điểm, và làm tròn lên.
- **Khi thú đã lớn** (mình quyết, sau vòng review):
  - Bé **được thêm một quả trứng mới**. Bé chọn trứng như lần đầu, nhưng chỉ còn những loài chưa có.
  - Trứng mới nở sau **lượt chơi xong kế tiếp**.
  - Mỗi lúc chỉ có **một thú đang nuôi**, là con chưa lớn. Con này ăn, có thanh lớn lên, và nằm giữa sân.
  - Các con đã lớn đứng chơi quanh sân (nhỏ hơn, nhún, vui khi bé bấm vào) nhưng **không ăn nữa**. Như vậy giới hạn **3 bữa mỗi ngày là của bé**, không phải của từng thú.
  - Không có nút đổi thú chính.
  - Khi đủ 3 con lớn, cả 3 cùng chơi trong sân. Bữa ăn khi đó đi vào con bé chọn: bấm vào con nào thì con đó ra giữa sân để ăn. Không còn thanh lớn lên. Đợt sau sẽ thêm loài mới.
  - Cách này để app không "xong" lại, mà không làm tăng số bữa hay tiền mỗi ngày.
- **Không phạt (phản mục tiêu)**: bỏ vài ngày thì thú chỉ đói như mọi ngày mới, và chào "Nhớ bé quá!".

### 5.4 Bữa ăn mỗi ngày (bố: có giới hạn; số bữa: mình quyết)

- Mỗi thú ăn tối đa **3 bữa mỗi ngày**. Mỗi lần cho ăn một món là một bữa.
- "Ngày" tính theo giờ của máy, đổi ngày lúc 0 giờ.
- Ăn đủ 3 bữa thì thú **no và ngủ**, và giọng nói: "Bông no rồi, mai bé quay lại nhé!". Lúc thú ngủ, bé vẫn chơi kiếm tiền và đi chợ được (để dành), nhưng không cho ăn được. Kéo món ăn vào thú lúc ngủ thì thú ngáy, món ăn quay về giỏ.
- Đồ ăn đã mua nằm trong **giỏ đồ ăn** của bé, dùng cho thú nào cũng được, không bị hỏng.

### 5.5 Tiệm cô Lan (bố: bé tự đếm tiền; danh sách món: mình quyết)

- **8 món**: cà rốt 1.000đ, táo 2.000đ, chuối 3.000đ, sữa 4.000đ, bánh 5.000đ, cơm nắm 6.000đ, cá 7.000đ, đùi gà 9.000đ. Món nào cũng là đồ ăn, thú nào cũng ăn được. Danh sách nằm trong file cấu hình.
- Món giá cao hơn số tiền đang có trong ví thì mờ đi, có ổ khoá, kèm giọng "Bé chưa đủ tiền, chơi thêm để kiếm tiền nhé".
- **Cách mua** (giống bản phác bố đã xem):
  1. Bé bấm một món. Cô bán hàng nói: "Cá giá bảy nghìn. Bé đưa tiền cho cô nhé!"
  2. Bé **kéo** tờ tiền từ ví lên **khay**, hoặc **bấm** vào tờ tiền để đưa lên (cho iPad và cho bé chưa kéo giỏi). Bấm vào tờ trên khay thì tờ đó quay về ví.
  3. Khay hiện phép cộng các tờ đang có, ví dụ "5 + 2 = 7 nghìn".
  4. Bé bấm **"Trả tiền"**:
     - **Thiếu**: "Còn thiếu hai nghìn nữa bé ơi". Tiền vẫn nằm trên khay.
     - **Đủ**: mua được, món ăn bay vào giỏ, kèm lời khen.
     - **Thừa**: mua được, cô **thối lại** bằng ít tờ nhất, kèm "Cô thối lại bé ba nghìn". Tờ thối bay về ví.
- Chỉ mua từng món một. Không có giỏ hàng nhiều món.

### 5.6 Đồng bộ 3 máy (bố: Firebase + mã gia đình; cách làm: mình quyết)

**Gia đình**
- Trên màn "Ai học hôm nay?" có nút ⚙️ dành cho bố mẹ. Để bé không lỡ bấm, nút này mở bằng cách **nhấn giữ 2 giây**.
- Trong đó có hai lựa chọn:
  - **"Tạo gia đình"** (máy đầu tiên): sinh **mã gia đình** ngẫu nhiên 12 ký tự (khoảng 60 bit, đủ để không đoán được), dạng `ABCD-EFGH-JKLM`, không dùng các ký tự dễ nhầm như 0/O, 1/I. Mọi dữ liệu đang có trong máy được đưa lên gia đình.
  - **"Vào gia đình"** (máy khác): nhập mã, hoặc mở đường link `…/be-hoc/#/gia-dinh/<mã>` (quét mã QR mà máy đầu hiện ra). Bé đang có sẵn trên máy này được **gộp** vào gia đình, vì mỗi bé có id riêng nên không đè lên nhau.
- Mã gia đình lưu trong máy, nên lần sau mở app tự vào luôn. Màn ⚙️ có thể hiện lại mã và mã QR cho máy khác.
- **Bé trùng tên khi vào gia đình** (mình quyết, sau vòng review). Bản đầu không đồng bộ, nên cùng một bé có thể đã được tạo trên vài máy với id khác nhau. Khi vào gia đình:
  - Bé trên máy có **cùng tên** (không phân biệt hoa thường, bỏ khoảng trắng thừa) với một bé trong gia đình thì được **gộp vào bé đó**, không tạo bé mới.
  - Tiến độ từng phép lấy bên có `streak` cao hơn. `missed` là có nếu một trong hai bên có.
  - Kỷ lục lấy thời gian ngắn hơn.
  - Ví, giỏ và điểm lớn (nếu bé đã chơi bản mới trên máy này) được **cộng** vào. Thú lấy theo gia đình. Nếu bé ở gia đình chưa có thú thì lấy thú của máy này.
  - Màn ⚙️ báo lại đã gộp những bé nào.
- **Xoá bé** (mình quyết, sau vòng review):
  - Nút "Xoá" chuyển vào màn ⚙️ của bố mẹ (nhấn giữ 2 giây), không còn ở màn sửa hồ sơ của bé.
  - Khi có gia đình, xoá là **xoá trên cả 3 máy**. Xoá bằng cách đánh dấu `deleted` trên bé, kèm ngày xoá. Mọi dữ liệu của bé đã đánh dấu sẽ bị bỏ qua và không hiện ở đâu, kể cả khi một máy mất mạng gửi phép `increment` tới muộn tạo lại vài trường lẻ.
  - Câu xác nhận nói rõ: "Xoá Bin trên tất cả các máy? Thú, tiền và tiến độ của Bin sẽ mất."

**Firebase**
- Firestore, bật bộ nhớ đệm offline (IndexedDB), cùng **Anonymous Auth** để có `request.auth` cho luật bảo mật.
- Dữ liệu nằm dưới `families/{mã}/…`. Luật: người đã đăng nhập ẩn danh được đọc và ghi trong một gia đình nếu **biết mã**. Không cho liệt kê danh sách gia đình, và không cho truy vấn kiểu collection group.
- Cấu hình Firebase (apiKey…) nằm trong code. Đây là thông tin công khai, bình thường với Firebase. Chưa có cấu hình thì app ẩn mục gia đình và chạy chỉ trong máy.

**Không mất tiền khi hai máy cùng chơi hoặc mất mạng (phản mục tiêu)**
- Mọi thứ dạng **đếm** đều ghi bằng phép **cộng thêm** (Firestore `increment`), không đọc rồi ghi đè. Gồm:
  - số tờ của từng mệnh giá trong ví,
  - số món trong giỏ đồ ăn,
  - điểm lớn của thú,
  - số bữa đã ăn trong một ngày (khoá theo ngày, ví dụ `meals.2026-12-02`).

  Hai máy cùng cộng thì kết quả là tổng của cả hai, kể cả khi một máy đang mất mạng rồi gửi sau.
- Trả tiền là một lần ghi gồm: trừ các tờ đưa ra, cộng các tờ thối, cộng 1 món vào giỏ.
- Nếu hai máy cùng tiêu một tờ khi mất mạng, số tờ có thể thành âm. Khi đó ví hiện 0 cho mệnh giá đó và không cho tiêu tờ không có. Lần trả thưởng sau sẽ bù dần. Trường hợp này hiếm, vì một bé khó chơi hai máy cùng lúc.
- Tiến độ thuộc bài (`streak`, `missed` của từng phép) và kỷ lục dùng kiểu **ghi sau thắng**. Mất một lần cập nhật ở đây không hại gì.
- Tên, hình đại diện, tên và loài thú cũng dùng ghi sau thắng.
- Giao diện vẫn đọc dữ liệu **đồng bộ** từ một bản sao trong bộ nhớ. Bản sao này được cập nhật ngay khi bé thao tác và cập nhật lại khi Firestore báo có thay đổi từ máy khác. Màn đang mở tự vẽ lại khi dữ liệu từ máy khác tới, ví dụ ví hoặc thú thay đổi.

**Nâng cấp từ bản đầu**: dữ liệu `be-hoc:v1` được đọc và chuyển sang dạng mới (thêm ví, giỏ, thú rỗng). Không mất tiến độ hay kỷ lục.

### 5.7 Tờ tiền (đề xuất, bố đã đồng ý)

- SVG vẽ cách điệu: hình chữ nhật bo góc, **màu gần với tờ thật** (1.000 vàng nâu, 2.000 nâu xám, 5.000 xanh tím, 10.000 vàng cam), số mệnh giá to, chữ "đồng", hoa văn đơn giản.
- Không có chân dung, quốc huy hay số sê-ri. Không dùng ảnh chụp tờ tiền thật.

### 5.8 Giọng đọc (mình quyết)

- Thêm khoảng 40–60 câu, thu bằng `npm run voice` như cũ. Ví dụ:
  - giá món ("Cá giá bảy nghìn…"),
  - thiếu tiền ("Còn thiếu hai nghìn nữa bé ơi"), thối tiền ("Cô thối lại bé ba nghìn"),
  - đói, no, ngủ, nở, lên giai đoạn, chào lại,
  - các câu có tên thú.
- Câu có tên thú được tạo cho đủ 8 tên gợi ý.

### 5.9 Kiểm thử (mình quyết)

- **Hàm thuần, test kỹ**:
  - đổi tiền ra ít tờ nhất,
  - trả tiền (thiếu, đủ, thừa và thối),
  - tính giai đoạn từ điểm lớn,
  - đếm bữa theo ngày và lúc qua 0 giờ,
  - tiền thưởng của một lượt (chỉ câu đúng ngay lần đầu, không tính câu hỏi lại),
  - chuyển dữ liệu từ `be-hoc:v1`.
- **Màn hình (jsdom)**: chọn trứng, chọn tên, nở sau lượt đầu, cho ăn bằng kéo, no sau 3 bữa, tiệm (bấm hoặc kéo tờ, thiếu, thừa, khoá món đắt), kết quả lượt có tiền.
- **Đồng bộ**: phần Firestore nằm sau một giao diện nhỏ (`Remote`). Test dùng bản giả trong bộ nhớ để kiểm: phép `increment` từ hai "máy" cộng đúng; khi máy khác đổi dữ liệu thì màn hình tự vẽ lại; tạo gia đình và vào gia đình có gộp dữ liệu.
- **Kiểm tay** trên dự án Firebase thật sau khi bố tạo: 2 trình duyệt cùng mã, một bên tắt mạng chơi xong rồi bật lại, tiền ở hai bên phải khớp.

## 6. Để người làm tự quyết

- Hình vẽ chi tiết của từng loài và từng giai đoạn (giữ phong cách bản phác bố đã chọn), màu trứng, hiệu ứng nở và ăn mừng.
- Bố cục chi tiết, cỡ chữ, vị trí, miễn đúng tinh thần bản phác và chơi được ở 1024×768 lẫn iPad mà không cuộn trang.
- Cách chia module (ví dụ `src/pet/`, `src/money/`, `src/sync/`), và cách nạp Firebase (có thể nạp trễ để màn đầu không bị chậm).
- Câu chữ của các câu nói mới, miễn ngắn và vui.
- Số điểm, giá và mốc giai đoạn chính xác, miễn nằm trong file cấu hình và giữ đúng nhịp "lớn hết trong khoảng 8–10 ngày chơi đều".

## 7. Deploy

Như bản đầu: push lên `main` thì GitHub Actions tự build và deploy Pages.

**Bố tự làm mọi bước trên Firebase console** theo `docs/firebase-setup.md` (người làm không cần và không xin quyền vào dự án):
1. Tạo dự án.
2. Thêm web app và lấy cấu hình.
3. Bật Anonymous sign-in.
4. Tạo Firestore.
5. Dán nội dung `firestore.rules` vào mục Rules.
6. Thêm `ptung90.github.io` vào Authorized domains.

Bố gửi cấu hình (apiKey…) cho người làm. Người làm đưa cấu hình vào code, rồi mới bật đồng bộ trên bản online.
