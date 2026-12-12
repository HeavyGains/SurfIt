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
export type ClipRig=Rig&{mixer:THREE.AnimationMixer,base:THREE.Vector3,saved:Map<THREE.Bone,THREE.Quaternion>};

export function useClip(r:Rig,clip:THREE.AnimationClip):ClipRig{
  const c=r as ClipRig;
  c.fig.position.set(-0.12,0.03,-0.12);c.base=c.fig.position.clone();
  c.mixer=new THREE.AnimationMixer(c.fig);c.mixer.clipAction(clip).play();
  c.saved=new Map();for(const n in c.rest)c.saved.set(c.rest[n].bone,Q());
  c.saved.set(c.bones.Spine,Q());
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
  c.mixer.update(dt);c.fig.position.copy(c.base);c.fig.updateMatrixWorld(true);
  if(tuck>0.01){
    for(const [b,q] of c.saved)q.copy(b.quaternion);
    poseRig(c,s.joints);
    for(const [b,q] of c.saved)b.quaternion.slerpQuaternions(q,b.quaternion.clone(),tuck);
    c.fig.position.lerpVectors(c.base,c.fig.position.clone(),tuck);c.fig.updateMatrixWorld(true);
  }
  const k=1-tuck;if(k<0.01)return;
  turnIn(c.bones.Spine,s.rider,_q.copy(_id).slerp(s.upper.quaternion,k));
  turnIn(c.bones.LeftArm,s.rider,_q.copy(_id).slerp(s.armF.quaternion,0.5*k));
  turnIn(c.bones.RightArm,s.rider,_q.copy(_id).slerp(s.armB.quaternion,0.5*k));
}
