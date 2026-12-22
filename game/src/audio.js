// Tiny WebAudio synth: engine hum, pickup chime, boost whoosh, fanfare.
// No audio files, no network; starts only after a user gesture.
export class KartAudio{
  constructor(){this.ctx=null;this.engine=null;}
  unlock(){
    if(this.ctx)return;
    try{
      this.ctx=new (window.AudioContext||window.webkitAudioContext)();
      const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();
      osc.type='sawtooth';osc.frequency.value=55;gain.gain.value=0;
      const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;
      osc.connect(filter).connect(gain).connect(this.ctx.destination);osc.start();
      this.engine={osc,gain};
    }catch{/* audio is a garnish, never a blocker */}
  }
  setEngine(speedRatio,racing){
    if(!this.engine)return;
    const t=this.ctx.currentTime;
    this.engine.osc.frequency.setTargetAtTime(55+speedRatio*165,t,.08);
    this.engine.gain.gain.setTargetAtTime(racing?.028:0,t,.12);
  }
  blip(freq,dur=.14,type='sine',vol=.12,slide=0){
    if(!this.ctx)return;
    const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+dur);
  }
  pickup(){this.blip(880,.12,'sine',.14);setTimeout(()=>this.blip(1320,.16,'sine',.14),70);}
  boost(){this.blip(220,.45,'sawtooth',.1,760);}
  shield(){this.blip(520,.3,'triangle',.13,380);}
  pod(){this.blip(300,.18,'square',.08,-160);}
  spin(){this.blip(700,.5,'square',.09,-560);}
  count(final){this.blip(final?1046:523,final?.5:.18,'square',.13);}
  fanfare(){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>this.blip(f,.34,'triangle',.15),i*150));}
}
