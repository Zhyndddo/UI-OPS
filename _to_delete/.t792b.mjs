import { parseTextBlocks } from "./.t792b-o.mjs";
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
trở về nơi tôi sinh ra, trở về làng buôn thân thương

Mời anh đến ban mê: cùng tôi nhâm nhi
10. Ngày giờ phát hành: ngày 26/12 - 19h30
11. File audio (24bit, 48000Hz, WAV): https://drive.google.com/drive/folders/1UCe2i9JREaP42PqgQeyBZzY3gYxwRWVi
12. File hình (3000x3000px): https://drive.google.com/drive/folders/18fVZMni_8QrGT16P0eqWUMXxaVbEIAo_
13. File hình thiết kế (psd/tiff):                                                                                
14. File MV (dùng làm clip truyền thông): ngày 15/12 mới có mv`;
const r = parseTextBlocks(txt);
console.log(JSON.stringify(r.tracks.map(t=>({t:t.ten_bai,g:t.genre,a:t.artist,c:t.composer,m:t.mixer,d:t.release_date,h:t.release_time,au:t.link_audio,ar:t.link_artwork,ly:t.lyrics,n:t.note})),null,1), r.warnings, r.unknown);
const two = txt + "\n\n" + txt.replace("Ban Mê Mời Gọi","Bài Hai");
console.log(parseTextBlocks(two).tracks.map(t=>t.ten_bai));
console.log(parseTextBlocks("Đường Buồn Em Nhé\nMain artist: A\nComposer: B\nProducer, Mixer: C\nPhát hành: 19:19 ngày 23.01.27").tracks.map(t=>[t.ten_bai,t.artist,t.producer,t.mixer,t.release_date,t.release_time]));
