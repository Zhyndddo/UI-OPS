const half=(y)=>((y-14)/94)*38*0.84;let t=0;
for(let y0=33;y0<=93;y0+=12){const h=half(y0+4)*0.98,n=Math.max(3,Math.round((h*2)/5));t+=n;console.log(y0,n)}console.log("total",t)
