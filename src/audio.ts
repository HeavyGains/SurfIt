import sunsetTrack from './assets/music/sunset.mp3?url';
import lagoonTrack from './assets/music/lagoon.mp3?url';
import moonTrack from './assets/music/moon.mp3?url';
/* Sound: generated with Web Audio, starts on first touch. */
export const SFX=(()=>{
  let ctx:AudioContext|null=null,master,roarG,roarF,brown,white,on=true;
  function init(){
    if(ctx){if(ctx.state==='suspended')ctx.resume();return;}
    /* iPhone: play even with the silent switch on, like a media app (Safari 16.4+) */
    try{const as=(navigator as any).audioSession;if(as)as.type='playback';}catch(e){}
    const AC=window.AudioContext||(window as any).webkitAudioContext;if(!AC)return;
    try{ctx=new AC();}catch(e){return;}
    master=ctx.createGain();master.gain.value=on?0.8:0;master.connect(ctx.destination);
    const len=ctx.sampleRate*2;brown=ctx.createBuffer(1,len,ctx.sampleRate);white=ctx.createBuffer(1,len,ctx.sampleRate);
    const b=brown.getChannelData(0),w=white.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){const r=Math.random()*2-1;w[i]=r;last=(last+0.02*r)/1.02;b[i]=last*3.5;}
    const src=ctx.createBufferSource();src.buffer=brown;src.loop=true;
    roarF=ctx.createBiquadFilter();roarF.type='lowpass';roarF.frequency.value=500;
    roarG=ctx.createGain();roarG.gain.value=0;
    src.connect(roarF);roarF.connect(roarG);roarG.connect(master);src.start();
    music(want);
  }
  function env(g,t,peak,att,dur){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);}
  function noise(dur:number,f0:number,f1:number,q:number,peak:number,type?:BiquadFilterType,useBrown?:boolean){
    if(!ctx)return;const t=ctx.currentTime;const s=ctx.createBufferSource();s.buffer=useBrown?brown:white;
    const f=ctx.createBiquadFilter();f.type=type||'bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
    const g=ctx.createGain();env(g,t,peak,dur*0.25,dur);s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+0.05);
  }
  function tone(fr:number,dur:number,peak:number,type?:OscillatorType,when?:number,fr1?:number){
    if(!ctx)return;const t=ctx.currentTime+(when||0);const o=ctx.createOscillator();o.type=type||'sine';
    o.frequency.setValueAtTime(fr,t);if(fr1)o.frequency.exponentialRampToValueAtTime(fr1,t+dur);
    const g=ctx.createGain();env(g,t,peak,0.012,dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.05);
  }
  /* ---- background music: an original laid-back surf groove, generated live ----
     A 16-step sequencer (look-ahead scheduling) plays drums, bass, offbeat guitar-ish chords and a sparse
     pentatonic lead over a 4-chord loop. Each surf spot has its own tempo, key and feel. */
  type Style={bpm:number,root:number,prog:number[][],snare:boolean,pad:boolean,lead:number};
  const STYLES:Record<string,Style>={
    sunset:{bpm:94,root:50,prog:[[0,4,7],[9,12,16],[5,9,12],[7,11,14]],snare:true,pad:false,lead:0.35},     /* D  Bm  G  A */
    lagoon:{bpm:112,root:52,prog:[[0,4,7],[5,9,12],[7,11,14],[9,12,16]],snare:true,pad:false,lead:0.45},    /* E  A  B  C#m */
    moon:{bpm:78,root:45,prog:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],snare:false,pad:true,lead:0.3},       /* Am F  C  G */
  };
  let mBus:GainNode|null=null,mF:BiquadFilterNode|null=null,style=STYLES.sunset,step=0,nextT=0,timer:any=0,want='sunset';
  const hz=(m:number)=>440*Math.pow(2,(m-69)/12);
  function mNote(fr:number,t:number,dur:number,peak:number,type:OscillatorType,cut:number,det=0){
    const o=ctx!.createOscillator();o.type=type;o.frequency.value=fr;o.detune.value=det;
    const f=ctx!.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;
    const g=ctx!.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(f);f.connect(g);g.connect(mBus!);o.start(t);o.stop(t+dur+0.05);}
  function mNoise(t:number,dur:number,fr:number,type:BiquadFilterType,peak:number){
    const sN=ctx!.createBufferSource();sN.buffer=white;const f=ctx!.createBiquadFilter();f.type=type;f.frequency.value=fr;
    const g=ctx!.createGain();g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    sN.connect(f);f.connect(g);g.connect(mBus!);sN.start(t,Math.random()*1.5);sN.stop(t+dur+0.02);}
  function kick(t:number){const o=ctx!.createOscillator();o.frequency.setValueAtTime(125,t);o.frequency.exponentialRampToValueAtTime(42,t+0.18);
    const g=ctx!.createGain();g.gain.setValueAtTime(0.9,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);o.connect(g);g.connect(mBus!);o.start(t);o.stop(t+0.32);}
  function playStep(st:number,t:number){
    const S=style,bar=Math.floor(st/16)%4,i=st%16,ch=S.prog[bar],sx=60/S.bpm/4;
    /* drums */
    if(i===0||i===10||(i===8&&!S.snare))kick(t);
    if(S.snare&&(i===4||i===12)){mNoise(t,0.16,1900,'bandpass',0.5);mNote(190,t,0.08,0.18,'triangle',2000);}
    if(!S.snare&&(i===4||i===12))mNoise(t,0.05,3200,'bandpass',0.18);                                   /* soft rim */
    if(i%2===0)mNoise(t,i%4===2?0.07:0.035,8000,'highpass',i%4===2?0.12:0.07);
    /* bass: root on the one, fifth and octave pick-ups */
    const r=S.root-12+ch[0];
    if(i===0)mNote(hz(r),t,sx*5,0.5,'triangle',700);
    if(i===6)mNote(hz(r+7),t,sx*2,0.32,'triangle',700);
    if(i===8)mNote(hz(r),t,sx*3,0.42,'triangle',700);
    if(i===14)mNote(hz(r+12),t,sx*1.5,0.28,'triangle',700);
    /* chords: offbeat "skank" stabs, or a long pad at night */
    if(S.pad){if(i===0)for(const n of ch){mNote(hz(S.root+n),t,sx*15,0.07,'sawtooth',900,-7);mNote(hz(S.root+n),t,sx*15,0.07,'sawtooth',900,7);}}
    else if(i===4||i===12||i===14&&bar%2===1)for(const n of ch)mNote(hz(S.root+12+n),t,sx*1.4,0.07,'sawtooth',2200,(n%2?6:-6));
    /* lead: sparse notes from the major/minor pentatonic over the chord */
    if(i%2===0&&Math.random()<S.lead*(i%4===0?1:0.5)){const pent=S.pad?[0,3,5,7,10]:[0,2,4,7,9];
      const n=S.root+24+pent[Math.floor(Math.random()*5)]+(Math.random()<0.3?-12:0);mNote(hz(n),t,sx*(Math.random()<0.4?3:1.6),0.09,'triangle',3000);}
  }
  /* recorded tracks per spot (ElevenLabs); spots without one keep the generated groove */
  const TRACKS:Record<string,string>={sunset:sunsetTrack,lagoon:lagoonTrack,moon:moonTrack};
  const bufs:Record<string,Promise<AudioBuffer>>={};
  const VOLS=[0,0.35,0.7,1];let mVol=(()=>{const v=+(localStorage.getItem('surfit.musicvol.v1')??2);return v>=0&&v<=3?v:2;})(),mOut:GainNode|null=null;
  let tSrc:AudioBufferSourceNode|null=null,tGain:GainNode|null=null,genOn=false,tId='';
  function loadTrack(id:string){
    if(!bufs[id]){const u=TRACKS[id];
      const bytes=u.startsWith('data:')?Promise.resolve(Uint8Array.from(atob(u.slice(u.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer):fetch(u).then(r=>r.arrayBuffer());
      bufs[id]=bytes.then(b=>new Promise<AudioBuffer>((ok,no)=>ctx!.decodeAudioData(b,ok,no)));}
    return bufs[id];}
  function tick(){if(!ctx||!mBus||!genOn)return;const ahead=ctx.currentTime+0.15;
    while(nextT<ahead){playStep(step,Math.max(nextT,ctx.currentTime));nextT+=60/style.bpm/4;step=(step+1)%64;}}
  function music(id:string){want=id;if(!ctx)return;
    if(tSrc&&tId===id)return;  /* same spot picked again: keep the song going */
    if(!mBus){mBus=ctx.createGain();mBus.gain.value=0.0001;mF=ctx.createBiquadFilter();mF.type='lowpass';mF.frequency.value=12000;
      mOut=ctx.createGain();mOut.gain.value=VOLS[mVol];mBus.connect(mF);mF.connect(mOut);mOut.connect(master);nextT=ctx.currentTime+0.1;timer=setInterval(tick,40);}
    const t=ctx.currentTime;mBus.gain.cancelScheduledValues(t);mBus.gain.setTargetAtTime(0.0001,t,0.15);
    if(tSrc&&tGain){const s=tSrc,g=tGain;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0.0001,t,0.2);setTimeout(()=>{try{s.stop();}catch(e){}s.disconnect();g.disconnect();},1200);tSrc=null;tGain=null;}
    if(TRACKS[id]){genOn=false;
      loadTrack(id).then(buf=>{if(want!==id||!ctx||tSrc)return;
        const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;const g=ctx.createGain();g.gain.value=0.0001;
        s.connect(g);g.connect(mF!);s.start();g.gain.setTargetAtTime(0.6,ctx.currentTime,0.5);tSrc=s;tGain=g;tId=id;}).catch(()=>{});
      return;}
    setTimeout(()=>{if(want!==id)return;genOn=true;style=STYLES[want]||STYLES.sunset;step=0;nextT=ctx!.currentTime+0.05;mBus!.gain.setTargetAtTime(0.6,ctx!.currentTime,0.6);},450);}
  const chime=lv=>[0,4,7,12].forEach((st,i)=>tone(523.25*Math.pow(2,(st+Math.min(lv,7)*2)/12),0.32,0.12,'triangle',i*0.07));
  return{
    init,
    pause(h){if(!ctx)return;try{h?ctx.suspend():ctx.resume();}catch(e){}},
    toggle(){on=!on;if(master)master.gain.value=on?0.8:0;return on;},
    update(h,barrel,size){if(!ctx)return;const t=ctx.currentTime;
      roarF.frequency.setTargetAtTime(barrel?230:320+h*650*size,t,0.25);
      roarG.gain.setTargetAtTime(barrel?0.85:0.22+0.3*h*size,t,0.3);
      if(mF)mF.frequency.setTargetAtTime(barrel?600:12000,t,0.3);},  /* music sounds muffled inside the tube */
    music,
    /* music volume 0 (off) to 3, saved; sound effects are unaffected */
    musicVol(v?:number){if(v!==undefined){mVol=v;try{localStorage.setItem('surfit.musicvol.v1',String(v));}catch(e){}if(mOut&&ctx)mOut.gain.setTargetAtTime(VOLS[v],ctx.currentTime,0.05);}return mVol;},
    whoosh(){noise(0.32,700,2800,1.4,0.32);},
    air(){noise(0.6,400,3200,0.9,0.3);},
    land(){tone(150,0.25,0.45,'sine',0,55);noise(0.45,2200,400,0.7,0.35);},
    bonk(){tone(240,0.16,0.25,'square',0,90);},
    crash(){noise(1.3,2600,180,0.5,0.7,'lowpass',true);tone(95,0.7,0.45,'sine',0,38);},
    tube(){noise(1.1,250,1400,0.7,0.35);tone(110,0.9,0.18,'sine',0,70);},
    chime,
    pick(n){tone(700*Math.pow(1.06,n%12),0.16,0.16,'triangle',0,1400*Math.pow(1.06,n%12));},
    cheer(){noise(1.7,800,1500,0.35,0.22);chime(5);}
  };
})();
