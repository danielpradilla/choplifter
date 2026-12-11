const BASE = {x:0,y:225};
const CAMPS = [{x:510,y:211},{x:1050,y:183},{x:1680,y:216}];
const PATROLS = [235,740,897,1225,1420,1550];
const SEATS = 4;
const SKID = 13;
const PULSE = 107;
const clamp = (x,lo,hi) => Math.min(hi, Math.max(lo,x));

class Flight {
  constructor() {
    this.time = this.saved = this.cooldown = this.crash = this.transfer = 0;
    this.lives = 3;
    this.passengers = [];
    this.camps = CAMPS.map((site,i)=>({...site,id:i+1,waiting:SEATS}));
    this.sites = [BASE,...this.camps];
    this.drones = PATROLS.map((x,i)=>({home:x,stun:0,phase:i*5,high:i%2===1}));
    this.reset();
  }

  reset(){
    this.x = BASE.x;
    this.y = BASE.y-SKID;
    this.vx = this.vy = this.rope = this.transfer = 0;
    this.facing = 1;
    this.landed = BASE;
    this.pickup = null;
  }

  get target() {
    const site = this.site;
    if(this.passengers.length === SEATS || (site === BASE && this.passengers.length)) return BASE;
    if(site?.waiting) return site;
    return this.camps.find(c=>c.waiting) || BASE;
  }

  get site() {
    return this.sites.find(c=>Math.abs(c.x-this.x)<=53 && this.y<=c.y-SKID+.01);
  }

  step(dt,keys,event) {
    if(this.over) return;
    this.time += dt;
    this.cooldown = Math.max(0,this.cooldown-dt);
    if(this.crash>0){
      this.crash-=dt;
      if(this.crash<=0) {
        if(this.lives===0) this.over='lost';
        else this.reset();
      }
      return;
    }
    const site = this.site;
    const winch = site?.waiting && this.passengers.length<SEATS && keys.has('Space') && !this.landed;
    let dx = Number(keys.has('ArrowRight')||keys.has('KeyD')) - Number(keys.has('ArrowLeft')||keys.has('KeyA'));
    let dy = Number(keys.has('ArrowDown')||keys.has('KeyS')) - Number(keys.has('ArrowUp')||keys.has('KeyW'));
    if(winch) {
      this.vx = this.vy = dx = dy = 0;
      this.rope = Math.min(site.y-this.y-SKID,this.rope+dt*156);
    } else {
      this.rope=Math.max(0,this.rope-dt*210);
    }
    if (this.landed && (dy<0 || dx)) {
      this.landed = null;
      this.vy = -42;
      this.y -= 1;
    }
    if(!this.landed) {
      this.vx += (dx*122-this.vx)*(1-Math.exp(-dt*(dx?5:8)));
      this.vy += (dy*79-this.vy)*(1-Math.exp(-dt*7));
      if(dx) this.facing = dx;
      this.x = clamp(this.x+this.vx*dt,-50,CAMPS.at(-1).x+51);
      this.y = Math.max(59,this.y+this.vy*dt);
      for(const pad of this.sites){
        // Ease low approaches up to the cliff top before the skids reach the rock.
        const offset=this.x-pad.x;
        const gap=Math.max(0,-offset-132,offset-94);
        this.y=Math.min(this.y,pad.y-SKID+gap*.75);
        if(Math.abs(offset)>53 || this.y+SKID<pad.y) continue;
        this.landed=pad;
        this.y=pad.y-SKID;
        this.vx=this.vy=0;
        event('land');
      }
    }
    const pickup = winch && this.rope>=site.y-this.y-SKID ? site : this.landed;
    if(this.pickup!==pickup) this.transfer=0;
    this.pickup=pickup;
    if (pickup===BASE && this.passengers.length){
      this.transfer+=dt/.36;
      if(this.transfer>=1){
        this.transfer=0;
        this.passengers.pop();
        this.saved++;
        event('save');
        if(this.saved===this.camps.length*SEATS) this.over='won';
      }
    } else if(pickup?.waiting && this.passengers.length<SEATS){
      this.transfer += dt/(this.landed ? .5 : .78);
      if(this.transfer>=1){
        this.transfer=0;
        this.passengers.push(pickup);
        pickup.waiting--;
        event('board');
      }
    }
    const firing = keys.has('KeyX') && !this.cooldown;
    if(firing){
      this.cooldown=3;
      event('pulse');
    }
    let hit = this.y+SKID>254;
    for(const d of this.drones){
      const phase = d.phase + this.time*(1.15+this.saved*.022);
      d.x=d.home+Math.sin(phase*.61)*55;
      d.y=(d.high?107:142)+Math.sin(phase)*(d.high?53:61);
      d.stun=Math.max(0,d.stun-dt);
      if(firing && Math.hypot(d.x-this.x,d.y-this.y)<PULSE) d.stun=4;
      if(!d.stun && Math.abs(this.x-d.x)<27 && Math.abs(this.y-d.y)<15) hit=true;
    }
    if(hit){
      this.lives--;
      this.crash=1.35;
      for(const camp of this.passengers) camp.waiting++;
      this.passengers.length=0;
      event('crash');
    }
  }
}

if (typeof module !== "undefined") module.exports = {Flight, BASE};
