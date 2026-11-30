const half=(y)=>((y-14)/94)*38*0.84;let t=0;
for(let y0=34;y0<=96;y0+=9){const h=half(y0+2)*0.96,n=Math.max(3,Math.round((h*2)/5.4));t+=n;console.log(y0,n)}console.log("total",t)
