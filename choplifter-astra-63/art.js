// All distances in the scene are in art pixels. Keep edges on that grid.
const ink = '#17142e', snow = '#fff4c9', ember = '#ff652e';
const {sin, cos, PI, round, floor, abs, min, max} = Math;

function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(w), round(h));
  }
  function line(x, y, u, v, color, size = 1) {
    const steps = max(1, abs(u-x), abs(v-y));
    for (let i = 0; i <= steps; i++)
      box(x + i*(u-x)/steps, y + i*(v-y)/steps, size, size, color);
  }
  function oval(x, y, w, h, color) {
    for (let i = -h; i <= h; i++) {
      const dx = round(w * Math.sqrt(1 - (i/(h+0.25))**2));
      box(x-dx, y+i, dx*2+1, 1, color);
    }
  }
  function poly(color, ...points) {
    const ys = points.filter((_,i) => i%2);
    for (let y = min(...ys); y < max(...ys); y++) {
      const xs = [];
      for (let i = 0, j = points.length-2; i < points.length; j = i, i += 2) {
        const y1 = points[i+1], y2 = points[j+1];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
          xs.push(round(points[i] + (y-y1)*(points[j]-points[i])/(y2-y1)));
      }
      xs.sort((a,b) => a-b);
      for (let i = 0; i < xs.length; i += 2) box(xs[i],y,xs[i+1]-xs[i],1,color);
    }
  }
  function ramp(top, bottom, stops) {
    const g = ctx.createLinearGradient(0,top,0,bottom);
    stops.forEach(([p,c]) => g.addColorStop(p,c));
    box(0,top,w,bottom-top,g);
  }
  return {canvas, ctx, box, line, oval, poly, ramp};
}

function randomSequence(seed) {
  return () => (seed = seed*16807 % 2147483647) / 2147483647;
}

function wordmark() {
  const glyphs = {
    S: ['0111111','1111111','1100000','1100000','1111110','0111111','0000011','0000011','1111111','1111110'],
    K: ['1100011','1100011','1100110','1101100','1111000','1111100','1101100','1100110','1100011','1100011'],
    Y: ['1100011','1100011','1100011','1100011','0110110','0011100','0011100','0011100','0011100','0011100'],
    H: ['1100011','1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011','1100011'],
    O: ['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110']
  };
  const {canvas,box} = surface(183,43);
  const mask = Array.from({length: 43}, () => []);
  for (const [i,letter] of [...'SKYHOOK'].entries()) {
    glyphs[letter].forEach((row, j) => {
      for (let y=j*3; y<j*3+3; y++) {
        for (let x=0; x<21; x++) {
          if(row[floor(x/3)] === '1') mask[4+y][5+i*24+x+floor((30-y)/5)] = true;
        }
      }
    });
  }
  const paint = fn => mask.forEach((row,y) => row.forEach((_,x) => fn(x,y)));
  paint((x,y) => box(x-4,y-3,8,12,'#130f2a'));
  paint((x,y) => box(x-2,y,4,7,'#713055'));
  paint((x,y) => box(x-2,y-2,5,7,'#201432'));
  paint((x,y) => box(x-1,y+1,2,3,'#ed4927'));
  const gold = ['#fffde5','#fff5bd','#ffeb9f','#ffe684','#ffdc62','#ffb733','#ffa82b','#ff9929','#ff8027','#ff7027'];
  paint((x,y) => {
    const color = !mask[y-1][x] ? '#fffed6' : !mask[y+1][x] ? '#ffb73c' :
      !mask[y][x-1] ? '#fff19c' : !mask[y][x+1] ? '#f57b28' : gold[floor((y-4)/3)];
    box(x,y,1,1,color);
  });
  return canvas;
}

function helicopter() {
  const {canvas,box,line,poly,oval} = surface(132,56);
  const red = '#ec3921', orange = '#ff7626', rust = '#a3262d', dark = '#412038', steel = '#6c6278';
  // Skid tubes, angled struts and the mast
  for (let x of [64,90]) {
    poly(ink,x,40,x+5,40,x+2,51,x-3,51);
    line(x+1,43,x-1,49,'#b79796',2);
  }
  box(48,50,58,3,ink); box(106,49,4,3,ink); box(109,47,3,3,ink);
  box(50,50,54,1,'#c9b9af'); box(105,49,3,1,'#fff5cf');
  box(72,5,5,10,ink); box(73,6,2,6,steel);
  box(67,10,15,3,ink); box(68,10,10,1,'#ffd4a8');
  box(70,7,9,2,ink); box(71,7,4,1,steel);
  // High tail and tapered boom
  poly(ink,3,9,13,9,25,22,57,24,61,38,18,28,10,37,6,37,10,24);
  poly(red,5,11,12,11,22,23,54,26,55,35,17,26,9,34,12,24);
  poly(orange,6,11,12,11,23,23,48,25,45,28,13,24);
  poly(snow,8,15,15,15,18,19,9,19);
  poly(snow,23,23,27,23,25,29,21,28);
  poly(snow,29,24,33,24,31,30,27,29);
  poly(rust,33,29,49,30,52,35,32,31);
  box(14,25,11,2,ink); box(14,24,8,1,snow);
  box(7,8,4,2,ink); box(8,8,2,1,'#ff4731');
  // Engine cowling, exhaust, cabin and belly
  poly(ink,47,14,57,14,61,11,83,11,88,16,94,16,104,21,114,32,114,39,108,44,98,46,62,46,47,36,42,24,51,19);
  poly(dark,49,28,103,26,112,35,112,39,105,43,94,44,63,44,52,37);
  poly(red,46,24,58,16,91,17,104,23,112,34,112,38,102,42,62,42,50,35);
  poly(orange,47,24,58,16,92,17,100,20,78,21,48,29);
  poly(orange,53,16,62,13,81,13,86,17,58,18);
  box(61,13,20,1,snow); box(58,15,26,1,'#ffb337');
  box(48,15,10,5,ink); box(49,16,8,2,steel); box(48,16,2,3,'#2f263c');
  for (let i=0;i<5;i++) box(63+i*3,16,2,3,dark);
  poly(snow,49,29,78,28,81,34,112,34,112,37,84,38,77,35,51,34);
  poly('#ffc07e',53,34,77,34,85,37,111,37,109,38,83,39,75,36,55,36);
  poly(rust,55,37,82,40,107,40,101,42,62,42);
  box(67,20,16,21,rust); box(68,21,14,19,red); box(68,29,14,7,snow);
  // Dark glass with sky reflections
  const glass = '#1a3250', light = '#5ebbd1', teal = '#2a7299';
  poly(ink,84,19,96,19,103,22,113,33,112,35,86,35,84,33);
  poly(glass,86,21,96,21,102,23,111,33,87,33);
  poly(teal,86,21,96,21,102,23,108,30,99,28,94,29,86,27);
  poly(light,86,21,96,21,102,23,105,26,97,24,92,25,86,24);
  line(89,21,86,24,snow); line(92,21,87,26,light);
  line(96,21,100,33,ink,2); line(99,22,107,30,'#ffebae');
  box(93,31,4,2,'#c06643'); box(91,28,4,3,ink); box(90,27,4,2,'#ffb542');
  box(69,22,12,10,ink); box(70,23,10,7,glass);
  box(70,23,10,3,teal); box(70,23,10,1,light); line(76,23,71,28,light);
  box(78,33,3,1,ink);
  box(56,22,4,14,rust); box(51,27,14,5,rust);
  box(56,22,4,13,'#fff9dc'); box(52,26,12,5,'#fff9dc');
  box(86,37,4,1,dark); box(99,40,5,1,snow);
  box(108,36,4,2,'#fffeae'); box(107,36,3,1,'#ffffff');
  box(73,45,7,3,ink); box(74,46,4,1,steel);
  box(92,12,1,5,ink); box(93,11,1,2,ink);
  return canvas;
}

function pine(s,x,y,h,color,edge,rand) {
  const trunk = max(1,round(h/32));
  s.box(x-floor(trunk/2),y-h,trunk,h,color);
  if(h<17){
    s.poly(color,x-h*.21,y-1,x,y-h,x+h*.21,y-1);
    return;
  }
  for(let side of [-1,1]){
    for(let i=1;i<h*.83;i+=max(2,round(h*.039+rand()*h*.04))){
      const len=round((rand()*.23+.13)*i+1);
      const tip=y-h+i+round(len*.74);
      s.poly(color,x,y-h+i,x+side*len,tip,x,tip-round(len*.08)+1);
      for(let j=1;j<len;j+=2){
        const py=y-h+i+round(j*.75);
        s.line(x+side*j,py,x+side*(j+1),py+round(rand()*len*.3),color);
      }
      if(edge && side>0) s.line(x+len,tip,x+len-2,tip-1,edge);
    }
  }
}

function sky(w) {
  const s = surface(w,320), {box,oval,ramp} = s;
  const rand = randomSequence(819), sunX = round(w*.777), sunY = 163;
  ramp(0,240,[[0,'#161640'],[.21,'#413777'],[.39,'#925298'],[.53,'#e8728e'],[.68,'#ffaa70'],[.82,'#ffda83'],[1,'#ef8c79']]);
  for (let i=0;i<w*.45;i++) {
    const x=rand()*w, y=rand()**1.3*130;
    if (y>6 && y<31 && (x<w*.49 || x>w*.78)) continue;
    if (i%19===0) {
      box(x-1,y,3,1,'#ffcccb'); box(x,y-1,1,3,'#fff4db');
    } else box(x,y,1,1,rand()<.45?'#ffffff9a':'#c3c6ff60');
  }
  for (let i=7;i>0;i--) oval(sunX,sunY,34+i*7,34+i*7,'#ff984015');
  for (let i=-32;i<=32;i++) {
    if ([3,10,16,17,22,23,27,28,29].includes(i)) continue;
    const len = round(Math.sqrt(32.5**2-i*i));
    box(sunX-len,sunY+i,len*2,1,i<0?'#fff9b5':i<11?'#ffe68c':'#ffd267');
  }
  function cloud(x,y,width,h,colors) {
    for (let i=0;i<16;i++) {
      const u = rand();
      const r = h*(.3+sin(PI*u)*.7)*(.35+rand()*.65);
      const cx = x+u*width, cy=y-r*.3;
      const rx = round(r*(rand()+1.25)), ry=round(r*.65);
      oval(cx,cy,rx,ry,colors[1]);
      oval(cx-2,cy-2,rx,ry,colors[0]);
    }
    box(x-width*.13,y-1,width*1.2,2,colors[1]);
    for (let j=0;j<8;j++) box(x+(rand()-.12)*width,y+rand()*6-3,width*rand()*.5,1,colors[j%2]);
  }
  for(const [x,y,b,h] of [[-.05,86,.2,12],[.84,68,.19,9],[.03,119,.27,11],[.83,108,.25,13],[-.05,144,.26,20],[.62,137,.08,4],[.86,157,.14,8],[.28,158,.14,4],[.58,169,.14,4],[.72,178,.15,3]]) {
    cloud(x*w,y,w*b,h,y<90?['#644488','#ae5b97']: y<128?['#bb5b93','#ff8e98']:['#f5818a','#ffb77a']);
  }
  return s.canvas;
}

// Displace the ridges at several scales, then light their east-facing slopes.
function mountains(w, near) {
  const s = surface(w,320), rand = randomSequence(near?112:77);
  const palette = near ? ['#4b3979','#66458b','#885999','#be739e','#fa9c9b','#ffbf9a'] :
    ['#a55f96','#af659a','#c26d97','#d77e94','#fb988a','#ffbe84'];
  const path = near ? [[0,157],[.05,174],[.12,141],[.17,170],[.21,159],[.34,197],[.39,190],[.55,225],[.64,202],[.69,206],[.79,178],[.82,186],[.92,144],[1,179]] :
    [[0,165],[.11,177],[.18,167],[.24,180],[.32,158],[.4,186],[.47,170],[.56,193],[.67,163],[.74,187],[.8,176],[.89,155],[1,172]];
  const edge = [];
  function split(x,y,u,v) {
    if (u-x<=1) { edge[x] = round(y); return; }
    const mid=floor((x+u)/2), peak=(y+v)/2+(rand()-.5)*Math.sqrt(u-x)*1.65;
    split(x,y,mid,peak); split(mid,peak,u,v);
  }
  for(let i=1;i<path.length;i++){
    const [x,y] = path[i-1], [u,v]=path[i];
    split(round(x*w),y,round(u*w),v);
  }
  // Project bands of snow down the slope from each exposed ridge.
  for(let x=0;x<w;x++){
    s.box(x,edge[x],1,249-edge[x],palette[0]);
  }
  for(let x=0;x<w;x++){
    const y=edge[x];
    const facing=x<w*.76?1:-1;
    const slope=facing*(edge[min(w-1,x+7)]-edge[max(0,x-7)])/14;
    const lit=slope>.04;
    const depth=max(0,(near?199:198)-y);
    const snowline=depth*(.46+.16*sin(x*.18)+.12*sin(x*.55)+rand()*.09);
    const facet=sin(x*.21)+sin(x*.41);
    for(let j=0;j<depth*1.6;j++){
      const u=round(x-facing*(j*.61+sin(j*.36+x*.18)*1.05+sin(j*.19)*2));
      if(u<0 || u>=w || y+j<edge[u]) continue;
      const bright=lit && facet>-.65;
      let shade=bright?2:lit?1:0;
      if(j<depth*(.82+facet*.23) && (lit||facet>1)) shade++;
      if(j<snowline) shade=lit?(bright?5:4):(facet>0?3:2);
      if(j>depth && rand()<.2) shade=max(0,shade-1);
      s.box(u,y+j,2,1,palette[shade]);
    }
  }
  return s.canvas;
}

function valley(w) {
  const s=surface(w,320), rand=randomSequence(25);
  for(let layer=0;layer<3;layer++){
    const color=['#4b3b79','#332e64','#22214c'][layer];
    for(let x=0;x<w;x++){
      const t=x/w;
      const h=round(199+layer*14-21*cos(t*PI*2)+7*sin(t*15+layer*2)+3*cos(t*36));
      s.box(x,h,1,248-h,color);
      if (rand()<.6) pine(s,x,h+3,round(3+rand()*(4+layer*3)),color,null,rand);
    }
  }
  s.ramp(242,320,[[0,'#ea8092'],[.065,'#a26299'],[.2,'#664c91'],[.55,'#383472'],[1,'#161638']]);
  for(let i=0;i<w*2;i++){
    const x=rand()*w,y=rand()*78;
    s.box(x,242+y,1+rand()*12,1,rand()<.52?'#ffacc339':'#1b214644');
  }
  for(let i=0;i<150;i++){
    const y=rand()*65;
    s.box(w*.777+(rand()-.5)*(65-y*.65),242+y,rand()*13+1,1,y>25?'#fb8f8e7f':'#ffbc8a');
  }
  return s.canvas;
}

function foreground(w) {
  const s=surface(w,320),rand=randomSequence(123);
  const {box,line,poly} = s;
  for(let side of [0,1]) {
    const xAt = x=>side?w-x:x;
    const coast = x=>round(251 + x/w*163+5*cos(x*.073)+3*sin(x*.12));
    for (let x=0;x<w*.45;x++) {
      const y=coast(x);
      box(xAt(x),y,1,325-y,'#151637');
      if(rand()<.19) pine(s,xAt(x),y+3,round(10+(1-x/w*2)*rand()*58),'#17173a',null,rand);
    }
    for (let x=0;x<w*.39;x++) {
      const y=coast(x)+16;
      box(xAt(x),y,1,338-y,'#0d1027');
      if(rand()<.095) pine(s,xAt(x),y+3,round(16+(1-x/w*2)*rand()*74),'#0d1027',null,rand);
    }
  }
  // Fire lookout on the western shore
  const a=round(w*.165), y=245;
  if(w>300){
    for(let i=0;i<3;i++){
      line(a-7,y+i*12,a+6,y+i*12+12,ink,2); line(a+7,y+i*12,a-6,y+i*12+12,ink,2);
    }
    line(a-6,y,a-10,y+43,ink,3); line(a+5,y,a+9,y+43,ink,3);
    box(a-14,y-1,29,4,ink); box(a-10,y-12,21,12,ink);
    for(let j=-8;j<10;j+=4) {box(a+j,y-10,3,6,'#ff933d');box(a+j,y-10,3,3,snow)}
    poly(ink,a-14,y-12,a-5,y-18,a+5,y-18,a+15,y-12);
    box(a+5,y-29,1,15,ink); box(a+5,y-30,2,2,ember);
    line(a+2,y-24,a+8,y-24,ink);
    for(let i=-14;i<=14;i+=4) box(a+i,y-5,1,5,ink);
    box(a-14,y-6,29,1,ink);
  }
  for(let i=0;i<3;i++){
    const x=round(w*.82)+i*22,y=285-i*6;
    box(x-9,y-9,19,13,ink); poly(ink,x-13,y-8,x,y-17,x+14,y-8);
    for(let j=0;j<3;j++) box(x-7+j*5,y-6,3,4,j%2?snow:'#ff8938');
    box(x+5,y-16,3,8,ink);
  }
  for(const x of [4,w-8,w*.068,w*.93]) pine(s,x,326,round(87+rand()*65),'#0b0d23',null,rand);
  return s.canvas;
}

function landingSite(base) {
  const s = surface(240,227), {box,line,poly,oval} = s, rand = randomSequence(base?75:83);
  const edge = 120, ground = 95;
  // Rock strata beneath the landing strip
  poly('#171831',0,95,196,95,205,111,195,124,202,141,187,179,199,190,185,230,11,230,24,154,7,143,11,114);
  poly('#302943',0,95,196,95,201,104,163,113,157,141,131,152,136,112,73,114,65,129,31,110,12,119);
  poly('#473451',0,94,196,94,203,105,159,105,121,110,48,104,4,107);
  for(let i=0;i<54;i++){
    const x=rand()*169+14, y=rand()*126+97;
    const c=['#252442','#332c4e','#473253'][i%3];
    const h=rand()*28+3, w=rand()*16+2;
    poly(c,x,y,x+w,y,x+w-3,y+h*.56,x-5,y+h);
    if(i%2===0) line(x,y,x+w-1,y,'#5c405d');
  }
  for(let i=0;i<8;i++) pine(s,10+i*7,ground,round(28+rand()*54),'#182041','#453356',rand);
  box(0,93,194,5,'#67465a');
  box(0,92,191,2,'#ee9655');
  box(60,95,126,9,ink); box(60,95,126,2,'#67627c');
  box(60,95,126,1,'#ffea9a');
  for(let x=60;x<184;x+=9) poly('#fa9e37',x+3,98,x+8,98,x+5,102,x,102);
  for(let x of [61,180]) {
    box(x-1,89,4,6,ink); box(x,90,2,3,ember); box(x,90,2,1,snow);
  }
  if(base){
    box(5,61,55,33,ink); box(7,65,50,27,'#523945');
    box(3,60,59,5,ink); box(3,60,59,1,'#fb8854');
    box(14,42,27,18,ink); box(11,40,33,4,ink); box(13,40,29,1,ember);
    for(let x=16;x<40;x+=6) {box(x,46,5,8,'#ee7c39');box(x,46,5,5,'#ffdd71')}
    box(41,71,16,22,ink); box(43,73,12,20,'#d06a3e'); box(43,73,12,11,'#ffc24d');
    for(let x=8;x<39;x+=6) box(x,67,1,24,'#33233e');
    box(6,64,53,1,'#bf6341');
    for(let x=9;x<57;x+=10)box(x,62,6,1,'#ae5960');
    box(43,73,12,1,snow);box(43,83,12,2,'#aa4d31');
    box(42,92,16,1,'#ff9c41');
    box(21,70,6,17,snow);box(15,76,18,5,snow);
    box(22,22,2,18,ink);box(21,21,4,3,ember);box(17,29,12,1,ink);
    box(edge-12,96,24,1,snow);
    box(edge-7,97,15,6,ink);box(edge-5,97,2,6,snow);
    box(edge+3,97,2,6,snow);box(edge-4,99,8,2,snow);
  } else {
    poly(ink,8,92,32,63,55,92);
    poly('#d7552e',10,92,32,65,53,92);
    poly('#ffad3f',28,92,32,65,53,92);
    poly(ink,34,92,35,75,46,92);
    line(32,65,54,91,snow);line(32,65,8,91,'#ffac56');
    box(55,47,2,46,ink);
    poly(ember,57,47,77,52,57,58);
    box(57,48,3,9,snow);
    for(const x of [190,199]){oval(x,94,7,3,'#272140');oval(x-2,92,4,1,'#905270')}
  }
  return s.canvas;
}

function droneArt() {
  const {canvas,box,poly,line} = surface(38,22);
  for (let x of [2,26]){
    box(x+4,3,3,11,ink);box(x+3,6,5,6,ink);
    box(x+4,7,3,3,'#a18dbb');box(x+4,13,3,1,ember);
    box(x,2,11,2,ink);box(x+1,2,6,1,'#bca9b8');
  }
  poly(ink,5,9,11,9,14,6,24,6,27,9,33,9,32,13,26,13,23,18,14,18,11,13,5,13);
  box(14,7,10,2,'#8976a8');box(11,9,16,2,'#5e487e');
  box(14,12,10,3,'#e63446');box(17,12,4,2,'#fff2ac');
  line(14,17,12,19,ink,2);line(22,17,24,19,ink,2);
  return canvas;
}

function hiker(coat, step) {
  const {canvas,box,line} = surface(12,17);
  box(3,1,6,6,ink);box(4,3,4,3,'#ffbf83');box(7,3,1,1,ink);
  box(2,1,8,2,ink);box(3,1,6,2,coat);
  box(3,6,6,6,ink);box(4,7,4,4,coat);box(4,7,4,1,snow);
  line(3,7,1,step?10:4,ink,2);line(8,7,10,step?5:9,ink,2);
  line(4,12,step?2:4,15,ink,2);line(6,12,step?8:6,15,ink,2);
  return canvas;
}
