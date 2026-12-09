import { buildBookingText } from "./.t794-o.mjs";
const ctx = { release:{id:"abc",title:"Ban Mê Mời Gọi",main_artist:"Minh Chi, Y Chel Nie",label:"Ban Mê Studio",release_date:"2026-12-26",release_time:"19:30:00",drive_link:"https://drive.google.com/drive/folders/1UC"}, packageName:"Gói 2", lines:[{id:"1",label:"TikTok kênh tổng hợp × 2 video"},{id:"2",label:"Post Social × 1"}], lyrics:"https://docs.google.com/x" };
console.log(buildBookingText(ctx,{lineIds:["1"],extra:"Ads FB",linkSound:"https://tiktok.com/music/x",audioCut:"0:45-1:15"}).html);
