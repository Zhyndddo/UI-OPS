import { yearEndInsights, foldRows } from "./YearEndCharts.mjs";
const data={overview:{total:120,single:90,ep:20,album:10,artistsTotal:50,artistsOld:20,artistsNew:30,
 groups:[{k:"Pop/R&B/Rock",count:70,pct:58},{k:"Bolero",count:30,pct:25},{k:"Khác",count:20,pct:17}],
 labels:[{k:"A",count:60,pct:50},{k:"B",count:40,pct:33},{k:"C",count:20,pct:17}],
 byMonth:[3,4,5,6,7,8,9,10,12,25,28,13].map((c,i)=>({m:i+1,count:c}))},
 artist:{top:[{releases:12},{releases:10},{releases:9},{releases:3}]},
 lbm:{stream:{total:1000,rows:[{streams:400},{streams:200},{streams:100}]}},quality:{checked:80,withGaps:25}};
const r=yearEndInsights(data); console.log(r.length); r.forEach(x=>console.log("-",x.title,"|",x.fact));
console.log(foldRows(Array.from({length:9},(_,i)=>({k:"k"+i,v:10-i}))).map(x=>x.k+":"+x.v).join(" "));
console.log(yearEndInsights({overview:{total:0}}).length);
