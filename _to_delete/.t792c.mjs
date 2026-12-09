import { parseInfoPaste, applyInfoPaste } from "./.t792c-o.mjs";
const txt = `PHÁT HÀNH AUDIO 
1. Tên Bài hát: Ban Mê Mời Gọi 
2. Thể loại: Nhạc Tây Nguyên
3. Nghệ Sĩ Trình Bày: Minh Chi
4. Sáng Tác: YChel Niê 
6. Mixer: Ban Mê Studio
7. Preview Time (thời gian bắt đầu đoạn nhạc tiktok 60s):
8. Ngày phát hành demo tiktok (nếu có):
9. Lyrics: 
Ban Mê mời gọi 
trở về nơi tôi sinh ra

Mời anh đến ban mê
10. Ngày giờ phát hành: ngày 26/12 - 19h30
11. File audio (24bit, 48000Hz, WAV): https://drive.google.com/drive/folders/1UCe
12. File hình (3000x3000px): https://drive.google.com/drive/folders/18fV
13. File hình thiết kế (psd/tiff):   
14. File MV (dùng làm clip truyền thông): ngày 15/12 mới có mv`;
const r = parseInfoPaste(txt, new Date("2026-12-09"));
console.log(r.items.map(i=>i.join(" = ")).join("\n"), r.warnings, r.unknown);
const o = applyInfoPaste({ genres:["",""], files:{}, promo:{}, note:"", song_title:"" }, r.patch);
console.log(JSON.stringify(o));
