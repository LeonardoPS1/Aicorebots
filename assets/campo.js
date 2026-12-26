// Escena de puntos en WebGL. Cada punto es un mensaje y la forma cambia con el scroll:
// núcleo de IA, mensajes que pasan de largo, recorrido, servidores, calma y otra vez el núcleo.
// El núcleo (AI + core) es una esfera encendida dentro de una red neuronal, con tres anillos que giran.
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
  attribute vec3 a,b;attribute vec4 r,n;
  uniform float m,t,asp,px,brillo,cam,vel,ga,gb,la,lb,ta,tb,viaje,foco,mueve,entra;
  uniform vec3 oa,ob,ca,cb;uniform vec2 raton;uniform vec4 est[${RASTRO}];
  varying vec3 vc;varying float va,vb,ve;
  ${glZona}
  vec3 giro(vec3 p,float g){float c=cos(g),s=sin(g);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
  // partes del núcleo, en n.x: 0 centro, 1 red, 2 a 4 anillos, 5 destellos. l es la escala, 0 si la forma no es el núcleo
  vec3 nucleo(vec3 p,float l){
    if(l<=0.)return p;
    if(n.x<.5)return giro(p,t*.5)*(1.+.05*sin(t*1.7));
    if(n.x<1.5||n.x>4.5)return giro(p,t*.09);
    float j=n.x-2.,g=t*(.2-.05*j)*(j==1.?-1.:1.)+j*2.1,c=cos(g),s=sin(g);
    p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);return giro(p,j*1.05+t*.06);
  }
  vec3 paso(vec3 p,float w){return vec3(p.xy,mix(p.z,mod(p.z+viaje+6.,8.)-6.,w));}
  float senal(){return n.x>.5&&n.x<1.5?exp(-fract(t*.32-n.y+n.z)*7.):0.;}
  float luz(vec3 p,float l){return l<=0.?1.:n.x<.5?1.15:n.x<1.5?(.5+.75*smoothstep(-.5*l,.6*l,p.z))*n.w:n.x<4.5?.55+.65*smoothstep(-.8*l,.9*l,p.z):1.;}
  vec3 tinte(vec3 c,float l){return l<=0.?c:n.x<.5?vec3(.2,.52,.82):n.x>1.5&&n.x<4.5?vec3(.95,.55,.26):n.x>4.5?vec3(.9,.8,.7):c;}
  void main(){
    float k=smoothstep(r.y*.5,r.y*.5+.5,m);
    vec3 A0=giro(nucleo(paso(a,ta),la),ga),B0=giro(nucleo(paso(b,tb),lb),gb);
    float lej=1.-smoothstep(r.y*.45,r.y*.45+.55,entra);A0=A0*(1.+lej*(1.+3.5*r.z))+lej*vec3(0.,sin(r.x*30.)*.5,0.);
    vec3 A=A0+oa,B=B0+ob;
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
    float en=la>0.?1.-k:0.;if(lb>0.)en=max(en,k);float pulso=mix(exp(-fract(t*.17-r.x)*11.),senal(),en);
    float borr=clamp(abs(p.z-foco)*.55-.12,0.,1.);
    if(r.w>.985)borr=max(borr,.75*(1.-en));
    vc=mix(tinte(ca,la),tinte(cb,lb),k)*(.75+.5*r.z)+(pulso*.9+min(agita*3.,.7))*vec3(.45,.6,.65);
    float tam=px*d*(1.+1.3*r.z*r.z+pulso*1.8);
    va=(.3+.45*r.w+pulso*.8)*brillo/(1.+borr*borr*26.)*smoothstep(.1,.7,dist);
    if(n.x<.5)va*=mix(1.,mix(1.,.07,smoothstep(1.25,2.6,d)),en);else if(n.x<4.5)va*=mix(1.,.34,smoothstep(1.2,2.4,d)*en);float li=limpio(q);va*=mix(luz(A0,la),luz(B0,lb),k)*mix(.07,1.,li);tam*=mix(.6,1.,li);vb=borr;
    gl_PointSize=min(tam*(1.+borr*9.),${movil ? '40.' : '90.'});
    ve=n.x>4.5?en:0.;if(ve>.5){float gu=pow(max(0.,sin(t*.7+r.x*40.)),6.)*smoothstep(.8,1.,entra);va=gu*li*brillo*step(.6,dist);vb=0.;gl_PointSize=px*${movil ? '26.' : '44.'}*(.5+.6*r.z)*(.4+.6*gu);}
  }`;
  const fsP = `precision mediump float;varying vec3 vc;varying float va,vb,ve;
  void main(){vec2 e=abs(gl_PointCoord-.5)*2.;float d=length(e);if(ve>.5){float f=max(0.,1.-d);gl_FragColor=vec4(vc*va*f*(.035/(e.x+.02)*f+.035/(e.y+.02)*f+.05/(d*d+.03)*f),1.);return;}float c=mix(smoothstep(1.,.0,d),smoothstep(1.,.82,d)*.8,vb);gl_FragColor=vec4(vc*c*va,1.);}`;
  const vsF = `attribute vec2 v;varying vec2 u;void main(){u=v;gl_Position=vec4(v,0.,1.);}`;
  // luz volumétrica: haces que salen de un foco y atraviesan niebla
  const fsF = `precision mediump float;varying vec2 u;uniform float t,asp,fz,cal;uniform vec2 c;uniform vec3 col;
  ${glZona}
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+9.)*.15;}
  void main(){vec2 p=vec2(u.x*asp,u.y),e=p-c;float r=length(e);vec2 s=e/max(r,.001);
    float haz=fb(s*2.6+vec2(t*.05,-t*.03))*fb(s*6.+t*.04);
    float nie=fb(p*1.3+vec2(t*.04,t*.02));
    float l=(pow(haz,1.5)*2.2*exp(-r*.75)+exp(-r*2.1)*.5)*(.35+nie);
    gl_FragColor=vec4(vec3(.035,.047,.07)+mix(col,mix(vec3(.62,.27,.1),vec3(.3,.16,.62),n(s*1.7+4.)),cal*smoothstep(.45,.72,n(s*1.9+vec2(t*.05,2.))))*l*fz*mix(.4,1.,limpio(p))+(h(u*91.+t)-.5)*.012,1.);}`;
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

  const mezcla = (a, b, k) => a + (b - a) * k, suave = k => k * k * (3 - 2 * k);
  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const R = new Float32Array(N * 4), H = new Float32Array(N), E = new Float32Array(N), W = new Float32Array(N);
  for (let i = 0; i < N; i++) { for (let j = 0; j < 4; j++) R[i * 4 + j] = azar(); H[i] = azar(); E[i] = azar(); W[i] = azar(); }
  const nuevo = datos => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (datos) gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW); return b; };
  const NU = new Float32Array(N * 4), CU = new Float32Array(N * 3); armar();
  const bufR = nuevo(R), bufN = nuevo(NU), quad = nuevo(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();

  // núcleo: esfera central, nodos unidos por sinapsis y anillos de esfera armilar
  function armar() {
    const nodos = [], M = movil ? 30 : 44;
    for (let i = 0; i < M; i++) { const y = 1 - 2 * (i + .5) / M, q = Math.sqrt(1 - y * y), g = i * 2.39996, d = .52 + .2 * azar(); nodos.push([Math.cos(g) * q * d, y * d, Math.sin(g) * q * d]); }
    const lazos = [];
    nodos.forEach((p, i) => {
      nodos.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([, j]) => { if (j > i) lazos.push([p, nodos[j], .75]); });
      if (i % 2 === 0) { const d = Math.hypot(...p); lazos.push([p, p.map(v => v / d * .2), 1]); }
    });
    const fases = lazos.map(azar);
    for (let i = 0; i < N; i++) {
      const u = azar(), v = azar(), w = azar(), e = azar(), an = u * TAU; let p, g, y = 0, z = 0, b = 1;
      if (i < 16) { g = 5; const q = nodos[i * 2 % M]; p = q.slice(); }
      else if (e < .24) { g = 0; const h = Math.round((v * 2 - 1) * 15) / 15, q = Math.sqrt(1 - h * h), d = w < .7 ? .185 : .185 * Math.cbrt(azar()); p = [Math.cos(an) * q * d, h * d, Math.sin(an) * q * d]; }
      else if (e < .62) { g = 1; const k = Math.floor(v * lazos.length), [c, d, br] = lazos[k]; y = u; z = fases[k]; b = br; const co = Math.sin(u * Math.PI) * .035; p = c.map((x, j) => mezcla(x, d[j], u) * (1 + co) + (azar() - .5) * .007); }
      else if (e < .74) { g = 1; const q = nodos[Math.floor(v * M)], h = w * 2 - 1, s = Math.sqrt(1 - h * h), d = .026; y = .5; z = u; b = 1.7; p = [q[0] + Math.cos(an) * s * d, q[1] + h * d, q[2] + Math.sin(an) * s * d]; }
      else { const j = Math.floor(v * 3), ra = .84 + j * .1; g = 2 + j; if (w < .6) p = [Math.cos(an) * ra, (azar() < .5 ? -1 : 1) * .016, Math.sin(an) * ra]; else { const m = Math.round(u * 72) / 72 * TAU, l = Math.round(u * 72) % 6 ? .012 : .034; p = [Math.cos(m) * (ra - azar() * l), (azar() - .5) * .03, Math.sin(m) * (ra - azar() * l)]; } }
      CU.set(p, i * 3); NU.set([g, y, z, b], i * 4);
    }
  }
  const nucleo = (i, k) => [CU[i * 3] * k, CU[i * 3 + 1] * k, CU[i * 3 + 2] * k];
  // tres torres de servidores: repisas, cantos, ranuras y luces de estado
  const torres = (u, h, e, w) => {
    const k = Math.floor(w * 2.999), cx = (k - 1) * .66, an = .27, al = .92, fo = .34, U = 11, j = Math.floor(h * (U + .999));
    if (e < .42) { const s = u * 4, q = s % 1 * 2 - 1, l = Math.floor(s), y = -al + 2 * al * j / U; return [cx + (l === 0 ? q * an : l === 1 ? an : l === 2 ? -q * an : -an), y, l === 0 ? fo : l === 1 ? -q * fo : l === 2 ? -fo : q * fo]; }
    if (e < .56) { const c = Math.floor(u * 4); return [cx + (c % 2 ? an : -an), h * 2 * al - al, c > 1 ? fo : -fo]; }
    const n = Math.floor(h * (U - .001)), y = -al + 2 * al * (n + .5) / U;
    if (e < .84) return [cx + mezcla(-.05, an * .82, u), y + (Math.floor(E[(u * N) | 0] * 3) - 1) * .035, fo + .004];
    const l = (n * 7 + k * 3) % 3 ? 2 : 1; return [cx - an * .78 + Math.floor(u * l) * .07 + (E[(u * N) | 0] - .5) * .018, y + (H[(u * N) | 0] - .5) * .018, fo + .01];
  };
  const eg = movil ? .4 : .7, ef = movil ? .38 : .56;
  const por = (v, k) => v.map(x => x * k);
  const FORMAS = [
    (u, h, e, w, asp, i) => nucleo(i, eg),
    // túnel de mensajes que nadie tomó
    (u, h, e, w, asp) => { const an = u * TAU, ra = 1.05 + 1.9 * h ** .8; return [Math.cos(an) * ra * Math.max(.75, asp * .72), Math.sin(an) * ra * .8, w * 8 - 6]; },
    // recorrido: hebras trenzadas que cruzan la pantalla
    (u, h, e, w, asp) => { const x = u * 2 - 1, k = Math.floor(h * 9) / 9 * TAU + u * 9, g = .13 + .1 * Math.sin(u * 7 + 1), s = e > .9 ? 1.5 + w * 3 : 1; return [x * asp * 1.45, -.12 + Math.sin(u * 6.5 + .6) * .3 + Math.cos(k) * g * s, Math.sin(k) * g * 2.2 * s - .25]; },
    (u, h, e, w, asp) => [(u * 2 - 1) * asp * 1.6, -.7 + Math.sin(u * 14 + h * 5) * .08, mezcla(-4, 1.4, h)],
    (u, h, e, w) => por(torres(u, h, e, w), movil ? .42 : .86),
    // superficie en calma
    (u, h, e, w, asp) => { const f = Math.round(h * 26) / 26; return [(u * 2 - 1) * asp * 2, -.82 + Math.sin(u * 9 + f * 5) * .1 * (1 - f * .5) + f * .35, 1.4 - f * 5]; },
    (u, h, e, w, asp, i) => nucleo(i, ef)
  ];
  const A = [.02, .4, .8], G = [.2, .27, .36];
  // por forma: color, brillo, núcleo (escala), túnel, posición, luz y foco de luz
  const lugar = asp => [
    { c: A, b: 1.15, l: eg, o: movil ? [.02, -.42, 0] : [asp * .47, -.02, 0], z: .75 },
    { c: G, b: .9, l: 0, v: 1, o: [0, 0, 0], z: .45, f: [0, 0] },
    { c: A, b: .85, l: 0, o: [0, 0, 0], z: .45 },
    { c: A, b: .8, l: 0, o: [0, 0, 0], z: .3 },
    { c: A, b: 1.05, l: 0, o: movil ? [0, -.5, 0] : [asp * .46, -.02, 0], z: .5 },
    { c: A, b: .5, l: 0, o: [0, 0, 0], z: .15, f: [0, -1] },
    { c: A, b: movil ? .8 : 1.1, l: ef, o: [0, movil ? .42 : .4, 0], z: .6 }];
  const FIN = FORMAS.length - 1, buf = FORMAS.map(() => nuevo());
  let L = lugar(1), asp = 1, dpr = 1, f = 0, meta = 0, ancho = 0, alto = 0, rx = 0, ry = 0, mx = 0, my = 0, zoom = 0, zm = 0, via = 0, vm = 0, quieta = false, vivos = N, lento = 0, antes = 0, vel = 0;
  const zn = new Float32Array(ZONAS * 4), zf = new Float32Array(ZONAS), est = new Float32Array(RASTRO * 4); let ie = 0, pxy = null, ini = null;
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
    for (let i = 0; i < N; i++) Q.set(FORMAS[j](R[i * 4], H[i], E[i], W[i], asp, i), i * 3);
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
    gl.uniform1f(F.u.cal, mz(p.l, q.l) > 0 ? mz(p.l ? 1 : 0, q.l ? 1 : 0) : 0); gl.uniform4fv(F.u.zona, zn); gl.uniform1fv(F.u.fuerza, zf);
    triangulo(F);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(C.p); triangulo(C);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.p);
    const U = P.u, at = (n, b, k) => { const a = P.a(n); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 0, 0); };
    at('a', buf[i], 3); at('b', buf[i + 1], 3); at('r', bufR, 4); at('n', bufN, 4);
    const rot = j => j === 0 ? Math.sin(seg * .35) * .2 + zoom * .8 : j === 4 ? -.62 + Math.sin(seg * .25) * .16 + (f - 4) * .6 : j === FIN ? Math.sin(seg * .35) * .4 : 0;
    const mueve = est.some((x, j) => j % 4 > 1 && Math.abs(x) > 1e-4) ? 1 : 0; // sin cursor en movimiento, el fluido no se calcula
    if (ini === null) ini = seg; const K = { entra: directo ? 1 : Math.min(1, (seg - ini) / 2.2), mueve, m, t: seg, asp, px: dpr * (movil ? 1.45 : 1.5), brillo: mz(p.b, q.b) * (movil ? .9 : 1) * Math.sqrt(N / vivos), cam: i === 0 ? zoom * 2.75 * (1 - suave(m)) : 0, vel, viaje: via, ga: rot(i), gb: rot(i + 1), la: p.l, lb: q.l, ta: p.v || 0, tb: q.v || 0, foco: i === 0 ? zoom * .8 : 0 };
    for (const k in K) gl.uniform1f(U[k], K[k]);
    const cen = i === 0 ? [mezcla(p.o[0], 0, suave(zoom)), mezcla(p.o[1], 0, suave(zoom)), 0] : p.o; // la cámara entra por el centro del núcleo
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
