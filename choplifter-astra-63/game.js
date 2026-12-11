const $ = id => document.getElementById(id);
const width = () => round(320 * innerWidth/innerHeight);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer:coarse),(max-width:700px)');
$('title').append(wordmark());

function rotor() {
  const {canvas,box} = surface(114,6);
  box(0,1,114,2,ink); box(1,1,51,1,'#746584'); box(62,1,50,1,'#746584');
  box(52,0,10,5,ink); box(54,0,6,1,'#ffe791'); box(55,1,4,2,ember);
  for(let x of [1,109]) box(x,1,4,2,'#ffbd40');
  return canvas;
}

const keys = new Set();
const clock = time => [Math.floor(time/60),Math.floor(time%60)].map(n=>String(n).padStart(2,'0')).join(':');
let best;
try { best = Number(localStorage.getItem('skyhook-time')); } catch {}
if(best) $('best').textContent=clock(best);
let audio, master, engine, muted=false;
function soundOn() {
  if(!window.AudioContext) return;
  if(!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    engine=audio.createGain();
    engine.gain.value=0;
    engine.connect(master);
    for(const hz of [48,58,96]) {
      const wave=audio.createOscillator();
      wave.type='triangle';
      wave.frequency.value=hz;
      wave.connect(engine);
      wave.start();
    }
  }
  audio.resume();
  master.gain.value=muted?0:.36;
}
function tone(start,end,duration,delay=0,type='square') {
  if(!audio||muted) return;
  const t=audio.currentTime+delay, osc=audio.createOscillator(), gain=audio.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(start,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  gain.gain.setValueAtTime(.16,t);
  gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t+duration);
}

function controls(scene) {
  const tips=$('instructions').querySelectorAll('dd');
  const desktopTips=Array.from(tips,tip=>tip.textContent);
  const updateTips=()=>{
    const labels=touch.matches ? [
      'Hold the direction buttons to fly. Release to hover.',
      'Hold Winch above a camp, or land to pick up hikers.',
      'Tap Pulse to stun nearby drones. Recharges in 3 seconds.'
    ] : desktopTips;
    labels.forEach((label,i)=>tips[i].textContent=label);
  };
  updateTips();
  touch.addEventListener('change',updateTips);
  $('start').onclick=()=>scene.startFlight();
  $('help').onclick=()=>scene.panel('help');
  $('pause').onclick=()=>scene.panel('pause');
  $('sound').onclick=()=>{
    muted=!muted;
    soundOn();
    $('sound').classList.toggle('silent',muted);
    $('sound').ariaLabel=muted?'Enable sound':'Mute sound';
    $('sound').title=$('sound').ariaLabel+' (M)';
    if(!muted) tone(600,850,.12);
    $('sound').blur();
  };
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    $('full').blur();
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { $('full').hidden=true; }
  };
  document.addEventListener('fullscreenchange',()=>{
    $('full').ariaLabel=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen';
  });
  $('panel').oncancel=e=>{ e.preventDefault(); $('continue').click(); };
  for(const button of document.querySelectorAll('[data-key]')){
    button.onpointerdown=e=>{
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      keys.add(button.dataset.key);
    };
    button.onlostpointercapture=()=>keys.delete(button.dataset.key);
    button.oncontextmenu=e=>e.preventDefault();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && scene.mode==='flying') scene.panel('pause');
  });
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    const key=e.code;
    if($('panel').open) {
      if(scene.mode==='pause' && key==='KeyP' && !e.repeat) $('continue').click();
      return;
    }
    if((key==='Enter'||key==='Space') && e.target.tagName==='BUTTON') return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(key)) e.preventDefault();
    if(e.repeat) return;
    if(key==='KeyM') $('sound').click();
    else if(key==='KeyF') $('full').click();
    else if(scene.mode==='title' && (key==='Enter'||key==='Space')) scene.startFlight();
    else if(scene.mode==='flying' && ['Escape','KeyP'].includes(key)) scene.panel('pause');
    else keys.add(key);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{
    keys.clear();
    if(scene.mode==='flying') scene.panel('pause');
  });
}

class Rescue extends Phaser.Scene {
  create() {
    const textures = {heli:helicopter,rotor,drone:droneArt,base:()=>landingSite(true),camp:()=>landingSite(false)};
    for(const [key,draw] of Object.entries(textures)) this.textures.addCanvas(key,draw());
    ['#ffd64b','#32e6cd','#ff6638','#91c4ff'].forEach((color,i)=>{
      for(const step of [0,1]) this.textures.addCanvas('person'+i+step,hiker(color,step));
    });
    this.landscape = [];
    this.backdrop();
    const body = this.add.image(-74,-28,'heli').setOrigin(0);
    this.blades = this.add.image(0,-24,'rotor');
    this.tail = this.add.image(-61,-7,'rotor').setScale(.158,.66);
    this.beacon = this.add.rectangle(-65,-20,3,2,0xff422e);
    this.ship = this.add.container(0,0,[body,this.blades,this.tail,this.beacon]).setDepth(5);
    this.fx = this.add.graphics().setDepth(6);
    this.world = this.add.container(0,0);
    [BASE,...CAMPS].forEach((site,i)=>{
      const sprite=this.add.image(site.x-120,site.y-95,i?'camp':'base').setOrigin(0);
      this.world.add(sprite);
      const label=this.add.text(site.x,site.y+17,i?'CAMP '+i:'BASE',{
        fontFamily:'Arcade, monospace',fontSize:'8px',color:'#fff1ae',stroke:'#17132d',strokeThickness:3
      }).setOrigin(.5);
      this.world.add(label);
    });
    this.hikers=CAMPS.map(()=>Array.from({length:SEATS},(_,i)=>{
      const person=this.add.image(0,0,'person'+i+'0').setOrigin(.5,1);
      this.world.add(person);
      return person;
    }));
    this.arrivals=Array.from({length:SEATS},()=>{
      const person=this.add.image(0,0,'person00').setOrigin(.5,1);
      this.world.add(person);
      return person;
    });
    this.drones=PATROLS.map(()=>{
      const sprite=this.add.image(0,0,'drone');
      this.world.add(sprite);
      return sprite;
    });
    controls(this);
    $('start').disabled = false;
    this.menu();
  }

  backdrop() {
    const w = this.scale.width;
    this.landscape.forEach(layer=>{
      const name=layer.texture.key;
      layer.destroy();
      this.textures.remove(name);
    });
    const playing=this.world?.visible;
    const layers = [sky(w),mountains(w,false),mountains(w,true),valley(w),foreground(w)];
    this.landscape = layers.map((canvas,i)=>{
      const key = 'layer'+i;
      if(i===1 || i===2){
        const strip=surface(w*2,320);
        strip.ctx.drawImage(canvas,0,0);
        strip.ctx.translate(w*2,0);
        strip.ctx.scale(-1,1);
        strip.ctx.drawImage(canvas,0,0);
        canvas=strip.canvas;
      }
      this.textures.addCanvas(key,canvas);
      return this.add.image(0,0,key).setOrigin(0).setDepth(i-10);
    });
    this.landscape[4].visible = !playing;
  }

  setPlaying(playing){
    keys.clear();
    this.fx.clear();
    this.ship.visible=true;
    this.landscape[4].visible=!playing;
    this.world.visible=playing;
    $('menu').hidden=$('record').hidden=playing;
    $('flight').hidden=$('pause').hidden=$('stats').hidden=!playing;
    if(engine) engine.gain.value=playing ? .085 : 0;
  }

  menu() {
    this.mode='title';
    this.setPlaying(false);
    this.landscape[1].x=this.landscape[2].x=0;
  }

  startFlight(){
    soundOn();
    this.mode='flying';
    this.flight=new Flight();
    this.setPlaying(true);
    this.look=.34;
    this.arrivals.forEach(p=>p.visible=false);
    this.lives=0;
    tone(330,392,.16); tone(660,660,.3,.1);
    this.drawFlight();
  }

  panel(mode){
    const help=mode==='help', pause=mode==='pause', won=mode==='won';
    this.mode=mode;
    keys.clear();
    if(engine) engine.gain.value=0;
    $('instructions').hidden=!(help||pause);
    $('result').hidden=help||pause;
    $('heading').textContent=help?'How to play':pause?'Paused':won?'Mission complete':'Mission failed';
    if(!help&&!pause){
      const f=this.flight;
      const record=won&&(!best||f.time<best);
      if(record){
        best=f.time;
        $('best').textContent=clock(best);
        try{localStorage.setItem('skyhook-time',String(best))}catch{}
      }
      $('result').textContent=f.saved+' of 12 rescued in '+clock(f.time)+'.'+(record?' New best time!':'');
      (won?[440,554,659,880]:[330,245,164]).forEach((n,i)=>tone(n,n,.4,i*.14));
    }
    $('continue').textContent=help?'Back':pause?'Resume':won?'Fly again':'Try again';
    $('secondary').hidden=help;
    $('continue').onclick=()=>{
      $('panel').close();
      if(help) this.menu();
      else if(pause){
        this.mode='flying';
        if(engine) engine.gain.value=.085;
        document.activeElement.blur();
      } else this.startFlight();
    };
    $('secondary').onclick=()=>{ $('panel').close(); this.menu(); };
    $('panel').showModal();
    $('continue').focus({preventScroll:true});
    $('panel').scrollTop=0;
  }

  effect(event){
    const f=this.flight;
    if(event==='land') tone(120,60,.13);
    if(event==='board') tone(380+90*f.passengers.length,920,.18);
    if(event==='save'){
      tone(600,600,.15);tone(900,900,.17,.07);
      const person=this.arrivals[f.saved%SEATS];
      person.departed=f.time;
      person.visible=true;
      person.startX=f.x;
    }
    if(event==='pulse') tone(940,100,.48,0,'sawtooth');
    if(event==='crash'){
      tone(146,22,.9,0,'sawtooth');
      this.cameras.main.shake(reduced?0:180,.007);
    }
  }

  drawFlight(){
    const f=this.flight, t=f.time, w=this.scale.width, target=f.target;
    const x=round(f.x),y=round(f.y), cam=round(x-w*this.look);
    this.world.x=-cam;
    this.ship.visible=f.crash<=0 && f.lives>0;
    this.ship.setPosition(x-cam,y).setScale(f.facing*.5,.5).setAngle(f.vx*.07);
    this.landscape[1].x=-round(max(0,cam)*.024);
    this.landscape[2].x=-round(max(0,cam)*.066);
    const g=this.fx;
    this.drones.forEach((sprite,i)=>{
      const d=f.drones[i];
      sprite.setPosition(round(d.x??d.home),round(d.y??142));
      sprite.alpha=d.stun ? .44 : 1;
      const px=sprite.x-cam, py=sprite.y;
      if(d.stun) {
        g.lineStyle(1,0x86feff,.9).strokeCircle(px,py,14+sin(t*12)*1.5);
      } else {
        g.fillStyle(0xff3c3c,.28+.22*sin(t*15)).fillRect(px-7,py,14,6);
        g.fillStyle(0xfff7c7).fillRect(px-2,py+1,4,2);
      }
    });
    if(f.rope>0 && !f.crash){
      const end=y+SKID+round(f.rope);
      g.fillStyle(0x161631).fillRect(x-cam-1,y+10,2,end-y-10);
      g.fillStyle(0xffcb33).fillRect(x-cam-3,end-4,6,3);
    }
    const step=floor(t*7)%2;
    f.camps.forEach((c,i)=>{
      this.hikers[i].forEach((person,j)=>{
        person.visible=j<c.waiting;
        if(!person.visible) return;
        let px=c.x+20-j*14, py=c.y;
        if(f.pickup===c && j===c.waiting-1){
          px+=(x-px)*min(1,f.transfer*3);
          py-=(c.y-y-4)*max(0,(f.transfer-.33)*1.5);
        }
        person.setTexture('person'+j+((step+j)%2)).setPosition(round(px),round(py));
      });
    });
    this.arrivals.forEach((person,i)=>{
      if(!person.visible) return;
      const age=(t-person.departed)/.99;
      person.visible=age<1;
      person.setTexture('person'+i+step).setPosition(round(person.startX-(person.startX+70)*age),BASE.y);
    });
    if(f.crash>0){
      const age=1.35-f.crash;
      for(let j=0;j<27;j++){
        const r=age*(j%6+2)*14;
        g.fillStyle([0xff703a,0xffdc51,0xffeeee][j%3],1-age*.74)
          .fillRect(round(x-cam+cos(j*42)*r),round(y+sin(j*42)*r+age*age*80),3,3);
      }
    } else {
      if(f.cooldown>2.54){
        const age=(3-f.cooldown)/.46;
        g.lineStyle(2,0x82ffff,1-age).strokeCircle(x-cam,y,PULSE*Math.sqrt(age));
        g.lineStyle(1,0xe1ffff,1-age).strokeCircle(x-cam,y,PULSE*age);
      }
      const mark=target.x-cam;
      const color=target===BASE?0x6fffe1:0xffd33f;
      g.fillStyle(color);
      if(mark<10||mark>w-10){
        const right=mark>w-10, a=right?w-6:6, b=a+(right?-7:7);
        g.fillTriangle(a,151,b,144,b,158);
      } else if(Math.abs(target.x-x)>53) {
        const y0=target.y-34+round(sin(t*4)*2);
        g.fillTriangle(mark-5,y0,mark+5,y0,mark,y0+6);
      } else if(target!==BASE&&!f.rope&&!f.landed){
        for(let i=y+18;i<target.y-4;i+=7)g.fillRect(x-cam,i,1,4);
      }
    }
    this.hud();
  }

  hud(){
    const f=this.flight, target=f.target, dist=round(target.x-f.x);
    if(this.lives!==f.lives){
      this.lives=f.lives;
      $('hearts').ariaLabel=f.lives+' lives';
      $('hearts').innerHTML=[0,1,2].map(i=>`<svg viewBox="0 0 13 12"><path fill="${i<f.lives?'#ff5639':'#665684'}" d="M1 2h1V1h3v1h1v1h1V2h1V1h3v1h1v1h1v3h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5v-1H4V9H3V8H2V7H1V6H0V3h1z"/><path fill="#ffc783" d="M2 3h2v1H3v1H2z"/></svg>`).join('');
    }
    const pulse=f.cooldown>0?Math.ceil(f.cooldown)+'s':'Ready';
    const label=target===BASE?'base':'camp '+target.id;
    let guide=(dist>0?'Right':'Left')+' to '+label+' · '+abs(dist)+' m';
    if(f.crash>0 || !f.lives) guide=f.lives?'Helicopter lost · Returning to base':'Helicopter lost';
    else if(f.landed===BASE&&f.passengers.length) guide='Unloading · Stay on the pad';
    else if(abs(dist)<=53){
      if(target===BASE) guide='Land at base to unload';
      else if(f.pickup===target) guide='Boarding · '+target.waiting+' waiting';
      else guide='Hold '+(touch.matches?'Winch':'Space')+' to lift or land';
    } else if(f.landed===BASE) guide='Fly right to '+label+' · '+dist+' m';
    const texts={saved:f.saved+'/12',aboard:f.passengers.length+'/4',clock:clock(f.time),pulse,guide};
    for(const [id,text] of Object.entries(texts)) if($(id).textContent!==text) $(id).textContent=text;
    const btn=document.querySelector('[data-key="KeyX"]');
    const caption=f.cooldown>0?pulse:'Pulse';
    if(btn.textContent!==caption) btn.textContent=caption;
    if(engine) engine.gain.value=f.crash?0:f.landed ? .07 : .105;
  }

  update(time,delta){
    if(width()!==this.scale.width) {
      this.scale.resize(width(),320);
      this.backdrop();
    }
    if(this.mode==='pause'||this.mode==='won'||this.mode==='lost') return;
    const w=this.scale.width;
    const t=time/1000;
    this.fx.clear();
    if(this.mode==='flying'){
      const dt=min(.05,delta/1000), f=this.flight;
      f.step(dt,keys,e=>this.effect(e));
      const direction=f.landed===BASE ? 1 : clamp(f.vx/95,-1,1);
      this.look+=(.5-.16*direction-this.look)*min(1,dt*3);
      this.drawFlight();
      if(f.over) this.panel(f.over);
    }else{
      const wave = reduced ? 0 : sin(t*2.4);
      const scale = min(w/162,1.46);
      this.ship.setPosition(w/2+9*scale, 167+wave*2).setScale(scale).setAngle(-4+wave);
      for(let i=0;i<13;i++){
        const x=((w*.084+i*119)%w), y=34+(i*57)%90;
        this.fx.fillStyle(0xfffce0, reduced ? .65 : .5+.5*sin(t*2+i)).fillRect(x-1,y,3,1).fillRect(x,y-1,1,3);
      }
      for(let i=0;i<35;i++){
        const x=round(w*.777+sin(i*124)*25), y=245+(i*13)%47;
        this.fx.fillStyle(0xffdf91,reduced ? .5 : .42+.42*sin(t*3+i*3)).fillRect(x,y,i%8+1,1);
      }
    }
    const spin = reduced && this.mode==='title'?0:t*37;
    this.blades.setScale(.89+.11*cos(spin),1);
    this.tail.rotation=spin*.7;
    this.beacon.visible = sin(t*5)>.3;
  }
}
new Phaser.Game({
  type:Phaser.CANVAS, parent:'scene', width:width(), height:320,
  pixelArt:true, backgroundColor:'#161640',scene:Rescue, banner:false,
  audio:{noAudio:true}
});
