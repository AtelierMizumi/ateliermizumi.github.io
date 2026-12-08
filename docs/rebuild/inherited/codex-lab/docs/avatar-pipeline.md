# Avatar và camera

## Brief cho nhân vật gốc

Thiết kế một người nghe radio có silhouette dễ nhận ở ba kích thước. Home đọc được tóc, mắt và hướng nhìn từ nửa màn hình. Projects nghiêng 3/4 để hướng vào phần preview. Ở cỡ 72 px cạnh player, đầu, thân ngồi, đầu gối và một phần ghế vẫn cần tách rõ. Archive dùng bust giữ nguyên khi lọc. About dùng chân dung ngang mắt.

Đặt capsule gốc ở mép ghế, gần tay ngoài và tách silhouette khỏi thân. Bề mặt nhựa mờ, một điểm báo trạng thái và nút bấm dễ nhận trong bóng tối. Headband có đường viền cyan mảnh. Giữ rõ tóc, mắt và viền hàm. Màu trên quần áo và ánh phản xạ trên vai dùng cùng hai palette. Dùng pose ngồi thư giãn cho pause và đổi trục vai, đầu, cẳng tay cho play. Khóa cao độ ghế và vị trí capsule giữa hai pose.

## Thay avatar

1. Xuất VRM humanoid với head, hips, spine, upper/lower arms, upper/lower legs. Kiểm tra hướng đứng và khớp normalized. Giữ mesh/tóc/áo riêng nếu muốn đổi màu. Mắt, lông mày và da nên có material hoặc mask riêng.
2. Đăng ký model trong `character-scene.js` và một profile trong `shots.js`. Đối chiếu `forwardSign`, camera offset tính theo đơn vị hips → head, scale, khoảng cách hai tai và điểm gắn phụ kiện. Thêm các tên material thật vào profile. Vùng chưa map giữ sắc tố gốc. Nếu skin và cloth dùng chung atlas, bổ sung mask UV riêng trước khi cho vùng cloth nhận water.
3. Kiểm tra pose trên năm shot ở crop hẹp và rộng. Chỉnh tay để tránh mặt, đặt bàn chân trong khung, đặt ghế phía sau đầu gối và bảo đảm capsule vẫn nhìn thấy. Headset là prop gắn vào raw head bone. Spring bones của tóc và áo vẫn xử lý trong runtime VRM. Avatar mới có thể cần offset cục bộ cho ghế, prop hoặc khớp riêng.
4. Render ảnh ở cả hai palette với `scripts/capture-avatars.mjs` và encode bằng `scripts/encode-posters.py`. Cập nhật danh sách avatar ở hai script và selector trong `scripts/render-pages.py`. Các key ảnh là `avatarId-paletteId-shot`. Dùng `article` cho dáng nghỉ, `listening` cho dáng nghe và hậu tố `-portrait` cho crop mobile thứ hai.
5. Build và chạy test manifest, switch avatar trên Home, Projects → bài rồi Back. Kiểm tra link sâu ra đúng pose nghỉ, localStorage xử lý ID thiếu bằng avatar và palette mặc định. Giữ bằng chứng tác giả và quyền trước khi thêm model/ảnh vào artifact phát hành.

Rig study ở `/` có color picker tùy ý. Companion dùng hai palette định danh đã có đủ ảnh. VRMA dùng lại mapping humanoid và có thể thay tham số pose bằng clip retarget. Headset, capsule, tóc, áo và morph riêng vẫn cần mapping/phụ kiện theo profile. VMD cần chuyển motion và giải IK trước bước retarget. Sản xuất avatar gốc, thêm thư viện clip và import VMD nằm sau lát cắt này.

Nguồn [VRM Animation](https://vrm.dev/en/vrma/) và [pixiv three-vrm](https://github.com/pixiv/three-vrm).
