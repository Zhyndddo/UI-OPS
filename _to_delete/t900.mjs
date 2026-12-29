import { releaseStatus as f } from "./releaseStatusChips.mjs";
const L=(r,p)=>{const s=f(r,p);return s.general.label+" ["+s.tags.map(t=>t.name+":"+t.tone).join(", ")+"]"};
console.log(L({},"Not requested"));
console.log(L({gate_goi_ho_tro_truyen_thong:"update"},undefined));
console.log(L({requested:true},undefined), "|", L({requested:true,link_share:"x"},undefined));
console.log(L({gate_goi_ho_tro_truyen_thong:"true"},undefined), "|", L({package_ticket_sent:true,promotion_package_url:"PENDING"},undefined), "|", L({package_ticket_sent:true,promotion_package_url:"https://a"},undefined));
console.log(L({gate_pitching:"true"},"Not requested"), "|", L({},"In Progress"), "|", L({},"Done"), "|", L({gate_pitching:"true"},"Cancelled"));
console.log(L({requested:true,link_share:"x",package_ticket_sent:true,promotion_package_url:"u",link_media_report:"r"},"Done"));
console.log(L({requested:true,media_report_status:"sent"},undefined), "|", L({status:"Hoàn thành"},undefined));
