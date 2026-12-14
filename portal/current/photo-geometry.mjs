export function normalizeCorners(points,width,height){
  if(!Array.isArray(points)||points.length!==4||!Number.isFinite(width)||!Number.isFinite(height)||width<20||height<20)throw Error('Seleziona quattro angoli validi.');
  const p=points.map(v=>{if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||v[0]<0||v[0]>width-1||v[1]<0||v[1]>height-1)throw Error('Angolo fuori immagine.');return [...v]});
  const center=p.reduce((a,v)=>[a[0]+v[0]/4,a[1]+v[1]/4],[0,0]);
  p.sort((a,b)=>Math.atan2(a[1]-center[1],a[0]-center[0])-Math.atan2(b[1]-center[1],b[0]-center[0]));
  let area=0;
  for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4],c=p[(i+2)%4];const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1],l=Math.hypot(ux,uy),m=Math.hypot(vx,vy);if(l<8||m<8||(ux*vy-uy*vx)<=0.01*l*m)throw Error('Angoli troppo vicini, allineati o non convessi.');area+=a[0]*b[1]-a[1]*b[0]}
  if(area/2<400)throw Error('Area troppo piccola.');
  let first=0;for(let i=1;i<4;i++)if(p[i][0]+p[i][1]<p[first][0]+p[first][1]||(p[i][0]+p[i][1]===p[first][0]+p[first][1]&&p[i][1]<p[first][1]))first=i;
  return [...p.slice(first),...p.slice(0,first)];
}

export function sampleRGB(src,width,height,u,v,dest,index){
  u=Math.max(0,Math.min(width-1,u));v=Math.max(0,Math.min(height-1,v));
  const x=Math.floor(u),y=Math.floor(v),x1=Math.min(x+1,width-1),y1=Math.min(y+1,height-1),fx=u-x,fy=v-y;
  const a=(y*width+x)*4,b=(y*width+x1)*4,c=(y1*width+x)*4,d=(y1*width+x1)*4;
  for(let k=0;k<3;k++)dest[index+k]=Math.round((src[a+k]*(1-fx)+src[b+k]*fx)*(1-fy)+(src[c+k]*(1-fx)+src[d+k]*fx)*fy);
  dest[index+3]=255;
}

export function detectDocumentCorners(data,W,H){
  if(!Number.isSafeInteger(W)||!Number.isSafeInteger(H)||W<20||H<20||W*H>200000||data.length!==W*H*4)return null;
  const n=W*H,g=new Uint8Array(n),hist=new Uint32Array(256),border=new Uint32Array(256);let bn=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,k=i*4;const v=Math.round(.299*data[k]+.587*data[k+1]+.114*data[k+2]);g[i]=v;hist[v]++;if(x===0||x===W-1||y===0||y===H-1){border[v]++;bn++}}
  const percentile=(h,total,p)=>{let sum=0;for(let i=0;i<256;i++){sum+=h[i];if(sum>=total*p)return i}return 255};
  const bg=percentile(border,bn,.5),queue=new Int32Array(n),seen=new Uint8Array(n),candidates=[];
  for(const sign of [1,-1]){
    const peak=percentile(hist,n,sign===1?.90:.10),contrast=sign*(peak-bg);
    if(contrast<18)continue;
    const threshold=Math.max(12,contrast*.5);seen.fill(0);
    for(let start=0;start<n;start++){
      if(seen[start]||sign*(g[start]-bg)<threshold)continue;
      let end=1,head=0,touch=false;queue[0]=start;seen[start]=1;
      const best=[Infinity,-Infinity,-Infinity,Infinity],corners=[null,null,null,null];
      const visit=i=>{if(!seen[i]&&sign*(g[i]-bg)>=threshold){seen[i]=1;queue[end++]=i}};
      while(head<end){const i=queue[head++],x=i%W,y=(i-x)/W,a=x+y,b=x-y;
        if(x===0||x===W-1||y===0||y===H-1)touch=true;
        if(a<best[0]){best[0]=a;corners[0]=[x,y]}
        if(b>best[1]){best[1]=b;corners[1]=[x,y]}
        if(a>best[2]){best[2]=a;corners[2]=[x,y]}
        if(b<best[3]){best[3]=b;corners[3]=[x,y]}
        if(x>0)visit(i-1);if(x<W-1)visit(i+1);if(y>0)visit(i-W);if(y<H-1)visit(i+W);
      }
      if(touch||end<n*.12||end>n*.92)continue;
      const area=Math.abs(corners.reduce((sum,p,i)=>{const q=corners[(i+1)%4];return sum+p[0]*q[1]-p[1]*q[0]},0))/2;
      if(area<n*.18||end/area<.60||end/area>1.18||new Set(corners.map(p=>p.join(','))).size!==4)continue;
      candidates.push({corners,score:area});
    }
  }
  candidates.sort((a,b)=>b.score-a.score);
  if(!candidates.length||candidates[1]?.score>candidates[0].score*.65)return null;
  return candidates[0].corners;
}
