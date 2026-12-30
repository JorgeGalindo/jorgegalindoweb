/* Este programa lo hace taller/valencia.py con laminas/laminas.js. No se toca a mano. */
/* Las láminas de Xerea. Cada figura se dibuja con los contornos de la fuente, al ancho que tenga su sitio,
   y se vuelve a dibujar cuando cambia el grueso. Los datos salen de los UFO con taller/datos.py. */
{
const {g:G, kern:K, sin:SIN, frente:FRENTE} = DATOS;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const papel = document.documentElement.classList.contains('papel');
const ASTA = [76, 112], ALTA = 445, BAJA = 255, CENTRO = 352;
const GRUESOS = [['Fina', 400, 76], ['Normal', 500, 86], ['Mitjana', 600, 98], ['Gruixuda', 700, 112]];   // con lo que mide el asta

let peso = 700, t = 1;                                   // t: 0, la Fina; 1, la Gruesa
const deGrueso = w => { const i = Math.min(2, Math.floor(w / 100) - 4), [, a, m] = GRUESOS[i], n = GRUESOS[i + 1][2]; return (m + (n - m) * (w - a) / 100 - ASTA[0]) / (ASTA[1] - ASTA[0]); };
const mez = (a, b, k = t) => a + (b - a) * k;
const r = v => Math.round(v * 100) / 100;
const num = (v, d = 0) => v.toLocaleString('ca-ES', {minimumFractionDigits: d, maximumFractionDigits: d}).replace('-', '–').replace(/^–0$/, '0');

/* ---- contornos */
const glifo = n => typeof n === 'string' ? G[n] : n;
const ancho = (n, k = t) => mez(...glifo(n).w, k);
function contornos(n, k = t) {
  const g = glifo(n), R = [];
  for (const [s, a, b] of g.c || []) {
    let i = 0;
    R.push([...s].map(c => { const p = []; for (let j = c === 'C' ? 6 : 2; j--; i++) p.push(mez(a[i], b[i], k)); return [c, p]; }));
  }
  for (const [m, x0, y0, x1, y1] of g.k || []) R.push(...mueve(contornos(m, k), mez(x0, x1, k), mez(y0, y1, k)));
  return R;
}
const mueve = (C, dx, dy) => C.map(c => c.map(([s, p]) => [s, p.map((v, i) => v + (i % 2 ? dy : dx))]));
const escala = (C, e) => C.map(c => c.map(([s, p]) => [s, p.map(v => v * e)]));
const camino = (C, X, Y) => C.map(c => c.map(([s, p]) => s + p.map((v, i) => r(i % 2 ? Y(v) : X(v))).join(' ')).join('') + 'Z').join('');
const puntos = C => C.flatMap(c => c.map(([, p]) => p.slice(-2)));
function caja(C) { const P = puntos(C), x = P.map(p => p[0]), y = P.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }
/* el contorno hecho de rectas cortas: [x0, y0, x1, y1] */
function rectas(C, n = 10) {
  const S = [];
  for (const c of C) {
    let [x, y] = c[0][1]; const [xi, yi] = [x, y];
    const a = (u, v) => { if (u !== x || v !== y) S.push([x, y, u, v]); x = u; y = v; };
    for (const [s, p] of c.slice(1)) {
      if (s === 'L') { a(...p); continue; }
      const [x0, y0] = [x, y];
      for (let i = 1; i <= n; i++) { const u = i / n, w = 1 - u, f = (p0, p1, p2, p3) => w ** 3 * p0 + 3 * w * w * u * p1 + 3 * w * u * u * p2 + u ** 3 * p3; a(f(x0, p[0], p[2], p[4]), f(y0, p[1], p[3], p[5])); }
    }
    a(xi, yi);
  }
  return S;
}
/* los tramos de tinta a una altura */
function corte(C, y) {
  const x = rectas(C).filter(s => Math.min(s[1], s[3]) <= y && Math.max(s[1], s[3]) > y).map(s => s[0] + (y - s[1]) / (s[3] - s[1]) * (s[2] - s[0])).sort((a, b) => a - b);
  return x.flatMap((v, i) => i % 2 ? [] : [[v, x[i + 1]]]);
}
/* el círculo más grande que cabe dentro de la letra en una zona */
function circulo(C, [x0, y0, x1, y1]) {
  const S = rectas(C, 6);
  const f = (x, y) => {
    let d = 1e9, dentro = false;
    for (const [a, b, c, e] of S) {
      const u = c - a, v = e - b, q = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
      d = Math.min(d, Math.hypot(x - a - q * u, y - b - q * v));
      if (b > y !== e > y && x < a + (y - b) / v * u) dentro = !dentro;
    }
    return dentro ? d : -d;
  };
  let m = [-1e9], paso = 12, z = [x0, y0, x1, y1];
  for (let v = 0; v < 4; v++) {
    for (let x = z[0]; x <= z[2]; x += paso) for (let y = z[1]; y <= z[3]; y += paso) { const d = f(x, y); if (d > m[0]) m = [d, x, y]; }
    z = [m[1] - paso, m[2] - paso, m[1] + paso, m[2] + paso]; paso /= 5;
  }
  return m;                                              // radio, x, y
}

/* ---- texto compuesto con sus ajustes */
const DE = {};
for (const [n, g] of Object.entries(G)) if (g.u && !(g.u in DE)) DE[g.u] = n;
DE['’'] = 'quoteright';
const ajuste = (a, b, k = t) => { const v = K[G[a].g1]?.[G[b].g2]; return v ? mez(...v, k) : 0; };
function compone(texto, k = t, con = true) {
  const L = [], N = typeof texto === 'string' ? [...texto].map(c => c === ' ' ? 'space' : DE[c]) : texto;
  let x = 0, antes = null;
  for (const n of N) {
    if (n === 'space') { x += ancho(n, k); antes = null; continue; }
    const aj = antes && con ? ajuste(antes, n, k) : 0;
    x += aj; L.push({n, x, aj, w: ancho(n, k)}); x += ancho(n, k); antes = n;
  }
  return {L, w: x};
}

/* ---- piezas de SVG */
let cuenta = 0;
const P = (d, c) => `<path class="${c}" d="${d}"/>`;
const LN = (x0, y0, x1, y1, c = 'R') => P(`M${r(x0)} ${r(y0)}L${r(x1)} ${r(y1)}`, c);
const T = (x, y, s, c = '', a = 'start') => `<text x="${r(x)}" y="${r(y)}" class="${c}" text-anchor="${a}">${s}</text>`;
const O = (x, y, q, c) => `<circle class="${c}" cx="${r(x)}" cy="${r(y)}" r="${r(q)}"/>`;
const RE = (x, y, w, h, c) => `<rect class="${c}" x="${r(x)}" y="${r(y)}" width="${r(Math.max(0, w))}" height="${r(Math.max(0, h))}"/>`;
const cotaH = (x0, x1, y, s, o = {}) => LN(x0, y, x1, y, 'M') + LN(x0, y - 5, x0, y + 5, 'M') + LN(x1, y - 5, x1, y + 5, 'M') + T(o.x ?? (x0 + x1) / 2, y + (o.dy ?? -8), s, 'me ' + (o.c ?? ''), o.a ?? 'middle');
const cotaV = (x, y0, y1, s, o = {}) => LN(x, y0, x, y1, 'M') + LN(x - 5, y0, x + 5, y0, 'M') + LN(x - 5, y1, x + 5, y1, 'M') + T(x + (o.dx ?? 10), (y0 + y1) / 2 + (o.dy ?? 5), s, 'me ' + (o.c ?? ''), o.a ?? 'start');
/* una parte de la letra, en otro color */
const parte = (d, x, y, w, h, c = 'N') => { const i = `q${++cuenta}`; return `<clipPath id="${i}"><rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"/></clipPath><path class="${c}" clip-path="url(#${i})" d="${d}"/>`; };
const enganche = (x, y) => O(x, y, 5.5, 'an') + LN(x - 11, y, x + 11, y, 'M') + LN(x, y - 11, x, y + 11, 'M');
/* los puntos del dibujo y sus tiradores */
function nodos(C, X, Y, tam = 6) {
  let a = '', b = '';
  for (const c of C) {
    let [x, y] = c[0][1];
    c.forEach(([s, p], i) => {
      if (s === 'C') a += LN(X(x), Y(y), X(p[0]), Y(p[1])) + LN(X(p[4]), Y(p[5]), X(p[2]), Y(p[3])) + O(X(p[0]), Y(p[1]), tam * .42, 'ti') + O(X(p[2]), Y(p[3]), tam * .42, 'ti');
      [x, y] = p.slice(-2);
      const [u, v] = c[0][1];
      if (!(i && Math.hypot(x - u, y - v) < .5)) b += RE(X(x) - tam / 2, Y(y) - tam / 2, tam, tam, 'no');
    });
  }
  return a + b;
}
/* la curvatura: rayas hacia fuera de la curva, más largas cuanto más dobla */
function peine(C, X, Y, largo, si = () => true) {
  let s = '';
  for (const c of C) {
    let [x, y] = c[0][1], borde = [];
    const echa = () => { if (borde.length > 1) s += P('M' + borde.join('L'), 'CN'); borde = []; };
    for (const [q, p] of c.slice(1)) {
      if (q === 'C') {
        const N = 16, B = [[x, y], [p[0], p[1]], [p[2], p[3]], [p[4], p[5]]];
        for (let i = 0; i <= N; i++) {
          const u = i / N, w = 1 - u, f = j => w ** 3 * B[0][j] + 3 * w * w * u * B[1][j] + 3 * w * u * u * B[2][j] + u ** 3 * B[3][j];
          const g = j => 3 * (w * w * (B[1][j] - B[0][j]) + 2 * w * u * (B[2][j] - B[1][j]) + u * u * (B[3][j] - B[2][j]));
          const h = j => 6 * (w * (B[2][j] - 2 * B[1][j] + B[0][j]) + u * (B[3][j] - 2 * B[2][j] + B[1][j]));
          const px = f(0), py = f(1), vx = g(0), vy = g(1), v = Math.hypot(vx, vy) || 1, k = (vx * h(1) - vy * h(0)) / v ** 3;
          if (!si(px, py)) { echa(); continue; }
          const l = largo * Math.sqrt(Math.abs(k)) * Math.sign(k), nx = vy / v * l, ny = -vx / v * l, x1 = X(px) + nx, y1 = Y(py) - ny;
          s += LN(X(px), Y(py), x1, y1, 'M'); borde.push(`${r(x1)} ${r(y1)}`);
        }
      } else echa();
      [x, y] = p.slice(-2);
    }
    echa();
  }
  return s;
}

/* ---- las figuras: reciben el ancho en píxeles y devuelven [alto, dibujo] */
const V = () => mez(...ASTA), B = () => mez(64, 84);
let pareja = ['L', 'T'], elegido = 'R';
/* los doce puntos de la H, con la fórmula de cada uno y lo que da en el grueso elegido */
const puntosH = () => { const M = {'0': 0, H: 700, V: V(), W: mez(294, 316), a: BAJA - B() / 2, b: BAJA + B() / 2}; M['W – V'] = M.W - M.V; return ['0, 0', '0, H', 'V, H', 'V, b', 'W – V, b', 'W – V, H', 'W, H', 'W, 0', 'W – V, 0', 'W – V, a', 'V, a', 'V, 0'].map(f => { const [x, y] = f.split(', '); return [x, y, M[x], M[y]]; }); };
const FIG = {
  nombre(W, el) {                                        // un rótulo entero, con las líneas, los puntos y la curvatura
    const mo = W < 620, {L} = compone(el.dataset.t), pr = L[0], ul = L.at(-1), a = caja(contornos(pr.n))[0], b = ul.x + caja(contornos(ul.n))[2], m = mo ? 2 : 4, e = (W - 2 * m) / (b - a), X = u => m + (u - a) * e, C = L.flatMap(({n, x}) => mueve(contornos(n), x, 0)), [, y0, , y1] = caja(C), ar = mo ? 8 : 22, Y = u => ar + (y1 - u) * e;
    let s = ''; for (const y of [700, ALTA, BAJA, 0]) s += LN(0, Y(y), W, Y(y), 'P');
    s += P(camino(C, X, Y), 'D') + P(camino(C, X, Y), 'C') + peine(C, X, Y, mo ? 60 : W * .165) + nodos(C, X, Y, mo ? 3.6 : 7);
    return [Y(y0) + (mo ? 6 : 18), s];
  },
  pauta(W) {
    const mo = W < 620, {L, w} = compone(mo ? 'AÇÒ' : 'AÇÒ ÉS'), iz = mo ? 46 : 176, de = mo ? 4 : 128, e = (W - iz - de) / w, X = u => iz + u * e, Y = u => 12 + (950 - u) * e, x1 = W - de;
    let s = '';
    for (const [y, n, c] of [[950, 'Límit de dalt', 'P'], [700, 'Majúscula', 'R'], [ALTA, 'Línia de dalt', 'M'], [350, 'Centre', 'P'], [BAJA, 'Línia de baix', 'M'], [0, 'Base', 'R'], [-250, 'Límit de baix', 'P']]) {
      if (c !== 'M') s += LN(iz, Y(y), x1, Y(y), c);
      s += T(iz - 12, Y(y) + 5, num(y), 'me', 'end');
      if (!mo) s += T(0, Y(y) + 5, n, 'cu');
    }
    s += LN(iz, Y(709), x1, Y(709), 'P') + LN(iz, Y(-9), x1, Y(-9), 'P');
    for (const {n, x} of L) s += P(camino(contornos(n), u => X(x + u), Y), 'L');
    s += LN(iz, Y(ALTA), x1, Y(ALTA), 'M') + LN(iz, Y(BAJA), x1, Y(BAJA), 'M');
    const y = Y(-250) + 34;
    for (const {x, w} of L) s += LN(X(x), Y(-250) + 8, X(x), y + 5, 'R') + LN(X(x + w), Y(-250) + 8, X(x + w), y + 5, 'R') + cotaH(X(x), X(x + w), y, num(w), {dy: 22});
    if (!mo) s += cotaV(x1 + 20, Y(700), Y(0), '700') + cotaV(x1 + 20, Y(950), Y(700), '250') + cotaV(x1 + 20, Y(0), Y(-250), '250') + cotaV(x1 + 82, Y(ALTA), Y(BAJA), '190');
    return [y + 32, s];
  },
  lineas(W) {
    const mo = W < 620, F = [[ALTA, 'EF3568&€ŒẞÆ', '64 %'], [BAJA, 'ABGHKPRY49Þ', '36 %']], por = mo ? 5 : 10, iz = mo ? 0 : 92, filas = [];
    for (const [y, s, p] of F) for (let i = 0; i < 10; i += por) filas.push([y, [...s].slice(i, i + por).map(c => DE[c]), p, !i]);
    const an = n => { const b = caja(contornos(n)); return [b[0], b[2] - b[0]]; };
    const e = Math.min(...filas.map(([, N]) => (W - iz) / (N.reduce((a, n) => a + an(n)[1], 0) + (N.length - 1) * (mo ? 74 : 96))));
    let s = '', y0 = 8;
    for (const [y, N, p, primera] of filas) {
      if (mo && primera) { s += T(0, y0 + 14, `A ${y} unitats, el ${p}`, 'me'); y0 += 32; }
      const Y = u => y0 + (709 - u) * e, tot = N.reduce((a, n) => a + an(n)[1], 0), hueco = ((W - iz) / e - tot) / (N.length - 1);
      s += LN(iz ? 74 : 0, Y(y), W, Y(y), 'M');
      if (!mo) s += T(0, Y(y) + 7, num(y), 'me gr') + T(0, Y(y) + 28, p, 'me ch');
      let x = 0;
      for (const n of N) {
        const [b, w] = an(n), X = u => iz + (x + u - b) * e, d = camino(contornos(n), X, Y);
        s += P(d, 'L') + parte(d, X(b) - 2, Y(y + B() / 2), w * e + 4, B() * e); x += w + hueco;
      }
      y0 += 718 * e + (mo ? 22 : 46);
    }
    return [y0 - (mo ? 14 : 36), s];
  },
  hache(W, _, n = 'H') {
    const w = ancho('H'), e = Math.min((W - 92) / w, papel ? .8 : .62), x0 = 46 + (W - 92 - w * e) / 2 - (ancho(n) - w) * e / 2, X = u => x0 + u * e, Y = u => 46 + (709 - u) * e, C = contornos(n), [a, , b] = caja(C), an = ancho(n);
    let s = LN(X(0) - 14, Y(0), X(an) + 14, Y(0)) + LN(X(0) - 14, Y(700), X(an) + 14, Y(700)) + LN(X(0), Y(709), X(0), Y(0) + 24, 'P') + LN(X(an), Y(709), X(an), Y(0) + 24, 'P') + P(camino(C, X, Y), 'L');
    s += cotaH(X(a), X(b), Y(700) - 22, num(b - a));
    const y = Y(0) + 34, m = corte(C, 420), q = [0, ...m.flat(), an];
    q.slice(1).forEach((v, i) => { s += cotaH(X(q[i]), X(v), y, num(v - q[i]), {dy: 22}); });
    if (n === 'H') s += cotaV(X(an) + 14, Y(BAJA + B() / 2), Y(BAJA - B() / 2), num(B())) + cotaV(X(0) - 18, Y(700), Y(0), '700', {dx: -9, a: 'end'});
    else {
      const c = (a + b) / 2, l = mez(70, 94);
      s += cotaV(X(c), Y(709), Y(709 - l), '', {}) + T(X(c), Y(709 - l) + 26, num(l), 'me', 'middle') + cotaV(X(an) + 14, Y(709), Y(593), '116') + cotaV(X(an) + 14, Y(107), Y(-9), '116');
    }
    return [y + 34, s];
  },
  redonda(W) { return FIG.hache(W, null, 'O'); },
  programa(W) {
    const w = ancho('H'), e = Math.min((W - 72) / w, papel ? .86 : .68), x0 = (W - w * e) / 2, X = u => x0 + u * e, Y = u => 26 + (700 - u) * e, C = contornos('H'), [a] = caja(C), q = puntosH(), cx = q[6][2] / 2;
    let s = P(camino(C, X, Y), 'D') + P(camino(C, X, Y), 'C');
    q.forEach(([, , x, y], i) => {
      const dentro = [3, 4, 5, 6, 9, 10, 11, 12].includes(i + 1), dx = dentro ? (x < cx ? 13 : -13) : (x < cx ? -14 : 14), dy = y > 350 && y < 500 ? (i === 3 || i === 4 ? -10 : 18) : y === 700 ? 16 : y === 0 ? -6 : y > BAJA ? -10 : 20;
      s += RE(X(a + x) - 4, Y(y) - 4, 8, 8, 'an') + T(X(a + x) + dx, Y(y) + dy, i + 1, 'me', 'middle');
    });
    return [Y(0) + 14, s];
  },
  curva(W, el) {
    const n = el.dataset.g, C = contornos(n), [a, , b] = caja(C), al = W < 420 ? 66 : 58, e = Math.min((W - 2 * al) / (b - a), papel ? .82 : .62), X = u => W / 2 + (u - (a + b) / 2) * e, Y = u => 56 + (709 - u) * e;
    let s = P(camino(C, X, Y), 'D') + P(camino(C, X, Y), 'C'), c = (a + b) / 2;
    s += peine(C, X, Y, 210, n === 'O' ? (x => x >= c - .5) : undefined) + nodos(C, X, Y);
    if (n === 'O') {                                     // la esquina de arriba a la izquierda, con lo que miden sus tiradores
      const ry = 116, kv = .618, kh = mez(.65, .66), rx = (b - a) / 2, x = X(a) - 20, y = Y(709) - 20;
      s += cotaV(x, Y(593), Y(593 + kv * ry), '62 %', {dx: -9, a: 'end'}) + cotaH(X(c - kh * rx), X(c), y, '66 %') + LN(X(a), Y(593), x, Y(593), 'P');
    }
    return [Y(-9) + 52, s];
  },
  mezcla(W) {
    const n = 'R', C0 = contornos(n, 0), C1 = contornos(n, 1), a0 = caja(C0)[0], a1 = caja(C1)[0], w = caja(C1)[2] - a1, e = Math.min((W - 24) / w, papel ? .86 : W < 620 ? .66 : .74), x0 = (W - w * e) / 2, Y = u => 10 + (700 - u) * e, X0 = u => x0 + (u - a0) * e, X1 = u => x0 + (u - a1) * e, at = caja(contornos(n))[0], X = u => x0 + (u - at) * e;
    let s = P(camino(contornos(n), X, Y), 'S') + P(camino(C0, X0, Y), 'C') + P(camino(C1, X1, Y), 'C');
    C0.forEach((c, i) => c.forEach(([, p], j) => { const [x, y] = p.slice(-2), [u, v] = C1[i][j][1].slice(-2); s += LN(X0(x), Y(y), X1(u), Y(v), 'M'); }));
    for (const [C, X] of [[C0, X0], [C1, X1]]) for (const p of puntos(C)) s += RE(X(p[0]) - 3, Y(p[1]) - 3, 6, 6, 'no');
    const y = Y(0) + 26;
    s += cotaH(x0, x0 + ASTA[0] * e, y, `76, la Fina`, {dy: 5, x: x0 + ASTA[1] * e + 12, a: 'start'}) + cotaH(x0, x0 + ASTA[1] * e, y + 26, `112, la Gruixuda`, {dy: 5, x: x0 + ASTA[1] * e + 12, a: 'start'});
    return [y + 40, s];
  },
  pasos(W) {
    const e = Math.min(.27, W * .19 / 330), iz = 18 + 165 * e, de = W - 24 - 165 * e, X = w => iz + (w - 400) / 300 * (de - iz), Y0 = 10 + 700 * e, gy = Y0 + 58, alto = 210, Y = v => gy + alto - (v - 60) / 60 * alto;
    let s = '';
    for (const [n, w] of GRUESOS) {
      const k = deGrueso(w), C = contornos('R', k), [a, , b] = caja(C), v = mez(...ASTA, k);
      s += LN(X(w), Y0 + 34, X(w), gy + alto, 'P') + P(camino(C, u => X(w) + (u - (a + b) / 2) * e, u => Y0 - u * e), 'L') + T(X(w), Y0 + 26, n, 'cu', 'middle') + T(X(w) + (w === 700 ? -12 : 12), Y(v) + (w === 700 ? -8 : 22), w === 400 ? num(v) + ' d’asta' : num(v), 'me', w === 700 ? 'end' : 'start');
    }
    s += P('M' + GRUESOS.map(([, w, a]) => `${r(X(w))} ${r(Y(a))}`).join('L'), 'C') + LN(X(400), gy + alto, X(700), gy + alto);
    for (const [, w, a] of GRUESOS) s += LN(X(w), gy + alto, X(w), gy + alto + 6) + T(X(w), gy + alto + 24, w, '', 'middle') + RE(X(w) - 4, Y(a) - 4, 8, 8, 'no');
    s += O(X(peso), Y(V()), 7, 'an');
    return [gy + alto + 32, s];
  },
  union(W) {
    const {e, Y, h} = cuatro(W); let s = '', x = 0;
    const N = [[SIN.N, 'Sense corregir'], ['N', 'La de la font']], w = N.map(([n]) => caja(contornos(n))), tot = w[0][2] - w[0][0] + w[1][2] - w[1][0], sep = Math.min(96, (W / e - tot)), x0 = alLado() ? 0 : (W - (tot + sep) * e) / 2;
    N.forEach(([n, q], i) => {
      const C = contornos(n), [a, , b] = w[i], X = u => x0 + (x + u - a) * e, [ra, cx, cy] = circulo(C, [a, 420, a + 200, 700]);
      s += P(camino(C, X, Y), i ? 'L' : 'S') + O(X(cx), Y(cy), ra * e, 'M') + T(X((a + b) / 2), Y(0) + 26, num(2 * ra / V(), 2) + ' astes', 'me', 'middle') + T(X((a + b) / 2), Y(0) + 46, q, 'cu ch', 'middle'); x += b - a + sep;
    });
    return [h, s];
  },
  sobra(W) {
    const {e, Y, h} = cuatro(W), I = contornos('I'), Q = contornos('O'), bi = caja(I), bo = caja(Q), wi = bi[2] - bi[0], wo = bo[2] - bo[0], ra = Math.min(60, W * .19), z = 9 * e, sep = 56, tot = (wi + wo + sep) * e + 20 + 2 * ra, x0 = alLado() ? 0 : Math.max(0, (W - tot) / 2);
    const XI = u => x0 + (u - bi[0]) * e, XO = u => x0 + (wi + sep + u - bo[0]) * e, c = (bo[0] + bo[2]) / 2, lx = x0 + tot - ra, ly = Y(330), i = `q${++cuenta}`, LX = u => lx + (u - c) * z, LY = u => ly - (u - 700) * z;
    let s = LN(0, Y(700), W, Y(700)) + LN(0, Y(0), W, Y(0)) + P(camino(I, XI, Y), 'L') + P(camino(Q, XO, Y), 'L') + O(XO(c), Y(704), 9, 'M') + P(`M${r(XO(c) + 9)} ${r(Y(704))}H${r(lx)}V${r(ly - ra)}`, 'M');
    s += `<clipPath id="${i}"><circle cx="${r(lx)}" cy="${r(ly)}" r="${r(ra)}"/></clipPath><g clip-path="url(#${i})">${O(lx, ly, ra, 'ff')}${P(camino(Q, LX, LY), 'L')}${LN(lx - ra, LY(700), lx + ra, LY(700), 'M')}${LN(lx - ra, LY(709), lx + ra, LY(709), 'M')}</g>` + O(lx, ly, ra, 'M') + T(lx, ly + ra + 22, '9 unitats', 'me', 'middle');
    return [h, s];
  },
  cruce(W) {
    const {e, Y, h} = cuatro(W), C = contornos('X'), [a, , b] = caja(C), x0 = alLado() ? 61 : (W - (b - a) * e) / 2 - 14, X = u => x0 + (u - a) * e, p = puntos(C), arriba = p.filter(q => q[1] > 690).map(q => q[0]), m = Math.max(...p.filter(q => q[1] > 300 && q[1] < 420).map(q => q[1]));
    let s = P(camino(C, X, Y), 'L') + LN(X(a) - 26, Y(350), X(b) + 26, Y(350), 'P') + cotaH(X(Math.min(...arriba)), X(Math.max(...arriba)), Y(700) - 12, num(Math.max(...arriba) - Math.min(...arriba))) + cotaH(X(a), X(b), Y(0) + 14, num(b - a), {dy: 22});
    s += cotaV(X(b) + 26, Y(m), Y(0), num(m)) + T(X(a) - 32, Y(350) + 5, '350', '', 'end');
    return [h, s];
  },
  tumbado(W) {
    const {e, Y, h} = cuatro(W), N = [SIN.E, 'E'], w = N.map(n => caja(contornos(n))), sep = 54 / e, tot = w.reduce((s, b) => s + b[2] - b[0], sep), x0 = alLado() ? 0 : Math.max(0, (W - tot * e - 34) / 2); let s = '', x = 0;
    N.forEach((n, i) => {
      const C = contornos(n), [a, , b] = w[i], X = u => x0 + (x + u - a) * e, g = i ? mez(68, 92) : V();
      s += P(camino(C, X, Y), i ? 'L' : 'S') + cotaV(X(b) + 9, Y(700), Y(700 - g), num(g), {dx: 8, c: 'ch'}) + cotaH(X(a), X(a + V()), Y(0) + 14, num(V()), {dy: 22}); x += b - a + sep;
    });
    return [h, s];
  },
  blanco(W) {
    const mo = W < 620, {L, w} = compone(mo ? 'XÀBIA' : 'XÀTIVA'), e = (W - 2) / w, X = u => 1 + u * e, Y = u => 10 + (880 - u) * e;
    let s = LN(0, Y(700), W, Y(700)) + LN(0, Y(0), W, Y(0));
    const lado = L.map(({n}) => { const [a, , b] = caja(contornos(G[n].k ? G[n].k[0][0] : n)); return [a, ancho(n) - b]; });
    L.forEach(({n, x, w}, i) => {
      const [a, b] = lado[i];
      s += RE(X(x), Y(700), a * e, 700 * e, 'NB') + RE(X(x + w - b), Y(700), b * e, 700 * e, 'NC') + P(camino(contornos(n), u => X(x + u), Y), 'L');
      if (i) { const p = L[i - 1], [, d] = lado[i - 1], cx = X((p.x + p.w - d + x + a) / 2); s += T(cx, Y(0) + 24, num(d + a + L[i].aj), 'me gr', 'middle') + (mo ? '' : T(cx, Y(0) + 46, `${num(d)} + ${num(a)}${Math.round(L[i].aj) ? ` ${L[i].aj < 0 ? '−' : '+'} ${num(Math.abs(L[i].aj))}` : ''}`, '', 'middle')); }
    });
    return [Y(0) + (mo ? 32 : 56), s];
  },
  lados(W) {
    const mo = W < 620, Q = ['HH', 'HO', 'OO', 'HV', 'LH', 'TH'], col = mo ? 3 : 6, sep = mo ? 18 : 34, cw = (W - (col - 1) * sep) / col, e = cw / 716, hh = 2 * caja(contornos('H'))[0], al = 709 * e + 54;
    let s = '';
    Q.forEach((q, i) => {
      const [a, b] = [...q], x0 = (i % col) * (cw + sep), y0 = Math.floor(i / col) * al, ca = contornos(a), cb = contornos(b), d = ancho(a) - caja(ca)[2], i1 = caja(cb)[0], tot = ancho(a) + ancho(b), m = ancho(a) - d, id = `q${++cuenta}`;
      const X = u => x0 + cw / 2 + (u - m - (d + i1) / 2) * e, Y = u => y0 + 6 + (709 - u) * e;
      s += `<clipPath id="${id}"><rect x="${r(x0)}" y="${r(y0)}" width="${r(cw)}" height="${r(al)}"/></clipPath><g clip-path="url(#${id})">${RE(X(m), Y(700), (d + i1) * e, 700 * e, 'N')}${P(camino(ca, X, Y), 'L')}${P(camino(cb, u => X(ancho(a) + u), Y), 'L')}</g>` + T(x0 + cw / 2, Y(0) + 26, num(100 * (d + i1) / hh), 'me gr', 'middle');
    });
    return [al * Math.ceil(Q.length / col), s];
  },
  matriz(W, el) {
    const mo = W < 620, uno = PRIMERAS, dos = SEGUNDAS, [cols, fils] = mo ? [dos, uno] : [uno, dos], iz = mo ? 20 : 30, c = (W - iz) / cols.length, tope = 92;
    el._m = {iz, c, cols, fils, mo};
    const letra = (g, cx, base, al, cl) => { const C = contornos(MUESTRA[g]), [a, y0, b, y1] = caja(C), e = al / 700; return P(camino(C, u => cx + (u - (a + b) / 2) * e, u => base - u * e), cl); };
    let s = ''; const [pa, pb] = pareja.map((n, i) => G[n][i ? 'g2' : 'g1']), al = Math.min(17, c * .66);
    cols.forEach((g, i) => { const si = g === (mo ? pb : pa); s += LN(iz + (i + .5) * c, iz, iz + (i + .5) * c, iz + fils.length * c, 'SL') + letra(g, iz + (i + .5) * c, iz - 8, al, si ? 'N' : 'L'); });
    fils.forEach((g, j) => { const si = g === (mo ? pa : pb); s += LN(iz, iz + (j + .5) * c, W, iz + (j + .5) * c, 'SL') + letra(g, iz / 2 - 3, iz + (j + .5) * c + al / 2, al, si ? 'N' : 'L'); });
    cols.forEach((g, i) => fils.forEach((h, j) => {
      const v = mo ? K[h]?.[g] : K[g]?.[h]; if (!v) return;
      const p = mez(...v) / mez(92, 72) * 100, l = Math.max(3, c * .96 * Math.sqrt(Math.min(1, Math.abs(p) / tope)));
      s += RE(iz + (i + .5) * c - l / 2, iz + (j + .5) * c - l / 2, l, l, p < 0 ? 'N' : 'L');
    }));
    const i = cols.indexOf(mo ? pb : pa), j = fils.indexOf(mo ? pa : pb);
    if (i >= 0 && j >= 0) s += RE(iz + i * c - 1, iz + j * c - 1, c + 2, c + 2, 'C');
    return [iz + fils.length * c + 4, s];
  },
  pareja(W) {
    const [a, b] = pareja, aj = ajuste(a, b), {w} = compone([a, b], t, false), mo = W < 420 && innerWidth < 900, e = Math.min((W - 10) / Math.max(w, 640), mo ? .24 : .32), x0 = (W - w * e) / 2;
    const fila = (y, k, n) => { const X = u => x0 - k * e / 2 + u * e, Y = u => y + (709 - u) * e, wa = ancho(a); return LN(0, Y(0), W, Y(0)) + P(camino(contornos(a), X, Y), 'L') + P(camino(contornos(b), u => X(wa + k + u), Y), 'L') + LN(X(wa), Y(-60), X(wa), Y(709), 'P') + (k ? cotaH(X(wa + Math.min(k, 0)), X(wa + Math.max(k, 0)), Y(0) + 16, '') : '') + T(0, Y(0) + 24, n, 'cu') + (k ? T(W, Y(0) + 24, num(k), 'me gr', 'end') : ''); };
    const al = 718 * e + 54;
    return [2 * al, fila(4, 0, 'Sense ajustar') + fila(4 + al, aj, 'Ajustada')];
  },
  anclas(W) {
    const mo = W < 620, Q = [['A', 'gravecomb', 'top'], ['N', 'tildecomb.ss03', 'top'], ['G', 'tildecomb', 'top'], ['C', 'uni0327', 'cedilla'], ['U', 'uni0328', 'ogonek'], ['LL']], col = mo ? 3 : 6, cw = (W - (mo ? 16 : 0)) / col, e = Math.min(cw * .7 / 330, papel ? .24 : .36), al = (709 + 470) * e + 24, aleja = 105;
    let s = '';
    Q.forEach(([b, m, tipo], i) => {
      const x0 = (i % col) * cw, Y = u => Math.floor(i / col) * al + 10 + (980 - u) * e;
      if (b === 'LL') {
        const {L, w} = compone(['L', 'periodcentered.loclCAT', 'L']), f = Math.min(1, cw * .94 / (w * e)), X = u => x0 + cw - (w - u) * e * f - 2;
        L.forEach(({n, x}, j) => { s += P(camino(contornos(n), u => X(x + u), u => Y(u * f)), j === 1 ? 'N' : 'L'); });
        return;
      }
      const C = contornos(b), w = ancho(b), X = u => x0 + cw / 2 + (u - w / 2) * e, A = G[b].a[tipo], Z = G[m].a['_' + tipo], ax = mez(A[0], A[2]), ay = mez(A[1], A[3]), zx = mez(Z[0], Z[2]), zy = mez(Z[1], Z[3]), dy = tipo === 'top' ? aleja : -aleja;
      s += P(camino(C, X, Y), 'L') + P(camino(mueve(contornos(m), ax - zx, ay - zy + dy), X, Y), 'N') + LN(X(ax), Y(ay), X(ax), Y(ay + dy), 'M') + enganche(X(ax), Y(ay)) + enganche(X(ax), Y(ay + dy));
      s += T(X(ax) + (mo ? 12 : 16), Y(ay) + (tipo === 'top' ? -8 : 20), `${num(ax)}, ${num(ay)}`, 'me ch');
    });
    return [al * Math.ceil(Q.length / col), s];
  },
  marcas(W) {
    const mo = W < 620, Q = [['À', 'Greu'], ['É', 'Agut'], ['Ô', 'Circumflex'], ['Ã', 'Onda'], ['Ñ', 'Ratlleta'], ['Ü', 'Dièresi'], ['Å', 'Anell'], ['Č', 'Caron'], ['Ē', 'Ratlla'], ['Ğ', 'Breu'], ['Ż', 'Punt'], ['Ő', 'Doble agut'], ['Ç', 'Ce trencada'], ['Ș', 'Coma'], ['Ą', 'Ogonek'], ['Ḥ', 'Punt baix']], col = mo ? 4 : 8, cw = W / col, e = Math.min(cw * .56 / 320, papel ? .14 : .26), al = 1090 * e + 38;
    let s = '';
    Q.forEach(([c, nom], i) => {
      const n = DE[c], g = G[n], w = ancho(n), x0 = (i % col) * cw, X = u => x0 + cw / 2 + (u - w / 2) * e, Y = u => Math.floor(i / col) * al + (890 - u) * e;
      g.k.forEach(([m, ax, ay, bx, by], j) => { s += P(camino(mueve(contornos(m), mez(ax, bx), mez(ay, by)), X, Y), j ? 'N' : 'L'); });
      s += T(x0 + cw / 2, Y(-190) + 16, nom, 'cu' + (mo ? ' ch' : ''), 'middle');
    });
    return [al * Math.ceil(Q.length / col), s];
  },
  cifras(W) {
    const mo = W < 620, D = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], por = mo ? 5 : 10, e = (W - 2) / (por * ancho('zero.tf')), al = 709 * e;
    let s = '', y0 = 0;
    for (const [suf, nom] of [['', 'En un text'], ['.tf', 'En una taula']]) {
      s += T(0, y0 + 16, nom, 'cu'); y0 += 28;
      for (let i = 0; i < 10; i += por) {
        let x = 0; const Y = u => y0 + (709 - u) * e;
        for (const n of D.slice(i, i + por)) { const w = ancho(n + suf); s += RE(1 + x * e, Y(709), w * e, 718 * e, suf ? 'BX' : 'R') + P(camino(contornos(n + suf), u => 1 + (x + u) * e, Y), 'L') + T(1 + (x + w / 2) * e, Y(0) + 24, num(w), 'me' + (mo ? ' ch' : ''), 'middle'); x += w; }
        y0 += al + 38;
      }
      y0 += 8;
    }
    return [y0 - 8, s];
  },
  chicas(W) {
    const e = Math.min(.62, (W - 60) / 640), Y = u => 8 + (372 - u) * e, N = [[escala(contornos('four'), .52), 'Encollit', 'S'], [contornos('four.dnom'), 'Dibuixat', 'L']], w = N.map(([C]) => caja(C)), sep = 150, tot = w.reduce((s, b) => s + b[2] - b[0], sep), x0 = (W - tot * e) / 2; let s = LN(0, Y(0), W, Y(0)), x = 0;
    N.forEach(([C, n, c], i) => { const [a, , b] = w[i], X = u => x0 + (x + u - a) * e, [p, q] = corte(C, 30)[0]; s += P(camino(C, X, Y), c) + cotaH(X(p), X(q), Y(0) + 16, num(q - p), {dy: 24}) + T(X((p + q) / 2), Y(0) + 64, n, 'cu', 'middle'); x += b - a + sep; });
    return [Y(0) + 72, s];
  },
  fracciones(W) {
    const F = [['three.numr', 'fraction', 'four.dnom', 'space', 'two.numr', 'seven.numr', 'fraction', 'six.dnom', 'four.dnom'], ['C', 'O', 'uni2082', 'space', 'M', 'uni00B2', 'space', 'two', 'ordfeminine']], Q = F.map(f => compone(f)), e = Math.min(.3, (W - 4) / Math.max(...Q.map(q => q.w))); let s = '', y0 = 4;
    for (const {L, w} of Q) { const x0 = (W - w * e) / 2; for (const {n, x} of L) s += P(camino(contornos(n), u => x0 + (x + u) * e, u => y0 + (709 - u) * e), 'L'); y0 += 718 * e + 40; }
    return [y0 - 14, s];
  },
  puntos(W) {
    const mo = W < 620, Q = [...'.,:;…·!¡?¿'].map(c => DE[c]), por = mo ? 5 : 10, filas = []; for (let i = 0; i < 10; i += por) filas.push(Q.slice(i, i + por));
    const pw = mez(82, 118), ph = mez(78, 96), an = n => caja(contornos(n)), e = Math.min(.34, ...filas.map(N => W / (N.reduce((a, n) => a + an(n)[2] - an(n)[0], 0) + (N.length - 1) * 90)));
    let s = '', y0 = 4;
    for (const N of filas) {
      const tot = N.reduce((a, n) => a + an(n)[2] - an(n)[0], 0), hueco = (W / e - tot) / (N.length - 1), Y = u => y0 + (709 - u) * e; let x = 0;
      s += LN(0, Y(0), W, Y(0)) + LN(0, Y(700), W, Y(700));
      for (const n of N) {
        const [a, , b] = an(n), X = u => (x + u - a) * e;
        for (const c of contornos(n)) {
          const [u0, v0, u1, v1] = caja([c]), d = camino([c], X, Y), es = c.length < 6 && Math.abs(u1 - u0 - pw) < 1.5 && Math.abs(v1 - v0 - ph) < 1.5;
          s += es ? P(d, 'N') : P(d, 'L') + (n === 'comma' || n === 'semicolon' ? parte(d, X(u0) - 1, Y(ph), (u1 - u0) * e + 2, ph * e) : '');
        }
        x += b - a + hueco;
      }
      y0 += (709 + 110) * e + 16;
    }
    return [y0 - 8, s];
  },
  flecha(W) {
    const C = contornos('arrowright'), [a, y0, b, y1] = caja(C), e = Math.min(.8, (W - 120) / (b - a)), x0 = (W - (b - a) * e) / 2, X = u => x0 + (u - a) * e, Y = u => 44 + (y1 - u) * e, p = puntos(C), L = b - a, cola = Math.max(...p.filter(q => q[0] < a + L * .3).map(q => q[1] - CENTRO)), asta = Math.min(...p.filter(q => q[1] > CENTRO + 5).map(q => q[1] - CENTRO));
    let s = P(camino(C, X, Y), 'L') + cotaH(X(a), X(b), Y(y1) - 22, num(L)) + cotaV(X(b) + 18, Y(y1), Y(y0), num(y1 - y0)) + cotaV(X(a) - 18, Y(CENTRO + cola), Y(CENTRO - cola), num(2 * cola), {dx: -9, a: 'end'});
    const m = a + L * .42; s += cotaV(X(m), Y(CENTRO + asta), Y(CENTRO - asta), '') + T(X(m), Y(CENTRO - asta) + 24, num(2 * asta), 'me', 'middle');
    return [Y(y0) + 16, s];
  },
  monedas(W) {
    const F = ['€$£¥¢₿', '₹₲₱₩₦₽'].map(s => [...s].map(c => DE[c])), an = n => caja(contornos(n)), e = Math.min(.24, ...F.map(N => W / (N.reduce((a, n) => a + an(n)[2] - an(n)[0], 0) + (N.length - 1) * 70))); let s = '', y0 = 8;
    for (const N of F) { const tot = N.reduce((a, n) => a + an(n)[2] - an(n)[0], 0), hueco = (W / e - tot) / (N.length - 1); let x = 0; for (const n of N) { const [a, , b] = an(n); s += P(camino(contornos(n), u => (x + u - a) * e, u => y0 + (760 - u) * e), 'L'); x += b - a + hueco; } y0 += 830 * e + 22; }
    return [y0 - 16, s];
  },
  frente(W) {
    const mo = W < 620, M = [['H', 'Ample de la H', 0], ['asta', 'Asta', 0], ['dentro', 'Blanc dins de la H', 0], ['entre', 'Buit entre dos H', 0], ['espacio', 'Espai entre paraules', 0], ['lomo', 'Llom de la O, en astes', 2], ['espina', 'Diagonal de la S, en astes', 2], ['N', 'Unió de la N, en astes', 2], ['M', 'Unió de la M, en astes', 2], ['nS', 'Tinta de la S, amb la H a 100', 0], ['nA', 'Tinta de la A', 0], ['nM', 'Tinta de la M', 0]];
    const iz = mo ? 38 : 292, de = mo ? 38 : 158, fila = mo ? 62 : papel ? 54 : 46, y00 = mo ? 26 : 34, X0 = iz, X1 = W - de; let s = '';
    M.forEach(([k, nom, d], i) => {
      const o = FRENTE.otras.map(q => q[1][k]), x = FRENTE.xerea.map(q => q[k]), lo = Math.min(...o, ...x), hi = Math.max(...o, ...x), X = v => X0 + 8 + (v - lo) / (hi - lo) * (X1 - X0 - 16), y = y00 + i * fila + (mo ? 28 : 0);
      s += LN(X0, y, X1, y, 'SL'); for (const v of o) s += LN(X(v), y - 9, X(v), y + 9, 'C');
      s += T(X0 - 4, y + 5, num(lo, d), 'ch', 'end') + T(X1 + 4, y + 5, num(hi, d), 'ch');
      x.forEach((v, j) => { s += O(X(v), y, [4, 5, 6.2, 7.5][j], 'an'); });
      s += T(0, mo ? y - 18 : y + 6, nom, 'cu');
      const q = x.map(v => num(v, d)), txt = q[0] === q[3] ? q[0] : `${q[0]} a ${q[3]}`; s += T(W, mo ? y - 18 : y + 6, txt, 'me', 'end');
    });
    return [y00 + M.length * fila - (mo ? 14 : 18), s];
  },
  mesa(W) {
    const n = elegido, C = contornos(n), w = ancho(n), [a, , b] = caja(C), iz = 44, e = Math.min((W - iz - 14) / Math.max(w, b - Math.min(a, 0), 420), papel ? .66 : W < 620 && innerWidth < 900 ? Math.max(.27, Math.min(.42, (innerHeight - 470) / 1160)) : Math.max(.36, Math.min(.66, (innerHeight - 200) / 1160))), x0 = iz + (W - iz - 14 - w * e) / 2, X = u => x0 + u * e, Y = u => 10 + (930 - u) * e; let s = '';
    for (const y of [700, ALTA, BAJA, 0]) s += LN(iz, Y(y), W, Y(y), y === 700 || !y ? 'R' : 'P') + T(iz - 10, Y(y) + 5, num(y), 'me ch', 'end');
    s += LN(X(0), Y(860), X(0), Y(-230), 'P') + LN(X(w), Y(860), X(w), Y(-230), 'P') + P(camino(C, X, Y), 'SO') + P(camino(C, X, Y), 'C') + nodos(C, X, Y, 6.5);
    const y = Y(-230) + 14; s += w > 1 ? cotaH(X(0), X(w), y, num(w), {dy: 22}) : '';
    return [y + 32, s];
  },
};
const alLado = () => papel || innerWidth >= 1100;          // el pie va al lado de la figura, y ella, a la izquierda
const cuatro = W => { const e = Math.min(papel ? .46 : .36, (W - 8) / 806); return {e, Y: u => 34 + (700 - u) * e, h: 34 + 700 * e + 56}; };

/* las parejas de la tabla: una letra de muestra por grupo */
const MUESTRA = {punto: 'period', guion: 'hyphen', comilla: 'quoteright', abre: 'quoteleft', barra: 'slash'}, orden = Object.keys(G);
const PRIMERAS = Object.keys(K), SEGUNDAS = [...new Set(PRIMERAS.flatMap(a => Object.keys(K[a])))];
for (const g of [...PRIMERAS, ...SEGUNDAS]) MUESTRA[g] ??= g;
const lugar = g => { const f = G[MUESTRA[g]].f; return (f === 'letras' ? 0 : f === 'cifras' ? 1e4 : 2e4) + orden.indexOf(MUESTRA[g]); };
PRIMERAS.sort((a, b) => lugar(a) - lugar(b)); SEGUNDAS.sort((a, b) => lugar(a) - lugar(b));
$('#cuantas').textContent = Object.values(K).reduce((a, x) => a + Object.keys(x).length, 0) + ' parelles';

/* ---- pintar: solo lo que se ve */
const figs = $$('.fig'), cerca = new Set();
function pinta(el) {
  const W = Math.floor(el.clientWidth); if (!W) return;
  const [h, s] = FIG[el.dataset.f](W, el);
  el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(h)}" viewBox="0 0 ${W} ${Math.ceil(h)}" aria-hidden="true">${s}</svg>`;
  el._w = W; el._t = t;
}
let pide = 0;
const refresca = () => { pide ||= requestAnimationFrame(() => { pide = 0; for (const el of cerca) if (el !== rejilla && (el._t !== t || el._w !== Math.floor(el.clientWidth))) pinta(el); if (cerca.has(rejilla) || papel) rellena(); }); };
const rejilla = $('#rejilla');

/* ---- las medidas de los cuatro gruesos */
const F = [['Asta', 76, 112], ['Diagonal', 74, 108], ['Llom de les redones', 70, 94], ['Braç', 68, 92], ['Traç del mig', 64, 84], ['Ample de la H', 294, 316], ['Blanc dins de la\u00a0H', 142, 92], ['Buit entre dos H', 92, 72], ['Espai entre paraules', 168, 180]];
const tabla = () => { $('#tabla').innerHTML = `<table><thead><tr><th></th>${GRUESOS.map(([n]) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${F.map(([n, a, b]) => `<tr><th scope="row">${n}</th>${GRUESOS.map(([, w]) => `<td${w === peso ? ' aria-current="true"' : ''}>${num(mez(a, b, deGrueso(w)))}</td>`).join('')}</tr>`).join('')}</tbody></table>`; $('#puntos').innerHTML = puntosH().map(([x, y, u, v]) => `<li><span>${x}, ${y}</span><b>${num(u)}, ${num(v)}</b></li>`).join(''); };

/* ---- todos los dibujos */
const TODOS = orden.filter(n => G[n].f);
rejilla.innerHTML = TODOS.map(n => { const g = G[n]; return `<button type="button" data-n="${n}" aria-pressed="${n === elegido}" aria-label="${g.u && g.f !== 'acentos' ? g.u : n}"><svg viewBox="0 0 560 1190" aria-hidden="true"><path/></svg></button>`; }).join('');
const caminos = $$('path', rejilla); let relleno = null;
function rellena() { if (relleno === t) return; relleno = t; TODOS.forEach((n, i) => { const C = contornos(n), [a, , b] = caja(C), m = (a + b) / 2; caminos[i].setAttribute('d', camino(C, u => 280 + u - m, u => 930 - u)); }); }
$('#total').textContent = TODOS.length;
function cuentalo() {
  const g = G[elegido], c = g.u, C = contornos(elegido), n = C.reduce((a, q) => a + q.filter(([, p], i) => !(i && Math.hypot(p.at(-2) - q[0][1][0], p.at(-1) - q[0][1][1]) < .5)).length, 0);
  const cod = c && c.length < 3 ? `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}` : 'sense codi: ix amb una funció OpenType';
  $('#datos').textContent = `${elegido}, ${cod}. ${C.length === 1 ? 'Un contorn' : `${C.length} contorns`} i ${n} punts.` + (g.k?.length > 1 ? ` Està fet amb ${g.k.map(k => k[0]).join(' i ')}.` : '');
}
rejilla.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; elegido = b.dataset.n; $$('[aria-pressed=true]', rejilla).forEach(x => x.setAttribute('aria-pressed', false)); b.setAttribute('aria-pressed', true); pinta($('[data-f=mesa]')); cuentalo(); });
cuentalo();

/* ---- la tabla de parejas */
const mat = $('[data-f=matriz]');
function senala(e) {
  const q = mat._m; if (!q) return;
  const c = mat.getBoundingClientRect(), i = Math.floor((e.clientX - c.left - q.iz) / q.c), j = Math.floor((e.clientY - c.top - q.iz) / q.c), a = (q.mo ? q.fils[j] : q.cols[i]), b = (q.mo ? q.cols[i] : q.fils[j]);
  if (!a || !b || !K[a]?.[b]) return;
  const p = [MUESTRA[a], MUESTRA[b]]; if (p[0] === pareja[0] && p[1] === pareja[1]) return;
  pareja = p; pinta(mat); pinta($('[data-f=pareja]'));
}
mat.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') senala(e); }); mat.addEventListener('click', senala);

/* ---- el índice y la regla del grueso */
$('#indice').innerHTML = $$('.lamina').map(s => `<li><a href="#${s.id}"><b>${s.id === 'tots' ? '' : s.id}</b>${$('h2', s).textContent}</a></li>`).join('');
const regla = $('#grueso'), botones = $$('.pesos button');
function grueso(w) { peso = w; t = deGrueso(w); regla.value = w; $('#valor').textContent = w; botones.forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === w)); tabla(); refresca(); }
regla.addEventListener('input', () => grueso(+regla.value));
botones.forEach(b => b.addEventListener('click', () => grueso(+b.dataset.w)));
/* si se llega con un enlace a una lámina, se vuelve a ella cuando la letra ya está puesta y nada se mueve */
document.fonts.ready.then(() => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'}); });
/* al cambiar de idioma se queda todo como estaba: el sitio de la página, el grueso, la pareja y el dibujo elegido */
const donde = () => $$('section, h2, p, figure').filter(e => e.getClientRects().length);
$('.idioma a').addEventListener('click', () => {
  const E = donde(), i = scrollY < 80 ? -1 : E.findLastIndex(e => e.getBoundingClientRect().top < 80);
  try { sessionStorage.setItem('xerea-laminas', JSON.stringify({i, y: E[i]?.getBoundingClientRect().top, w: peso, p: pareja, n: elegido, h: Date.now()})); } catch {}
});
let viene; try { viene = JSON.parse(sessionStorage.getItem('xerea-laminas')); sessionStorage.setItem('xerea-laminas', 'null'); } catch {}
if (!viene || Date.now() - viene.h > 2e4) viene = null;
const pedido = +new URLSearchParams(location.search).get('grueso');
if (papel) {                                             // cada lámina se encoge hasta que cabe en su hoja
  grueso(700); figs.forEach(pinta); rellena(); $$('[aria-pressed=true]', rejilla).forEach(x => x.setAttribute('aria-pressed', false));
  const cabe = h => h.lastElementChild.getBoundingClientRect().bottom < h.getBoundingClientRect().bottom - 38;
  for (const h of $$('.hoja')) for (let w = 98; w > 50 && !cabe(h); w -= 2) { $$('.figuras', h).forEach(f => { f.style.width = w + '%'; f.style.marginInline = 'auto'; }); $$('.fig', h).forEach(pinta); }
  document.body.dataset.listo = 1;
}
else {
  const ve = new IntersectionObserver(L => { for (const x of L) x.isIntersecting ? cerca.add(x.target) : cerca.delete(x.target); refresca(); }, {rootMargin: '500px'});
  [...figs, rejilla].forEach(f => ve.observe(f)); new ResizeObserver(refresca).observe($('#laminas'));
  if (viene) { pareja = viene.p; $(`[data-n="${viene.n}"]`, rejilla)?.click(); }
  grueso(viene?.w ?? (pedido >= 400 && pedido <= 700 ? pedido : 700)); figs.forEach(pinta); rellena();
  if (viene) { const vuelve = () => { const e = donde()[viene.i]; if (e) scrollBy({top: e.getBoundingClientRect().top - viene.y, behavior: 'instant'}); }; vuelve(); document.fonts.ready.then(vuelve); }
}
}
