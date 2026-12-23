(function(){
  class MetroAudio {
    constructor(){this.ctx=null;this.master=null;this.musicGain=null;this.sfxGain=null;this.musicTimer=null;this.step=0;this.muted=false;this.musicOn=true;this.sfxOn=true;this.started=false;this.volume=.7}
    init(){if(this.ctx)return;try{this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.musicGain=this.ctx.createGain();this.sfxGain=this.ctx.createGain();this.musicGain.gain.value=.18;this.sfxGain.gain.value=.45;this.master.gain.value=.7;this.musicGain.connect(this.master);this.sfxGain.connect(this.master);this.master.connect(this.ctx.destination);this.started=true}catch(e){this.started=false;this.volume=.7}}
    resume(){this.init();if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume()}
    tone(freq,dur=.12,type='sine',gain=.15,when=0,bus='sfx'){if(!this.ctx||this.muted||(!this.sfxOn&&bus==='sfx')||(!this.musicOn&&bus==='music'))return;const now=this.ctx.currentTime+when,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,now);g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(Math.max(.0001,gain),now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+dur);o.connect(g);g.connect(bus==='music'?this.musicGain:this.sfxGain);o.start(now);o.stop(now+dur+.03)}
    noise(dur=.1,gain=.12,when=0){if(!this.ctx||this.muted||!this.sfxOn)return;const n=this.ctx.createBufferSource(),b=this.ctx.createBuffer(1,this.ctx.sampleRate*dur,this.ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);n.buffer=b;const f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();f.type='bandpass';f.frequency.value=850;g.gain.value=gain;n.connect(f);f.connect(g);g.connect(this.sfxGain);n.start(this.ctx.currentTime+when)}
    menu(){this.resume();this.stopMusic();this.playLoop('menu')}
    startDrive(){this.resume();this.stopMusic();this.playLoop('drive');this.tone(220,.28,'sawtooth',.22);this.tone(330,.32,'sine',.12,.08)}
    playLoop(kind){if(!this.ctx||this.musicTimer)return;const notes=kind==='menu'?[220,277,330,277]:[110,138,165,138,123,147,185,147];const interval=kind==='menu'?620:460;this.step=0;this.musicTimer=setInterval(()=>{if(!this.ctx||this.muted||!this.musicOn)return;const n=notes[this.step++%notes.length];this.tone(n,.38,'triangle',kind==='menu'?.035:.025,0,'music');if(kind==='drive')this.tone(n*2,.18,'sine',.012,.12,'music')},interval)}
    stopMusic(){if(this.musicTimer){clearInterval(this.musicTimer);this.musicTimer=null}}
    stationApproach(){this.tone(660,.12,'sine',.12);this.tone(880,.18,'sine',.1,.14)}
    brake(hard=false){this.noise(hard?.32:.18,hard?.28:.14);this.tone(hard?130:190,.16,'sawtooth',hard?.2:.08)}
    door(ok=true){if(ok){this.tone(520,.1,'square',.1);this.tone(740,.18,'sine',.1,.1)}else{this.tone(150,.14,'square',.16);this.tone(100,.2,'square',.1,.13)}}
    score(good=true){this.tone(good?523:220,.16,'sine',.12);this.tone(good?659:185,.2,'sine',.11,.12);if(good)this.tone(784,.22,'sine',.1,.25)}
    finish(score=0){this.stopMusic();if(score>=80){this.tone(523,.18,'sine',.13);this.tone(659,.18,'sine',.13,.12);this.tone(784,.3,'sine',.13,.24)}else{this.tone(330,.25,'triangle',.1);this.tone(247,.3,'triangle',.1,.18)}}
    setMuted(v){this.muted=!!v;if(this.master)this.master.gain.value=this.muted?0:(this.volume ?? .7)}
    setVolume(v){this.volume=Math.max(0,Math.min(1,Number(v)||0));if(this.master&&!this.muted)this.master.gain.value=this.volume}
    setMusic(v){this.musicOn=!!v}
    setSfx(v){this.sfxOn=!!v}
    toggle(){this.setMuted(!this.muted);return this.muted}
  }
  window.metroAudio=new MetroAudio();
})();
