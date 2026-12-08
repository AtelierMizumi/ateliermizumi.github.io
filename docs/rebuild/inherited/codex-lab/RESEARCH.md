# Midnight Atelier — rig và camera

Chạy `npm run dev` và mở URL Vite in ra. Đây là lab local. Bộ video, frame và sample avatar chỉ dùng để nghiên cứu trong lab.

## Bằng chứng hình ảnh

Video menu https://youtu.be/4d6x1CIgLSc được lấy mẫu 1 fps (167 ảnh, frames/). menu-sheet.jpg ghép mỗi 10 giây một ảnh. Ở khoảng 0:20, nhân vật nằm chéo sang phải, chừa cột danh sách trái. Khoảng 0:40, đầu lớn và thấp hơn, danh sách ở góc trái dưới. Khoảng 1:30 và 1:40, Social Link giữ trục bố cục khi đổi nhân vật/thẻ. Vì vậy thay category có thể đổi shot mạnh còn duyệt item trong category nên ổn định camera. Đây là quan sát bố cục cuối cùng. Một ảnh đã render không phân biệt được camera xoay với model xoay.

Video studio https://youtu.be/ikn2o6ThIxk?t=414 được lấy mẫu từ 6:45 đến trước 7:09 ở 1 fps (studio-frames/). Tại 6:54 có panel Solid / Flat / Rendered, cận mặt, tóc sáng với các dải tối nét, má có chuyển sắc mềm. Có thể dùng làm đối chứng cho mặt và tóc. Nó không xác nhận shader Atlus. Phụ đề tự động video studio trả HTTP 429.

## Rig và customization

Hai sample dùng hai thế hệ VRM. three-vrm giải mã humanoid, normalize pose và chỉnh hướng VRM 0 trước khi đặt camera. Preset quay spine, head và upper arms trên normalized bones. Camera dùng khoảng cách hips→head làm đơn vị, đặt tâm lệch ngang theo FOV và aspect. Tỉ lệ thân khác nhau vẫn có thể làm phụ kiện ra ngoài crop. Preset nên cho phép offset theo avatar.

Bản thử tint theo tên material của hai model. Để hỗ trợ avatar bất kỳ, lưu profile riêng ánh xạ material sang skin, hair, cloth, ink và water-mask. Khi skin và cloth chung atlas cần mask UV. Tránh đổi màu cả atlas. Dựng water pass riêng, sample theo screen UV trong vùng mask để họa tiết nối liền qua silhouette. Giữ mắt, cạnh mặt, phụ kiện neo ở pass đặc. Test lúc vệt nước sáng nhất.

VRMA là lựa chọn cho clip chuyển động humanoid. Bone tóc, áo, tai nghe và morph riêng cần profile hoặc spring bones riêng. File VMD của MMD cần bước chuyển motion và giải IK trước khi retarget. Lab hiện chỉ chạy pose trực tiếp.

## Nguồn và phạm vi model

- VRM Animation https://vrm.dev/en/vrma/
- pixiv Twist sample và loader https://github.com/pixiv/three-vrm (metadata model cho phép modification và redistribution).
- Alicia Solid, DWANGO https://github.com/vrm-c/UniVRMTest (metadata trỏ điều khoản riêng http://3d.nicovideo.jp/alicia/rule.html). Giữ sample local, kiểm tra điều khoản trước khi đưa lên site.
- Bản Godot https://github.com/Ultipuk/persona_3_reload_pause_menu

## Camera, pose và water mask trong companion

Cùng một bộ normalized bones dựng năm shot. Twist dùng trực tiếp trục authoring. Sau khi xoay scene VRM-0 về camera, Alicia vẫn cần đổi dấu X và Z ở các rotation local và thêm khoảng cách 10% cho đồ đội đầu. Camera lấy khoảng hips → head làm đơn vị, nên cùng ý đồ crop vẫn dùng được khi đổi tỉ lệ. Lệch camera của Alicia là −.015 ngang / +.08 dọc theo đơn vị này. Twist dùng +.025 / +.02. Hai pose ngồi giữ trục ghế và hai chân, đổi đầu, vai và cẳng tay khi audio thay trạng thái.

Đối chứng gồm [rig contact](docs/evidence/rig-contact.jpg), [matrix 390 px](docs/evidence/contact-390.jpg) và [matrix 1280 px](docs/evidence/contact-1280.jpg). Home và Projects render live. Archive và About dùng poster theo shot. Bài dùng poster tư thế ngồi. Ở Preview Projects, camera giữ nguyên khi chọn screenshot. Archive giữ crop khi lọc bài.

Shader phản xạ lấy UV từ `gl_FragCoord`, dùng cùng kích thước buffer cho các material được map vào cloth. Alpha và occlusion của mesh giữ silhouette. Các material mắt, da và viền giữ pass cũ. [Đối chứng tint và mask](docs/evidence/water-comparison.jpg) giữ nguyên model, pose, palette và camera. [Water sweep](docs/evidence/water-sweep.json) ghi mẫu sáng nhất trong 12 phase và vùng pixel thay đổi. Giữ mask ở dải cloth vì mắt và cạnh hàm còn nguyên tại mẫu này. Scope avatar gốc và quy trình thay model nằm trong [avatar pipeline](docs/avatar-pipeline.md).
