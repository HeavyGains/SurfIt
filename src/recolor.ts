import * as THREE from 'three';

/* Live recolouring of a Tripo surfer texture. The model's texture paints skin, hair, swimwear bottom and (on the
   female) a red top as flat colours, so each pixel is sorted once into one of those by its hue and brightness.
   apply() then repaints a class in a new colour, keeping the pixel's light and shade (its brightness relative to
   the class average). null keeps a class as painted. */
export type Tints={skin:number|null,hair:number|null,bottom:number|null,top:number|null};
const SKIN=1,HAIR=2,BOTTOM=3,TOP=4;

export function makeRecolor(map:THREE.Texture){
  const img=map.image as CanvasImageSource&{width:number,height:number};
  const W=img.width,H=img.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d',{willReadFrequently:true})!;g.drawImage(img,0,0);
  const src=g.getImageData(0,0,W,H),d=src.data,n=W*H;
  const cls=new Uint8Array(n),lum=new Float32Array(n),sum=[0,0,0,0,0],cnt=[0,0,0,0,0];
  for(let i=0;i<n;i++){const r=d[i*4],gg=d[i*4+1],b=d[i*4+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b);
    const v=mx/255,s=mx?(mx-mn)/mx:0,L=0.3*r+0.59*gg+0.11*b;let k=0;
    if(b===mx&&b>r+20&&s>0.3)k=BOTTOM;                       /* blue shorts / bikini bottom */
    else if(r===mx&&s>0.2){if(v<0.66)k=HAIR;else if(s<0.74)k=SKIN;else k=TOP;} /* dark brown = hair; light orange = skin; vivid red = the female's top */
    else if(r===mx&&v<0.3)k=HAIR;                            /* near-black hair */
    cls[i]=k;lum[i]=L;if(k){sum[k]+=L;cnt[k]++;}}
  const ref=sum.map((s,k)=>cnt[k]?s/cnt[k]:1);
  const tex=new THREE.CanvasTexture(cv);
  tex.flipY=map.flipY;tex.encoding=map.encoding;tex.wrapS=map.wrapS;tex.wrapT=map.wrapT;
  const out=g.createImageData(W,H),o=out.data;let last='';
  function apply(t:Tints){
    const key=JSON.stringify(t);if(key===last)return;last=key;
    const tc:(number[]|null)[]=[null,t.skin,t.hair,t.bottom,t.top].map(c=>c==null?null:[(c>>16)&255,(c>>8)&255,c&255]);
    for(let i=0;i<n;i++){const c=tc[cls[i]],j=i*4;
      if(!c){o[j]=d[j];o[j+1]=d[j+1];o[j+2]=d[j+2];}
      else{const f=Math.min(1.5,lum[i]/ref[cls[i]]);o[j]=Math.min(255,c[0]*f);o[j+1]=Math.min(255,c[1]*f);o[j+2]=Math.min(255,c[2]*f);}
      o[j+3]=255;}
    g.putImageData(out,0,0);tex.needsUpdate=true;
  }
  apply({skin:null,hair:null,bottom:null,top:null});
  return {tex,apply};
}
