import {timbreFor,buildCycle} from './engine-timbre.js'
// No network assets. Keep a single live pair of phase-locked loops.
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
function seededRandom(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
}
function noiseBuffer(ctx) {
  const n=Math.round(ctx.sampleRate*2.36),buf=ctx.createBuffer(2,n,ctx.sampleRate);
  const rand=seededRandom(1729);
  for(let c=0;c<2;c++){
    const x=buf.getChannelData(c);
    for(let i=0;i<n;i++)x[i]=rand();
  }
  return buf;
}

export class RaceAudio {
  constructor(){
    this.profile=timbreFor(1,0);this.pressure=0;this.load=0;this.liftAt=-1;this.lastGas=0;this.lastRpm=0
    this.on=true;this.active=false;this.hidden=false;this.lastGear=0;
    this.lastHit=-1;this.lastShift=-1;this.tail=0;this.timer=0;
    this.suspendPending=false;this.lastUpdate=-1;this.failed=false;
    if(typeof document!=='undefined'){
      const changed=()=>{
        this.hidden=!!(document.hidden||this.minimized);
        this._gate();
      };
      document.addEventListener('visibilitychange',changed);
      window.addEventListener('gamevisibility',e=>{this.minimized=!!e.detail?.hidden;changed()});
      changed();
    }
  }
  _gain(value,to){
    const g=this.ctx.createGain();g.gain.value=value;g.connect(to);return g;
  }
  _filter(type,f,q,to){
    const node=this.ctx.createBiquadFilter();
    node.type=type;node.frequency.value=f;node.Q.value=q;node.connect(to);return node;
  }
  _loop(buffer,to,offset=0){
    const source=this.ctx.createBufferSource();
    source.buffer=buffer;source.loop=true;source.connect(to);source.start(0,offset);
    return source;
  }
  setCar(model,tier=0){
    const profile=timbreFor(model,tier)
    if(profile===this.profile)return
    this.profile=profile
    this.lastRpm=this.lastGear=this.lastGas=this.load=this.pressure=0
    this.lastShift=this.liftAt=-1
    if(this.ctx&&!this.failed&&this.ctx.state!=='closed')this._replaceVoice()
  }
  _replaceVoice(){
    const ctx=this.ctx,p=this.profile
    const ex=buildCycle(ctx,p,false),air=buildCycle(ctx,p,true)
    for(const source of [this.crank,this.airbox])if(source){
      try{source.stop()}catch{}
      source.disconnect()
    }
    this.crank=this._loop(ex,this.exFilter)
    this.airbox=this._loop(air,this.inFilter,.012)
    this.body.frequency.value=p.body*1.54
    this.body.gain.value=2.7+p.litres*.72
    this.airPeak.frequency.value=430+2.7*p.body
    this.airPeak.gain.value=1.65+p.air*1.5
    this.gearCut.gain.cancelScheduledValues(ctx.currentTime)
    this.gearCut.gain.setValueAtTime(1,ctx.currentTime)
  }
  _create(provided=null){
    const API=window.AudioContext||window.webkitAudioContext
    if(!API&&!provided){this.failed=true;return}
    const ctx=this.ctx=provided||new API({latencyHint:'interactive'});
    this.master=this._gain(0,ctx.destination);
    // A gentle high-pass keeps the deep idle from rattling small speakers.
    const output=this._filter('highpass',42,.1,this.master);
    this.drive=this._gain(0,output);
    this.effects=this._gain(.87,output);
    this.gearCut=this._gain(1,this.drive);
    this.engine=this._gain(.085,this.gearCut);
    this.induction=this._gain(.02,this.gearCut);
    this.body=this._filter('peaking',178,.83,this.engine)
    this.airPeak=this._filter('peaking',880,1.14,this.induction)
    this.exFilter=this._filter('lowpass',720,-1.7,this.body)
    this.inFilter=this._filter('lowpass',1210,-2.2,this.airPeak)
    this._replaceVoice()
    this.noise=noiseBuffer(ctx)
    this.breath=this._gain(0,this.drive)
    this.throat=this._filter('bandpass',1100,1.4,this.breath)
    this._loop(this.noise,this.throat,.17)
    this.chuff=this._gain(0,this.drive)
    this.chest=this._filter('bandpass',152,.86,this.chuff)
    this._loop(this.noise,this.chest,.336)
    this.turbine=this._gain(0,this.drive)
    this.compressor=this._filter('bandpass',1610,7.6,this.turbine)
    this._loop(this.noise,this.compressor,.808)
    this.whine=this._gain(0,this.drive)
    this.rotor=ctx.createOscillator()
    this.rotor.type='sine';this.rotor.frequency.value=750
    this.rotor.connect(this.whine);this.rotor.start()
    this.wind=this._gain(0,this.drive);
    this.windTone=this._filter('bandpass',460,.66,this.wind);
    this._loop(this.noise,this.windTone,.37);
    this.tires=this._gain(0,this.drive);
    this.skid=this._filter('bandpass',955,4.8,this.tires);
    this.scrub=this._filter('bandpass',1580,1.53,this.tires);
    this._loop(this.noise,this.skid,.07);this._loop(this.noise,this.scrub,1.21);
    this.gravel=this._gain(0,this.drive);
    this._loop(this.noise,this._filter('bandpass',255,.76,this.gravel),1.79);
  }
  unlock(){
    if(this.failed||!this.on||this.hidden)return;
    if(!this.ctx){
      try{this._create()}catch(e){
        this.failed=true;
        try{this.ctx?.close()?.catch(()=>{})}catch{}
        this.ctx=null;return;
      }
    }
    this._gate(true);
  }
  enable(on){
    this.on=!!on;
    if(this.on)this.unlock();
    else this._gate();
  }
  _wake(){
    clearTimeout(this.timer);this.timer=0;
    if(this.ctx.state!=='running'||this.suspendPending){
      this.suspendPending=false;
      try{this.ctx.resume().catch(()=>{})}catch{}
    }
  }
  _sleep(delay){
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>{
      const c=this.ctx;
      if(!c||c.state==='closed'||(this.on&&!this.hidden&&this.active))return;
      if(this.on&&!this.hidden&&c.state==='running'&&c.currentTime+.02<this.tail){
        this._sleep((this.tail-c.currentTime)*1000+75);return;
      }
      if(c.state==='running'){
        this.suspendPending=true;
        try{c.suspend().catch(()=>{})}catch{}
      }
    },delay);
  }
  _gate(gesture=false){
    const c=this.ctx;if(!c||c.state==='closed')return;
    const t=c.currentTime,audible=this.on&&!this.hidden;
    const live=audible&&this.active;
    if(audible&&(gesture||live))this._wake();
    this.master.gain.setTargetAtTime(audible?.70:0,t,.014);
    this.drive.gain.setTargetAtTime(live?1:0,t,live?.055:.021);
    if(!live){
      this._sleep(audible?Math.max(260,(this.tail-t)*1000+60):120);
      this.lastGear=0;this.pressure=0;this.load=0;this.lastGas=0;this.lastRpm=0
    }
    this.lastUpdate=-1;
  }
  update(dt,state){
    if(!state)return;
    if(this.active!==!!state.active){this.active=!!state.active;this._gate();}
    const c=this.ctx;
    if(!this.active||!this.on||this.hidden||!c||c.state==='closed')return;
    const t=c.currentTime;
    if(t-this.lastUpdate<.016)return;
    this._frame(t,clamp(t-this.lastUpdate,.001,.1),state)
    this.lastUpdate=t
  }
  _frame(t,dt,state){
    const p=this.profile
    const {speed=0,rpm=1000,gear=0,throttle=0,slip=0,offroad=false,nitro=0,brake=false,transmission='DCT',shiftTime=.08}=state
    const gas=brake?0:clamp(throttle)
    const rev=clamp((rpm-920)/6860),v=clamp(speed/64)
    const moving=clamp(speed/4),sliding=clamp(slip)*moving
    const rough=offroad?moving*(.34+.66*v):0
    const flutter=.5*Math.sin(t*18.1)+.3*Math.sin(t*37.5)+.2*Math.sin(t*89.4)
    const up=gear>this.lastGear
    const shift=gear>0&&this.lastGear>0&&gear!==this.lastGear&&speed>4&&t-this.lastShift>.115
    const release=this.lastGas>.65&&gas<.2&&t-this.liftAt>.24
    const to=(param,val,relax=.055)=>param.setTargetAtTime(val,t,relax)
    const loadGoal=gas*(.26+.74*clamp(rev*1.72))*(nitro>0?1.12:1)
    this.load+=(loadGoal-this.load)*(1-Math.exp(-dt/(gas?.054:.09)))
    const pressure=Math.pow(clamp((rev-.13)*1.95),.8)*this.load
    this.pressure+=(pressure-this.pressure)*(1-Math.exp(-dt/(pressure>this.pressure?p.delay:.105)))
    const boost=this.pressure,load=this.load
    const rpmAcoustic=840+(p.limit-840)*clamp((rpm-1020)/6770,0,1.045)
    const rate=rpmAcoustic/2400*(1+(.003+p.rough*.028*(1-rev))*flutter)
    const resonant=clamp((rev-.50)*3.1),attack=p.rasp*.55+p.air*.45
    const rumble=(.94+.06*Math.sin(t*(18+p.body*.037)))*(1+.13*Math.sin(t*39.1))
    if(shift){
      this.lastShift=t
      const g=this.gearCut.gain,cut=clamp(shiftTime,.044,.145)
      g.cancelScheduledValues(t);g.setTargetAtTime(up?(transmission==='AT'?.62:.31):.67,t,.006)
      g.setTargetAtTime(1,t+cut*(up?.82:.39),.024)
      this._burst(t,.062+cut*.47,up?215+p.body:383+p.body,.85,(.16+.174*gas)*(1+.28*p.rasp),this.drive)
      this._note(t,up?118+p.litres*9:91,up?57:78,.1,.023+.024*gas,this.drive)
      if(!up){
        // A short throttle blip follows a driver or assisted downshift.
        this._burst(t,.116,p.body*4.3,1.33,.143*p.air,this.drive)
        this._note(t,Math.max(48,this.lastRpm*p.cyl/120),Math.max(65,rpmAcoustic*p.cyl/120),.105,.037,this.drive)
      }else if(transmission==='DCT'&&load>.38&&p.runout>.1){
        this._burst(t+.023,.154,p.body*1.96,.84,.601*p.runout*load,this.drive)
        this._burst(t+.042,.061,1020+p.body,.71,.194*p.runout*load,this.drive)
      }
    }
    if((release||shift&&up)&&boost>.105){
      this.liftAt=t
      const power=boost*p.dump*(release?1:.46)
      this._burst(t+.009,.235+p.delay*1.26,1710+p.spool*.53,1.03,.49*power,this.drive)
      this._burst(t+.048,.21+p.delay*.97,1030+p.body,2.33,.35*power,this.drive)
      if(release&&p.dump>.63){
        for(let j=0;j<3;j++)this._burst(t+.072+j*(.044+p.delay*.13),.068,1840+p.spool*.29-280*j,3.5,.185*power/(1+j*.48),this.drive)
      }
      this.pressure*=release?.38:.73
    }
    if(release&&rev>.41&&p.runout>.1){
      this._burst(t+.082,.122,194+p.body,1.14,.52*rev*p.runout,this.drive)
      if(p.runout>.48){
       this._burst(t+.162,.082,318,1.28,.324*rev*p.runout,this.drive)
       this._burst(t+.213,.053,535,.85,.17*rev*p.runout,this.drive)
      }
    }
    this.lastGear=gear;this.lastGas=gas;this.lastRpm=rpmAcoustic
    to(this.crank.playbackRate,rate,shift?.019:.031)
    to(this.airbox.playbackRate,rate*(1.0001+.00014*Math.sin(t*4)),shift?.021:.034)
    to(this.engine.gain,(.117+.119*load+.031*rev)*(.89+.215*p.rasp)*(1+.028*flutter),.037)
    to(this.induction.gain,(.014+.109*load+.055*resonant*gas)*p.air,.036)
    to(this.chuff.gain,(.029+.172*load+.073*rev)*attack*rumble,.028)
    to(this.chest.frequency,81+p.body*.42+(108+51*p.rasp)*rev,.033)
    to(this.exFilter.frequency,395+p.body*1.1+rev*(724+644*p.rasp)+load*552)
    to(this.inFilter.frequency,573+p.body*1.62+load*1310+rev*1720)
    to(this.throat.frequency,465+p.body*1.85+rev*746+load*655)
    to(this.breath.gain,(.005+.173*load+.069*boost)*p.air*(.95+.05*flutter),.043)
    const whirl=clamp(.54*rev+.46*boost)
    to(this.compressor.frequency,718+p.spool*whirl,.098)
    to(this.turbine.gain,p.turbo*(.016*load+.167*boost),.047)
    to(this.rotor.frequency,535+p.spool*whirl+.7*flutter,.11)
    to(this.whine.gain,.0062*p.turbo*boost*boost,.063)
    to(this.wind.gain,.035*v+.136*v*v+(nitro>0?.22:0));
    to(this.windTone.frequency,405+512*v+(nitro>0?860:0),.13);
    to(this.tires.gain,Math.pow(sliding,1.33)*(offroad?.25:.36),.036);
    to(this.skid.frequency,691+540*sliding+139*v+99*flutter,.022);
    to(this.scrub.frequency,1436+360*sliding+135*Math.sin(23*t),.034);
    to(this.gravel.gain,rough*(.46+.12*flutter),.032);
  }
  _note(t,start,end,duration,level,dest=this.effects){
    const c=this.ctx,osc=c.createOscillator(),g=this._gain(0,dest);
    osc.type='sine';osc.frequency.setValueAtTime(start,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.005);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(g);osc.start(t);osc.stop(t+duration+.008);
    osc.onended=()=>{osc.disconnect();g.disconnect()};
  }
  _burst(t,duration,freq,q,level,dest=this.effects){
    const c=this.ctx,src=c.createBufferSource(),g=this._gain(0,dest);
    src.buffer=this.noise;const filter=this._filter('bandpass',freq,q,g);
    filter.frequency.setValueAtTime(freq,t);
    filter.frequency.exponentialRampToValueAtTime(freq*.55,t+duration);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.003);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    src.connect(filter);src.start(t,(t*.347)%1.9);src.stop(t+duration+.008);
    src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect()};
  }
  cue(type,strength=1){
    const c=this.ctx;
    if(!c||!this.on||this.hidden||c.state==='closed'||!(strength>0))return;
    const t=c.currentTime,s=clamp(strength);
    if(type==='hit'&&t-this.lastHit<.11)return;
    this._wake();
    let tail=.24;
    const ping=(offset,f,length,vol)=>{
      this._note(t+offset,f*1.001,f,length,vol*s);
      this._note(t+offset,f*2.003,f*2,length*.69,.128*vol*s);
    };
    switch(type){
      case 'ready':ping(0,740,.14,.048);ping(.082,1108,.24,.049);tail=.36;break;
      case 'nitro':
        this._burst(t,.88,2160,.74,.52*s,this.drive);
        this._burst(t+.03,.71,397,.62,.72*s,this.drive);
        this._note(t,118,43,.68,.19*s,this.drive);tail=.92;break;
      case 'count':ping(0,490,.195,.146);break;
      case 'go':ping(0,784,.408,.155);ping(.033,1174.66,.322,.074);tail=.48;break;
      case 'lap':ping(0,659.25,.223,.113);ping(.092,987.77,.328,.103);tail=.47;break;
      case 'finish':
        [523.25,659.25,783.99,1046.5].forEach((f,i)=>ping(.106*i,f,i===3?.59:.332,.111));
        ping(.319,783.99,.477,.052);tail=.996;break;
      case 'land':
        this._note(t,92,38,.19,.29*s);
        this._burst(t+.014,.15,245,.82,.65*s);tail=.22;break;
      case 'hit':
        this.lastHit=t;
        this._note(t,145,42,.269,.262*s);
        this._burst(t,.181,426,.83,.97*s);
        this._burst(t+.011,.126,2240,1.77,.34*s);
        this._burst(t+.046,.221,156,.72,.49*s);tail=.31;break;
      case 'ui':this._note(t,643,865,.09,.079*s);break;
    }
    this.tail=Math.max(this.tail,t+tail);
    if(!this.active)this._sleep((this.tail-t)*1000+80);
  }
}
