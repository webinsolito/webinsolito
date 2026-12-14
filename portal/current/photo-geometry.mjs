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

/* Conservative document tonal correction. No invented detail, no spatial filtering of ink.
 * Work in place using one RGBA buffer and bounded tile histograms. */
export function correctDocumentTone(data,width,height,{shadow=false,contrast=false}={}){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>4000000||data.length!==width*height*4)throw Error('Dimensioni immagine non valide.');
 const lum=(r,g,b)=>Math.round(.299*r+.587*g+.114*b);
 const pct=(hist,n,p)=>{let sum=0;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=n*p)return i}return 255};
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const stats={shadowApplied:false,contrastApplied:false,eligibleTiles:0,tiles:0};
 if(shadow){
  const tile=Math.max(24,Math.round(Math.max(width,height)/24)),cols=Math.ceil(width/tile),rows=Math.ceil(height/tile),bg=new Float32Array(cols*rows),valid=new Uint8Array(cols*rows),hist=new Uint32Array(256),papers=new Uint32Array(256);
  let papersN=0,samplesN=0;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   hist.fill(0);let n=0,total=0;
   for(let y=j*tile;y<Math.min(height,(j+1)*tile);y+=3)for(let x=i*tile;x<Math.min(width,(i+1)*tile);x+=3){
    const k=(y*width+x)*4,r=data[k],g=data[k+1],b=data[k+2],v=lum(r,g,b);total++;
    if(v>=65&&Math.max(r,g,b)-Math.min(r,g,b)<=35){hist[v]++;papers[v]++;n++;papersN++}
   }
   samplesN+=total;const k=j*cols+i;
   if(n>=Math.max(3,total*.55)){bg[k]=pct(hist,n,.82);valid[k]=1;stats.eligibleTiles++}
  }
  stats.tiles=cols*rows;
  const target=papersN?pct(papers,papersN,.90):0;
  if(target>=155&&papersN>=samplesN*.58&&stats.eligibleTiles>=stats.tiles*.65){
   let changed=0;
   // Missing estimates are neutral rather than guessed from text-heavy tiles.
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*cols+i;if(!valid[k])bg[k]=target}
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const gx=clamp(x/tile-.5,0,cols-1),gy=clamp(y/tile-.5,0,rows-1),i=Math.floor(gx),j=Math.floor(gy),u=gx-i,v=gy-j,ii=Math.min(cols-1,i+1),jj=Math.min(rows-1,j+1);
    const paper=bg[j*cols+i]*(1-u)*(1-v)+bg[j*cols+ii]*u*(1-v)+bg[jj*cols+i]*(1-u)*v+bg[jj*cols+ii]*u*v;
    const k=(y*width+x)*4,r=data[k],g=data[k+1],b=data[k+2],l=lum(r,g,b),max=Math.max(r,g,b),chroma=max-Math.min(r,g,b);
    // Keep dark text and chromatic marks; lift paper only, never dim highlights.
    const weight=clamp((l/Math.max(65,paper)-.35)/.50,0,1)*clamp((45-chroma)/30,0,1);
    const gain=Math.min(1.65,target/Math.max(65,paper));
    const effective=Math.min(255/Math.max(1,max),1+Math.max(0,gain-1)*weight);
    if(effective>1.015){for(let c=0;c<3;c++)data[k+c]=Math.round(data[k+c]*effective);changed++}
   }
   stats.shadowApplied=changed>0;
  }
 }
 if(contrast){
  const hist=new Uint32Array(256);let n=0;
  for(let k=0;k<data.length;k+=16){hist[lum(data[k],data[k+1],data[k+2])]++;n++}
  const low=pct(hist,n,.02),high=pct(hist,n,.98),span=high-low;
  if(span>=25&&span<225){
   const lo=Math.max(0,low-18),hi=Math.min(248,high+Math.min(18,255-high)),slope=Math.min(1.35,(hi-lo)/span);
   let changed=0;
   for(let k=0;k<data.length;k+=4){
    const r=data[k],g=data[k+1],b=data[k+2],l=lum(r,g,b),max=Math.max(r,g,b),chroma=max-Math.min(r,g,b);
    // A shared RGB gain preserves color ratios; saturated pixels are not stretched.
    const target=clamp(lo+(l-low)*slope,0,255),weight=clamp((70-chroma)/45,0,1);
    const gain=Math.min(255/Math.max(1,max),1+(clamp(target/Math.max(1,l),.78,1.22)-1)*weight);
    if(Math.abs(gain-1)>.01){for(let c=0;c<3;c++)data[k+c]=Math.round(data[k+c]*gain);changed++}
   }
   stats.contrastApplied=changed>0;
  }
 }
 return stats;
}

/* Localized highlight review. Detect bright islands relative to the surrounding paper.
 * Fully clipped pixels are never reconstructed; the caller must warn about lost detail.
 * All measurements use a bounded sampling grid. Only eligible highlight pixels change. */
export function reviewDocumentGlare(data,width,height,{attenuate=false}={}){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>4000000||data.length!==width*height*4)throw Error('Dimensioni immagine non valide.');
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), lum=(r,g,b)=>Math.round(.299*r+.587*g+.114*b);
 const pct=(h,n,p)=>{let sum=0;for(let i=0;i<256;i++){sum+=h[i];if(sum>=n*p)return i}return 255};
 const tile=Math.max(16,Math.ceil(Math.max(width,height)/32)),cols=Math.ceil(width/tile),rows=Math.ceil(height/tile),N=cols*rows;
 const paper=new Uint8Array(N),valid=new Uint8Array(N),clipped=new Uint8Array(N),hot=new Uint8Array(N),strength=new Float32Array(N),hist=new Uint32Array(256),global=new Uint32Array(256);
 let samples=0,neutral=0,eligible=0;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  hist.fill(0);let n=0,total=0,c=0,h=0;
  for(let y=j*tile;y<Math.min(height,(j+1)*tile);y+=2)for(let x=i*tile;x<Math.min(width,(i+1)*tile);x+=2){
   const k=(y*width+x)*4,r=data[k],g=data[k+1],b=data[k+2],min=Math.min(r,g,b),max=Math.max(r,g,b),v=lum(r,g,b);total++;
   if(v>=100&&max-min<=30){n++;hist[v]++;global[v]++;if(min>=253)c++;if(v>=235)h++}
  }
  samples+=total;neutral+=n;const k=j*cols+i;
  if(n>=Math.max(3,total*.60)){valid[k]=1;eligible++;paper[k]=pct(hist,n,.65);clipped[k]=Math.round(100*c/total);hot[k]=Math.round(100*h/total)}
 }
 const stats={status:'clear',suspectTiles:0,clippedTiles:0,attenuatedPixels:0,gridTiles:N,analysisBytes:paper.byteLength+valid.byteLength+clipped.byteLength+hot.byteLength+strength.byteLength+hist.byteLength+global.byteLength};
 if(neutral<samples*.60||eligible<N*.65){stats.status='uncertain';return stats}
 const baseline=pct(global,neutral,.5);
 if(baseline<125){stats.status='uncertain';return stats}
 // White pages by themselves are not evidence of glare.
 // A candidate must have substantially darker surrounding paper on multiple sides.
 for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
  const k=j*cols+i;if(!valid[k]||paper[k]<238||hot[k]<45||paper[k]-baseline<18)continue;
  const ring=[];let sides=0;
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
   let found=false;
   for(let r=1;r<=3;r++){const x=i+dx*r,y=j+dy*r;if(x<0||x>=cols||y<0||y>=rows)break;const l=y*cols+x;if(valid[l]&&paper[l]<=paper[k]-18&&paper[l]>=baseline-25){ring.push(paper[l]);found=true;break}}
   if(found)sides++;
  }
  if(sides<3)continue;
  ring.sort((a,b)=>a-b);const local=ring[Math.floor(ring.length/2)];
  stats.suspectTiles++;if(clipped[k]>=12){stats.clippedTiles++;continue}
  strength[k]=Math.min(18,Math.max(0,paper[k]-local-4));
 }
 if(!stats.suspectTiles)return stats;
 stats.status=stats.clippedTiles?'clipped':'suspected';
 // Do not alter clipped pixels or colored/dark details. Limit correction to local highlights.
 if(!attenuate)return stats;
 for(let j=1;j<rows-1;j++)for(let i=1;i<cols-1;i++){
  const k=j*cols+i;if(strength[k]<=0)continue;
  for(let y=j*tile;y<Math.min(height,(j+1)*tile);y++)for(let x=i*tile;x<Math.min(width,(i+1)*tile);x++){
   const off=(y*width+x)*4,r=data[off],g=data[off+1],b=data[off+2],min=Math.min(r,g,b),max=Math.max(r,g,b),v=lum(r,g,b);
   if(max-min>18||min>=253||v<225)continue;
   const edge=Math.min(1,(x-i*tile+1)/4,((i+1)*tile-x)/4,(y-j*tile+1)/4,((j+1)*tile-y)/4);
   const delta=Math.round(strength[k]*edge*clamp((v-225)/20,0,1));if(!delta)continue;
   for(let c=0;c<3;c++)data[off+c]-=delta;stats.attenuatedPixels++;
  }
 }
 if(stats.attenuatedPixels&&!stats.clippedTiles)stats.status='attenuated';
 return stats;
}
