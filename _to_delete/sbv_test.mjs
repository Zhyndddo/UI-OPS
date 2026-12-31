import { parseLyrics, toSbv } from "../lib/lyricTimer.js";
const L = parseLyrics("[00:01.00]<00:01.00>Xin <00:01.50>chào\n[00:05.00]<00:05.00>Hai <00:06.00>bạn <00:62.00>ơi\nchưa có giờ\n[01:10.00]<01:10.00>Dòng cuối");
console.log(toSbv(L));
