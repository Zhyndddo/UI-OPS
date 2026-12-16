import { parseTicketArgs } from "../../lib/tgTicket";
for (const t of [
  "claim Nắng Ấm Xa Dần https://tiktok.com/@a/video/1 https://youtu.be/x - bị re-up",
  "manual claim Chào con https://drive.google.com/sheet",
  "conflict Hai Chữ Yên Bình https://www.tiktok.com/@x/video/9 https://open.spotify.com/track/abc - nhạc nền bị dùng",
  "báo xung đột Abc https://youtu.be/1",
  "claim Tên bài",
  "random"]) console.log(JSON.stringify(parseTicketArgs(t)));
