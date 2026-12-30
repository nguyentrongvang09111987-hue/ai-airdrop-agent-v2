# AI Airdrop Agent V2 — dành cho iPhone

Bot Telegram riêng của bạn, theo dõi checklist airdrop và các mốc thời gian.
**Không tự làm nhiệm vụ trên website, không kết nối ví, không ký, không gửi tiền, không claim.**
Chưa có API làm nhiệm vụ tự động được xác minh cho các dự án đã lưu; tránh vi phạm điều kiện, spam hoặc multi-account.

## Cài trên iPhone

1. Lưu ZIP vào Files, chạm giải nén. Tạo repository GitHub riêng tư mới tên `ai-airdrop-agent-v2`. Upload các file bên trong thư mục. Phải đặt `package.json` và `server.mjs` ngay tại gốc repo. Không upload file chứa mật khẩu.
2. Trong Telegram mở @BotFather, gửi /newbot. Tạo **bot mới** (không dùng token của Liquidity Agent). Lưu token riêng, không gửi cho bất kỳ ai. Mở chat bot mới và gửi /start.
3. Dùng ID Telegram số của bạn đã dùng cho Liquidity Agent (không phải username hoặc ID bot).
4. Tạo database PostgreSQL riêng trên Neon (hoặc chọn database PostgreSQL bạn kiểm soát). Lấy connection string có sslmode=require. Bot tạo 2 bảng tiền tố airdrop_v2_; không sửa bảng Liquidity Agent. Ưu tiên database riêng. Không đưa DATABASE_URL lên GitHub.
5. Render → New → Web Service → chọn repo mới → Node → chọn Free nếu còn hạn mức. Build Command: `npm ci` (nếu có package-lock.json) hoặc `npm install`. Start Command: `npm start`. Root Directory để trống nếu các file ở gốc. 
6. Environment Variables (giữ bí mật):
   - TELEGRAM_BOT_TOKEN: token mới từ BotFather.
   - TELEGRAM_OWNER_ID: ID số của chính bạn.
   - DATABASE_URL: chuỗi kết nối PostgreSQL.
   Render tự đặt RENDER_EXTERNAL_URL & PORT; không nhập thêm. Với host khác, đặt PUBLIC_URL=https://... (chỉ origin HTTPS).
7. Deploy. Đợi Logs có “Telegram webhook ready.”. Mở link Render + /health: khi sẵn sàng, phản hồi có ok:true. Nếu dùng health check path trên Render, có thể đặt /health.
8. Telegram bot mới: gửi /start, /campaigns, /tasks orb. Sau khi tự hoàn thành việc số 1, gửi /done orb 1. Gửi /status để kiểm tra. Reload/redeploy không làm mất tiến độ nếu giữ DB.

## Lệnh
- /start, /help: hướng dẫn.
- /campaigns: danh sách theo dõi.
- /tasks orb: nguồn chính thức và checklist Orbinum. Đây là danh sách gợi ý, không phải nhiệm vụ chính xác được API dự án xác minh.
- /done orb 1, /undo orb 1: đánh dấu/bỏ dấu một mục tự xác nhận. Không tạo credits trên dự án.
- /status: tiến độ.
- /deadline: mốc của nguồn đã lưu, giờ Việt Nam.
- /check: kiểm tra HTTP của nguồn chính thức đã biết (HEAD, GET nếu không hỗ trợ HEAD; không theo redirect). Không xác minh nội dung, phần thưởng hoặc điều kiện hiện tại.
- /track Tên dự án | https://website-chinh-thuc: tạo checklist dự án mới từ báo cáo AI Airdrop Agent V1 hoặc các nguồn bạn tự kiểm chứng. ID p1, p2... Bot **không truy cập tự động** link người dùng thêm.
- /remove p1: xóa dự án tự thêm và tiến độ tương ứng.

## Dữ liệu khởi đầu
Orbinum được đưa vào danh sách theo tài liệu dự án đọc ngày 30/12/2026:
- https://docs.orbinum.network/community/seasons/1
- https://docs.orbinum.network/community/orb-credits
- https://docs.orbinum.network/getting-started/quick-start
Mốc Genesis 31/12/2026 23:59 UTC (01/01/2027 06:59 VN) là mốc xác minh của giai đoạn Genesis, không phải kết thúc cả Season 1. Tài liệu ghi 150 credits cả mùa và xác minh đủ tài khoản. Không bảo đảm token sẽ có giá trị, người dùng sẽ đủ điều kiện, hoặc Phantom sẽ hoạt động trên thiết bị cụ thể. Tự đọc lại quy định trước khi làm. Không gửi tài sản thật; testnet token không có giá trị.

## Giới hạn
- Render Free ngủ sau 15 phút không có lưu lượng đi vào. Webhook Telegram có thể đánh thức dịch vụ, nhưng cần khoảng một phút hoặc lâu hơn, có thể phải gửi lại lệnh hoặc mở /health. Không bảo đảm 24/7, thực hiện theo giới hạn Render. Nếu DB ngừng, bot không xử lý được.
- Bản V2 không tự săn các chương trình mới từ web. ChatGPT AI Airdrop Agent V1 vẫn có thể gửi báo cáo hàng ngày; thêm dự án vào Telegram qua /track. Không có lịch quét ngầm trên Render.
- Mọi tác vụ trên website, liên kết ví, xác nhận, KYC, CAPTCHA và claim do bạn tự kiểm tra và làm. Không nhập seed phrase, private key hoặc mật khẩu vào bot. Nếu cần, dùng ví riêng rỗng và từ chối giao dịch không hiểu.
- Tiến độ chỉ là checklist tự xác nhận, không phải credits/thưởng thực.
- Mô hình thiết kế một chủ bot, chỉ nhận chat riêng từ ID chủ sở hữu. Xác thực webhook bằng secret dẫn xuất từ bot token, không xuất hiện ở endpoint health. Dedupe update lưu DB 7 ngày. Trong lỗi mạng hiếm gặp sau khi Telegram đã nhận tin nhưng DB chưa commit, có thể trả lời lặp; các dấu checklist là thao tác idempotent. 
- Test tự động với mock Telegram/DB; deploy thật và kết nối Neon/BotFather cần bạn thử.
- Không sửa bot Liquidity, dùng token mới và repo mới.
