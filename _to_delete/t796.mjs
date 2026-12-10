import { buildTicketNotice } from "../lib/ticketNotice.js";
const rows = { tickets:{id:"t1",tab_id:"tab",data:{releaseId:"DID-1",proposedPackage:"INT MEDIA"},status:"REQUESTED",requester_name:"An",executor:null,deleted_at:null}, ticket_tabs:{key:"media_booking",label:"Media Booking",executor_team:"Marketing"}, releases:{id:"r1",did:"DID-1",title:"Ban Mê",main_artist:"Minh Chi",label:"X",release_date:"2026-12-26",release_time:"19:30"} };
const db = { from:(t)=>{ const q={ select:()=>q, eq:()=>q, maybeSingle:async()=>({data:rows[t]}), order:()=>q, limit:()=>q }; return q; } };
process.env.TELEGRAM_NOTICE_MEDIA_BOOKING="-100:5";
for (const ev of ["create","reopen"]) console.log(ev, JSON.stringify(await buildTicketNotice(db,{ticket_id:"t1",event:ev})));
