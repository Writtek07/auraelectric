/* The scroll story. One fixed WebGL canvas sits between the section colours and the text.
   `T` is the scroll position measured in steps (0 = hero, 12 = contact).
   `u` is T with a pause at every step, so each scene holds still while its text is read. */
const startStory = () => {
const canvas = document.getElementById('stage');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true}); } catch (e) { canvas.remove(); }
if (renderer) {
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HOLD = .46, TAU = Math.PI*2;
const cl = (x,a=0,b=1) => Math.min(b, Math.max(a, x));
const ss = (x,a=0,b=1) => { x = cl((x-a)/(b-a)); return x*x*(3-2*x); };
const mix = (a,b,t) => a+(b-a)*t;
const rnd = (s => () => (s = (s*16807) % 2147483647) / 2147483647)(77);
const V = (x,y,z) => new THREE.Vector3(x,y,z);

renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 120);
const sun = new THREE.DirectionalLight(0xffffff, .82); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, {left:-8,right:8,top:8,bottom:-8,near:1,far:40});
sun.position.set(-6,12,9); const torch = new THREE.PointLight(0xcfe4ff, .9, 14, 1.4); scene.add(torch);
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x8fa0b3, .42));

/* A small light studio for the metal to reflect */
{ const st = new THREE.Scene(); st.background = new THREE.Color(0x8b97a4);
  const lamp = (x,y,z,w,h,c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({color:c, side:2})); m.position.set(x,y,z); m.lookAt(0,0,0); st.add(m); };
  lamp(0,9,2,12,7,0xffffff); lamp(-9,2,5,4,9,0xffffff); lamp(9,1,3,3,10,0xdfe6ee); lamp(0,-8,0,16,16,0x33485e); lamp(0,0,-10,14,3,0xffffff);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(st, .03).texture; }

const mat = (color, metalness=0, roughness=.6, extra={}) => new THREE.MeshStandardMaterial({color:new THREE.Color(color).convertSRGBToLinear(), metalness, roughness, envMapIntensity:metalness > .5 ? 1 : .3, ...extra});
const M = { navy:mat('#002f60',.08,.58,{envMapIntensity:.32}), deep:mat('#00244a',.1,.55,{envMapIntensity:.3}), silver:mat('#c3c6ca',.9,.27), white:mat('#e6e8ea',0,.55), grey:mat('#a7a9ac',.1,.6),
  glass:mat('#0b2b4d',.6,.12), paper:mat('#ffffff',0,.85,{side:2}), light:new THREE.MeshBasicMaterial({color:0xffffff}), belt:mat('#2c3e52',0,.8), carton:mat('#d5d7da',0,.85) };
const mesh = (g, m, x=0, y=0, z=0) => { const o = new THREE.Mesh(g, m); o.position.set(x,y,z); o.castShadow = o.receiveShadow = true; return o; };
const box = (p, m, w,h,d, x=0,y=0,z=0) => { const o = mesh(new THREE.BoxGeometry(w,h,d), m, x,y,z); p.add(o); return o; };
const cyl = (p, m, r,h, x=0,y=0,z=0, seg=28) => { const o = mesh(new THREE.CylinderGeometry(r,r,h,seg), m, x,y,z); p.add(o); return o; };
const rbox = (w,h,d,r) => { const s = new THREE.Shape(), a=w/2-r, b=d/2-r;
  s.absarc(a,b,r,0,Math.PI/2); s.absarc(-a,b,r,Math.PI/2,Math.PI); s.absarc(-a,-b,r,Math.PI,Math.PI*1.5); s.absarc(a,-b,r,Math.PI*1.5,TAU);
  const e = Math.min(.03,h/4), g = new THREE.ExtrudeGeometry(s,{depth:h-2*e, bevelThickness:e, bevelSize:e, bevelOffset:-e, bevelSegments:3, curveSegments:8}); g.rotateX(-Math.PI/2); g.translate(0,-h/2+e,0); return g; };
const tex = (w,h,draw) => { const c = document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
const floor = (w,d,op=.2) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w,d), new THREE.ShadowMaterial({opacity:op, color:0x001a33})); o.rotation.x = -Math.PI/2; o.receiveShadow = true; return o; };
const dum = new THREE.Object3D();
const inst = (g,m,n) => { const o = new THREE.InstancedMesh(g,m,n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };

/* Dust in the light: only shows against the navy */
{ const n=260, a=new Float32Array(n*3); for(let i=0;i<n;i++){a[i*3]=(rnd()-.5)*18;a[i*3+1]=(rnd()-.5)*11;a[i*3+2]=(rnd()-.5)*10-1;} const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(a,3));
  scene.add(scene.userData.dust = new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:.03,transparent:true,opacity:.6,depthWrite:false}))); }
const halo = tex(128,128,(c,w) => { const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2); g.addColorStop(0,'rgba(255,255,255,.95)'); g.addColorStop(.2,'rgba(190,220,255,.45)'); g.addColorStop(1,'rgba(120,170,230,0)'); c.fillStyle=g; c.fillRect(0,0,w,w); });

/* ================= 1. The A, built from the logo artwork ================= */
const A = new THREE.Group(), board = new THREE.Group(), rings = new THREE.Group(); A.add(board, rings); scene.add(A);
const K = 1/500, P = (x,y) => new THREE.Vector2((x-770)*K, (830-y)*K);
const paths = [];
{ const shapes = id => { const subs = document.getElementById(id).getAttribute('d').split('M').filter(Boolean).map(s => s.replace(/Z/g,'').split('L').map(p => P(...p.trim().split(/\s+/).map(Number))));
    return id === 'm-gap' ? subs.map(s => new THREE.Shape(s)) : [Object.assign(new THREE.Shape(subs[0]), {holes: subs.slice(1).map(s => new THREE.Path(s))})]; };
  const layer = (id, z, d, face, side) => { const o = mesh(new THREE.ExtrudeGeometry(shapes(id),{depth:d, bevelEnabled:false}), [face, side||face], 0,0,z); board.add(o); };
  layer('m-base', -.13, .26, M.navy, M.silver); layer('m-frame', .13, .035, M.silver); layer('m-tri', .13, .035, M.silver);
  layer('m-gap', .13, .04, M.navy); layer('m-slash', .13, .046, M.silver);
  document.querySelectorAll('#traces polyline').forEach(pl => {
    const pts = pl.getAttribute('points').split(' ').map(s => P(...s.split(',').map(Number)));
    paths.push(new THREE.CurvePath()); 
    pts.slice(1).forEach((b,i) => { const a = pts[i], L = a.distanceTo(b);
      paths[paths.length-1].add(new THREE.LineCurve3(V(a.x,a.y,.17), V(b.x,b.y,.17)));
      const s = box(board, M.silver, L+.02, .03, .022, (a.x+b.x)/2, (a.y+b.y)/2, .139); s.rotation.z = Math.atan2(b.y-a.y, b.x-a.x); s.castShadow = false; });
  });
  document.querySelectorAll('#vias circle').forEach(c => { const p = P(+c.getAttribute('cx'), +c.getAttribute('cy')), r = c.getAttribute('r')*K;
    const o = mesh(new THREE.TorusGeometry(r, .016, 10, 28), M.silver, p.x, p.y, .145); board.add(o);
    const pin = cyl(board, r > .047 && p.x === 0 ? M.silver : M.deep, r, .03, p.x, p.y, .135); pin.rotation.x = Math.PI/2; });
  document.querySelectorAll('#rings circle').forEach((c,i) => { const p = P(+c.getAttribute('cx'), +c.getAttribute('cy')), piv = new THREE.Group();
    const o = mesh(new THREE.TorusGeometry(c.getAttribute('r')*K, i<2 ? .02-.004*i : .0105, 8, 160), M.silver, p.x, p.y, 0); o.castShadow = false; piv.add(o); piv.userData.i = i; rings.add(piv); });
}
const pulses = inst(new THREE.SphereGeometry(.028,10,10), M.light, paths.length*2); pulses.castShadow = false; board.add(pulses);
const glows = inst(new THREE.PlaneGeometry(.3,.3), new THREE.MeshBasicMaterial({map:halo, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}), paths.length*2); glows.castShadow = glows.receiveShadow = false; board.add(glows);

/* ================= 2. Paperwork ================= */
const work = new THREE.Group(); scene.add(work);
const forms = ['Daily production report','Stock register','Rejection log','Purchase bill'].map((title,k) => tex(420,594,(c,w,h) => {
  c.fillStyle='#fff'; c.fillRect(0,0,w,h); c.fillStyle='#036'; c.font='700 31px Montserrat,Arial'; c.fillText(title,30,62);
  c.strokeStyle='#a7a9ac'; c.lineWidth=2; const n=[4,5,3,4][k], top=104;
  for (let r=0;r<=13;r++) { c.beginPath(); c.moveTo(30,top+r*34); c.lineTo(w-30,top+r*34); c.stroke(); }
  for (let q=0;q<=n;q++) { const x=30+(w-60)*q/n; c.beginPath(); c.moveTo(x,top); c.lineTo(x,top+13*34); c.stroke(); }
  c.fillStyle='#dfe2e5'; c.fillRect(31,top+1,w-62,32); c.fillStyle='#234'; c.font='italic 600 21px "Segoe Print","Bradley Hand",cursive';
  for (let r=1;r<11+k%2;r++) for (let q=0;q<n;q++) if (rnd()>.14) c.fillText(String(Math.floor(rnd()*900+20)), 38+(w-60)*q/n, top+r*34+25+rnd()*3);
}));
const EACH = 13, swarm = forms.map(t => { const o = inst(new THREE.PlaneGeometry(.66,.93), new THREE.MeshStandardMaterial({map:t, side:2, roughness:.85, envMapIntensity:.45}), EACH); work.add(o); return o; });
const sw = Array.from({length:EACH*4}, (_,i) => ({a:rnd()*TAU, r:1.3+rnd()*1.0, y:(rnd()-.5)*3.1, s:.12+rnd()*.2, rx:rnd()*6, ry:rnd()*6, k:i/(EACH*4)}));
const MAXS = 1040, sheets = inst(new THREE.BoxGeometry(.72,.014,1), (e => [e,e,new THREE.MeshStandardMaterial({map:forms[0], roughness:.85, envMapIntensity:.4}),e,e,e])(mat('#c9ced4',0,.9)), MAXS); work.add(sheets);
const sh = Array.from({length:MAXS}, () => ({x:(rnd()-.5)*.07, z:(rnd()-.5)*.07, r:(rnd()-.5)*.16, d:rnd(), w:rnd()*TAU}));
const workFloor = floor(16,12); workFloor.position.y = -1.45; work.add(workFloor);
let shown = 208;

/* The report that comes out of it */
const report = new THREE.Group(); scene.add(report);
const DAYS = [62,71,66,83,79,91];
{ report.add(mesh(rbox(4.1,.12,2.75,.12), M.silver)); report.children[0].rotation.x = Math.PI/2;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.92,2.57), new THREE.MeshBasicMaterial({map:tex(1568,1028,(c,w,h) => {
    c.fillStyle='#fff'; c.fillRect(0,0,w,h); c.fillStyle='#036'; c.font='700 54px Montserrat,Arial'; c.fillText('Shift report, line 2',64,100);
    c.fillStyle='#5b626a'; c.font='600 30px Montserrat,Arial'; c.fillText('Sample data',w-64-c.measureText('Sample data').width,98);
    [['Output','9,120'],['Rejection','1.8%'],['Downtime','14 min']].forEach(([a,b],i) => { c.fillStyle='#5b626a'; c.font='600 32px Montserrat,Arial'; c.fillText(a,64,210+i*250); c.fillStyle='#036'; c.font='800 84px Montserrat,Arial'; c.fillText(b,64,300+i*250); });
    c.fillStyle='#5b626a'; c.font='600 30px Montserrat,Arial'; ['Mon','Tue','Wed','Thu','Fri','Sat'].forEach((d,i) => { c.textAlign='center'; c.fillText(d,(1.96+[-.25+i*.38][0])*400,960); }); c.textAlign='left';
    c.fillStyle='#a7a9ac'; c.fillRect(570,905,w-634,4);
  })})); face.position.z = .066; report.add(face); }
const bars = DAYS.map((v,i) => { const g = new THREE.BoxGeometry(.26,1,.2); g.translate(0,.5,0); const o = mesh(g, i===5 ? M.navy : M.silver, -.25+i*.38, 1.285-905/400, .17); report.add(o); return o; });

/* ================= 3. The plant ================= */
const plant = new THREE.Group(); scene.add(plant);
const slab = mesh(rbox(12.6,.16,5.4,.1), mat('#bcc1c7',0,.85), 0,-.08,0); plant.add(slab);
const wire = new THREE.LineBasicMaterial({color:0xc4cbd3});
const grid = new THREE.Group(); plant.add(grid);
{ const pts = []; for (let i=0;i<=24;i++) pts.push(V(-6+i*.5,.01,-2.5),V(-6+i*.5,.01,2.5)); for (let j=0;j<=10;j++) pts.push(V(-6,.01,-2.5+j*.5),V(6,.01,-2.5+j*.5));
  grid.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0x6f8cab, transparent:true, opacity:.55}))); }
const SX = [-5,-3.05,-.75,1.45,3.1,4.95], machines = [], ghosts = [];
const make = [
 g => { box(g,M.white,1.15,1.0,1.3,0,.62,0); box(g,M.navy,1.16,.2,1.31,0,.98,0); box(g,M.glass,.8,.4,.03,0,.66,.66); box(g,M.grey,1,.14,1.1,0,.07,0); },
 g => { box(g,M.white,1.7,.75,1.5,0,.5,0); const h=box(g,M.glass,1.5,.5,1.1,0,1.02,-.05); h.rotation.x=.12; box(g,M.navy,1.72,.12,1.52,0,.84,0); for(let i=0;i<7;i++){const r=cyl(g,i%2?M.silver:M.navy,.17,.05,-.66+i*.22,.42,.86);r.rotation.z=Math.PI/2;} box(g,M.grey,1.5,.14,1.3,0,.07,0); },
 g => { box(g,M.white,2.05,.55,1.25,0,.4,0); const c=cyl(g,M.silver,.46,2.0,0,.68,0,40); c.rotation.z=Math.PI/2; box(g,M.navy,2.07,.1,1.27,0,.68,0); cyl(g,M.silver,.11,.9,-.65,1.4,-.1); cyl(g,M.silver,.11,.9,.65,1.4,-.1); box(g,M.grey,1.9,.14,1.1,0,.07,0); },
 g => { box(g,M.white,.95,1.35,1.2,0,.8,0); box(g,M.glass,.62,.42,.03,0,1.05,.61); box(g,M.navy,.97,.14,1.22,0,1.45,0); box(g,M.silver,.6,.04,.26,0,.68,.7); box(g,M.grey,.8,.14,1,0,.07,0); },
 g => { box(g,M.silver,1.25,.07,1.15,0,.72,0); [[-.55,-.5],[.55,-.5],[-.55,.5],[.55,.5]].forEach(([x,z])=>box(g,M.grey,.08,.7,.08,x,.35,z)); const s=box(g,M.navy,.72,.46,.05,-.1,1.15,-.25); s.rotation.x=-.12; const f=box(g,M.white,.62,.36,.02,-.1,1.153,-.215); f.rotation.x=-.12; box(g,M.white,.35,.5,.6,.42,1,.1); box(g,M.navy,.36,.05,.42,.42,1.05,.25); },
 g => { box(g,M.grey,1.25,.16,1.25,0,.08,0); for(const [x,y,z] of [[-.3,.4,-.3],[.3,.4,-.3],[-.3,.4,.3],[.3,.4,.3],[-.3,.9,-.3],[.3,.9,-.3],[-.3,.9,.3]]){box(g,M.carton,.56,.48,.56,x,y,z);box(g,M.navy,.1,.486,.566,x,y,z);} }];
make.forEach((f,i) => { const g = new THREE.Group(); f(g); g.position.set(SX[i],0,0); plant.add(g); machines.push(g);
  const gh = new THREE.Group(); gh.position.copy(g.position); g.updateMatrixWorld(true);
  g.children.forEach(c => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(c.geometry, 30), wire); e.position.copy(c.position); e.rotation.copy(c.rotation); gh.add(e); });
  const tip = g.children.reduce((m,c) => { c.geometry.computeBoundingBox(); return Math.max(m, c.position.y + (c.rotation.z ? .46 : c.geometry.boundingBox.max.y)); }, 0); g.userData.top = tip; gh.userData.top = tip; plant.add(gh); ghosts.push(gh); });
const belts = new THREE.Group(); plant.add(belts);
box(belts,M.belt,10.4,.05,.34,.1,.56,0); [-4.05,-1.95,.55,2.25,4.05].forEach(x => { box(belts,M.silver,.06,.55,.42,x,.28,0); }); 
box(belts,M.silver,10.4,.08,.03,.1,.56,.19); box(belts,M.silver,10.4,.08,.03,.1,.56,-.19);
const jobs = inst(new THREE.BoxGeometry(.26,.03,.22), M.navy, 16); plant.add(jobs);
/* data traces from each station to one screen */
const net = [], desk = new THREE.Group(); plant.add(desk); desk.position.set(0,0,2.05);
box(desk,M.grey,.9,.5,.3,0,.25,0); { const s = box(desk,M.navy,1.5,.85,.06,0,1.0,0); s.rotation.x=-.15; const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4,.75), new THREE.MeshBasicMaterial({map:tex(700,375,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#036';c.font='700 46px Montserrat,Arial';c.fillText('Line running',34,70);[.5,.62,.58,.78,.74,.9,.86].forEach((v,i)=>{c.fillStyle=i===6?'#036':'#a7a9ac';c.fillRect(36+i*92,h-24-v*230,64,v*230);});})})); f.position.set(0,1.0,.035); f.rotation.x=-.15; desk.add(f); }
SX.forEach((x,i) => { const z = 1.2+Math.abs(i-2.5)*.0+ (i%3)*.18, pts = [V(x,.02,.85),V(x,.02,z),V((i-2.5)*.14,.02,z+.0),V((i-2.5)*.14,.02,1.95)], cp = new THREE.CurvePath(); const g = new THREE.Group(); 
  pts.slice(1).forEach((b,k) => { const a=pts[k], L=a.distanceTo(b); cp.add(new THREE.LineCurve3(a,b)); const m=box(g,M.navy,Math.abs(b.x-a.x)>Math.abs(b.z-a.z)?L+.05:.05,.02,Math.abs(b.x-a.x)>Math.abs(b.z-a.z)?.05:L+.05,(a.x+b.x)/2,.01,(a.z+b.z)/2); m.castShadow=false; }); plant.add(g); net.push({cp,g}); });
const bits = inst(new THREE.SphereGeometry(.06,10,10), M.light, 18); bits.castShadow = false; plant.add(bits);
const plantFloor = floor(30,22,.16); plantFloor.position.y = -.17; plant.add(plantFloor);

/* ================= 4. The product ================= */
const prod = new THREE.Group(), unit = new THREE.Group(); prod.add(unit); scene.add(prod);
const lid = new THREE.Group(), pcb = new THREE.Group(), parts = new THREE.Group(), base = new THREE.Group(), screws = new THREE.Group(); unit.add(lid,parts,pcb,base,screws);
const lidGeo = rbox(3,.5,2.1,.2), baseGeo = rbox(3,.26,2.1,.2);
const faceTex = tex(1200,840,(c,w,h) => { c.clearRect(0,0,w,h); c.fillStyle='#036'; c.font='800 64px Montserrat,Arial'; c.fillText('Solar charge controller',60,h-150); c.fillStyle='#6b7178'; c.font='600 40px Montserrat,Arial'; c.fillText('Sample product',60,h-86);
  c.fillStyle='#0b2b4d'; c.fillRect(60,70,660,390); c.fillStyle='#fff'; c.font='800 170px Montserrat,Arial'; c.fillText('24.6 V',96,320); c.font='600 44px Montserrat,Arial'; c.fillText('Battery charging',100,400);
  for(let i=0;i<3;i++){c.fillStyle=i?'#a7a9ac':'#036';c.beginPath();c.arc(880+0*i,120+i*145,44,0,TAU);c.fill();c.fillStyle='#4b5563';c.font='600 38px Montserrat,Arial';c.fillText(['Solar','Battery','Load'][i],950,134+i*145);} });
{ lid.add(mesh(lidGeo, M.white)); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.8,1.96), new THREE.MeshStandardMaterial({map:faceTex, transparent:true, roughness:.5, envMapIntensity:.4})); f.rotation.x=-Math.PI/2; f.position.y=.253; lid.add(f);
  pcb.add(mesh(rbox(2.7,.07,1.8,.08), M.navy));
  const tr = (x,z,w,d) => { const o = box(pcb,M.silver,w,.012,d,x,.04,z); o.castShadow=false; };
  for(let i=0;i<9;i++) tr(-.9+i*.12,.0-.03*(i%2),.028,1.1-.1*(i%4)); for(let i=0;i<6;i++) tr(.65,-.6+i*.13,1.0-.1*i,.028); for(let i=0;i<5;i++) tr(.2,.35+i*.09,1.4-.15*i,.026);
  [[-1.2,-.75],[1.2,-.75],[-1.2,.75],[1.2,.75]].forEach(([x,z]) => { cyl(pcb,M.silver,.07,.09,x,0,z); });
  [[-1.0,-.45],[-1.0,-.05],[-.62,-.45]].forEach(([x,z]) => { cyl(parts,M.navy,.16,.42,x,.21,z); cyl(parts,M.silver,.145,.02,x,.425,z); });
  box(parts,M.deep,.42,.09,.42,.15,.05,-.25); for(let i=0;i<8;i++){box(parts,M.silver,.02,.03,.56,-.02+i*.05,.02,-.25);} box(parts,M.white,.2,.004,.06,.15,.098,-.2);
  box(parts,M.grey,.55,.34,.5,.95,.17,-.35); box(parts,M.silver,.58,.12,.3,.95,.2,-.35);
  for(let i=0;i<3;i++){box(parts,M.deep,.2,.32,.08,.45+i*.3,.17,.2); box(parts,M.silver,.2,.4,.02,.45+i*.3,.22,.15);}
  for(let i=0;i<6;i++){box(parts,M.white,.24,.24,.24,-.75+i*.27,.12,.68); cyl(parts,M.silver,.06,.02,-.75+i*.27,.245,.66);} for(let i=0;i<6;i++) box(parts,i%2?M.silver:M.deep,.13,.06,.08,-.4,.03,-.7+i*.13+.0);
  base.add(mesh(baseGeo, M.navy)); for(let i=0;i<15;i++) box(base,M.silver,.05,.3,1.9,-1.33+i*.19,-.26,0);
  [[-1.32,-.87],[1.32,-.87],[-1.32,.87],[1.32,.87]].forEach(([x,z]) => { cyl(screws,M.silver,.075,.05,x,0,z); cyl(screws,M.silver,.035,.34,x,-.18,z,12); }); }
const NB = 24, bl = inst(lidGeo,M.white,NB), bb = inst(baseGeo,M.navy,NB), bf = inst(new THREE.PlaneGeometry(2.8,1.96).rotateX(-Math.PI/2), new THREE.MeshStandardMaterial({map:faceTex, transparent:true, roughness:.5, envMapIntensity:.4}), NB); bf.castShadow=false; prod.add(bl,bb,bf);
const prodFloor = floor(40,40,.2); prodFloor.position.y = -.62; prod.add(prodFloor);

/* ================= 5. The container ================= */
const port = new THREE.Group(); scene.add(port);
const quay = mesh(rbox(10.4,.2,6.6,.1), mat('#b4b9bf',0,.85), 0,-.1,0); port.add(quay);
const brand = tex(1024,440,(c,w,h) => { c.clearRect(0,0,w,h); c.fillStyle='#fff'; c.font='800 230px Montserrat,Arial'; c.textAlign='center'; c.fillText('AURA',w/2,240,900); c.fillStyle='#c3c6ca'; c.font='700 70px Montserrat,Arial'; c.fillText('ELECTRO INNOVATION',w/2,350,900); });
const ribG = new THREE.BoxGeometry(.09,1.9,.05);
const tin = (m,logo,open) => { const g = new THREE.Group(), L=4.6,H=2,D=1.9;
  box(g,M.grey,L,.1,D,0,.05,0); box(g,m,L,.06,D,0,H,0); box(g,m,L,H,.05,0,H/2,D/2); box(g,m,L,H,.05,0,H/2,-D/2); box(g,m,.05,H,D,-L/2,H/2,0); if(!open) box(g,m,.05,H,D,L/2,H/2,0);
  const n=22, r = inst(ribG,m,n*2); for(let i=0;i<n;i++) for(let s=0;s<2;s++){dum.position.set(-L/2+.12+i*(L-.24)/(n-1),H/2,(s?1:-1)*(D/2+.03));dum.rotation.set(0,0,0);dum.scale.set(1,1,1);dum.updateMatrix();r.setMatrixAt(i*2+s,dum.matrix);} g.add(r);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([x,z])=>box(g,M.silver,.12,H+.06,.12,x*(L/2-.02),H/2+.02,z*(D/2)));
  if(logo){ const f=new THREE.Mesh(new THREE.PlaneGeometry(2.9,1.246),new THREE.MeshBasicMaterial({map:brand,transparent:true})); f.position.set(-.5,1.02,D/2+.062); g.add(f);} return g; };
const box1 = tin(M.navy,true,true); box1.position.set(-1.6,.02,.6); port.add(box1);
const doors = [1,-1].map(s => { const p = new THREE.Group(); p.position.set(2.3,0,s*.95); const d = box(p,M.navy,.05,1.95,.94,0,1,-s*.47); cyl(p,M.silver,.02,1.8,.05,1,-s*.35,10); cyl(p,M.silver,.02,1.8,.05,1,-s*.62,10); box1.add(p); return p; });
const c2 = tin(M.silver,false,false); c2.position.set(-1.9,0,-2.2); port.add(c2); const c3 = tin(M.white,false,false); c3.position.set(-1.6,2.06,-2.2); port.add(c3);
const ramp = new THREE.Group(); port.add(ramp); box(ramp,M.belt,4.4,.06,.8,2.95,.14,.6); for(let i=0;i<13;i++){const r=cyl(ramp,M.silver,.05,.84,.9+i*.34,.17,.6,12); r.rotation.x=Math.PI/2;}
const NC = 9, cart = inst(new THREE.BoxGeometry(.62,.52,.66), M.carton, NC), tape = inst(new THREE.BoxGeometry(.63,.525,.1), M.navy, NC); port.add(cart,tape);
const lift = new THREE.Group(); port.add(lift); box(lift,M.silver,4.5,.14,.3,0,0,0); [-2.2,2.2].forEach(x=>{box(lift,M.silver,.2,.14,1.9,x,0,0); [-.85,.85].forEach(z=>{box(lift,M.grey,.1,.2,.1,x,-.12,z); cyl(lift,M.belt,.018,14,x*.8,7,z*.7,8).castShadow=false;});});
{ // pallet of solar modules
  const pt = tex(480,800,(c,w,h)=>{c.fillStyle='#c3c6ca';c.fillRect(0,0,w,h);for(let y=0;y<10;y++)for(let x=0;x<6;x++){c.fillStyle='#062c55';c.fillRect(16+x*75,16+y*77,71,73);c.fillStyle='#a7b4c2';c.fillRect(16+x*75+23,16+y*77,2,73);c.fillRect(16+x*75+47,16+y*77,2,73);}});
  const pm = new THREE.MeshStandardMaterial({map:pt, roughness:.15, metalness:.3}); const pal = new THREE.Group(); pal.position.set(3.0,0,-1.7); pal.scale.setScalar(1.25); port.add(pal); box(pal,M.carton,3.1,.14,.9,0,.07,0);
  for(let i=0;i<4;i++){const g=new THREE.Group(); g.position.set(0,.16,-.3+i*.2); g.rotation.x=-.32; const o=box(g,M.silver,1.15*2.3,1.35,.05,0,.68,0); if(i===3){[-.66,.66].forEach(x=>{const f=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),pm); f.rotation.z=0; f.position.set(x,.68,.028); g.add(f);});} pal.add(g);} }
const portFloor = floor(34,26,.16); portFloor.position.y=-.21; port.add(portFloor);

/* ================= Labels pinned to 3D points ================= */
const layer = document.getElementById('labels');
const tag = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; layer.appendChild(d); return d; };
const stEls = SX.map(() => tag('st',''));
let stLine = -1;
const callouts = [[lid,'Enclosure','Measured and redrawn in CAD',.25],[parts,'Components','Identified, with alternates listed',.2],[pcb,'Circuit board','Traced into schematic and layout',0],[base,'Heat sink','Checked against thermal load',-.1]].map(([o,t,s,y]) => ({o,y,el:tag('co',`<b>${t}</b><span>${s}</span>`)}));
const tmp = V(0,0,0);
const place = (el, obj, x,y,z, op, ax, W,H) => { if (op < .01) { el.style.opacity = 0; return; } tmp.set(x,y,z); obj.localToWorld(tmp); tmp.project(cam);
  const px=(tmp.x+1)/2*W, py=(1-tmp.y)/2*H; el.style.opacity = op; el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(${ax},-50%)`; };

/* ================= Camera, one view per step ================= */
// d: direction to camera, l: look-at, w/h: size of the subject to fit, s: 1 = subject on the right, -1 = on the left
const views = [
 {d:[-.2,.13,1],  l:[.1,-.12,0],     w:4.7,h:3.9,s:1},  {d:[.35,.12,1], l:[0,0,0],    w:5.2,h:4.6,s:-1},
 {d:[-.55,.55,1],  l:[0,-.45,0],  w:4.2,h:3.7,s:1},  {d:[.5,.28,1],  l:[0,.35,0],  w:4.2,h:4.7,s:-1},
 {d:[-.42,.12,1],  l:[0,.1,0],     w:4.7,h:4,s:1},  {d:[.55,.85,1], l:[0,.2,0],   w:12.8,h:6,s:-1},
 {d:[-.42,.5,1],   l:[0,.5,0],    w:12.8,h:5,s:1},   {d:[.25,.62,1], l:[0,.35,.4], w:13,h:5.5,s:-1},
 {d:[-.45,.75,1],  l:[0,0,0],     w:4.3,h:3,s:1},    {d:[.55,.34,1], l:[.42,.1,0],   w:5,h:5.6,s:-1},
 {d:[-.6,.8,1],    l:[0,-.2,0],   w:12.6,h:9.2,s:1},     {d:[.75,.42,1], l:[0,1.15,.2],w:13.2,h:6.6,s:-1},
 {d:[.12,.06,1],   l:[0,0,0],     w:3.6,h:3.7,s:1}];
views[12].s = -1;
// nw: width to fit on phones, where angled scenes show wider than w
Object.assign(views[5],{nw:14.5}); Object.assign(views[6],{nw:15}); Object.assign(views[7],{nw:15}); Object.assign(views[8],{nw:4.8}); Object.assign(views[10],{nw:17}); views.forEach(v => v.nw = v.nw || v.w);
const steps = [...document.querySelectorAll('.step')]; let tops = [], room = [], W=1, H=1, narrow=false;
const measure = () => { W = document.documentElement.clientWidth; H = canvas.clientHeight || innerHeight; narrow = W <= 860;
  tops = steps.map(s => s.offsetTop); tops.push(steps[steps.length-1].offsetTop + Math.max(1, steps[steps.length-1].offsetHeight));
  // on phones the subject lives in the space between the header and the text
  // copy's top inside its sticky .hold is where it sits on screen; immune to toolbar show/hide
  room = steps.map(s => [72, Math.max(72 + Math.max(110, H*.2), s.querySelector('.copy').offsetTop - 6)]);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, narrow ? 1.5 : 1.75)); renderer.setSize(W,H,false); cam.aspect = W/H; };
const goal = () => { const y = scrollY; let i = 0; while (i < 12 && y >= tops[i+1]) i++; return cl(i + (y-tops[i])/(tops[i+1]-tops[i]), 0, 12); };
const mrg = (a,b,t) => { const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v,i)=>mix(v,b[k][i],t)) : mix(a[k],b[k],t); return o; };

let T = 0, mx=0, my=0, cx=0, cy=0, spin=0, sv=0, drag=null, last=0, dirty=true;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX/W-.5; my = e.clientY/H-.5; } if (drag !== null) { sv = (e.clientX-drag)*.006; spin += sv; drag = e.clientX; dirty = true; } }, {passive:true});
addEventListener('pointerdown', e => { if (!e.target.closest('.copy,form,#done,header,footer,#rail')) drag = e.clientX; });
['pointerup','pointercancel'].forEach(n => addEventListener(n, () => drag = null));
const ro = new ResizeObserver(() => { measure(); dirty = true; }); ro.observe(document.body);
measure(); T = goal();
const rail = document.getElementById('rail'), railA = [...rail.children], railAt = [0,1,5,8,11,12];

const frame = now => {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now-last)/1000 || .016), g = goal(); last = now;
  if (calm && !dirty && Math.abs(g-T) < 1e-4) return;
  T = calm ? g : (Math.abs(g-T) > 2.5 ? g : mix(T, g, 1-Math.exp(-dt*7))); dirty = false;
  const time = calm ? 3 : now/1000;
  draw(time, dt);
};
const draw = (time, dt) => {
  const i = Math.min(11, Math.floor(T)), f = T-i, u = i + ss(f, HOLD, 1), hold = n => cl((T-n)/HOLD), live = n => cl(1-Math.abs(u-n)*2.4);
  cx = mix(cx, calm?0:mx, 1-Math.exp(-dt*4)); cy = mix(cy, calm?0:my, 1-Math.exp(-dt*4));
  if (drag === null) { sv *= Math.exp(-dt*3); spin = (spin+sv)*Math.exp(-dt*.7); }

  /* camera */
  const v = mrg(views[i], views[i+1], u-i), tan = Math.tan(cam.fov*Math.PI/360);
  const r0 = mix(room[i][0],room[i+1][0],u-i), r1 = mix(room[i][1],room[i+1][1],u-i);
  const dist = narrow ? Math.max((v.nw||v.w)/(2*tan*cam.aspect*.9), v.h/(2*tan*.9*(r1-r0)/H)) :Math.max(v.w/(2*tan*cam.aspect*.54), v.h/(2*tan*.8));
  const dir = V(...v.d).normalize(), look = V(...v.l);
  cam.position.copy(look).addScaledVector(dir, dist); cam.lookAt(look);
  cam.translateX(cx*dist*.10); cam.translateY(-cy*dist*.07); cam.lookAt(look);
  if (narrow) cam.setViewOffset(W,H,0,H/2-(r0+r1)/2,W,H); else cam.setViewOffset(W,H,-v.s*W*.215,-H*.03,W,H);
  cam.updateMatrixWorld(); sun.target.position.copy(look); 
  torch.position.copy(look).addScaledVector(dir, dist*.38); torch.translateX(0); torch.position.addScaledVector(V(1,0,0).applyQuaternion(cam.quaternion), cx*7).addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion), 1-cy*5);
  scene.userData.dust.rotation.y = time*.012 + T*.12; scene.userData.dust.position.copy(look);
  const span = 2*dist*tan*1.15, up = V(0,1,0).applyQuaternion(cam.quaternion);
  // chapters enter from below and leave upward, in step with the page
  const enter = (grp,a,b) => { const o = u<a ? u-a : u>b ? u-b : 0; grp.visible = Math.abs(o) < .97; grp.position.copy(up).multiplyScalar(o*span); return grp.visible; };

  /* the A */
  const inOne = u < 5, aOff = inOne ? Math.max(0,u-4) : Math.min(0,u-12);
  A.visible = aOff > -.97 && aOff < .97 && (u < 5 || u > 11) && Math.abs(u-2) > .22;
  if (A.visible) {
    // [x,y,z,scale,turn]
    const key = [[0,.2,-.9,1.3,-.2],[0,0,0,.72,.25],[0,5,-5,.6,0],[0,1.25,0,.66,.3],[-1.72,1.5,-.35,.3,-.1],[-1.72,1.5,-.35,.3,-.1]];
    const a = u < 5 ? key[Math.min(4,i)].map((p,n) => mix(p, key[Math.min(5,i+1)][n], u-i)) : [0,narrow?.1:.62,0,narrow?.95:.66,.3];
    A.position.set(a[0],a[1],a[2]).addScaledVector(up, aOff*span); A.scale.setScalar(a[3]);
    board.rotation.set(Math.sin(time*.5)*.05 + cy*.25, a[4] + Math.sin(time*.4)*.12 + cx*.7 + spin + (inOne ? ss(u,0,1)*TAU + ss(u,2.2,3)*TAU : (1-ss(u,11,12))*-2.4), 0);
    const open = u < 5 ? ss(T,.02,.8) : 1-ss(u,11.3,12);
    rings.children.forEach((r,n) => { const s = n%2 ? 1 : -1; r.rotation.set(open*(n*.42+.3)*s + open*time*.12*s, open*(n*.55) + open*time*.09, n>1 ? time*.05 : 0); });
    rings.position.z = -.3*(1-open);
    for (let n=0;n<pulses.count;n++) { const q = (time*(.13+.02*(n%5)) + n*.377)%1, p = paths[n%paths.length].getPoint(n%2 ? 1-q : q); dum.position.copy(p); dum.rotation.set(0,0,0); dum.scale.setScalar(Math.sin(q*Math.PI)); dum.updateMatrix(); pulses.setMatrixAt(n,dum.matrix); dum.position.z += .03; dum.updateMatrix(); glows.setMatrixAt(n,dum.matrix); }
    pulses.instanceMatrix.needsUpdate = glows.instanceMatrix.needsUpdate = true;
  }

  /* paperwork */
  work.visible = u > .02 && u < 4.4;
  if (work.visible) {
    const come = ss(T,.3,.98), land = ss(u,1.05,1.95);
    swarm.forEach((m,q) => { for (let n=0;n<EACH;n++) { const s = sw[n*4+q], an = s.a + time*s.s + T*1.5, arr = ss(come,s.k*.4,.6+s.k*.4), far = s.r*mix(.75,1,arr), k = ss(land,s.k*.5,.5+s.k*.5);
        dum.position.set(mix(Math.cos(an)*far, (n%3-1)*.95, k), mix(s.y+Math.sin(time*.6+s.rx)*.15+(1-arr)*7, -.7, k), mix(Math.sin(an)*far*.8, (n%2-.5)*1.2, k));
        dum.rotation.set(mix(s.rx+time*s.s*1.4,-Math.PI/2,k), mix(s.ry+time*s.s,0,k), mix(s.rx*.3,0,k)); dum.scale.setScalar(k > .985 ? .0001 : 1); dum.updateMatrix(); m.setMatrixAt(n,dum.matrix); }
      m.visible = land < .999 && come > .001; m.instanceMatrix.needsUpdate = true; });
    shown = mix(shown, cl(state.hours/2,1,MAXS), calm ? 1 : 1-Math.exp(-dt*6));
    const grow = ss(u,1.35,2), N = Math.round(shown), go = ss(T,2.6,3.0)*.35 + .65*cl((T-3)/.62);
    for (let n=0;n<MAXS;n++) { const s = sh[n], lev = Math.floor(n/6), c = n%6, on = n < N && n < (N+31)*grow;
      if (!on) { dum.position.set(0,-50,0); dum.scale.setScalar(.0001); dum.rotation.set(0,0,0); }
      else { const order = 1-n/Math.max(1,N), k = cl((go*1.35 - order*.95 - s.d*.06)/.34), e = k*k*(3-2*k), drop = (1-ss(grow*(N+31)-n,0,30))*1.4;
        const x0=(c%3-1)*.95+s.x, y0=-1.44+lev*.0165+drop, z0=(c>2?.6:-.6)+s.z, sw2 = Math.sin(k*Math.PI);
        dum.position.set(mix(x0,0,e)+Math.cos(s.w+k*5)*sw2*1.25, mix(y0,1.1,e)+sw2*.35, mix(z0,.1,e)+Math.sin(s.w+k*5)*sw2*1.1);
        dum.rotation.set(k*5*Math.sin(s.w), s.r+k*6, k*4*Math.cos(s.w)); dum.scale.setScalar(k >= 1 ? .0001 : mix(1,.35,e)); }
      dum.updateMatrix(); sheets.setMatrixAt(n,dum.matrix); }
    sheets.visible = grow > .001; sheets.instanceMatrix.needsUpdate = true; workFloor.visible = u > 1.3 && u < 3.7;
  }

  /* report */
  report.visible = u > 3.03 && u < 4.97;
  if (report.visible) { const k = ss(u,3.1,3.98); report.position.set(mix(0,.1,k), mix(1.2,-.3,k), 0).addScaledVector(up, Math.max(0,u-4)*span); report.scale.setScalar(Math.max(.001,k)); report.rotation.set((1-k)*1.2, (1-k)*-3 -.12, 0);
    bars.forEach((b,n) => b.scale.y = Math.max(.001, DAYS[n]/100*1.75*ss(T, 3.8+n*.05, 4.02+n*.05))); }

  /* plant */
  const intro = u < .97; plant.scale.setScalar(intro ? .47 : 1);
  if (enter(plant,5,7) || intro) {
    if (intro) { plant.visible = true; plant.position.set(.15, -1.66 - ss(u,0,.8)*4.2, .95); }
    const solid = n => intro ? 1 : ss(T, 5.62+n*.05, 5.86+n*.05), hop = cl((performance.now()-state.bump)/900);
    grid.visible = !intro && u < 6.2; slab.visible = intro || u > 5.4; 
    machines.forEach((m,n) => { const k = solid(n), h2 = calm ? 0 : Math.sin(cl(hop*1.9-n*.15)*Math.PI)*.45; m.visible = k > .001; m.position.y = (1-k)*4.5 + h2; m.rotation.y = (1-k)*.8; if (intro) m.position.y = 0;
      const gk = ss(T, 4.72+n*.06, 4.98+n*.06); ghosts[n].visible = k < .98 && gk > .001; ghosts[n].scale.set(1,Math.max(.001,gk),1); });
    belts.visible = intro || u > 5.8; belts.scale.x = intro ? 1 : Math.max(.001, ss(u,5.8,6.05)); 
    const run = intro ? 1 : ss(u,6.3,6.95); desk.visible = run > .001; desk.scale.setScalar(Math.max(.001,run)); net.forEach((n2,n) => { const s = intro ? 1 : ss(u,6.4+n*.05,6.7+n*.05); n2.g.visible = s > .001; n2.g.scale.set(1,1,s||.001); n2.g.position.z = (1-s)*.85; });
    jobs.visible = intro || u > 5.95; for (let n=0;n<16;n++) { const q = (n/16 + time*.022 + T*.12)%1; dum.position.set(-5+q*10.1,.6,0); dum.rotation.set(0,0,0); dum.scale.setScalar(ss(q,0,.03)*(1-ss(q,.96,1))||.001); dum.updateMatrix(); jobs.setMatrixAt(n,dum.matrix); } jobs.instanceMatrix.needsUpdate = true;
    bits.visible = run > .9; if (bits.visible) { for (let n=0;n<18;n++) { const q = (time*.3+n*.29)%1; dum.position.copy(net[n%6].cp.getPoint(q)); dum.position.y = .06; dum.scale.setScalar(Math.sin(q*Math.PI)||.001); dum.updateMatrix(); bits.setMatrixAt(n,dum.matrix); } bits.instanceMatrix.needsUpdate = true; }
  }
  if (stLine !== state.line) { stLine = state.line; LINES[stLine].forEach((t,n) => stEls[n].textContent = t); }
  plant.updateMatrixWorld(true);
  stEls.forEach((e,n) => place(e, plant, SX[n], machines[n].userData.top + .32 + (n%2)*.68, 0, narrow ? 0 : cl(ss(T,5.9+n*.03,6+n*.03) - ss(u,6.05,6.3)), '-50%', W, H));

  /* product */
  if (enter(prod,8,10)) {
    const ex = ss(T,8.6,9.08)*(1-ss(T,9.44,9.74)), many = ss(T,9.68,10.02);
    unit.visible = many < .02; unit.rotation.set(0, -.25+Math.sin(time*.35)*.12 + spin + ss(u,8,9)*.5 - ss(u,9,10)*.25, 0);
    lid.position.y = .32 + ex*1.6; parts.position.y = .02 + ex*.72; pcb.position.y = -.03 + ex*.02; base.position.y = -.06 - ex*1.0; screws.position.y = .56 + ex*1.95;
    lid.rotation.y = ex*.0; prodFloor.visible = ex < .5; prodFloor.position.y = -.5 ;
    parts.visible = pcb.visible = ex > .01;
    bl.visible = bb.visible = bf.visible = many >= .02;
    if (bl.visible) { for (let n=0;n<NB;n++) { const c = n%4, r = Math.floor(n/4), hx = (c-1.5)*3.25, hz = (r-2.5)*2.35, home = c===1&&r===3, d = Math.hypot(hx+1.6,hz-1.2)/9, k = home ? 1 : ss(many, d*.6, .4+d*.6), h = (1-k)*3;
        dum.rotation.set(0,home ? mix(0.0,0,k) : (1-k)*1.2,0); dum.scale.setScalar(home ? .8 : Math.max(.001,k)*.8); const px=mix(0,hx,many)*.8, pz=mix(0,hz,many)*.8;
        [[bl,.32],[bb,-.06],[bf,.575]].forEach(([m,y]) => { dum.position.set(home?px:hx*.8, y*.8+(home?0:h), home?pz:hz*.8); dum.updateMatrix(); m.setMatrixAt(n,dum.matrix); }); }
      [bl,bb,bf].forEach(m => m.instanceMatrix.needsUpdate = true); }
    unit.scale.setScalar(mix(1,.8,ss(T,9.55,9.7)));
    prod.updateMatrixWorld(true);
    callouts.forEach(c => place(c.el, prod, 0, c.o.position.y+c.y, 0, 0, '0', W, H));
    if (ex > .5) { const right = V(1,0,0).applyQuaternion(cam.quaternion); callouts.forEach(c => { const p = right.clone().multiplyScalar(narrow ? 1.6 : 1.72); place(c.el, prod, p.x, c.o.position.y+c.y, p.z, ss(ex,.75,1), '0', W, H); }); }
  } else callouts.forEach(c => c.el.style.opacity = 0);

  /* container */
  if (enter(port,11,11)) {
    const load = cl((T-10.7)/.52), shut = ss(T,11.2,11.34), up2 = ss(T,11.36,11.95)*6;
    doors.forEach((d,n) => d.rotation.y = (n ? 1 : -1)*(1-shut)*-(n ? 1.9 : 2.75));
    for (let n=0;n<NC;n++) { const q = load*1.9 - n*.105, x = mix(5.2,-1.2+0*n,cl(q)); const inside = x < .55; dum.position.set(x,(inside?.4:.46),.6); dum.rotation.set(0,0,0); dum.scale.setScalar(q <= 0 || q >= 1 ? .001 : ss(q,0,.06)); dum.updateMatrix(); cart.setMatrixAt(n,dum.matrix); tape.setMatrixAt(n,dum.matrix); }
    cart.instanceMatrix.needsUpdate = tape.instanceMatrix.needsUpdate = true;
    box1.position.y = .02 + up2; box1.rotation.y = 0; lift.position.set(-1.6, mix(5.4, 2.24, ss(T,11.12,11.34)) + up2, .6);
  }

  /* chapter rail */
  rail.style.setProperty('--p', cl(railAt.findIndex((s,n) => T < (railAt[n+1]||99)) + 0 + (() => { const n = railAt.findIndex((s,m) => T < (railAt[m+1]??99)); return n < 5 ? (T-railAt[n])/(railAt[n+1]-railAt[n]) : 0; })(), 0, 5)/5);
  const cur = railAt.reduce((m,s,n) => T >= s-.3 ? n : m, 0); railA.forEach((a,n) => { a.classList.toggle('on', n===cur); n===cur ? a.setAttribute('aria-current','true') : a.removeAttribute('aria-current'); });

  renderer.render(scene, cam);
};
requestAnimationFrame(frame);
document.querySelectorAll('input').forEach(e => e.addEventListener('input', () => { dirty = true; }));
}
};
// The report, forms and container are drawn with Montserrat, so wait briefly for the font
Promise.race([document.fonts ? Promise.all(['600','700','800'].map(w => document.fonts.load(w+' 30px Montserrat'))).catch(() => 0) : 0, new Promise(r => setTimeout(r, 1500))]).then(startStory);
