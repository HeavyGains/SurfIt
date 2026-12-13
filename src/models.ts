/* Low-poly models: surfer, board, sea life, buoy, fin, boat. */
import * as THREE from 'three';

/* warm sunset rim light on every model (cheap fresnel term added to the stock shader) */
export const rimHook=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float rim=1.0-saturate(abs(dot(normal,normalize(vViewPosition))));totalEmissiveRadiance+=vec3(1.0,0.55,0.3)*rim*rim*rim*0.5;}');};
export const mat=(c,o={})=>{const m=new THREE.MeshPhongMaterial(Object.assign({color:c,flatShading:true,shininess:12},o));m.onBeforeCompile=rimHook;return m;};
export function limb(a,b,r,m){
  const d=new THREE.Vector3().subVectors(b,a);const len=d.length();
  const me=new THREE.Mesh(new THREE.CylinderGeometry(r*0.85,r,len,6),m);
  me.position.copy(a).addScaledVector(d,0.5);
  me.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return me;
}
export const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
const BL=1.18,BW=0.3;
function boardHalfWidth(u:number){const c=-0.1;
  if(u>=c){const t=(u-c)/(1-c);return BW*Math.pow(Math.max(0,1-Math.pow(t,2.2)),0.62);}
  const t=(c-u)/(1+c);return BW*(1-0.42*Math.pow(t,2.4));}
function surfboardGeometry(){
  const N=34,M=16,pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(let i=0;i<=N;i++){const u=-1+2*i/N,w=boardHalfWidth(u),th=0.07*(1-0.55*u*u)+0.012,
      rock=u>0?0.13*u*u*u:0.035*u*u;
    for(let j=0;j<M;j++){const a=j/M*Math.PI*2,c=Math.cos(a),sn=Math.sin(a);
      const z=w*Math.sign(c)*Math.pow(Math.abs(c),0.45);
      const y=(sn>0?th*Math.pow(sn,0.7):th*0.55*-Math.pow(-sn,0.9))+rock;
      pos.push(u*BL,y,z);uv.push((u+1)/2,0.5+z/(2*BW));}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,c,b,b,c,d);}
  /* squash tail cap */
  const cap=pos.length/3;pos.push(-BL,0.035+0.07*0.45*0.3,0);uv.push(0,0.5);
  for(let j=0;j<M;j++)idx.push(cap,j,(j+1)%M);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function makeSurfer(o){
  const root=new THREE.Group(),spin=new THREE.Group(),rider=new THREE.Group();
  root.add(spin);spin.add(rider);
  /* board: shortboard outline (pointed nose, wide point just ahead of center, squash tail), domed deck,
     rounded rails, nose rocker. UVs run tail->nose and rail->rail so a design texture lays on the deck. */
  const board=new THREE.Mesh(surfboardGeometry(),o.boardTex?mat(0xffffff,{map:o.boardTex,flatShading:false,shininess:80,specular:0x666666}):mat(o.board,{shininess:70}));
  const boardM=board.material as THREE.MeshPhongMaterial;spin.add(board);
  const sm=mat(o.stripe);
  [[-0.98,0,0.3],[-0.8,0.17,0.22],[-0.8,-0.17,0.22]].forEach(([fx,fz,fh])=>{
    const fin=new THREE.Mesh(new THREE.ConeGeometry(0.11,fh,3),sm);fin.position.set(fx,-0.005-fh/2,fz);fin.rotation.set(Math.PI,0,-0.3);fin.scale.z=0.45;spin.add(fin);});
  const skin=mat(o.skin),top=mat(o.top),bot=mat(o.bottom);
  /* skeleton from Jason's ChatGPT pose reference (joint table in meters: origin board deck centre, x to the nose,
     y up, z toward the chest side), lifted 0.04 to sit on the deck. Regular stance, front = left side.
     Tuned from the table: hips dropped and knees pushed toward the toes for the crouch the drawing shows. */
  const J=(x,y,z)=>v3(x,y+0.04,z);
  const aF=J(0.32,0.05,0.08),kF=J(0.30,0.48,0.27),hF=J(0.20,0.86,0.06);
  const aB=J(-0.44,0.05,-0.06),kB=J(-0.38,0.49,0.14),hB=J(-0.31,0.87,-0.12);
  const sF=J(0.21,1.33,0.26),eF=J(0.52,1.24,0.32),wF=J(0.72,1.2,0.34);
  const sB=J(-0.25,1.34,0.02),eB=J(-0.4,1.16,-0.04),wB=J(-0.52,0.98,-0.06);
  const neck=J(0.04,1.42,0.15),headC=J(0.12,1.56,0.17);
  /* legs: shins in skin, thighs in the shorts colour, rounded knees */
  rider.add(limb(aB,kB,0.075,skin),limb(aF,kF,0.075,skin),limb(kB,hB,0.1,bot),limb(kF,hF,0.1,bot));
  [kB,kF].forEach(k=>{const kn=new THREE.Mesh(new THREE.IcosahedronGeometry(0.085,0),bot);kn.position.copy(k);kn.position.y+=0.05;rider.add(kn);});
  /* feet across the board (toes toward the chest side), front foot angled a little toward the nose */
  [[aB,-0.12],[aF,0.35]].forEach(([f,ang]:any)=>{const ft=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.06,0.24),skin);
    ft.position.set(f.x,0.1,f.z+0.05);ft.rotation.y=ang;rider.add(ft);});
  /* upper body pivots at the middle of the hips; everything above is placed relative to that point */
  const pelvis=hF.clone().add(hB).multiplyScalar(0.5);
  const upper=new THREE.Group();upper.position.copy(pelvis);rider.add(upper);
  const L=(p)=>p.clone().sub(pelvis);
  /* hips/shorts block joining the thighs */
  {const hx=L(hF).sub(L(hB));const w=hx.length();const hip=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,1,8),bot);
   hip.scale.set(0.16,w+0.16,0.13);hip.quaternion.setFromUnitVectors(v3(0,1,0),hx.normalize());upper.add(hip);}
  /* torso: wide at the shoulders, tapering to the waist, flatter front to back. Its width runs along the
     shoulder line and the chest faces Z = X cross Y. */
  {const Y=L(neck).normalize(),sl=sF.clone().sub(sB);const X=sl.sub(Y.clone().multiplyScalar(sl.dot(Y))).normalize();
   const Z=new THREE.Vector3().crossVectors(X,Y);const len=L(neck).length();
   const tg=new THREE.CylinderGeometry(0.2,0.15,len,8,2);
   {const p=tg.attributes.position as THREE.BufferAttribute;for(let i=0;i<p.count;i++){const y=p.getY(i);
     const k=y>0?1+0.12*Math.sin(Math.PI*y/len*1.6):1;p.setX(i,p.getX(i)*1.25*k);p.setZ(i,p.getZ(i)*0.7*k);}
    tg.computeVertexNormals();}
   const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,Z));
   const torso=new THREE.Mesh(tg,top);torso.quaternion.copy(q);torso.position.copy(L(neck)).multiplyScalar(0.5);upper.add(torso);
   [sF,sB].forEach(sh=>{const cap=new THREE.Mesh(new THREE.IcosahedronGeometry(0.1,0),top);cap.position.copy(L(sh));upper.add(cap);});
   const waist=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.16,0.1,8),bot);waist.quaternion.copy(q);waist.scale.set(1.15,1,0.8);
   waist.position.copy(Y).multiplyScalar(0.05);upper.add(waist);
   /* shirt front stripe so front and back read differently */
   const chest=new THREE.Mesh(new THREE.BoxGeometry(0.07,len*0.6,0.03),mat(0xfff0dc));chest.quaternion.copy(q);
   chest.position.copy(Y).multiplyScalar(len*0.55).addScaledVector(Z,0.145);upper.add(chest);}
  /* neck up to the head */
  upper.add(limb(L(neck),L(headC).add(v3(0,-0.1,0)),0.06,skin));
  /* arm = shoulder group (swings) holding the upper arm and an elbow group (bends) holding forearm + hand */
  const mkArm=(sh,el,wr)=>{const g=new THREE.Group();g.position.copy(L(sh));
    const e=el.clone().sub(sh),h=wr.clone().sub(el);
    g.add(limb(v3(0,0,0),e,0.06,top));
    const fore=new THREE.Group();fore.position.copy(e);g.add(fore);
    fore.add(limb(v3(0,0,0),h,0.05,skin));
    const hand=new THREE.Mesh(new THREE.IcosahedronGeometry(0.06,0),skin);hand.position.copy(h).multiplyScalar(1.08);fore.add(hand);
    const w=new THREE.Object3D();w.position.copy(h);fore.add(w);
    g.userData.fore=fore;g.userData.wrist=w;upper.add(g);return g;};
  const armF=mkArm(sF,eF,wF),armB=mkArm(sB,eB,wB);
  const head=new THREE.Group();head.position.copy(L(headC));upper.add(head);
  head.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.14,0),skin));
  const hairM=mat(o.hair);const hair=new THREE.Mesh(new THREE.IcosahedronGeometry(0.15,0),hairM);hair.scale.set(1,0.62,1);hair.position.set(-0.035,0.07,-0.02);head.add(hair);
  const tuft=new THREE.Mesh(new THREE.IcosahedronGeometry(0.075,0),hair.material);tuft.position.set(-0.17,0.06,-0.02);head.add(tuft);
  /* face looks toward the nose, a little toward the chest side. Shades and nose sit on the face group's +x side. */
  const face=new THREE.Group();face.rotation.y=-0.3;head.add(face);
  const shadesM=mat(0x14151c,{shininess:90,specular:0x8899aa});
  const shades=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.06,0.22),shadesM);shades.position.set(0.12,0.02,0);face.add(shades);
  const strap=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.03,0.26),shadesM);strap.position.set(0.02,0.025,0);face.add(strap);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(0.03,0.07,4),skin);nose.rotation.z=-Math.PI/2;nose.position.set(0.15,-0.03,0);face.add(nose);
  const mouth=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.016,0.06),mat(0x6a2a24));mouth.position.set(0.13,-0.075,0);face.add(mouth);
  /* materials, so the title screen can recolor the player's surfer and board in place */
  const mats={board:boardM,stripe:sm,skin,top,bottom:bot,hair:hairM};
  const foreF=armF.userData.fore as THREE.Group,foreB=armB.userData.fore as THREE.Group;
  /* joint markers that pose the rigged model (see rig.ts) */
  const mk=(parent:THREE.Object3D,p:THREE.Vector3)=>{const o=new THREE.Object3D();o.position.copy(p);parent.add(o);return o;};
  const toe=(a:THREE.Vector3,ang:number)=>a.clone().add(v3(Math.sin(ang)*0.2,0,Math.cos(ang)*0.2));
  const faceM=mk(face,v3(0.3,0,0));
  const joints={aF:mk(rider,aF),kF:mk(rider,kF),hF:mk(rider,hF),aB:mk(rider,aB),kB:mk(rider,kB),hB:mk(rider,hB),
    toeF:mk(rider,toe(aF,0.35)),toeB:mk(rider,toe(aB,-0.12)),pelvis:upper,neck:mk(upper,L(neck)),head:head,face:faceM,
    sF:armF,eF:foreF,wF:armF.userData.wrist,sB:armB,eB:foreB,wB:armB.userData.wrist};
  return {root,spin,rider,upper,armF,armB,foreF,foreB,head,mats,joints};
}
/* Tripo seal model (set once it loads); makeSeal uses it, else the shape-built seal below */
let sealModel:THREE.Object3D|null=null;
export function setSealModel(scene:THREE.Object3D){
  scene.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;const map=(m.material as THREE.MeshStandardMaterial).map;
    if(map)map.encoding=THREE.LinearEncoding;m.material=mat(0xffffff,{map,flatShading:false,shininess:20});});
  /* the model sits upright, belly toward +x, 1 unit tall: lay it on its belly with the head toward +x and a little raised */
  const fig=new THREE.Group();scene.rotation.z=-0.9;scene.scale.setScalar(1.45);fig.add(scene);
  /* swimming low: centre it along the body and sink the belly so only the head, back and tail flippers clear the water */
  fig.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(scene);
  scene.position.set(-(b.min.x+b.max.x)/2,-0.85-b.min.y,-(b.min.z+b.max.z)/2);
  /* a soft white ripple ring at the waterline so it reads as swimming, not floating */
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.42,0.54,24),new THREE.MeshBasicMaterial({color:0xeafff8,transparent:true,opacity:0.3,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.scale.set(1.55,0.9,1);ring.position.y=0.1;fig.add(ring);
  sealModel=fig;
}
export function makeSeal(){
  if(sealModel){const g=new THREE.Group();g.add(sealModel.clone(true));return g;}
  const g=new THREE.Group();const m=mat(0x3a3f4c),m2=mat(0x52586a);
  const b=new THREE.Mesh(new THREE.IcosahedronGeometry(0.5,0),m);b.scale.set(1.7,0.55,0.7);g.add(b);
  const h=new THREE.Mesh(new THREE.IcosahedronGeometry(0.26,0),m2);h.position.set(0.85,0.28,0);g.add(h);
  const n=new THREE.Mesh(new THREE.ConeGeometry(0.1,0.18,4),m2);n.rotation.z=-Math.PI/2;n.position.set(1.1,0.26,0);g.add(n);
  const t=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.5,3),m);t.rotation.z=Math.PI/2;t.position.set(-0.95,0.05,0);t.scale.z=0.4;g.add(t);
  const eye=new THREE.MeshBasicMaterial({color:0x14151c});
  for(let k=-1;k<=1;k+=2){const e=new THREE.Mesh(new THREE.IcosahedronGeometry(0.045,0),eye);e.position.set(1.0,0.36,k*0.14);g.add(e);
    const fl=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.05,0.2),m);fl.position.set(0.3,-0.08,k*0.38);fl.rotation.y=k*-0.6;g.add(fl);}
  return g;
}
/* Tripo sea turtle (set once it loads): stands upright in the file with the shell toward +x and the head up;
   laid flat, shell up, head toward +x, and sunk so only the shell top and head clear the water */
let turtleModel:THREE.Object3D|null=null;
export function setTurtleModel(scene:THREE.Object3D){
  scene.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;const map=(m.material as THREE.MeshStandardMaterial).map;
    if(map)map.encoding=THREE.LinearEncoding;m.material=mat(0xffffff,{map,flatShading:false,shininess:30});});
  const tilt=new THREE.Group();scene.rotation.z=Math.PI/2;tilt.add(scene);tilt.rotation.set(0,Math.PI,-0.12);tilt.scale.setScalar(1.55);
  const fig=new THREE.Group();fig.add(tilt);fig.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(tilt);
  tilt.position.set(-(b.min.x+b.max.x)/2,0.3-b.max.y,-(b.min.z+b.max.z)/2);
  const ring=new THREE.Mesh(new THREE.RingGeometry(0.46,0.56,24),new THREE.MeshBasicMaterial({color:0xeafff8,transparent:true,opacity:0.3,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.scale.set(1.3,1.1,1);ring.position.y=0.1;fig.add(ring);
  turtleModel=fig;
}
export function makeTurtle(){
  if(turtleModel){const g=new THREE.Group();g.add(turtleModel.clone(true));g.userData.flip=[];return g;}
  const g=new THREE.Group();const sh=mat(0x3f7d4c),pat=mat(0x8bb35a),sk=mat(0x9a8f5c);
  const s=new THREE.Mesh(new THREE.IcosahedronGeometry(0.6,0),sh);s.scale.set(1.15,0.42,0.95);g.add(s);
  const s2=new THREE.Mesh(new THREE.IcosahedronGeometry(0.34,0),pat);s2.scale.set(1.2,0.5,1);s2.position.y=0.14;g.add(s2);
  const h=new THREE.Mesh(new THREE.IcosahedronGeometry(0.2,0),sk);h.position.set(0.78,0.02,0);g.add(h);
  g.userData.flip=[];
  [[0.35,0.62],[0.35,-0.62],[-0.4,0.5],[-0.4,-0.5]].forEach(([x,z],k)=>{
    const f=new THREE.Mesh(new THREE.BoxGeometry(k<2?0.55:0.35,0.06,0.2),sk);f.position.set(x,-0.04,z);f.rotation.y=z>0?-0.5:0.5;g.add(f);g.userData.flip.push(f);});
  return g;
}
export function makeBuoy(){
  const g=new THREE.Group();
  const a=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.6,0.7,8),mat(0xf0523f));a.position.y=0.2;g.add(a);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.5,0.45,8),mat(0xfff1e2));b.position.y=0.77;g.add(b);
  const c=new THREE.Mesh(new THREE.ConeGeometry(0.35,0.6,8),mat(0xf0523f));c.position.y=1.3;g.add(c);
  const l=new THREE.Mesh(new THREE.IcosahedronGeometry(0.12,0),new THREE.MeshBasicMaterial({color:0xfff2a0}));l.position.y=1.68;g.add(l);
  g.userData.light=l;return g;
}
export function makeFin(){
  const g=new THREE.Group();
  const f=new THREE.Mesh(new THREE.ConeGeometry(0.5,1.25,3),mat(0x2a3140));f.scale.set(1,1,0.28);f.position.y=0.45;f.rotation.z=0.28;g.add(f);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.08,3,10),mat(0xfff1e6));ring.rotation.x=Math.PI/2;ring.scale.set(1.4,1,1);g.add(ring);
  return g;
}
export function makeBoat(){
  const g=new THREE.Group();
  const hull=new THREE.BoxGeometry(4.2,0.9,1.6,3,1,1);const p=hull.attributes.position as THREE.BufferAttribute;
  for(let i=0;i<p.count;i++){const x=p.getX(i);if(x>1){p.setZ(i,p.getZ(i)*0.25);p.setY(i,p.getY(i)+0.15);}if(p.getY(i)<0)p.setZ(i,p.getZ(i)*0.6);}
  hull.computeVertexNormals();
  const h=new THREE.Mesh(hull,mat(0xf6ece0));h.position.y=0.35;g.add(h);
  const band=new THREE.Mesh(new THREE.BoxGeometry(3.4,0.14,1.62),mat(0x2f7f9a));band.position.set(-0.3,0.55,0);g.add(band);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.3,0.8,1.05),mat(0xffe6c8));cab.position.set(-0.6,1.15,0);g.add(cab);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.12,1.2),mat(0xff6b4a));roof.position.set(-0.6,1.6,0);g.add(roof);
  const glass=mat(0x2c5873,{shininess:80});
  const w1=new THREE.Mesh(new THREE.BoxGeometry(1.32,0.3,0.8),glass);w1.position.set(-0.6,1.25,0);g.add(w1);
  const w2=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.3,1.07),glass);w2.position.set(-0.6,1.25,0);g.add(w2);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.9,4),mat(0x6b4a3a));mast.position.set(-1.7,1.1,0);g.add(mast);
  const flag=new THREE.Mesh(new THREE.ConeGeometry(0.16,0.42,3),mat(0xff6b4a));flag.scale.z=0.2;flag.rotation.z=Math.PI/2;flag.position.set(-1.93,1.4,0);g.add(flag);
  return g;
}

