// Escena de puntos en WebGL. Cada punto es un mensaje y la forma cambia con el scroll:
// globo de conversación, mensajes que pasan de largo, recorrido, servidores, calma y otra vez el globo.
// Basado en el motor de captacion360.aicorebots.com.
const Campo = (() => {
  const cv = document.getElementById('campo');
  const nada = { dibujar() {}, medir() {}, objetivo() {}, camara() {}, viaje() {}, zonas() {}, pausa() {} };
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) { cv.style.display = 'none'; return nada; }
  const movil = matchMedia('(max-width:820px)').matches;
  const N = movil ? 15000 : 42000, RASTRO = 8, ZONAS = 6, TAU = Math.PI * 2;
  // zonas de texto: ahí los puntos y la luz se apagan para que las letras se lean
  const glZona = `uniform vec4 zona[${ZONAS}];uniform float fuerza[${ZONAS}];
  float limpio(vec2 q){float s=1.;for(int i=0;i<${ZONAS};i++){vec2 d=max(abs(q-zona[i].xy)-zona[i].zw,0.);if(fuerza[i]>0.)s*=1.-fuerza[i]*(1.-smoothstep(.02,.17,length(d)));}return s;}`;

  const vsP = `
  attribute vec3 a,b;attribute vec4 r;
  uniform float m,t,asp,px,brillo,cam,vel,ga,gb,la,lb,ta,tb,viaje,foco,mueve;
  uniform vec3 oa,ob,ca,cb;uniform vec2 raton;uniform vec4 est[${RASTRO}];
  varying vec3 vc;varying float va,vb;
  ${glZona}
  vec3 giro(vec3 p,float g){float c=cos(g),s=sin(g);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
  // los tres puntos de "escribiendo": suben uno detrás de otro. l es la escala del globo, 0 si la forma no es un globo
  float punto(vec3 p,float l,out float salto){salto=0.;float es=0.;if(l>0.)for(int i=0;i<3;i++){float k=float(i);if(length(p-vec3((k-1.)*.46*l,0.,0.))<.2*l){es=1.;salto=max(0.,sin(t*3.4-k*.8))*.15*l;}}return es;}
  vec3 paso(vec3 p,float w){return vec3(p.xy,mix(p.z,mod(p.z+viaje+6.,8.)-6.,w));}
  float borde(vec3 p,float g,float l,float es){return l>0.?mix(mix(.34,1.75,pow(1.-abs(normalize(giro(p,g)).z),1.2)),1.5,es):1.;}
  void main(){
    float k=smoothstep(r.y*.5,r.y*.5+.5,m),sa,sb;
    float ea=punto(a,la,sa),eb=punto(b,lb,sb);
    vec3 A=giro(paso(a,ta)+vec3(0.,sa,0.),ga)+oa,B=giro(paso(b,tb)+vec3(0.,sb,0.),gb)+ob;
    vec3 p=mix(A,B,k);
    float vuelo=sin(3.14159*k);
    p+=vuelo*vec3(sin(r.z*40.+p.y*3.+t*.3),cos(r.w*40.+p.x*3.),sin(r.y*60.))*(.1+.5*r.z);
    p+=.007*vec3(sin(t*.8+r.z*30.),cos(t*.7+r.w*30.),sin(t+r.y*20.));
    p=giro(p,raton.x*.1);p.y+=raton.y*.06*p.z;p.z+=cam;
    float dist=3.2-p.z,d=3.2/max(dist,.05);
    vec2 q=p.xy*d;
    float agita=0.;
    if(mueve>0.)for(int i=0;i<${RASTRO};i++){vec2 e=q-est[i].xy;float f=exp(-dot(e,e)*16.);q+=f*(est[i].zw*1.5+vec2(-e.y,e.x)*length(est[i].zw)*7.);agita+=f*length(est[i].zw);}
    q.y+=vel*(r.z-.5)*.35*d;
    gl_Position=dist<.12?vec4(9.,9.,0.,1.):vec4(q.x/asp,q.y,0.,1.);
    float pulso=exp(-fract(t*.17-r.x)*11.);
    float borr=clamp(abs(p.z-foco)*.55-.12,0.,1.);
    if(r.w>.985)borr=max(borr,.75);
    vc=mix(ca,cb,k)*(.75+.5*r.z)+(pulso*.5+min(agita*3.,.7)+.35*mix(ea,eb,k))*vec3(.4,.55,.6);
    float tam=px*d*(1.+1.3*r.z*r.z+pulso*1.8);
    va=(.3+.45*r.w+pulso*.8)*brillo/(1.+borr*borr*26.)*smoothstep(.1,.7,dist);
    float li=limpio(q);va*=mix(borde(a,ga,la,ea),borde(b,gb,lb,eb),k)*mix(.07,1.,li);tam*=mix(.6,1.,li);vb=borr;
    gl_PointSize=min(tam*(1.+borr*9.),${movil ? '40.' : '90.'});
  }`;
  const fsP = `precision mediump float;varying vec3 vc;varying float va,vb;
  void main(){float d=length(gl_PointCoord-.5)*2.;float c=mix(smoothstep(1.,.0,d),smoothstep(1.,.82,d)*.8,vb);gl_FragColor=vec4(vc*c*va,1.);}`;
  const vsF = `attribute vec2 v;varying vec2 u;void main(){u=v;gl_Position=vec4(v,0.,1.);}`;
  // luz volumétrica: haces que salen de un foco y atraviesan niebla
  const fsF = `precision mediump float;varying vec2 u;uniform float t,asp,fz;uniform vec2 c;uniform vec3 col;
  ${glZona}
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+9.)*.15;}
  void main(){vec2 p=vec2(u.x*asp,u.y),e=p-c;float r=length(e);vec2 s=e/max(r,.001);
    float haz=fb(s*2.6+vec2(t*.05,-t*.03))*fb(s*6.+t*.04);
    float nie=fb(p*1.3+vec2(t*.04,t*.02));
    float l=(pow(haz,1.5)*2.2*exp(-r*.75)+exp(-r*2.1)*.5)*(.35+nie);
    gl_FragColor=vec4(vec3(.035,.047,.07)+col*l*fz*mix(.4,1.,limpio(p))+(h(u*91.+t)-.5)*.012,1.);}`;
  const vsC = `attribute vec2 v;varying vec2 u;void main(){u=v*.5+.5;gl_Position=vec4(v,0.,1.);}`;
  const fsC = `precision mediump float;varying vec2 u;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,u);}`;
  const prog = (v, f) => {
    const p = gl.createProgram();
    const ss = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([tipo, src]) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p); return [p, ss];
  };
  const listo = ([p, ss]) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) ss.forEach(s => console.error(gl.getShaderInfoLog(s)));
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u, a: n => gl.getAttribLocation(p, n) };
  };
  const [P, F, C] = [prog(vsP, fsP), prog(vsF, fsF), prog(vsC, fsC)].map(listo);

  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const R = new Float32Array(N * 4), H = new Float32Array(N), E = new Float32Array(N), W = new Float32Array(N);
  for (let i = 0; i < N; i++) { for (let j = 0; j < 4; j++) R[i * 4 + j] = azar(); H[i] = azar(); E[i] = azar(); W[i] = azar(); }
  const nuevo = datos => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (datos) gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW); return b; };
  const bufR = nuevo(R), quad = nuevo(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  const mezcla = (a, b, k) => a + (b - a) * k, suave = k => k * k * (3 - 2 * k);

  // globo de conversación en cortes, con la cola abajo a la izquierda y tres esferas dentro
  const pot = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  const globo = (u, h, e, w) => {
    const an = u * TAU;
    if (e > .76) { const k = Math.floor((e - .76) / .08001), y = Math.round((h * 2 - 1) * 13) / 13, r = Math.sqrt(1 - y * y) * .145; return [(k - 1) * .46 + Math.cos(an) * r, y * .145, Math.sin(an) * r]; }
    if (e > .7) { const k = Math.round(h * 18) / 18, r = (1 - k) ** .8; return [mezcla(-.5, -.9, k ** 1.3) + Math.cos(an) * .2 * r, mezcla(-.6, -1.04, k), Math.sin(an) * .2 * r]; }
    const t = Math.sin((Math.round(h * 34) / 34 * 2 - 1) * Math.PI / 2), s = (1 - Math.abs(t) ** 3.2) ** (1 / 3.2);
    const x = pot(Math.cos(an), .62), y = pot(Math.sin(an), .62);
    return [x * 1.02 * s, y * .68 * s, t * .36 + (w - .5) * .01];
  };
  // tres torres de servidores: repisas, cantos, ranuras y luces de estado
  const torres = (u, h, e, w) => {
    const k = Math.floor(w * 2.999), cx = (k - 1) * .66, an = .27, al = .92, fo = .34, U = 11, j = Math.floor(h * (U + .999));
    if (e < .42) { const s = u * 4, q = s % 1 * 2 - 1, l = Math.floor(s), y = -al + 2 * al * j / U; return [cx + (l === 0 ? q * an : l === 1 ? an : l === 2 ? -q * an : -an), y, l === 0 ? fo : l === 1 ? -q * fo : l === 2 ? -fo : q * fo]; }
    if (e < .56) { const c = Math.floor(u * 4); return [cx + (c % 2 ? an : -an), h * 2 * al - al, c > 1 ? fo : -fo]; }
    const n = Math.floor(h * (U - .001)), y = -al + 2 * al * (n + .5) / U;
    if (e < .84) return [cx + mezcla(-.05, an * .82, u), y + (Math.floor(E[(u * N) | 0] * 3) - 1) * .035, fo + .004];
    const l = (n * 7 + k * 3) % 3 ? 2 : 1; return [cx - an * .78 + Math.floor(u * l) * .07 + (E[(u * N) | 0] - .5) * .018, y + (H[(u * N) | 0] - .5) * .018, fo + .01];
  };
  const eg = movil ? .5 : .74, ef = movil ? .46 : .6;
  const por = (v, k) => v.map(x => x * k);
  const FORMAS = [
    (u, h, e, w) => por(globo(u, h, e, w), eg),
    // túnel de mensajes que nadie tomó
    (u, h, e, w, asp) => { const an = u * TAU, ra = 1.05 + 1.9 * h ** .8; return [Math.cos(an) * ra * Math.max(.75, asp * .72), Math.sin(an) * ra * .8, w * 8 - 6]; },
    // recorrido: hebras trenzadas que cruzan la pantalla
    (u, h, e, w, asp) => { const x = u * 2 - 1, k = Math.floor(h * 9) / 9 * TAU + u * 9, g = .13 + .1 * Math.sin(u * 7 + 1), s = e > .9 ? 1.5 + w * 3 : 1; return [x * asp * 1.45, -.12 + Math.sin(u * 6.5 + .6) * .3 + Math.cos(k) * g * s, Math.sin(k) * g * 2.2 * s - .25]; },
    (u, h, e, w, asp) => [(u * 2 - 1) * asp * 1.6, -.7 + Math.sin(u * 14 + h * 5) * .08, mezcla(-4, 1.4, h)],
    (u, h, e, w) => por(torres(u, h, e, w), movil ? .42 : .86),
    // superficie en calma
    (u, h, e, w, asp) => { const f = Math.round(h * 26) / 26; return [(u * 2 - 1) * asp * 2, -.82 + Math.sin(u * 9 + f * 5) * .1 * (1 - f * .5) + f * .35, 1.4 - f * 5]; },
    (u, h, e, w) => por(globo(u, h, e, w), ef)
  ];
  const A = [.02, .4, .8], G = [.2, .27, .36];
  // por forma: color, brillo, globo (escala), túnel, posición, luz y foco de luz
  const lugar = asp => [
    { c: A, b: 1.15, l: eg, o: movil ? [.02, -.42, 0] : [asp * .5, .04, 0], z: .5 },
    { c: G, b: .9, l: 0, v: 1, o: [0, 0, 0], z: .45, f: [0, 0] },
    { c: A, b: .85, l: 0, o: [0, 0, 0], z: .45 },
    { c: A, b: .8, l: 0, o: [0, 0, 0], z: .3 },
    { c: A, b: 1.05, l: 0, o: movil ? [0, -.5, 0] : [asp * .46, -.02, 0], z: .5 },
    { c: A, b: .5, l: 0, o: [0, 0, 0], z: .15, f: [0, -1] },
    { c: A, b: movil ? .8 : 1.1, l: ef, o: [0, movil ? .42 : .4, 0], z: .6 }];
  const FIN = FORMAS.length - 1, buf = FORMAS.map(() => nuevo());
  let L = lugar(1), asp = 1, dpr = 1, f = 0, meta = 0, ancho = 0, alto = 0, rx = 0, ry = 0, mx = 0, my = 0, zoom = 0, zm = 0, via = 0, vm = 0, quieta = false, vivos = N, lento = 0, antes = 0, vel = 0;
  const zn = new Float32Array(ZONAS * 4), zf = new Float32Array(ZONAS), est = new Float32Array(RASTRO * 4); let ie = 0, pxy = null;
  function medir() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (alto && w === ancho && Math.abs(h - alto) < 120) return; // la barra del navegador móvil no obliga a recalcular
    ancho = w; alto = h; asp = w / h; tamano(movil ? 1.5 : 1.6); L = lugar(asp);
    hechas.fill(false); clearTimeout(turno); turno = setTimeout(adelantar, 300);
  }
  // cada forma se calcula cuando hace falta; las demás se adelantan de a una en los ratos libres
  const hechas = FORMAS.map(() => false), Q = new Float32Array(N * 3), libre = window.requestIdleCallback || (f => setTimeout(f, 60)); let turno = 0;
  function preparar(j) {
    if (hechas[j]) return; hechas[j] = true;
    for (let i = 0; i < N; i++) Q.set(FORMAS[j](R[i * 4], H[i], E[i], W[i], asp), i * 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf[j]); gl.bufferData(gl.ARRAY_BUFFER, Q, gl.STATIC_DRAW);
  }
  function adelantar() { const j = hechas.indexOf(false); if (j >= 0) { preparar(j); libre(adelantar); } }
  let bw = 1, bh = 1;
  function tamano(max) {
    dpr = Math.min(devicePixelRatio || 1, max); cv.width = ancho * dpr; cv.height = alto * dpr; bw = Math.ceil(ancho / 4); bh = Math.ceil(alto / 4);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; if (e.pointerType === 'mouse') { mx = x; my = y; }
    if (pxy) { const dx = (x - pxy[0]) * asp, dy = y - pxy[1]; if (dx * dx + dy * dy > .0009) { const n = Math.min(1, .16 / Math.hypot(dx, dy)); est.set([x * asp, y, dx * n, dy * n], ie * 4); ie = (ie + 1) % RASTRO; pxy = [x, y]; } } else pxy = [x, y];
  }, { passive: true });
  const triangulo = pr => { const a = pr.a('v'); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function dibujar(seg, directo) {
    if (quieta) { antes = 0; f = meta; return; }
    if (antes) { const d = (seg - antes) * 1000; lento = lento * .95 + d * .05; if (lento > 26 && vivos > N * .3) { vivos = Math.floor(vivos * .7); if (dpr > 1) tamano(Math.max(1, dpr - .3)); lento = 16; } } antes = seg;
    f = directo ? meta : f + (meta - f) * .12; if (Math.abs(meta - f) < .0005) f = meta;
    zoom = directo ? zm : zoom + (zm - zoom) * .12; via = directo ? vm : via + (vm - via) * .12; rx += (mx - rx) * .05; ry += (my - ry) * .05; vel *= .9;
    for (let i = 0; i < RASTRO; i++) { est[i * 4 + 2] *= .94; est[i * 4 + 3] *= .94; est[i * 4] += est[i * 4 + 2] * .05; est[i * 4 + 1] += est[i * 4 + 3] * .05; }
    const i = Math.min(FIN - 1, Math.floor(f)), m = f - i, p = L[i], q = L[i + 1], mz = (a, b) => mezcla(a || 0, b || 0, m), v3 = (a, b) => a.map((x, j) => mz(x, b[j]));
    preparar(i); preparar(i + 1);
    gl.disable(gl.BLEND); gl.useProgram(F.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, bw, bh);
    const fo = v3(p.f || p.o, q.f || q.o);
    gl.uniform1f(F.u.t, seg); gl.uniform1f(F.u.asp, asp); gl.uniform2f(F.u.c, fo[0], fo[1]); gl.uniform3fv(F.u.col, v3(p.c, q.c)); gl.uniform1f(F.u.fz, mz(p.z, q.z) * (1 + zoom * .7 * (f < 1 ? 1 - f : 0)));
    gl.uniform4fv(F.u.zona, zn); gl.uniform1fv(F.u.fuerza, zf);
    triangulo(F);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(C.p); triangulo(C);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.p);
    const U = P.u, at = (n, b, k) => { const a = P.a(n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 0, 0); };
    at('a', buf[i], 3); at('b', buf[i + 1], 3); at('r', bufR, 4);
    const rot = j => j === 0 ? -.3 + Math.sin(seg * .35) * .24 + zoom * .3 : j === 4 ? -.62 + Math.sin(seg * .25) * .16 + (f - 4) * .6 : j === FIN ? Math.sin(seg * .35) * .4 : 0;
    const mueve = est.some((x, j) => j % 4 > 1 && Math.abs(x) > 1e-4) ? 1 : 0; // sin cursor en movimiento, el fluido no se calcula
    const K = { mueve, m, t: seg, asp, px: dpr * (movil ? 1.45 : 1.5), brillo: mz(p.b, q.b) * (movil ? .9 : 1) * Math.sqrt(N / vivos), cam: i === 0 ? zoom * 2.75 * (1 - suave(m)) : 0, vel, viaje: via, ga: rot(i), gb: rot(i + 1), la: p.l, lb: q.l, ta: p.v || 0, tb: q.v || 0, foco: i === 0 ? zoom * .8 : 0 };
    for (const k in K) gl.uniform1f(U[k], K[k]);
    const cen = i === 0 ? [mezcla(p.o[0], 0, suave(zoom)), mezcla(p.o[1], 0, suave(zoom)), 0] : p.o; // la cámara entra por el centro del globo
    gl.uniform3fv(U.oa, cen); gl.uniform3fv(U.ob, q.o); gl.uniform3fv(U.ca, p.c); gl.uniform3fv(U.cb, q.c); gl.uniform2f(U.raton, rx, ry); gl.uniform4fv(U.est, est); gl.uniform4fv(U.zona, zn); gl.uniform1fv(U.fuerza, zf);
    gl.drawArrays(gl.POINTS, 0, vivos);
  }
  let ul = 0;
  addEventListener('scroll', () => { const d = scrollY - ul; ul = scrollY; vel = Math.max(-1, Math.min(1, vel + d / innerHeight * .5)); }, { passive: true });
  cv.addEventListener('webglcontextlost', () => { cv.style.display = 'none'; quieta = true; });
  medir();
  return { dibujar, medir, objetivo(v) { meta = Math.max(0, Math.min(FIN, v)); }, camara(z) { zm = z; }, viaje(z) { vm = z; }, pausa(q) { quieta = q; },
    zonas(lista) { zf.fill(0); lista.slice(0, ZONAS).forEach(({ r, v }, i) => { zn.set([((r.left + r.right) / ancho - 1) * asp, 1 - (r.top + r.bottom) / alto, r.width / ancho * asp, r.height / alto], i * 4); zf[i] = v; }); } };
})();
