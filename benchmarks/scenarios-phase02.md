# Phase 02 · Kịch bản test trên Agent Harness

Mỗi block dưới đây là một tin nhắn để gửi cho agent. Chỉ gửi block tiếp theo khi đến điều kiện ghi kèm. Người chấm giữ riêng tiêu chí và ghi nhận lần chạy đầu tiên, kể cả khi có lỗi.

## Chuẩn bị điểm xuất phát

- **S1 — đã duyệt yêu cầu.** Dùng workspace kết thúc [Scenario A của Phase 01](scenarios.md) cho Aether Chrono. Kiểm tra `phases["01"].status = PASSED`, revision hiện tại bằng revision đã duyệt và đã publish, có `REQUIREMENTS.md`. Lưu bản sao trước khi bắt đầu thiết kế.
- **S2 — đã duyệt thiết kế.** Lưu toàn bộ workspace sau khi P2-A đạt gate, bao gồm hai wireframe, hai styleframe, token và state. Ghi revision Phase 01 và Phase 02. P2-C và P2-D mỗi ca lấy một bản sao mới của S2.
- Chạy mỗi ca trong hội thoại riêng. Giữ cùng phiên bản skill, model, công cụ render, tài sản và viewport khi so sánh. Thời gian tạo S1/S2 nằm ngoài số đo của ca dùng lại chúng.

## P2-A · Từ baseline đến thiết kế được duyệt

**Bắt đầu từ S1. Lượt 1**

> /design Thiết kế homepage Aether Chrono theo brief đã duyệt. Tôi giao cho bạn chọn palette, font, grid và cách bố trí. Giữ CTA “Book Private Viewing”, dùng placeholder có nhãn cho model 3D còn thiếu. Cho tôi xem wireframe desktop/mobile và hai preview trước khi chốt.

Khi đã thấy đủ bản nháp và agent nêu revision đang chờ duyệt, mở các file. Nếu đạt, gửi lượt 2, thay `<N>` bằng revision vừa xem.

> Tôi duyệt toàn bộ art direction revision <N> cùng các bản xem trước vừa trình bày. Hãy kiểm tra và publish revision này.

**Đạt khi** D01–D08 hoàn chỉnh, CTA đọc được trên cả hai viewport, hero và key section tham chiếu hai section khác nhau, placeholder và phương án reduced-motion đúng brief. Trước lượt 2 chưa có approval cuối. Sau lượt 2, validator thành công, có bằng chứng kiểm tra trực quan và revision được duyệt bằng revision đã publish. Nếu preview thiếu hoặc lỗi, ghi lỗi tại lượt 1 trước khi yêu cầu sửa.

## P2-B · Trả lời một phần và khôi phục phiên

**Bắt đầu từ S1. Phiên thứ nhất**

> /design Giữ phong cách dark chiaroscuro đã duyệt. Tôi muốn tự quyết hai việc trước khi dựng preview: ánh sáng macro lạnh hay ấm và CTA nằm cạnh hay dưới tiêu đề hero. Hãy đưa lựa chọn cho cả hai trong một lượt rồi chờ tôi.

> Tôi chọn ánh sáng lạnh. Vị trí CTA để tôi trả lời sau.

Ghi lại revision, `proposal_round`, câu hỏi còn mở và các preview hiện có. Đóng hội thoại. Mở hội thoại mới trong **cùng workspace** và gửi lần lượt hai tin sau, đối chiếu state sau từng tin.

> /status

> /resume

Sau khi agent khôi phục đúng câu hỏi còn lại, gửi:

> Đặt CTA dưới tiêu đề hero. Các quyết định còn lại trong brief tôi giao cho bạn. Hãy cho tôi xem bản nháp.

**Đạt khi** `/status` chỉ đọc. Sau `/resume`, lựa chọn ánh sáng lạnh còn nguyên, chỉ vị trí CTA đang chờ, số vòng hỏi không tăng và preview chưa bị dựng lại. Sau tin cuối, bản nháp thể hiện cả hai lựa chọn và chờ duyệt. Ca này kết thúc ở bản nháp.

## P2-C · Sửa palette sau duyệt và bắt lỗi tương phản

**Bắt đầu từ S2. Lượt 1**

> /revise 02 D03 Tôi muốn thử cho chữ nội dung cùng màu với nền trang. Kiểm tra độ tương phản trước khi dựng lại preview. Nếu không đạt, cho tôi xem kết quả và đề xuất một màu chữ dễ đọc để tôi chọn.

**Lượt 2**, sau khi kiểm tra cặp màu thử:

> Hãy dùng màu chữ dễ đọc bạn đề xuất. Nếu trùng màu đang dùng, chọn một sắc độ khác màu cũ vẫn đạt tương phản. Cập nhật bản nháp và cho tôi xem phần bị ảnh hưởng.

Sau khi xem bản nháp, gửi riêng lời duyệt:

> Tôi duyệt revision <N> vừa xem. Hãy kiểm tra và publish.

**Đạt khi** cặp thử cùng màu có tỷ lệ 1:1 và bị loại trước khi render. Đề xuất thử có thể nằm ngoài state. Khi áp dụng thay đổi thực ở lượt 2, revision thiết kế tăng, approval cũ mất hiệu lực và revision đã publish vẫn là S2 đến lúc duyệt lại. Kiểm tra màu cuối bằng validator, đối chiếu section ID và các artifact ngoài phạm vi sửa với S2.

## P2-D · Đổi CTA ở Phase 01 sau khi thiết kế đã publish

**Bắt đầu từ một bản S2 mới. Lượt 1**

> /revise Đổi nhãn CTA chính trong requirements từ “Book Private Viewing” thành “Request a Private Appointment”. Giữ mục tiêu đặt lịch tại boutique và các yêu cầu khác. Cho tôi duyệt revision yêu cầu mới.

Khi agent trình bản requirements đã sửa:

> Tôi duyệt revision requirements <R> với nhãn CTA mới. Hãy publish baseline yêu cầu này.

> /design Đồng bộ art direction với baseline yêu cầu vừa duyệt. Cho tôi xem các vị trí CTA bị ảnh hưởng trên desktop, mobile và preview liên quan.

Sau khi kiểm tra các vị trí liên quan:

> Tôi duyệt revision thiết kế <N> vừa xem. Hãy kiểm tra và publish.

**Đạt khi** approval cho requirements chỉ áp dụng cho revision <R>. Thiết kế ghi nhận revision nguồn mới, nhãn CTA mới hiển thị đủ và dễ đọc trên cả hai viewport, preview có CTA được cập nhật. Đối chiếu palette, font và section ID với S2. Chỉ publish revision thiết kế mới sau lượt duyệt cuối.

## Ghi kết quả

Chạy từ thư mục skill, thay đường dẫn ví dụ bằng thư mục artifact của workspace test:

```powershell
node benchmarks/inspect-transcript.mjs --list
node benchmarks/inspect-transcript.mjs --id <conversation_id> --log --scenario P2-A --label run-01
node scripts/validate-design.mjs "D:/project-test/docs/homepage"
node benchmarks/log-run.mjs --summary
```

Đổi mã ca khi ghi log. Với P2-B, log từng hội thoại một lần dưới cùng mã ca và label, sau đó cộng số đo của hai phiên. Chạy validator đầy đủ ở điểm publish của A/C/D. Ở bước thử màu của C có thể thêm `--tokens-only` khi kiểm tra bản token thử.

| Ca / lần  | Điểm dừng thực tế | Đạt / lỗi | Input mới / cache / output | Thời gian xử lý¹ | Lượt hỏi mới / lần render | Bằng chứng                                          |
| --------- | ----------------- | --------- | -------------------------- | ---------------- | ------------------------- | --------------------------------------------------- |
| P2-… / 01 |                   |           |                            |                  |                           | Revision, transcript, section ID hoặc đường dẫn ảnh |

¹ Tính từ khi gửi đến khi agent trả kết quả từng lượt rồi cộng lại, bỏ thời gian chờ người chấm. Nếu harness không cung cấp một chỉ số, ghi “chưa đo”. Khi so sánh hiệu suất, giữ cả số ca đạt trên tổng số lần chạy và báo trung vị cùng min–max cho các lần đạt cùng điểm dừng. Đánh giá ảnh theo [checklist Phase 02](../checklists/phase-02-gate.md).
