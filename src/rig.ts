import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mat } from './models';

/* Rigged surfer (Tripo, Mixamo skeleton). The old shape-built surfer still runs every frame but is hidden:
   its joints (ankles, knees, hips, shoulders, elbows, wrists, neck, head) are the pose targets, and each
   frame the model's bones are turned to point at them. So every pose and animation written for the
   shape-built surfer drives the real model too. */

const Q=()=>new THREE.Quaternion(),V=()=>new THREE.Vector3();
const _a=V(),_b=V(),_c=V(),_d=V(),_q=Q(),_q2=Q(),_m=new THREE.Matrix4(),_m2=new THREE.Matrix4();

/* rotation taking frame (axis, fwd) onto frame (axis2, fwd2); fwd is made perpendicular to axis */
function frameDelta(axis:THREE.Vector3,fwd:THREE.Vector3,axis2:THREE.Vector3,fwd2:THREE.Vector3,out:THREE.Quaternion){
  const basis=(y:THREE.Vector3,f:THREE.Vector3,m:THREE.Matrix4)=>{const Y=y.clone().normalize();
    const Z=f.clone().addScaledVector(Y,-f.dot(Y));if(Z.lengthSq()<1e-8)Z.set(Y.y,Y.z,Y.x);Z.normalize();
    const X=V().crossVectors(Y,Z);m.makeBasis(X,Y,Z);};
  basis(axis,fwd,_m);basis(axis2,fwd2,_m2);
  return out.setFromRotationMatrix(_m2.multiply(_m.invert()));
}

type Chain={bone:THREE.Bone,child:THREE.Bone,restQ:THREE.Quaternion,restAxis:THREE.Vector3};
export type Rig={fig:THREE.Object3D,bones:Record<string,THREE.Bone>,rest:Record<string,Chain>,restFwd:THREE.Vector3,restLeft:THREE.Vector3,fwd:THREE.Vector3};

export function makeRig(scene:THREE.Object3D,height=1.8):Rig{
  const fig=cloneSkinned(scene);
  fig.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;m.frustumCulled=false;
    const src=m.material as THREE.MeshStandardMaterial;const map=src.map;if(map)map.encoding=THREE.LinearEncoding;
    m.material=mat(0xffffff,{map,flatShading:false,shininess:8});});
  fig.updateMatrixWorld(true);
  const bones:Record<string,THREE.Bone>={};
  fig.traverse(o=>{if((o as THREE.Bone).isBone)bones[o.name.replace(/^mixamorig:?/,'')]=o as THREE.Bone;});
  const box=new THREE.Box3().setFromObject(fig);fig.scale.setScalar(height/(box.max.y-box.min.y));
  fig.updateMatrixWorld(true);
  const inv=Q();fig.getWorldQuaternion(inv).invert();
  const rest:Record<string,Chain>={};
  const add=(n:string,c:string)=>{const bone=bones[n],child=bones[c];if(!bone||!child)return;
    const restQ=inv.clone().multiply(bone.getWorldQuaternion(Q()));
    const restAxis=child.getWorldPosition(V()).sub(bone.getWorldPosition(V())).applyQuaternion(inv).normalize();
    rest[n]={bone,child,restQ,restAxis};};
  [['Hips','Spine'],['Spine2','Neck'],['Neck','Head'],['Head','HeadTop_End'],
   ['LeftUpLeg','LeftLeg'],['LeftLeg','LeftFoot'],['LeftFoot','LeftToeBase'],
   ['RightUpLeg','RightLeg'],['RightLeg','RightFoot'],['RightFoot','RightToeBase'],
   ['LeftArm','LeftForeArm'],['LeftForeArm','LeftHand'],['RightArm','RightForeArm'],['RightForeArm','RightHand']].forEach(([a,b])=>add(a,b));
  /* facing and left side of the model at rest, from its toes and hips */
  const pos=(n:string)=>bones[n].getWorldPosition(V()).applyQuaternion(inv);
  const restLeft=pos('LeftUpLeg').sub(pos('RightUpLeg')).normalize();
  const restFwd=pos('LeftToeBase').sub(pos('LeftFoot'));restFwd.y=0;restFwd.normalize();
  if(!rest.Head)rest.Head={bone:bones.Head,child:bones.Head,restQ:inv.clone().multiply(bones.Head.getWorldQuaternion(Q())),restAxis:V().set(0,1,0)};
  return {fig,bones,rest,restFwd,restLeft,fwd:V()};
}

export type Targets={aF,kF,hF,aB,kB,hB,toeF,toeB,pelvis,neck,head,face,sF,eF,wF,sB,eB,wB:THREE.Object3D};

/* turn one bone so that, in world space, its rest frame (axis to child, fwd) lands on (axis2, fwd2) */
function aim(r:Rig,n:string,axis2:THREE.Vector3,fwd2:THREE.Vector3|null,restFwd?:THREE.Vector3){
  const c=r.rest[n];if(!c)return;const figQ=r.fig.getWorldQuaternion(_q2);
  const ax=_c.copy(c.restAxis).applyQuaternion(figQ);
  if(fwd2){frameDelta(ax,_d.copy(restFwd||r.restFwd).applyQuaternion(figQ),axis2,fwd2,_q);}
  else _q.setFromUnitVectors(ax,_a.copy(axis2).normalize());
  const world=_q.multiply(figQ.clone().multiply(c.restQ));
  const pq=c.bone.parent!.getWorldQuaternion(Q()).invert();
  c.bone.quaternion.copy(pq.multiply(world));c.bone.updateMatrixWorld(true);
}
const wp=(o:THREE.Object3D,v:THREE.Vector3)=>o.getWorldPosition(v);

export function poseRig(r:Rig,t:Targets){
  const P:any={};for(const k in t)P[k]=wp((t as any)[k],V());
  const fig=r.fig;fig.updateMatrixWorld(true);
  const figQ=fig.getWorldQuaternion(Q());
  /* hips: up toward the neck, left toward the front hip */
  const up=P.neck.clone().sub(P.pelvis),left=P.hF.clone().sub(P.hB);
  {const c=r.rest.Hips;const rl=r.restLeft.clone().applyQuaternion(figQ),ra=c.restAxis.clone().applyQuaternion(figQ);
   frameDelta(ra,rl,up,left,_q);c.bone.quaternion.copy(c.bone.parent!.getWorldQuaternion(Q()).invert().multiply(_q.multiply(figQ.clone().multiply(c.restQ))));c.bone.updateMatrixWorld(true);}
  /* upper spine: shoulder line */
  {const c=r.rest.Spine2;const sl=P.sF.clone().sub(P.sB);const rl=r.restLeft.clone().applyQuaternion(figQ),ra=c.restAxis.clone().applyQuaternion(figQ);
   frameDelta(ra,rl,up,sl,_q);c.bone.quaternion.copy(c.bone.parent!.getWorldQuaternion(Q()).invert().multiply(_q.multiply(figQ.clone().multiply(c.restQ))));c.bone.updateMatrixWorld(true);}
  /* head looks where the old face looked */
  aim(r,'Neck',P.head.clone().sub(P.neck),null);
  aim(r,'Head',P.head.clone().sub(P.neck),P.face.clone().sub(P.head));
  /* limbs: upper bone keeps its joint bending toward the right side, lower bone points at the end joint */
  const limb=(u:string,l:string,a:any,b:any,c:any,bendFwd:boolean)=>{
    const ax=b.clone().sub(a),mid=a.clone().add(c).multiplyScalar(0.5),bend=b.clone().sub(mid);
    if(!bendFwd)bend.negate();
    aim(r,u,ax,bend.lengthSq()>1e-6?bend:null);aim(r,l,c.clone().sub(b),null);};
  limb('LeftUpLeg','LeftLeg',P.hF,P.kF,P.aF,true);limb('RightUpLeg','RightLeg',P.hB,P.kB,P.aB,true);
  limb('LeftArm','LeftForeArm',P.sF,P.eF,P.wF,false);limb('RightArm','RightForeArm',P.sB,P.eB,P.wB,false);
  aim(r,'LeftFoot',P.toeF.clone().sub(P.aF),null);aim(r,'RightFoot',P.toeB.clone().sub(P.aB),null);
  /* move the whole figure so its hips sit on the target pelvis */
  const hips=r.bones.Hips.getWorldPosition(V());const par=fig.parent!;
  fig.position.add(par.worldToLocal(P.pelvis.clone()).sub(par.worldToLocal(hips)));
  fig.updateMatrixWorld(true);
}

/* ---- Tripo "surf" motion clip as the base pose ----
   The clip plays on the bones. On top of it the code adds the steering (torso twist and bend, arms leading
   turns, copied from the shape-built surfer's upper body and arms), and when tucking it blends toward the
   joint-target crouch above. Clip space: feet along x with the left (front) foot toward +x, chest toward +z,
   the same as the board. */
export type ClipRig=Rig&{restLocal:Map<THREE.Bone,THREE.Quaternion>,sc?:number,mixer:THREE.AnimationMixer,base:THREE.Vector3,saved:Map<THREE.Bone,THREE.Quaternion>};

export function useClip(r:Rig,clip:THREE.AnimationClip):ClipRig{
  const c=r as ClipRig;
  c.fig.position.set(-0.12,0.03,-0.12);c.base=c.fig.position.clone();
  c.mixer=new THREE.AnimationMixer(c.fig);c.mixer.clipAction(clip).play();
  c.saved=new Map();for(const n in c.rest)c.saved.set(c.rest[n].bone,Q());
  c.saved.set(c.bones.Spine,Q());c.saved.set(c.bones.Spine1,Q());
  c.restLocal=new Map([c.bones.Spine,c.bones.Spine1].map(b=>[b,b.quaternion.clone()]));
  return c;
}
/* turn a bone by a rotation given in the frame of `frame` (e.g. the rider) */
function turnIn(bone:THREE.Bone,frame:THREE.Object3D,q:THREE.Quaternion){
  const fq=frame.getWorldQuaternion(Q());const dq=fq.clone().multiply(q).multiply(fq.clone().invert());
  const wq=bone.getWorldQuaternion(Q());const pq=bone.parent!.getWorldQuaternion(Q()).invert();
  bone.quaternion.copy(pq.multiply(dq.multiply(wq)));bone.updateMatrixWorld(true);
}
const _id=new THREE.Quaternion();
export function animateClip(c:ClipRig,dt:number,s:any,tuck:number){
  /* the game squashes the rider group to crouch the hidden stand-in; undo that on the model, which crouches with its bones */
  if(c.sc===undefined)c.sc=c.fig.scale.x;c.fig.scale.set(c.sc,c.sc/Math.max(0.3,s.rider.scale.y),c.sc);
  c.mixer.update(dt);c.fig.position.copy(c.base);c.fig.updateMatrixWorld(true);
  if(tuck>0.01){
    for(const [b,q] of c.saved)q.copy(b.quaternion);
    const hp0=c.bones.Hips.position.clone();
    tuckPose(c,s.rider);
    for(const [b,q] of c.saved)b.quaternion.slerpQuaternions(q,b.quaternion.clone(),tuck);
    c.bones.Hips.position.lerpVectors(hp0,c.bones.Hips.position.clone(),tuck);c.fig.updateMatrixWorld(true);
  }
  const k=1-tuck;if(k<0.01)return;
  turnIn(c.bones.Spine,s.rider,_q.copy(_id).slerp(s.upper.quaternion,k));
  turnIn(c.bones.LeftArm,s.rider,_q.copy(_id).slerp(s.armF.quaternion,0.5*k));
  turnIn(c.bones.RightArm,s.rider,_q.copy(_id).slerp(s.armB.quaternion,0.5*k));
}

/* Barrel tuck, built on top of the clip pose: feet stay planted, hips drop, legs fold with two-bone IK (knees
   toward the chest side), chest folds over the front knee with the head kept up, front hand reaches toward the
   nose and the back hand trails low toward the wave. Directions are in the rider's frame: x nose, y up, z chest. */
const BONES_LEG:[string,string,string][]=[['LeftUpLeg','LeftLeg','LeftFoot'],['RightUpLeg','RightLeg','RightFoot']];
function tuckPose(c:ClipRig,rider:THREE.Object3D){
  const rq=rider.getWorldQuaternion(Q()),R=(x:number,y:number,z:number)=>V().set(x,y,z).applyQuaternion(rq);
  const wpos=(n:string)=>c.bones[n].getWorldPosition(V());
  const feet=BONES_LEG.map(([u,l,f])=>({ankle:wpos(f),fq:c.bones[f].getWorldQuaternion(Q()),
    l1:wpos(u).distanceTo(wpos(l)),l2:wpos(l).distanceTo(wpos(f))}));
  /* drop and push the hips back a little */
  const H=c.bones.Hips,hw=H.getWorldPosition(V());const legLen=feet[0].l1+feet[0].l2;
  hw.add(R(-0.03,-0.26*legLen,-0.06*legLen));H.position.copy(H.parent!.worldToLocal(hw));H.updateMatrixWorld(true);
  /* fold the chest forward over the front knee, head back up */
  turnIn(c.bones.Spine,rider,Q().setFromEuler(new THREE.Euler(0.4,0.15,-0.2)));
  turnIn(c.bones.Spine1,rider,Q().setFromEuler(new THREE.Euler(0.2,0,-0.1)));
  turnIn(c.bones.Neck,rider,Q().setFromEuler(new THREE.Euler(-0.7,0,0.25)));
  /* legs: two-bone IK to the planted ankles */
  BONES_LEG.forEach(([u,l,f],i)=>{const ft=feet[i];const hip=wpos(u);
    const d=ft.ankle.clone().sub(hip);const len=Math.min(d.length(),ft.l1+ft.l2-1e-3);const dir=d.normalize();
    const a=(ft.l1*ft.l1-ft.l2*ft.l2+len*len)/(2*len),h=Math.sqrt(Math.max(0,ft.l1*ft.l1-a*a));
    const hint=R(i?0.25:0.1,0,1);hint.addScaledVector(dir,-hint.dot(dir)).normalize();
    const knee=hip.clone().addScaledVector(dir,a).addScaledVector(hint,h);
    aim(c,u,knee.clone().sub(hip),hint);aim(c,l,ft.ankle.clone().sub(knee),null);
    const fb=c.bones[f];fb.quaternion.copy(fb.parent!.getWorldQuaternion(Q()).invert().multiply(ft.fq));fb.updateMatrixWorld(true);});
  /* arms */
  aim(c,'LeftArm',R(0.75,-0.45,0.5),null);aim(c,'LeftForeArm',R(0.85,-0.35,0.2),null);
  aim(c,'RightArm',R(-0.3,-0.85,0.45),null);aim(c,'RightForeArm',R(-0.15,-0.9,0.35),null);
}

/* Paddling in: lying prone on the board, chest lifted, head up looking ahead, legs straight back with the
   toes pointed, arms doing alternating crawl strokes down into the water beside the rails. Built in the
   rider's frame (x nose, y up, z chest side when standing) and blended over the clip pose by w. */
function setFrame(c:ClipRig,n:string,axis:THREE.Vector3,left:THREE.Vector3){
  const ch=c.rest[n];const figQ=c.fig.getWorldQuaternion(Q());
  frameDelta(ch.restAxis.clone().applyQuaternion(figQ),c.restLeft.clone().applyQuaternion(figQ),axis,left,_q);
  ch.bone.quaternion.copy(ch.bone.parent!.getWorldQuaternion(Q()).invert().multiply(_q.clone().multiply(figQ.clone().multiply(ch.restQ))));
  ch.bone.updateMatrixWorld(true);
}
export function paddlePose(c:ClipRig,rider:THREE.Object3D,t:number,w:number){
  if(w<0.01)return;
  for(const [b,q] of c.saved)q.copy(b.quaternion);
  const p0=c.fig.position.clone();
  const rq=rider.getWorldQuaternion(Q()),R=(x:number,y:number,z:number)=>V().set(x,y,z).applyQuaternion(rq);
  /* body: head toward the nose, chest down on the deck, left side toward -z */
  setFrame(c,'Hips',R(1,0.04,0),R(0,0,-1));
  for(const [b,q] of c.restLocal){b.quaternion.copy(q);b.updateMatrixWorld(true);}
  setFrame(c,'Spine2',R(1,0.42,0),R(0,0,-1));
  aim(c,'Neck',R(1,0.95,0),null);
  aim(c,'Head',R(1,0.75,0),R(1,-0.35,0));
  /* legs straight back, a little apart, feet lifted slightly, toes pointed */
  ([['LeftUpLeg','LeftLeg','LeftFoot',-1],['RightUpLeg','RightLeg','RightFoot',1]] as [string,string,string,number][]).forEach(([u,l,f,sd])=>{
    aim(c,u,R(-1,0.02,0.07*sd),R(0,-1,0));aim(c,l,R(-1,0.08,0.05*sd),null);aim(c,f,R(-1,-0.25,0.02*sd),null);});
  /* arms: alternating strokes. Reach toward the nose, pull down through the water beside the rail, sweep back
     to the hip, then recover up and over */
  ([['LeftArm','LeftForeArm',-1,0],['RightArm','RightForeArm',1,Math.PI]] as [string,string,number,number][]).forEach(([u,l,sd,ph])=>{
    const a=t*4.6+ph,ca=Math.cos(a),sa=Math.sin(a),dn=Math.max(0,sa),lift=(v:number)=>v>0?-0.95*v:-0.35*v;
    aim(c,u,R(ca,lift(sa)-0.15,sd*(0.42+0.28*dn)),null);
    const b=a+0.55;aim(c,l,R(Math.cos(b),lift(Math.sin(b))-0.3,sd*(0.3+0.2*dn)),null);});
  /* hips just above the deck, a little behind centre so the head sits toward the nose */
  const target=rider.localToWorld(V().set(-0.1,0.13,0)),hips=c.bones.Hips.getWorldPosition(V()),par=c.fig.parent!;
  c.fig.position.add(par.worldToLocal(target.clone()).sub(par.worldToLocal(hips)));
  for(const [b,q] of c.saved)b.quaternion.slerpQuaternions(q,b.quaternion.clone(),w);
  c.fig.position.lerpVectors(p0,c.fig.position.clone(),w);c.fig.updateMatrixWorld(true);
}

/* ---- Air tricks, layered over the clip pose. Each layer is built at full strength and blended in by its weight.
   Rider frame: x nose, y up, z chest (and toe) side; the left foot and arm are the front ones. ---- */
function layer(c:ClipRig,w:number,fn:()=>void){
  if(w<0.01)return;
  const keep:[THREE.Bone,THREE.Quaternion][]=[...c.saved.keys()].map(b=>[b,b.quaternion.clone()]);
  const hp=c.bones.Hips.position.clone();fn();
  for(const [b,q] of keep)b.quaternion.slerpQuaternions(q,b.quaternion.clone(),w);
  c.bones.Hips.position.lerpVectors(hp,c.bones.Hips.position.clone(),w);c.fig.updateMatrixWorld(true);
}
/* two-bone IK for an arm: shoulder to hand target, elbow bending toward `hint` */
function reach(c:ClipRig,u:string,l:string,target:THREE.Vector3,hint:THREE.Vector3){
  const hand=l==='LeftForeArm'?'LeftHand':'RightHand';const w=(n:string)=>c.bones[n].getWorldPosition(V());
  const sh=w(u),l1=sh.distanceTo(w(l)),l2=w(l).distanceTo(w(hand));
  const d=target.clone().sub(sh);const len=Math.min(d.length(),l1+l2-1e-3);const dir=d.normalize();
  const a=(l1*l1-l2*l2+len*len)/(2*len),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const hn=hint.clone().addScaledVector(dir,-hint.dot(dir)).normalize();
  const el=sh.clone().addScaledVector(dir,a).addScaledVector(hn,h);
  aim(c,u,el.clone().sub(sh),null);aim(c,l,sh.clone().addScaledVector(dir,len).sub(el),null);
}
export type AirW={crouch:number,grab:number,flip:number,spin:number,air:number};
export function airPose(c:ClipRig,rider:THREE.Object3D,w:AirW){
  const rq=rider.getWorldQuaternion(Q()),R=(x:number,y:number,z:number)=>V().set(x,y,z).applyQuaternion(rq);
  /* legs fold under the body (the barrel crouch, feet stay on the deck) */
  layer(c,w.crouch,()=>tuckPose(c,rider));
  /* floating: arms out wide for balance, a little up */
  layer(c,w.air*(1-w.grab)*(1-w.flip)*0.8,()=>{
    aim(c,'LeftArm',R(0.85,0.15,0.35),null);aim(c,'LeftForeArm',R(0.9,0.3,0.2),null);
    aim(c,'RightArm',R(-0.85,0.2,0.3),null);aim(c,'RightForeArm',R(-0.9,0.35,0.15),null);});
  /* spin: shoulders wind into the turn, arms flung wide and high, head leading */
  layer(c,w.spin,()=>{
    turnIn(c.bones.Spine1,rider,Q().setFromEuler(new THREE.Euler(0,0.55,0)));
    aim(c,'LeftArm',R(0.7,0.55,-0.45),null);aim(c,'LeftForeArm',R(0.6,0.75,-0.3),null);
    aim(c,'RightArm',R(-0.55,0.7,0.45),null);aim(c,'RightForeArm',R(-0.3,0.9,0.3),null);
    aim(c,'Head',R(0.6,0.4,-0.7),null);});
  /* flip: balled up tight, both hands pulling the shins in */
  layer(c,w.flip,()=>{
    const kF=c.bones.LeftLeg.getWorldPosition(V()),kB=c.bones.RightLeg.getWorldPosition(V());
    reach(c,'LeftArm','LeftForeArm',kF.add(R(0.02,-0.12,0.12)),R(0.4,0.3,1));
    reach(c,'RightArm','RightForeArm',kB.add(R(0.02,-0.12,0.12)),R(-0.4,0.3,1));
    turnIn(c.bones.Spine1,rider,Q().setFromEuler(new THREE.Euler(0.35,0,-0.25)));});
  /* grab: front hand reaches down to the toe-side rail just ahead of the front foot, back arm thrown up behind */
  layer(c,w.grab,()=>{
    const fF=c.bones.LeftFoot.getWorldPosition(V());
    reach(c,'LeftArm','LeftForeArm',fF.add(R(0.12,-0.02,0.24)),R(0.5,0.6,0.4));
    aim(c,'RightArm',R(-0.65,0.7,-0.2),null);aim(c,'RightForeArm',R(-0.4,0.9,-0.1),null);
    aim(c,'Head',R(0.55,-0.35,0.75),null);});
}
