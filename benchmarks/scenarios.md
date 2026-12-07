# Phase 01 Benchmark Test Prompts

Dùng 4 kịch bản dưới đây để test thật trên Agent Harness và ghi số token vào `log-run.mjs`:

## Scenario A — Rich Prompt (1-turn MVR)

> **Turn 1:** `/specify Thiết kế cinematic homepage cho "Aether Chrono", thương hiệu đồng hồ cơ xa xỉ Thụy Sĩ. Khách hàng mục tiêu là nhà sưu tầm đồng hồ cao cấp (B2C). Mục tiêu chính là đặt lịch Private Viewing tại boutique (CTA: "Book Private Viewing"). Phong cách Dark chiaroscuro macro cinematography. Hiện chưa có model 3D nên Phase 02 dùng placeholder có nhãn. Yêu cầu chạy mượt trên desktop/mobile và hỗ trợ reduced-motion.`
> **Turn 2:** `Đồng ý với toàn bộ đề xuất và tiêu chí nghiệm thu, approve baseline.`

## Scenario B — Multi-round Interview (3 turns)

> **Turn 1:** `/specify Làm homepage cho sản phẩm máy pha cà phê thông minh của tôi.`
> **Turn 2:** _(Trả lời các câu hỏi của Agent theo lựa chọn A/B hoặc mô tả ngắn)._
> **Turn 3:** `OK approve baseline này.`

## Scenario C — Cold `/status` & `/resume`

> **Turn 1 (session mới):** `/status`
> **Turn 2 (session mới):** `/resume`

## Scenario D — Post-approval `/revise` (`MATERIAL_CHANGE`)

> **Turn 1 (trên baseline đã `PASSED`):** `/revise Đổi hướng visual từ Dark chiaroscuro sang Bright Swiss editorial minimalism, các phần khác giữ nguyên.`
> **Turn 2:** `Xác nhận approve revision mới.`

## Phase 02

[Xem prompt từng lượt, baseline và tiêu chí chấm P2-A đến P2-D](scenarios-phase02.md).
