// Dán vào console ở /game/ để máy tự chơi thử một ca: await taiXe(giây)
window.taiXe=async(giay=200,nhin)=>{const nk=[],W=t=>new Promise(r=>setTimeout(r,t)),t0=performance.now();let cu='',ket=0,lui=0,vt=0,nho=null;
  while(performance.now()-t0<giay*1000){await W(50);const s=window.trangThai;if(!document.querySelector('#dung').hidden)document.querySelector('#dung .chinh').click();
    const k=s.pha+'/'+s.chuyen+'/'+s.ten;if(k!==cu){cu=k;nk.push([Math.round((performance.now()-t0)/1000),k,Math.round(s.gio),s.va,s.tien])}if(s.pha===3)break;nho=s;
    const l=s.lo;if(!l||l.length<2)continue;let m=1e9,i0=0,px,py;for(let i=0;i+1<l.length;i++){const[a,b]=l[i],vx=l[i+1][0]-a,vy=l[i+1][1]-b,t=Math.max(0,Math.min(1,((s.x-a)*vx+(s.y-b)*vy)/(vx*vx+vy*vy||1))),x=a+vx*t,y=b+vy*t,q=Math.hypot(x-s.x,y-s.y);if(q<m){m=q;i0=i;px=x;py=y}}
    const di=d=>{let x=px,y=py,i=i0+1;while(i<l.length){const q=Math.hypot(l[i][0]-x,l[i][1]-y);if(q>=d)return[x+(l[i][0]-x)*d/q,y+(l[i][1]-y)*d/q];d-=q;[x,y]=l[i++]}return l[l.length-1]};
    const v=s.v/3.6,goc=p=>{const a=Math.atan2(p[1]-s.y,p[0]-s.x)-s.h;return Math.atan2(Math.sin(a),Math.cos(a))},a=goc(di(5+v*.55)),xa=goc(di(10+v*1.6)),toi=Math.hypot(s.mx-s.x,s.my-s.y);
    let vm=Math.min(12.5,3.6+9/(.3+Math.abs(xa)*2.6));if(toi<28)vm=Math.min(vm,Math.max(0,(toi-3.5)*.55));let ga=v<vm-.6?1:v>vm+.9?-1:0,lai=a>.07?-1:a<-.07?1:0;if(toi<6)ga=v>.5?-1:0;
    if(v<.5&&toi>7)ket+=.05;else ket=0;if(ket>1.3){lui=1.1;ket=0}if(lui>0){lui-=.05;ga=-1;lai=-lai}xeOm.SendMessage('Game','Lenh',`nut:${ga},${lai},0`)}
  xeOm.SendMessage('Game','Lenh','nut:0,0,0');return{nk,cuoi:{...window.trangThai,lo:0}}};
