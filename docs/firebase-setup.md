# Cài đồng bộ cho Bé Học (Firebase)

Làm một lần trên máy tính, mất khoảng 10 phút. Cần một tài khoản Google. Dự án Firebase là của nhà mình; người làm app không cần và không xin quyền vào dự án.

Gói miễn phí (Spark) là đủ, không cần thẻ thanh toán.

## 1. Tạo dự án

1. Mở <https://console.firebase.google.com> và đăng nhập Google.
2. Bấm **Create a project** (hoặc **Add project**).
3. Đặt tên, ví dụ `be-hoc-nha-minh`, rồi bấm **Continue**.
4. Google Analytics: tắt đi, vì không cần. Bấm **Create project** và đợi xong.

## 2. Thêm web app và lấy cấu hình

1. Ở trang tổng quan của dự án (**Project Overview**), bấm biểu tượng **Web** `</>`. Nếu không thấy, vào ⚙️ **Project settings** › tab **General** › mục **Your apps** › **Add app** › **Web**.
2. Đặt tên app, ví dụ `be-hoc`. **Không** chọn Firebase Hosting. Bấm **Register app**.
3. Màn hình hiện ra một đoạn code có `const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", ... }`. Chép **cả đoạn** `firebaseConfig` này lại, lát nữa gửi đi.
   Lỡ đóng mất thì vào lại ⚙️ **Project settings** › **General** › **Your apps** › chọn app › **SDK setup and configuration** › **Config**.

## 3. Bật đăng nhập ẩn danh (Anonymous)

1. Menu bên trái: **Build** › **Authentication** › bấm **Get started**.
2. Tab **Sign-in method** › chọn **Anonymous** › bật **Enable** › **Save**.

App không hỏi tên hay mật khẩu. Đăng nhập ẩn danh chỉ để luật bảo mật biết đây là app thật.

## 4. Tạo Firestore

1. Menu bên trái: **Build** › **Firestore Database** › **Create database**.
2. Chọn vị trí gần Việt Nam, ví dụ `asia-southeast1 (Singapore)`. Bấm **Next**.
3. Chọn **Start in production mode** › **Create**.

## 5. Dán luật bảo mật

1. Trong **Firestore Database**, mở tab **Rules**.
2. Xoá hết nội dung cũ, dán toàn bộ nội dung file [`firestore.rules`](../firestore.rules) trong repo này vào.
3. Bấm **Publish**.

Luật này cho phép đọc và ghi trong một gia đình nếu biết mã. Không ai liệt kê được danh sách các gia đình.

## 6. Cho phép trang web của app

1. **Build** › **Authentication** › tab **Settings** › **Authorized domains**.
2. Bấm **Add domain**, nhập `ptung90.github.io`, rồi **Add**.
   (`localhost` thường đã có sẵn, để thử trên máy.)

## Xong

Hãy **gửi đoạn cấu hình `firebaseConfig` cho Claude**. Claude sẽ dán nó vào `src/sync/firebase-config.ts` rồi đưa bản mới lên mạng.

Sau đó, trên máy đầu tiên: ở màn "Ai học hôm nay?", **nhấn giữ nút ⚙️ 2 giây** › **Tạo gia đình**. Ở máy khác: quét mã QR hiện ra, hoặc nhấn giữ ⚙️ › nhập mã › **Vào gia đình**.

Dữ liệu gửi lên chỉ gồm tên gọi, hình đại diện và tiến độ chơi của bé (tiền, thú, bữa ăn). Không có email hay thông tin nào khác.
