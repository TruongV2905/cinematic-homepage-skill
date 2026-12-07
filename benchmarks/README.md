# Benchmark cinematic homepage

| Phase | Kịch bản test trên Agent Harness |
| --- | --- |
| 01 · Specify | [Bốn ca A–D cho requirements](scenarios.md) |
| 02 · Art Direction | [Bốn ca P2-A–P2-D với prompt từng lượt, điểm xuất phát và tiêu chí đạt](scenarios-phase02.md) |

Để test Phase 02, bắt đầu với P2-A trên một bản sao baseline Phase 01 đã duyệt. Giữ workspace sau khi P2-A đạt để chạy hai ca sửa đổi.

Bộ benchmark dùng để đo lường và theo dõi lượng token tiêu thụ của **Phase 01** (tách biệt hoàn toàn khỏi luồng runtime của skill nên tốn **0 token** khi Agent chạy thật).

## 1. Chạy Benchmark mô phỏng 4 kịch bản chuẩn (Deterministic Footprint)

```powershell
node benchmarks/run-phase01-benchmark.mjs
```

Script sẽ chạy thật `update-requirements.mjs` và `validate-requirements.mjs` qua 4 kịch bản (`A: Rich 1-turn MVR`, `B: 3-round Interview`, `C: Cold /status & /resume`, `D: Post-approval /revise`), kiểm tra toàn bộ Gate A/B, rồi thống kê:

- Dung lượng & ước lượng token các file skill mà Agent phải nạp theo luật Selective Loading.
- Kích thước `interview-state.json`, `workflow-state.json`, `change-history.jsonl`, `REQUIREMENTS.md`.
- Lượng Output Token tiết kiệm được nhờ `--render-doc`.
- Xuất báo cáo chi tiết ra `benchmarks/latest-report.json`.

## 2. Lấy số Token thật từ Antigravity & ghi log so sánh

Antigravity tự lưu chính xác `input_tokens`, `cache_read_tokens`, `output_tokens` và `tool_calls` của từng bước trong file `transcript.jsonl` cục bộ. Bạn không cần đếm tay — chỉ cần chạy:

```powershell
# Liệt kê các cuộc hội thoại gần nhất kèm tổng token
node d:\cinematic-homepage-skill\benchmarks\inspect-transcript.mjs --list

# Xem chi tiết từng bước của cuộc hội thoại vừa chạy Scenario A (thay <id> từ bảng trên)
node d:\cinematic-homepage-skill\benchmarks\inspect-transcript.mjs --id <conversation_id>

# Hoặc lấy thẳng số đo và lưu tự động vào benchmarks/runs.jsonl
node d:\cinematic-homepage-skill\benchmarks\inspect-transcript.mjs --id <conversation_id> --log --scenario A --label vite-run1
```

Xem bảng tổng hợp và so sánh giữa các lần chạy:

```powershell
node d:\cinematic-homepage-skill\benchmarks\log-run.mjs --summary
```
