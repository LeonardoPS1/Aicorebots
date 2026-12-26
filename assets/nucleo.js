// Escena de la portada: un núcleo de 27 cubos dentro de una red de nodos y varillas (IA + core).
// Las mismas 371 piezas se reordenan en cada sección.
// WebGL2 sin librerías. home.js le dice qué forma tomar, el color del campo y el avance.
const Nucleo = (() => {
  const cv = document.getElementById('escena'), N = 371, TAU = Math.PI * 2;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gl = null; try { gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); } catch (e) {}
  const nada = () => {};
  if (!gl) return { activo: false, medir: nada, limpiar: nada, dibujar: nada, puntero: nada };

  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, k) => a + (b - a) * k, sua = k => k * k * (3 - 2 * k);
  let sem = 7; const azar = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

  /* ---------- formas: posición, tamaño, giro (en Y y en X) y luz propia de cada bloque ---------- */
  const forma = () => ({ p: new Float32Array(N * 3), s: new Float32Array(N * 3), g: new Float32Array(N * 2), l: new Float32Array(N) });
  const pon = (f, i, x, y, z, sx = 1, sy = sx, sz = sx, l = 0, gy = 0, gx = 0) => { f.p.set([x, y, z], i * 3); f.s.set([sx, sy, sz], i * 3); f.g.set([gy, gx], i * 2); f.l[i] = l; };
  const cubo = []; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) for (let k = -3; k < 4; k++) cubo.push([i, j, k]);
  const F = [0, 1, 2, 3, 4, 5].map(forma), onda = new Float32Array(N), radial = new Set(), torre = new Float32Array(N), cae = new Float32Array(N), semilla = Float32Array.from({ length: N }, azar);

  { // 0. el núcleo: 27 cubos encendidos al centro y, alrededor, una red de nodos unidos por varillas.
    // Los nodos son macizos atrás y se afinan hacia quien mira, para que el centro quede a la vista.
    const f = F[0], g = 1.78, Y = 4.5, V = .075, borde = [], nodo = {}; let n = 0;
    const punto = c => [c[0] * g, Y + c[1] * g, c[2] * g];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { onda[n] = 1; pon(f, n++, i * 1.06, Y + j * 1.06, k * 1.06, 1, 1, 1, 1); }
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (let k = -2; k < 3; k++) if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) === 2) borde.push([i, j, k]);
    for (const c of borde) { const t = lim((c[0] + c[1] + c[2] + 5.2) / 8.4), s = mez(1.6, .3, sua(t)); nodo[c] = n; onda[n] = 0; pon(f, n++, ...punto(c), s); }
    const vara = (a, b, l) => { const p = punto(a), q = punto(b), s = p.map((x, i) => Math.max(V, Math.abs(q[i] - x))); pon(f, n++, ...p.map((x, i) => (x + q[i]) / 2), ...s, l); };
    for (const c of borde) for (let e = 0; e < 3; e++) { const d = [...c]; d[e]++; if (nodo[d] !== undefined) vara(c, d, -1); }
    // las 54 que entran al centro llevan la señal desde su nodo
    for (const c of borde) { const e = c.findIndex(x => Math.abs(x) === 2); if (c.filter(x => Math.abs(x) === 2).length > 1) continue; const d = [...c]; d[e] = Math.sign(d[e]) * .9; onda[n] = .5; semilla[n] = semilla[nodo[c]]; radial.add(n); radial.add(nodo[c]); vara(c, d, -1); }
  }
  { // 1. los mensajes del día: un montón que crece
    const f = F[1], alto = {}, orden = cubo.map((_, n) => n).sort((a, b) => semilla[a] - semilla[b]);
    orden.forEach((n, m) => { let x, z, h; do { const r = 6.4 * Math.sqrt(azar()), a = azar() * TAU; x = Math.round(r * Math.cos(a)); z = Math.round(r * Math.sin(a)); h = alto[x + ',' + z] || 0; } while (h > 5.6 - .75 * Math.hypot(x, z)); const t = .72 + azar() * .3; alto[x + ',' + z] = h + t;
      pon(f, n, x * 1.12 + (azar() - .5) * .35, h + t / 2, z * 1.12 + (azar() - .5) * .35, t, t, t, 0, azar() * 1.6, (azar() - .5) * .16); cae[n] = m / cubo.length; if (m === cubo.length - 1) f.l[n] = 1; });
  }
  { // 2. cuatro torres que suben, una por etapa
    const f = F[2]; let n = 0; [5, 8, 11, 14].forEach((h, t) => { for (let j = 0; j < h; j++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { torre[n] = t; pon(f, n++, (t - 1.5) * 4.6 + a * 1.03, .5 + j * 1.03, b * 1.03); } }); pon(f, n, 0, -2, 0, 0);
  }
  { // 3. servidores
    const f = F[3]; let n = 0;
    for (let r = 0; r < 5; r++) for (let u = 0; u < 14; u++) pon(f, n++, 0, .55 + u * .62, (r - 2) * 3.3, 4.2, .5, 2.9, -.92);
    for (let r = 0; r < 5; r++) for (let u = 0; u < 14; u++) for (let m = 0; m < 4 && n < N; m++) pon(f, n++, 2.13, .55 + u * .62, (r - 2) * 3.3 + 1.1 - m * .3, .1, .16, .17, .001);
  }
  { // 4. escalera de cuatro pasos y el bloque que la sube
    const f = F[4]; let n = 0; for (let e = 0; e < 4; e++) for (let j = 0; j <= e; j++) for (let a = 0; a < 4; a++) for (let b = 0; b < 8; b++) pon(f, n++, (e * 4 + a - 7.5) * 1.02, .5 + j * 1.02, (b - 3.5) * 1.02, 1);
    pon(f, n++, 0, 1, 0, 1.7, 1.7, 1.7, 1); while (n < N) pon(f, n++, 0, -2, 0, 0);
  }
  { // 5. el núcleo completo: los mismos nodos crecen hasta cerrar el cubo y la luz queda en las juntas
    const f = F[5]; for (let n = 0; n < N; n++) { const q = n * 3, p = F[0].p, s = F[0].s; if (n < 27) pon(f, n, p[q] * 1.679, 4.5 + (p[q + 1] - 4.5) * 1.679, p[q + 2] * 1.679, 1.5, 1.5, 1.5, 1); else if (n < 125) pon(f, n, p[q], p[q + 1], p[q + 2], 1.66); else pon(f, n, p[q], p[q + 1], p[q + 2], s[q] > .1 ? 1.78 : .5, s[q + 1] > .1 ? 1.78 : .5, s[q + 2] > .1 ? 1.78 : .5, 1); }
  }

  // cámara de cada forma: giro, altura, centro y medio ancho y medio alto que ocupa, para calzarla en su lugar de la página
  const CAM = [
    { a: .7, e: .42, y: 4.4, w: 6.3, h: 6.3 }, { a: .5, e: .36, y: 1.7, w: 8, h: 4.8 }, { a: .42, e: .24, y: 7, w: 9.4, h: 8.2 },
    { a: .95, e: .3, y: 4.4, w: 8.6, h: 6.6 }, { a: -.62, e: .46, y: 2, w: 9.8, h: 6.2 }, { a: .78, e: .46, y: 4.4, w: 6.7, h: 6.7 }
  ];

  /* ---------- geometría: caja con cantos redondeados ---------- */
  const vert = [], ind = [], pasos = [[-1, -1], [-1, -.45], [-1, 0], [1, 0], [1, .45], [1, 1]];
  for (let c = 0; c < 6; c++) { const ej = c >> 1, sg = c & 1 ? 1 : -1, b0 = vert.length / 6;
    for (const [su, u] of pasos) for (const [sv, v] of pasos) { const n = [0, 0, 0], q = [0, 0, 0]; n[ej] = sg; q[ej] = sg; n[(ej + 1) % 3] = u; q[(ej + 1) % 3] = su; n[(ej + 2) % 3] = v; q[(ej + 2) % 3] = sv; const h = Math.hypot(...n); vert.push(...q, ...n.map(x => x / h)); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const a = b0 + i * 6 + j, b = a + 6; sg > 0 ? ind.push(a, b, a + 1, a + 1, b, b + 1) : ind.push(a, a + 1, b, a + 1, b + 1, b); } }

  const VS = `#version 300 es
  layout(location=0)in vec3 c;layout(location=1)in vec3 n;layout(location=2)in vec3 p;layout(location=3)in vec3 s;layout(location=4)in vec2 g;layout(location=5)in float l;
  uniform mat4 V,S;out vec3 vN,vP;out vec4 vS;out float vL;
  vec3 gira(vec3 v){float a=sin(g.y),b=cos(g.y);v=vec3(v.x,b*v.y-a*v.z,a*v.y+b*v.z);a=sin(g.x);b=cos(g.x);return vec3(b*v.x+a*v.z,v.y,-a*v.x+b*v.z);}
  void main(){vec3 h=s*.5;float r=min(.085,min(h.x,min(h.y,h.z))*.9);vec3 q=gira(c*(h-r)+n*r)+p;vN=gira(n);vP=q;vL=l;vS=S*vec4(q+vN*.06,1.);gl_Position=V*vec4(q,1.);}`;
  const FS = `#version 300 es
  precision highp float;precision highp sampler2DShadow;in vec3 vN,vP;in vec4 vS;in float vL;out vec4 o;
  uniform vec3 campo,luzC,sol,ojo,nucleo;uniform float piso,fuerza,noche;uniform sampler2DShadow mapa;
  float sombra(){vec3 q=vS.xyz/vS.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,t=0.;
   for(int i=0;i<12;i++){float a=float(i)*2.4+g,r=sqrt((float(i)+.5)/12.)*mix(.0028,.0075,piso);t+=texture(mapa,vec3(q.xy+vec2(cos(a),sin(a))*r,q.z-.0012));}return t/12.;}
  void main(){vec3 n=normalize(vN),k=nucleo-vP;float s=sombra(),d2=dot(k,k),cerca=max(dot(n,k)*inversesqrt(d2),0.)/(1.+d2*.13)*fuerza;vec3 col;
   if(piso>.5){float a=(1.-s)*mix(.3,.45,noche)*smoothstep(26.,17.,length(vP.xz)),g=min(cerca*1.1,.8);o=vec4(vec3(.0,.05,.14)*a*(1.-g)+pow(luzC,vec3(1./2.2))*g,a*(1.-g)+g);return;}
   else{float sl=max(dot(n,sol),0.)*s;vec3 amb=mix(mix(campo,vec3(1.),.22*(1.-noche))*.62+.02,mix(campo,mix(vec3(1.),vec3(.2,.36,.7),noche),.76)*.62,n.y*.5+.5)*mix(1.,.8,noche);
    col=vec3(.95)*(amb+mix(vec3(1.,.97,.93)*.62,vec3(.42,.58,.85)*.42,noche)*sl)*(1.-.8*min(cerca*2.4,1.))+luzC*cerca*3.4*vec3(1.,1.15,1.);
    float borde=pow(1.-max(dot(n,normalize(ojo-vP)),0.),3.);vec3 viva=luzC*(.62+.55*max(n.y,0.)+.3*sl+.2*max(n.z,0.))+vec3(.25,.5,.7)*borde*.5+vec3(1.,.62,.1)*(.05+.2*sl+.12*borde)*step(luzC.b,luzC.r);col=mix(col,vec3(.012,.019,.028)*(1.+2.*sl)+amb*.05+borde*.16*amb,clamp(-vL,0.,1.));col=mix(col,viva,clamp(vL,0.,1.));}
   o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}`;
  const FP = `#version 300 es
  precision lowp float;void main(){}`;
  const hacer = (v, f) => { const p = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const w = gl.getActiveUniform(p, i).name; u[w] = gl.getUniformLocation(p, w); } return { p, u }; };
  let P, PS, bufI, tex, fbo, LADO;
  const datos = new Float32Array((N + 1) * 9);
  function montar() {
    P = hacer(VS, FS); PS = hacer(VS.replace('V*vec4(q,1.)', 'S*vec4(q,1.)'), FP);
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vert), gl.STATIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW);
    bufI = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufI); gl.bufferData(gl.ARRAY_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW);
    [[2, 3, 0], [3, 3, 12], [4, 2, 24], [5, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(i, 1); });
    LADO = innerWidth < 821 ? 1024 : 2048; tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, LADO, LADO);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
  }

  /* ---------- matrices ---------- */
  const por = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return r; };
  const uni = v => { const h = Math.hypot(...v); return v.map(x => x / h); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const mira = (o, c) => { const z = uni(o.map((v, i) => v - c[i])), x = uni(cruz([0, 1, 0], z)), y = cruz(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -esc(x, o), -esc(y, o), -esc(z, o), 1]; };
  const SOL = uni([.35, 1, .62]);

  let dpr = 1, asp = 1, v = 0, sube = 0, lento = 0, antes = 0, px = 0, py = 0, gx = 0, gy = 0, perdido = false;
  const raton = { x: 9, y: 9 }, alza = new Float32Array(N); let VP = null;
  function medir() { const w = cv.clientWidth, h = cv.clientHeight; asp = w / h; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } }
  dpr = Math.min(devicePixelRatio || 1, 1.5);

  // e: { v, campo [r,g,b lineal], luz, noche, dia (0-1 del montón), paso (0-3 de la escalera) }
  function dibujar(t, e, directo) {
    if (perdido) return;
    const dt = Math.min(.05, t - antes); if (!directo && antes && t - antes < .2) { lento = mez(lento, t - antes, .06); if (lento > .03 && dpr > .8) { dpr = Math.max(.8, dpr * .85); lento = .016; medir(); } } antes = t;
    v = directo || Math.abs(e.v - v) > .9 ? e.v : v + (e.v - v) * Math.min(1, dt * 7); if (Math.abs(e.v - v) < .0004) v = e.v;
    sube = directo || Math.abs(e.paso - sube) < .002 ? e.paso : sube + (e.paso - sube) * Math.min(1, dt * 5);
    const a = Math.min(4, Math.floor(v)), k = v - a, A = F[a], B = F[a + 1], entra = directo ? 1 : lim(t / 1.5);
    const T = quieto ? 3 : t;
    for (let i = 0; i < N; i++) {
      const w = sua(lim(k * 1.7 - semilla[i] * .7)), o = i * 9, q = i * 3; let l = mez(A.l[i], B.l[i], w), y = mez(A.p[q + 1], B.p[q + 1], w) + Math.sin(w * Math.PI) * (1.5 + semilla[i] * 5), x = mez(A.p[q], B.p[q], w), z = mez(A.p[q + 2], B.p[q + 2], w);
      const en = f => a === f ? 1 - w : a + 1 === f ? w : 0, h0 = en(0), h1 = en(1), h2 = en(2), h3 = en(3), h4 = en(4), h5 = en(5);
      let ta = 1; if (h0) { // cada tanto un nodo dispara: la señal baja por su varilla y enciende el centro
        const s = (T * .5 + semilla[i] * 5) % 5, d = 1 - Math.abs(s - .3 - onda[i] * .45) / .3;
        l += h0 * (i < 27 ? -.07 + .07 * Math.sin(T * 1.1 + semilla[i] * 30) : radial.has(i) ? lim(d) * (l < 0 ? 2 : 1) : 0); if (i > 26) l += h0 * alza[i] * (l < 0 ? 2 : 1);
        if (entra < 1) { const u = lim(entra * 1.6 - (i < 27 ? 0 : .25 + .35 * semilla[i])), c = 1 - Math.pow(1 - u, 4); x *= mez(1, c, h0); y = mez(y, 4.5 + (y - 4.5) * c, h0); z *= mez(1, c, h0); ta = mez(1, c, h0); }
      }
      if (h1) { const c = lim((e.dia - cae[i] * .86) / .1); y += h1 * 26 * Math.pow(1 - c, 1.6); ta *= 1 - h1 * (1 - lim(c * 5)); } // el que aún no cae no se ve
      if (h2) { const s = (T * .55 + torre[i] * -.8 + 40) % 4.2; l += h2 * lim(1 - Math.abs(s - F[2].p[q + 1] / 14 * .8 - .3) / .09) * .95; }
      if (h3 && F[3].l[i] > 0) l += h3 * (Math.sin(T * (1.2 + semilla[i] * 3) + semilla[i] * 40) > -.2 ? 1 : .15);
      if (h4 && F[4].l[i] > .5) { const s = sube, n = Math.min(3, Math.floor(s)), r = lim(s - n); x += h4 * ((mez(n, Math.min(3, n + 1), sua(r)) * 4 - 6) * 1.02); y += h4 * ((mez(n, Math.min(3, n + 1), lim(r * 1.6)) + 1) * 1.02 + .85 - 1 + Math.sin(r * Math.PI) * .9); }
      if (h5) { const s = Math.sin(T * (.7 + semilla[i] * .8) + semilla[i] * 90); l += h5 * lim((s - .93) * 18); }
      datos[o] = x; datos[o + 1] = y; datos[o + 2] = z; for (let j = 0; j < 3; j++) datos[o + 3 + j] = mez(A.s[q + j], B.s[q + j], w) * ta;
      const vu = Math.sin(w * Math.PI) * (semilla[i] - .5); datos[o + 6] = mez(A.g[i * 2], B.g[i * 2], w) + vu * 3; datos[o + 7] = mez(A.g[i * 2 + 1], B.g[i * 2 + 1], w) + vu * 2; datos[o + 8] = lim(l, -1, 1);
    }
    datos.set([0, -.5, 0, 60, 1, 60, 0, 0, 0], N * 9);

    // cámara
    const C = CAM[a], D = CAM[a + 1], c = sua(k), m = f => mez(C[f], D[f], c), f = 1 / Math.tan(.2), H = innerHeight, W = cv.clientWidth;
    // cada lugar es un rectángulo de la página; la figura viaja del suyo al siguiente
    const calza = (K, r) => ({ d: Math.max(f * K.h * H / r.height, f * K.w * H / r.width), x: (r.left + r.width / 2) / W * 2 - 1, y: 1 - (r.top + r.height / 2) / H * 2 }), R1 = calza(D, e.lugares[a + 1]), R0 = k > 0 && e.lugares[a].bottom < 0 ? R1 : calza(C, e.lugares[a]);
    gx += (px - gx) * .05; gy += (py - gy) * .05;
    const an = m('a') + (quieto ? 0 : gx * .12 + Math.sin(T * .16) * .09) + (a + c > 4 ? (a + c - 4) * (quieto ? 0 : T * .06 % TAU) : 0), el = m('e') + gy * .05, d = mez(R0.d, R1.d, c), cy = m('y');
    const ojo = [Math.sin(an) * Math.cos(el) * d, cy + Math.sin(el) * d, Math.cos(an) * Math.cos(el) * d], n0 = 5, n1 = 600;
    const pr = [f / asp, 0, 0, 0, 0, f, 0, 0, -mez(R0.x, R1.x, c), -mez(R0.y, R1.y, c), (n1 + n0) / (n0 - n1), -1, 0, 0, 2 * n1 * n0 / (n0 - n1), 0];
    VP = por(pr, mira(ojo, [0, cy, 0]));
    if (a === 0 && !quieto) for (let i = 0; i < N; i++) { const o = i * 9, X = datos[o], Y = datos[o + 1], Z = datos[o + 2], w = VP[3] * X + VP[7] * Y + VP[11] * Z + VP[15], dx = ((VP[0] * X + VP[4] * Y + VP[8] * Z + VP[12]) / w - raton.x) * asp, dy = (VP[1] * X + VP[5] * Y + VP[9] * Z + VP[13]) / w - raton.y; alza[i] += (.9 * lim(1 - Math.hypot(dx, dy) / .16) - alza[i]) * .12; }
    const R = 17, LV = mira([SOL[0] * 40, SOL[1] * 40 + 4, SOL[2] * 40], [0, 4, 0]), LS = por([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / 90, 0, 0, 0, -1, 1], LV);

    gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos);
    gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.u.S, false, LS); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, LADO, LADO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.drawElementsInstanced(gl.TRIANGLES, ind.length, gl.UNSIGNED_SHORT, 0, N);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P.p); const u = P.u; gl.uniformMatrix4fv(u.V, false, VP); gl.uniformMatrix4fv(u.S, false, LS); gl.uniform3fv(u.campo, e.campo); gl.uniform3fv(u.luzC, e.luz); gl.uniform3fv(u.sol, SOL); gl.uniform3fv(u.ojo, ojo); gl.uniform1f(u.noche, e.noche);
    const lat = .92 + .08 * Math.sin(T * 1.7), enc = lim(1 - v * 1.6) * lat * sua(entra); gl.uniform3f(u.nucleo, 0, 4.5, 0); gl.uniform1f(u.fuerza, enc);
    gl.uniform1f(u.piso, 0); gl.drawElementsInstanced(gl.TRIANGLES, ind.length, gl.UNSIGNED_SHORT, 0, N);
    // el piso usa la última copia del búfer
    gl.uniform1f(u.piso, 1); apuntar(N * 36); gl.drawElementsInstanced(gl.TRIANGLES, ind.length, gl.UNSIGNED_SHORT, 0, 1); apuntar(0);
  }
  const apuntar = b => [[2, 3, 0], [3, 3, 12], [4, 2, 24], [5, 1, 32]].forEach(([i, n, o]) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, b + o));

  montar(); medir();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); perdido = true; }); cv.addEventListener('webglcontextrestored', () => { montar(); perdido = false; });
  const limpiar = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  return { activo: true, medir, limpiar, dibujar, puntero: (x, y) => { px = x; py = y; raton.x = x; raton.y = y; } };
})();
