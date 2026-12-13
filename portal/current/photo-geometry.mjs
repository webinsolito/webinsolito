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
