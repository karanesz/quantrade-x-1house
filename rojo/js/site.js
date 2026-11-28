/* QuanTrade × 1HOUSE.TV — interacción, shaders y demostraciones (datos simulados) */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
  const FONT = "'Red Hat Display', system-ui, sans-serif";

  const C = {
    blue0: "#74120d",
    blue1: "#bb1c19",
    blue2: "#e5534a",
    blue3: "#e5e5e6",
    amber: "#FBB03B",
    orange: "#F15A24",
    buy: "#22C55E",
    sell: "#EF4444",
    house: "#16A249",
    fg: "#F5F3FF",
  };

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  function fit(canvas) {
    const r = canvas.getBoundingClientRect();
    const d = DPR();
    const w = Math.max(1, Math.round(r.width * d));
    const h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w: r.width, h: r.height };
  }

  /* Corre una función por cuadro solo mientras el elemento se ve */
  function whenVisible(el, onShow, onHide, margin = "120px") {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => (e.isIntersecting ? onShow() : onHide && onHide())),
      { rootMargin: margin },
    );
    io.observe(el);
  }
  function loop(el, frame) {
    let raf = 0;
    let on = false;
    const tick = (t) => {
      if (!on) return;
      frame(t);
      raf = requestAnimationFrame(tick);
    };
    whenVisible(
      el,
      () => {
        if (on) return;
        on = true;
        raf = requestAnimationFrame(tick);
      },
      () => {
        on = false;
        cancelAnimationFrame(raf);
      },
    );
  }

  /* ───────── Abridor ───────── */
  function runLoader() {
    const loader = $("#loader");
    const started = performance.now();
    const MIN = reduced ? 400 : 2300;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const wait = Math.max(0, MIN - (performance.now() - started));
      setTimeout(() => {
        loader.classList.add("exit");
        root.classList.remove("isLoading");
        setTimeout(() => root.classList.add("revealed"), 120);
        setTimeout(() => loader.remove(), reduced ? 50 : 1100);
      }, wait);
    };
    const ready = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true }))),
    ]);
    ready.then(finish, finish);
    setTimeout(finish, 6500);
  }

  /* ───────── Shader del fondo: el libro de órdenes como un campo de luz ───────── */
  const FRAG = `
precision highp float;
uniform vec2 R; uniform float T; uniform vec2 M; uniform float MODE;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),u.x), mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.03; a*=.5; } return v; }
float priceAt(float sx){ return .5 + .42*(fbm(vec2(sx*1.05, 1.7))-.5) + .035*sin(sx*2.7); }
vec3 ramp(float x){
  vec3 c0=vec3(0.), c1=vec3(.07,.012,.01), c2=vec3(.455,.071,.051), c3=vec3(.898,.325,.29), c4=vec3(.984,.467,.004);
  x=clamp(x,0.,1.);
  if(x<.28) return mix(c0,c1,x/.28);
  if(x<.58) return mix(c1,c2,(x-.28)/.30);
  if(x<.82) return mix(c2,c3,(x-.58)/.24);
  return mix(c3,c4,(x-.82)/.18);
}
void main(){
  vec2 uv = gl_FragCoord.xy/R;
  float asp = R.x/R.y;
  float t = T;
  float head = .78;
  float sx = uv.x*asp*.9 + t*.045;
  float price = priceAt(sx);
  float priceHead = priceAt(head*asp*.9 + t*.045);
  float rows = 128.;
  float ry = uv.y*rows;
  float row = floor(ry);
  float fy = fract(ry);
  float col = uv.x*asp*5. + t*.3;
  // liquidez en reposo: escasa, concentrada cerca del precio
  float liq = fbm(vec2(row*.21, col*.32));
  float ref = uv.x < head ? price : priceHead;
  float near = exp(-abs(uv.y-ref)*5.5);
  float heat = pow(smoothstep(.34,.86,liq), 1.6) * (.22 + 1.25*near);
  // muros: tramos de órdenes grandes que aparecen y se retiran
  float seg = floor(col*.28 + h(vec2(row,3.))*9.);
  float wall = step(.968, h(vec2(row, seg))) * smoothstep(.0,.25,fract(col*.28 + h(vec2(row,3.))*9.)) * smoothstep(1.,.75,fract(col*.28 + h(vec2(row,3.))*9.));
  heat += wall*(.55 + .5*near);
  float band = smoothstep(0.,.22,fy)*smoothstep(1.,.78,fy);
  heat *= mix(.35,1.,band);
  // a la derecha del precio actual solo queda el libro, más tenue
  heat *= uv.x < head ? 1. : .62;
  vec2 mp = vec2(M.x*asp, M.y);
  float md = length(vec2(uv.x*asp, uv.y)-mp);
  heat += .16*exp(-md*md*16.)*(.4+liq);
  vec3 c = ramp(heat*.9);
  float e = .002;
  float slope = (priceAt(sx+e)-price)/e * .9*asp * R.y/R.x;
  float dpx = abs(uv.y-price)*R.y / sqrt(1.+slope*slope);
  float trail = smoothstep(.0,.55, uv.x) * step(uv.x, head);
  float line = smoothstep(1.7, .2, dpx) * trail;
  float glow = exp(-dpx*.06) * trail;
  c += vec3(1.,.93,.9)*line*.95 + vec3(1.,.28,.16)*glow*.38;
  // la cabeza del precio, con un pulso
  vec2 hp = vec2(head*asp, priceHead);
  float hd = length(vec2(uv.x*asp, uv.y)-hp)*R.y;
  float pulse = .5+.5*sin(t*3.);
  c += vec3(1.)*smoothstep(4.5,2.5,hd) + vec3(1.,.35,.15)*exp(-hd*.06)*(.5+.4*pulse);
  // línea del precio actual hacia el eje
  float hl = smoothstep(1.2,.0,abs(uv.y-priceHead)*R.y) * step(head, uv.x) * step(mod(gl_FragCoord.x,8.),4.);
  c += vec3(1.,.45,.35)*hl*.55;
  if(MODE > .5){
    float m = smoothstep(.38,.82, uv.x + .07*sin(uv.y*5.+t*.35));
    vec3 g = vec3(.086,.635,.286);
    vec3 gc = g*(heat*1.25) + vec3(.6,1.,.75)*line*.8 + g*glow*.35;
    c = mix(c, gc, m);
  }
  c += (h(gl_FragCoord.xy + fract(t*7.)*91.)-.5)*.03;
  float vig = smoothstep(1.3,.3, length((uv-.5)*vec2(asp*.62,1.)));
  c *= vig;
  gl_FragColor = vec4(c,1.);
}`;

  function shader(canvas, mode) {
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    if (!gl) {
      canvas.style.background = "radial-gradient(ellipse at 50% 60%, #360c09, #000 70%)";
      return;
    }
    const vs = "attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }";
    const mk = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.style.background = "radial-gradient(ellipse at 50% 60%, #360c09, #000 70%)";
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, "R");
    const uT = gl.getUniformLocation(prog, "T");
    const uM = gl.getUniformLocation(prog, "M");
    const uMode = gl.getUniformLocation(prog, "MODE");
    gl.uniform1f(uMode, mode);
    const mouse = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45 };
    canvas.parentElement.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
    });
    const size = () => {
      const r = canvas.getBoundingClientRect();
      const s = Math.min(window.devicePixelRatio || 1, 1.5) * (r.width < 700 ? 0.9 : 0.72);
      canvas.width = Math.round(r.width * s);
      canvas.height = Math.round(r.height * s);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uR, canvas.width, canvas.height);
    };
    size();
    addEventListener("resize", size);
    const t0 = performance.now();
    const draw = (now) => {
      mouse.x = lerp(mouse.x, mouse.tx, 0.05);
      mouse.y = lerp(mouse.y, mouse.ty, 0.05);
      gl.uniform1f(uT, reduced ? 12 : (now - t0) / 1000 + 12);
      gl.uniform2f(uM, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (reduced) {
      draw(performance.now());
      return;
    }
    loop(canvas, draw);
  }

  /* ───────── Apariciones, barra y progreso ───────── */
  function reveals() {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    );
    $$(".reveal").forEach((el) => io.observe(el));
  }
  function nav() {
    const bar = $("#bar");
    const prog = $("#progress");
    const hero = $("#hero");
    const links = $$(".bar nav a");
    const secs = links.map((a) => $(a.getAttribute("href")));
    let lastY = scrollY;
    let hideMobile = false;
    const onScroll = () => {
      const y = scrollY;
      const down = y > lastY + 2;
      const up = y < lastY - 2;
      if (innerWidth <= 900 && (down || up)) hideMobile = down;
      lastY = y;
      bar.classList.toggle("show", y > hero.offsetHeight * 0.7 && !(innerWidth <= 900 && hideMobile));
      const max = document.documentElement.scrollHeight - innerHeight;
      prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      let cur = -1;
      secs.forEach((s, i) => {
        if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = i;
      });
      links.forEach((a, i) => a.classList.toggle("on", i === cur));
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  function cardGlow() {
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest && e.target.closest(".card");
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - r.left}px`);
      c.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }

  /* ───────── Diagrama: qué corre dónde ───────── */
  function diagram() {
    const box = $("#diagram");
    const svg = $("#wires");
    const NS = "http://www.w3.org/2000/svg";
    let paths = [];
    const pkts = [];
    const build = () => {
      svg.innerHTML = "";
      paths = [];
      pkts.length = 0;
      if (innerWidth <= 900) return;
      const b = box.getBoundingClientRect();
      const R = (id) => {
        const r = $(id).getBoundingClientRect();
        return { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top, cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2 };
      };
      const d = R("#nData");
      const q = R("#nQt");
      const s = ["#s1", "#s2", "#s3"].map(R);
      const tv = R("#nTv");
      const curve = (x1, y1, x2, y2) => {
        const mx = (x1 + x2) / 2;
        return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
      };
      const defs = [
        { d: curve(d.r, d.cy, q.l, q.cy), cls: "", lbl: "", pk: 3 },
        { d: curve(q.r, q.cy, s[0].l, s[0].cy), cls: "wire--dash", lbl: "código", pk: 0 },
        { d: curve(q.r, q.cy, s[1].l, s[1].cy), cls: "", lbl: "API", pk: 3 },
        { d: curve(q.r, q.cy, s[2].l, s[2].cy), cls: "wire--house", lbl: "en vivo", pk: 2, house: true },
        { d: `M${q.cx},${q.b} C${q.cx},${(q.b + tv.t) / 2} ${q.cx},${(q.b + tv.t) / 2} ${q.cx},${tv.t}`, cls: "wire--dash", lbl: "por invitación", pk: 0, vertical: true },
      ];
      defs.forEach((w, i) => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", w.d);
        p.setAttribute("class", `wire ${w.cls}`);
        svg.appendChild(p);
        const len = p.getTotalLength();
        paths.push({ p, len });
        if (w.lbl) {
          const pt = p.getPointAtLength(len * (w.vertical ? 0.5 : i === 0 ? 0.5 : 0.56));
          const t = document.createElementNS(NS, "text");
          t.setAttribute("class", "wireLbl");
          t.setAttribute("x", w.vertical ? pt.x + 12 : pt.x);
          t.setAttribute("y", w.vertical ? pt.y + 4 : pt.y - (i === 3 ? -16 : 9));
          t.setAttribute("text-anchor", w.vertical ? "start" : "middle");
          t.textContent = w.lbl;
          svg.appendChild(t);
        }
        for (let k = 0; k < w.pk; k++) {
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("r", "2.6");
          c.setAttribute("class", w.house ? "pkt pkt--house" : "pkt");
          svg.appendChild(c);
          pkts.push({ c, i, off: k / w.pk, speed: 0.22 + (i % 2) * 0.05 });
        }
      });
    };
    build();
    addEventListener("resize", () => requestAnimationFrame(build));
    document.fonts && document.fonts.ready.then(build);
    if (reduced) return;
    loop(box, (now) => {
      const t = now / 1000;
      pkts.forEach((k) => {
        const { p, len } = paths[k.i];
        const f = (t * k.speed + k.off) % 1;
        if (k.prev !== undefined && f < k.prev) document.dispatchEvent(new CustomEvent("qt:hit", { detail: k.i }));
        k.prev = f;
        const pt = p.getPointAtLength(len * f);
        k.c.setAttribute("cx", pt.x);
        k.c.setAttribute("cy", pt.y);
        k.c.setAttribute("opacity", Math.sin(f * Math.PI).toFixed(2));
      });
    });
  }

  /* ───────── Davinci MAG: una operación en el gráfico ───────── */
  function magDemo() {
    const cv = $("#magChart");
    const state = { mkt: "nq", tf: 5, model: 2 };
    const MK = {
      btc: { base: 97850, vol: 95, step: 0.5, dec: 1, open: "Apertura elegida", name: "Bitcoin" },
      nq: { base: 21640, vol: 14, step: 0.25, dec: 2, open: "09:30 Nueva York", name: "Nasdaq" },
      es: { base: 6085, vol: 3.4, step: 0.25, dec: 2, open: "09:30 Nueva York", name: "S&P 500" },
    };
    let data = null;
    let start = 0;
    let lastUser = -1e9;
    const status = $("#magStatus span");
    const statusBox = $("#magStatus");
    let lastTxt = "";
    const setStatus = (txt, on) => {
      if (txt === lastTxt) return;
      lastTxt = txt;
      status.textContent = txt;
      statusBox.classList.toggle("found", on);
    };
    const N = 44;
    const OPEN = 8;
    const fmt = (v, m) => {
      const q = Math.round(v / m.step) * m.step;
      return q.toLocaleString("en-US", { minimumFractionDigits: m.dec, maximumFractionDigits: m.dec });
    };
    const gen = () => {
      const m = MK[state.mkt];
      const seed = { btc: 11, nq: 23, es: 37 }[state.mkt] * 100 + state.tf * 10 + state.model;
      const r = rng(seed);
      const dir = r() > 0.42 ? 1 : -1;
      const sig = OPEN + 9 + state.model * 3 + Math.floor(r() * 3);
      const vol = m.vol * Math.sqrt(state.tf / 5);
      const c = [];
      let p = m.base + (r() - 0.5) * vol * 10;
      for (let i = 0; i < N; i++) {
        let drift = 0;
        if (i < OPEN) drift = (r() - 0.5) * vol * 0.3;
        else if (i < OPEN + 4) drift = dir * vol * 0.75;
        else if (i < sig) drift = -dir * vol * 0.28;
        else if (i === sig) drift = dir * vol * 0.9;
        else drift = dir * vol * 0.05;
        const o = p;
        const cl = p + drift + (r() - 0.5) * vol * (i < OPEN ? 0.8 : 1.15);
        const hi = Math.max(o, cl) + r() * vol * 0.55;
        const lo = Math.min(o, cl) - r() * vol * 0.55;
        c.push({ o, h: hi, l: lo, c: cl });
        p = cl;
      }
      const entry = c[sig].c;
      const ext = dir > 0 ? Math.min(...c.slice(sig - 3, sig + 1).map((k) => k.l)) : Math.max(...c.slice(sig - 3, sig + 1).map((k) => k.h));
      const risk = Math.abs(entry - ext) + vol * 0.25;
      const stop = entry - dir * risk;
      const tps = [1, 1.9, 3].map((k) => entry + dir * risk * k);
      const startMin = (state.mkt === "btc" ? 0 : 9 * 60 + 30) - OPEN * state.tf;
      const hhmm = (i) => {
        const mm = ((startMin + i * state.tf) % 1440 + 1440) % 1440;
        return `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
      };
      data = { c, sig, dir, entry, stop, tps, m, hhmm };
      // Ticket
      $("#tDir").textContent = dir > 0 ? "Compra" : "Venta";
      $("#tDir").classList.toggle("sell", dir < 0);
      $("#tHour").textContent = `${hhmm(sig + 1)}${state.mkt === "btc" ? "" : " NY"}`;
      $("#tSide").textContent = dir > 0 ? "Compra" : "Venta";
      $("#tModel").textContent = `Modelo ${state.model} de 3`;
      $("#tEntry").textContent = fmt(entry, m);
      $("#tStop").textContent = fmt(stop, m);
      $("#tT1").textContent = fmt(tps[0], m);
      $("#tT2").textContent = fmt(tps[1], m);
      $("#tT3").textContent = fmt(tps[2], m);
      $$("#tRows > div").forEach((d) => d.classList.remove("on"));
      start = performance.now();
    };

    const draw = (now) => {
      if (!data) return;
      const { ctx, w, h } = fit(cv);
      const { c, sig, dir, entry, stop, tps, m, hhmm } = data;
      const el = reduced ? 99 : (now - start) / 1000;
      const visCandles = Math.min(sig + 4, Math.floor(lerp(OPEN, sig + 4, ease(el / 2.4))) + (el > 0 ? 1 : 0));
      const lvl = ease((el - 2.5) / 1.1);
      const padR = w < 520 ? 70 : 86;
      const padL = 12;
      const padT = 18;
      const padB = 30;
      const cw = (w - padL - padR) / N;
      const all = c.flatMap((k) => [k.h, k.l]).concat([stop, ...tps]);
      let lo = Math.min(...all);
      let hi = Math.max(...all);
      const pad = (hi - lo) * 0.06;
      lo -= pad;
      hi += pad;
      const Y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (h - padT - padB);
      const X = (i) => padL + i * cw + cw / 2;

      ctx.clearRect(0, 0, w, h);
      // rejilla
      ctx.strokeStyle = "rgba(229, 229, 230,0.05)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const y = padT + (i / 5) * (h - padT - padB);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
      }
      ctx.font = `500 11px ${FONT}`;
      ctx.fillStyle = "rgba(229, 229, 230,0.42)";
      ctx.textAlign = "left";
      for (let i = 0; i <= 5; i++) {
        const v = hi - (i / 5) * (hi - lo);
        ctx.fillText(fmt(v, m), w - padR + 10, padT + (i / 5) * (h - padT - padB) + 4);
      }
      ctx.textAlign = "center";
      for (let i = 0; i < N; i += w < 520 ? 12 : 8) ctx.fillText(hhmm(i), X(i), h - 10);

      // apertura
      const xo = padL + OPEN * cw;
      ctx.fillStyle = "rgba(187, 28, 25,0.06)";
      ctx.fillRect(xo, padT, w - padR - xo, h - padT - padB);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(229, 83, 74,0.6)";
      ctx.beginPath();
      ctx.moveTo(xo, padT);
      ctx.lineTo(xo, h - padB);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `600 11px ${FONT}`;
      const ol = m.open;
      const tw = ctx.measureText(ol).width + 16;
      ctx.fillStyle = "rgba(187, 28, 25,0.9)";
      roundRect(ctx, xo + 6, padT + 4, tw, 20, 6);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      ctx.fillText(ol, xo + 14, padT + 18);

      // velas
      for (let i = 0; i < visCandles && i < N; i++) {
        const k = c[i];
        const up = k.c >= k.o;
        const a = i < OPEN ? 0.35 : 1;
        ctx.globalAlpha = a;
        ctx.strokeStyle = ctx.fillStyle = up ? C.buy : C.sell;
        ctx.beginPath();
        ctx.moveTo(X(i), Y(k.h));
        ctx.lineTo(X(i), Y(k.l));
        ctx.stroke();
        const bw = Math.max(2, cw * 0.62);
        const y1 = Y(Math.max(k.o, k.c));
        const y2 = Y(Math.min(k.o, k.c));
        ctx.fillRect(X(i) - bw / 2, y1, bw, Math.max(1, y2 - y1));
      }
      ctx.globalAlpha = 1;

      // señal y niveles
      if (visCandles > sig) {
        const xs = X(sig);
        const pop = ease((el - 2.3) / 0.4);
        if (pop > 0) {
          const ys = dir > 0 ? Y(c[sig].l) + 12 : Y(c[sig].h) - 12;
          ctx.save();
          ctx.translate(xs, ys);
          ctx.scale(pop, pop);
          ctx.fillStyle = dir > 0 ? C.buy : C.sell;
          ctx.beginPath();
          if (dir > 0) {
            ctx.moveTo(0, -7);
            ctx.lineTo(7, 5);
            ctx.lineTo(-7, 5);
          } else {
            ctx.moveTo(0, 7);
            ctx.lineTo(7, -5);
            ctx.lineTo(-7, -5);
          }
          ctx.fill();
          ctx.restore();
          ctx.globalAlpha = pop;
          ctx.font = `700 11.5px ${FONT}`;
          const label = `${dir > 0 ? "Compra" : "Venta"} · Modelo ${state.model}`;
          const lw = ctx.measureText(label).width + 16;
          const ly = dir > 0 ? Y(c[sig].l) + 24 : Y(c[sig].h) - 44;
          ctx.fillStyle = dir > 0 ? "rgba(34,197,94,0.16)" : "rgba(239,68,68,0.16)";
          roundRect(ctx, xs - lw / 2, ly, lw, 20, 6);
          ctx.fill();
          ctx.fillStyle = dir > 0 ? C.buy : C.sell;
          ctx.textAlign = "center";
          ctx.fillText(label, xs, ly + 14);
          ctx.globalAlpha = 1;
        }
        if (lvl > 0) {
          const xEnd = lerp(xs, w - padR, lvl);
          const levels = [
            { v: entry, col: "#F5F3FF", lbl: "Entrada", dash: [] },
            { v: stop, col: C.sell, lbl: "Stop", dash: [5, 4] },
            { v: tps[0], col: C.blue2, lbl: "Objetivo 1", dash: [2, 4] },
            { v: tps[1], col: C.blue2, lbl: "Objetivo 2", dash: [2, 4] },
            { v: tps[2], col: C.blue2, lbl: "Objetivo 3", dash: [2, 4] },
          ];
          levels.forEach((L, i) => {
            const a = ease((el - 2.5 - i * 0.18) / 0.6);
            if (a <= 0) return;
            const y = Y(L.v);
            ctx.globalAlpha = a;
            ctx.strokeStyle = L.col;
            ctx.lineWidth = L.lbl === "Entrada" ? 1.6 : 1.3;
            ctx.setLineDash(L.dash);
            ctx.beginPath();
            ctx.moveTo(xs, y);
            ctx.lineTo(xEnd, y);
            ctx.stroke();
            ctx.setLineDash([]);
            // etiqueta en el eje
            ctx.font = `700 10.5px ${FONT}`;
            const txt = fmt(L.v, m);
            ctx.fillStyle = L.col === "#F5F3FF" ? "#F5F3FF" : L.col;
            roundRect(ctx, w - padR + 4, y - 9, padR - 8, 18, 4);
            ctx.fill();
            ctx.fillStyle = L.col === C.blue2 ? "#00121f" : L.col === C.sell ? "#fff" : "#05070b";
            ctx.textAlign = "center";
            ctx.fillText(txt, w - padR / 2, y + 4);
            ctx.textAlign = "right";
            ctx.fillStyle = L.col;
            ctx.font = `600 11px ${FONT}`;
            ctx.fillText(L.lbl, xEnd - 6, y - 5);
            ctx.globalAlpha = 1;
          });
          // zonas
          ctx.globalAlpha = 0.07 * lvl;
          ctx.fillStyle = C.sell;
          ctx.fillRect(xs, Math.min(Y(entry), Y(stop)), xEnd - xs, Math.abs(Y(stop) - Y(entry)));
          ctx.fillStyle = C.blue1;
          ctx.fillRect(xs, Math.min(Y(entry), Y(tps[2])), xEnd - xs, Math.abs(Y(tps[2]) - Y(entry)));
          ctx.globalAlpha = 1;
        }
      }
      // escaneo de la apertura hasta encontrar la oportunidad
      if (el < 2.3 && visCandles > OPEN) {
        const xs2 = X(Math.min(visCandles - 1, N - 1)) + cw / 2;
        const g2 = ctx.createLinearGradient(xs2 - 70, 0, xs2, 0);
        g2.addColorStop(0, "rgba(229, 83, 74,0)");
        g2.addColorStop(1, "rgba(229, 83, 74,0.16)");
        ctx.fillStyle = g2;
        ctx.fillRect(xs2 - 70, padT, 70, h - padT - padB);
        ctx.fillStyle = "rgba(229, 83, 74,0.9)";
        ctx.fillRect(xs2, padT, 1.5, h - padT - padB);
      }
      if (el < 0.5) setStatus("Leyendo la apertura", false);
      else if (el < 2.3) setStatus("Buscando oportunidad", false);
      else if (el < 3.3) setStatus(`Oportunidad detectada · Modelo ${state.model}`, true);
      else setStatus("Entrada, stop y tres objetivos listos", true);
      // repetición automática: recorre los tres modelos mientras nadie toque los controles
      if (!reduced && el > 9 && now - lastUser > 15000) {
        const next = (state.model % 3) + 1;
        state.model = next;
        $$('[data-ctl="model"] button').forEach((x) => x.setAttribute("aria-pressed", String(Number(x.dataset.v) === next)));
        gen();
        return;
      }
      // filas del ticket al ritmo del gráfico
      const rows = $$("#tRows > div");
      const marks = [2.3, 2.35, 2.4, 2.5, 2.68, 2.86, 3.04, 3.22];
      rows.forEach((r, i) => r.classList.toggle("on", el >= marks[i]));
    };

    $$(".seg").forEach((seg) => {
      seg.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        $$("button", seg).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        const k = seg.dataset.ctl;
        lastUser = performance.now();
        state[k] = k === "mkt" ? b.dataset.v : Number(b.dataset.v);
        gen();
      });
    });
    gen();
    whenVisible(cv, () => {
      if (performance.now() - start > 6000) start = performance.now();
    });
    if (reduced) {
      draw(performance.now());
      addEventListener("resize", () => draw(performance.now()));
      return;
    }
    let first = true;
    whenVisible(cv, () => {
      if (first) {
        first = false;
        start = performance.now();
      }
    });
    loop(cv, draw);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ───────── Paridad 691 de 691 ───────── */
  function parity() {
    const num = $("#parityNum");
    const r = rng(691);
    const pts = Array.from({ length: 691 }, () => ({ x: r(), up: r() > 0.48 })).sort((a, b) => a.x - b.x);
    const paint = (p) => {
      ["#tk1", "#tk2"].forEach((id, row) => {
        const { ctx, w, h } = fit($(id));
        ctx.clearRect(0, 0, w, h);
        const n = Math.floor(pts.length * p);
        for (let i = 0; i < n; i++) {
          const k = pts[i];
          ctx.fillStyle = k.up ? (row ? "rgba(229, 83, 74,0.85)" : "rgba(229, 229, 230,0.55)") : row ? "rgba(187, 28, 25,0.85)" : "rgba(229, 229, 230,0.3)";
          ctx.fillRect(Math.floor(k.x * (w - 1)), 3, 1, h - 6);
        }
      });
      num.firstChild.nodeValue = String(Math.round(691 * p));
    };
    let done = false;
    whenVisible(num, () => {
      if (done) return;
      done = true;
      if (reduced) return paint(1);
      const t0 = performance.now();
      const step = (now) => {
        const p = ease((now - t0) / 2200);
        paint(p);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, null, "-15% 0px");
    addEventListener("resize", () => done && paint(1));
  }

  /* ───────── Contadores simples ───────── */
  function counters() {
    $$("[data-count]").forEach((el) => {
      const to = Number(el.dataset.count);
      let done = false;
      whenVisible(el, () => {
        if (done) return;
        done = true;
        const t0 = performance.now();
        const step = (now) => {
          const p = reduced ? 1 : ease((now - t0) / 1400);
          el.textContent = String(Math.round(to * p));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, null, "-10% 0px");
    });
  }

  /* ───────── JAYCE FLOW: mapa de calor del libro, velas, absorción, VWAP y delta ───────── */
  const STATES = [
    { txt: "Venta absorbida · suelo defendido", k: 5, since: "10:12", lit: [0, 1, 2, 3, 5] },
    { txt: "Compra agresiva · el precio responde", k: 4, since: "10:41", lit: [0, 1, 4, 5] },
    { txt: "Muro arriba · la subida se frena", k: 4, since: "11:06", lit: [1, 2, 3, 4] },
    { txt: "Equilibrio · el valor no se mueve", k: 3, since: "11:38", lit: [1, 4, 5] },
  ];
  function flowDemo() {
    const stage = $("#flowStage");
    const cv = $("#flowCanvas");
    const brain = $("#brainState");
    const dots = $$("#brainDots i");
    const meta = $("#brainMeta");
    const motors = $$("#motorGrid .motor");
    let si = 0;
    const setState = (i) => {
      const s = STATES[i];
      brain.innerHTML = s.txt
        .split(" ")
        .map((w, j) => `<span class="w" style="animation-delay:${j * 0.05}s">${w}</span>`)
        .join(" ");
      dots.forEach((d, j) => d.classList.toggle("on", j < s.k));
      meta.textContent = `${s.k} de 6 motores de acuerdo · desde las ${s.since}`;
      motors.forEach((m, j) => m.classList.toggle("lit", s.lit.includes(j)));
    };
    setState(0);
    if (!reduced) {
      let timer = 0;
      whenVisible(
        stage,
        () => {
          clearInterval(timer);
          timer = setInterval(() => setState((si = (si + 1) % STATES.length)), 5200);
        },
        () => clearInterval(timer),
      );
      // los motores también cambian cuando se ven ellos
      whenVisible($("#motorGrid"), () => {
        clearInterval(timer);
        timer = setInterval(() => setState((si = (si + 1) % STATES.length)), 3600);
      });
    }

    // Datos simulados: oro (GC) con muros persistentes en el libro
    const r = rng(4260);
    const ROWS = 54;
    const COLS = 70;
    const base = 4262;
    const tick = 0.6;
    const walls = [
      { row: 12, life: [0, 70], s: 1 },
      { row: 38, life: [8, 70], s: 0.9 },
      { row: 25, life: [30, 58], s: 0.75 },
      { row: 46, life: [0, 40], s: 0.7 },
    ];
    const candles = [];
    let price = 27;
    for (let i = 0; i < COLS + 40; i++) {
      const target = 27 + Math.sin(i / 11) * 11 + Math.sin(i / 4.3) * 3.5;
      const o = price;
      const c = clamp(lerp(price, target, 0.4) + (r() - 0.5) * 3.6, 6, ROWS - 6);
      const hi = Math.max(o, c) + r() * 1.6;
      const lo = Math.min(o, c) - r() * 1.6;
      const vol = 0.3 + r() * 0.7;
      const delta = (c - o) * (0.5 + r() * 0.6) + (r() - 0.5) * 0.8;
      candles.push({ o, c, h: hi, l: lo, vol, delta, abs: r() > 0.8 && Math.abs(c - o) < 1.6 });
      price = c;
    }
    const rowAmp = Array.from({ length: ROWS }, () => Math.pow(r(), 1.6));
    const rowF = Array.from({ length: ROWS }, () => 0.05 + r() * 0.18);
    const rowPh = Array.from({ length: ROWS }, () => r() * 6.28);
    const liq = [];
    for (let x = 0; x < COLS + 40; x++) {
      const col = [];
      for (let y = 0; y < ROWS; y++) {
        const wave = 0.5 + 0.5 * Math.sin(x * rowF[y] + rowPh[y]);
        col.push(Math.max(0, Math.pow(rowAmp[y], 0.8) * wave * 0.58 - 0.03));
      }
      liq.push(col);
    }
    const heatColor = (v) => {
      const stops = [
        [0, [2, 4, 9]],
        [0.25, [30, 6, 6]],
        [0.5, [116, 18, 13]],
        [0.75, [229, 83, 74]],
        [1, [251, 119, 1]],
      ];
      v = clamp(v, 0, 1);
      for (let i = 1; i < stops.length; i++) {
        if (v <= stops[i][0]) {
          const [a, ca] = stops[i - 1];
          const [b, cb] = stops[i];
          const t = (v - a) / (b - a);
          return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
        }
      }
      return "rgb(251,176,59)";
    };
    let off = 0;
    let last = 0;
    const draw = (now) => {
      const { ctx, w, h } = fit(cv);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!reduced) off += dt * 0.55;
      const narrow = w < 700;
      const brainH = narrow ? $(".brain").offsetHeight + 26 : 0;
      const padT = 14 + brainH;
      const padR = narrow ? 50 : 64;
      const deltaH = h * (narrow ? 0.13 : 0.17);
      const padB = deltaH + (narrow ? 44 : 34);
      const vis = narrow ? 30 : 46;
      const cw = (w - padR) / vis;
      const rh = (h - padT - padB) / ROWS;
      const startI = Math.floor(off) % 40;
      const frac = off % 1;
      ctx.clearRect(0, 0, w, h);
      const Y = (row) => padT + (ROWS - row) * rh;
      // calor
      for (let x = 0; x <= vis; x++) {
        const ci = startI + x;
        const px = x * cw - frac * cw;
        for (let y = 0; y < ROWS; y++) {
          let v = liq[ci % liq.length][y];
          walls.forEach((W) => {
            if (W.row === y && ci >= W.life[0] && ci <= W.life[1]) v = Math.max(v, W.s);
            else if (Math.abs(W.row - y) === 1 && ci >= W.life[0] && ci <= W.life[1]) v = Math.max(v, W.s * 0.45);
          });
          const k = candles[ci];
          if (k) v += Math.max(0, 0.34 - Math.abs(y - k.c) * 0.03) * (0.35 + liq[ci % liq.length][y] * 1.4);
          if (v < 0.05) continue;
          ctx.fillStyle = heatColor(v);
          ctx.globalAlpha = Math.min(1, 0.25 + v * 0.9);
          ctx.fillRect(px, Y(y + 1) + rh * 0.12, cw + 0.5, rh * 0.76);
        }
      }
      ctx.globalAlpha = 1;
      // velas
      let vwN = 0;
      let vwD = 0;
      const vw = [];
      for (let x = 0; x <= vis; x++) {
        const k = candles[startI + x];
        if (!k) continue;
        const px = x * cw - frac * cw + cw / 2;
        vwN += ((k.o + k.c) / 2) * k.vol;
        vwD += k.vol;
        vw.push([px, vwN / vwD]);
        const up = k.c >= k.o;
        ctx.strokeStyle = ctx.fillStyle = up ? "#4ade80" : "#f87171";
        ctx.beginPath();
        ctx.moveTo(px, Y(k.h));
        ctx.lineTo(px, Y(k.l));
        ctx.stroke();
        const bw = Math.max(3, cw * 0.56);
        ctx.fillRect(px - bw / 2, Y(Math.max(k.o, k.c)), bw, Math.max(1.5, Math.abs(Y(k.o) - Y(k.c))));
        if (k.abs) {
          const rr = 6 + k.vol * 10;
          ctx.strokeStyle = "rgba(229, 83, 74,0.95)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(px, Y(k.c), rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "rgba(229, 83, 74,0.12)";
          ctx.fill();
          ctx.lineWidth = 1;
        }
      }
      // VWAP
      ctx.strokeStyle = "rgba(245,243,255,0.85)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      vw.forEach(([x, v], i) => (i ? ctx.lineTo(x, Y(v)) : ctx.moveTo(x, Y(v))));
      ctx.stroke();
      ctx.lineWidth = 1;
      // eje de precios
      ctx.fillStyle = "rgba(2,4,8,0.9)";
      ctx.fillRect(w - padR, 0, padR, h);
      ctx.font = `500 10.5px ${FONT}`;
      ctx.fillStyle = "rgba(229, 229, 230,0.45)";
      ctx.textAlign = "left";
      for (let y = 4; y < ROWS; y += 8) ctx.fillText((base + (y - 27) * tick).toFixed(1), w - padR + 8, Y(y) + 4);
      // delta acumulado
      const dTop = h - padB + (narrow ? 10 : 12);
      ctx.fillStyle = "rgba(229, 229, 230,0.06)";
      ctx.fillRect(0, dTop - 6, w - padR, 1);
      let cum = 0;
      const cums = [];
      for (let x = 0; x <= vis; x++) {
        const k = candles[startI + x];
        if (!k) continue;
        cum += k.delta;
        cums.push(cum);
      }
      const mx = Math.max(1, ...cums.map(Math.abs));
      const mid = dTop + 12 + deltaH / 2;
      cums.forEach((v, x) => {
        const px = x * cw - frac * cw + cw / 2;
        const bh = (v / mx) * (deltaH / 2 - 2);
        ctx.fillStyle = v >= 0 ? "rgba(34,197,94,0.8)" : "rgba(239,68,68,0.8)";
        ctx.fillRect(px - cw * 0.3, Math.min(mid, mid - bh), cw * 0.6, Math.abs(bh) || 1);
      });
      // borde suave a la izquierda
      const g = ctx.createLinearGradient(0, 0, 60, 0);
      g.addColorStop(0, "rgba(2,4,8,1)");
      g.addColorStop(1, "rgba(2,4,8,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 60, h);
      ctx.fillStyle = "rgba(229, 229, 230,0.5)";
      ctx.font = `600 10.5px ${FONT}`;
      ctx.textAlign = "left";
      ctx.fillText("Delta acumulado", 10, dTop + 6);
    };
    if (reduced) {
      draw(performance.now());
      addEventListener("resize", () => draw(performance.now()));
      return;
    }
    loop(cv, draw);
  }

  /* ───────── Marcador de la subasta ───────── */
  function scoreboard() {
    const box = $("#rounds");
    const r = rng(930);
    const hours = ["09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00"];
    let b = 0;
    let s = 0;
    box.innerHTML = hours
      .map((hh) => {
        const buy = 0.3 + r() * 0.45;
        const sell = 0.3 + r() * 0.45;
        let share = buy / (buy + sell);
        share = share < 0.5 ? Math.min(share, 0.45) : Math.max(share, 0.55);
        const win = buy >= sell;
        win ? b++ : s++;
        return `<div class="round"><div class="rb"><i class="b" data-h="${(share * 100).toFixed(1)}" style="height:0"></i><i class="s" data-h="${((1 - share) * 100).toFixed(1)}" style="height:0"></i><span class="pct">${Math.round(share * 100)}%</span></div><span class="win" style="color:${win ? C.buy : C.sell}">${win ? "Compra" : "Venta"}</span><small>${hh}</small></div>`;
      })
      .join("");
    $("#sbTotal").innerHTML = `<span>Desde la apertura</span><b style="color:${C.buy}">Compradores · ${b} rondas</b><b style="color:${C.sell}">Vendedores · ${s} rondas</b>`;
    let done = false;
    whenVisible(box, () => {
      if (done) return;
      done = true;
      $$("i", box).forEach((el, i) => setTimeout(() => (el.style.height = `${el.dataset.h}%`), i * 40));
    }, null, "-10% 0px");
  }

  /* ───────── Oro: tres visuales de cómo se prueba ───────── */
  function goldViz() {
    const spread = () => {
      const { ctx, w, h } = fit($("#gSpread"));
      ctx.clearRect(0, 0, w, h);
      const vals = [1.6, 1.5, 1.4, 1.3, 1.0, 0.8, 0.7, 0.7, 1.9, 0.75, 0.6, 0.6, 0.6, 0.65, 0.7, 0.8, 1.0, 2.6, 2.2, 1.8, 1.7, 1.7, 1.6, 1.6];
      const bw = (w - 24) / 24;
      vals.forEach((v, i) => {
        const bh = (v / 2.8) * (h - 34);
        const x = 12 + i * bw;
        const hot = v > 1.75;
        ctx.fillStyle = hot ? C.amber : v > 1.2 ? "rgba(251,176,59,0.45)" : "rgba(229, 83, 74,0.35)";
        roundRect(ctx, x + 1.5, h - 20 - bh, bw - 3, bh, 2);
        ctx.fill();
      });
      ctx.font = `600 10px ${FONT}`;
      ctx.fillStyle = "rgba(229, 229, 230,0.45)";
      ctx.textAlign = "center";
      [
        [3, "Asia"],
        [8, "Noticias"],
        [17, "Cambio de día"],
      ].forEach(([i, t]) => ctx.fillText(t, 12 + i * bw + bw / 2, 13));
      ctx.textAlign = "left";
      ctx.fillText("00", 12, h - 6);
      ctx.textAlign = "right";
      ctx.fillText("23 h", w - 12, h - 6);
    };
    const random = () => {
      const { ctx, w, h } = fit($("#gRandom"));
      ctx.clearRect(0, 0, w, h);
      const r = rng(1060);
      const pts = [];
      let v = 0;
      for (let i = 0; i <= 80; i++) {
        const tr = Math.pow(i / 80, 2.1);
        v = lerp(v, tr, 0.5) + (r() - 0.5) * 0.04;
        pts.push([12 + (i / 80) * (w - 24), h - 18 - clamp(v, 0, 1) * (h - 40)]);
      }
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      for (let i = 0; i < 18; i++) {
        const p = pts[Math.floor(r() * 78) + 1];
        ctx.fillStyle = "rgba(229, 83, 74,0.9)";
        ctx.beginPath();
        ctx.arc(p[0], p[1], 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillStyle = "rgba(229, 229, 230,0.6)";
      ctx.textAlign = "left";
      ctx.fillText("US$1.060", 12, h - 24);
      ctx.textAlign = "right";
      ctx.fillStyle = C.amber;
      ctx.fillText("US$4.260", w - 12, 16);
    };
    const periods = () => {
      const { ctx, w, h } = fit($("#gPeriods"));
      ctx.clearRect(0, 0, w, h);
      const r = rng(2016);
      const mid = w * 0.55;
      ctx.fillStyle = "rgba(229, 83, 74,0.06)";
      ctx.fillRect(12, 22, mid - 18, h - 44);
      ctx.fillStyle = "rgba(251,176,59,0.07)";
      ctx.fillRect(mid + 6, 22, w - mid - 18, h - 44);
      ctx.strokeStyle = "rgba(229, 229, 230,0.35)";
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(mid, 16);
      ctx.lineTo(mid, h - 16);
      ctx.stroke();
      ctx.setLineDash([]);
      let v = 0.55;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const x = 12 + (i / 90) * (w - 24);
        v += (r() - 0.5) * (x > mid ? 0.09 : 0.045);
        v = clamp(v, 0.15, 0.9);
        const y = 22 + (1 - v) * (h - 44);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = C.blue2;
      ctx.stroke();
      ctx.font = `700 10.5px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(229, 83, 74,0.85)";
      ctx.fillText("El mercado de antes", (12 + mid) / 2, 14);
      ctx.fillStyle = C.amber;
      ctx.fillText("El de ahora", (mid + w - 12) / 2, 14);
    };
    const all = () => {
      spread();
      random();
      periods();
    };
    all();
    document.fonts && document.fonts.ready.then(all);
    addEventListener("resize", all);
  }

  /* ───────── El canal en vivo, con la piel de 1house ───────── */
  function liveDemo() {
    const cv = $("#liveCanvas");
    const r = rng(1015);
    const bars = [];
    let p = 50;
    for (let i = 0; i < 200; i++) {
      const o = p;
      const c = clamp(p + (r() - 0.48) * 5, 12, 88);
      bars.push({ o, c, h: Math.max(o, c) + r() * 2.5, l: Math.min(o, c) - r() * 2.5 });
      p = c;
    }
    let off = 0;
    let last = 0;
    const draw = (now) => {
      const { ctx, w, h } = fit(cv);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      off += dt * 0.9;
      ctx.fillStyle = "#030507";
      ctx.fillRect(0, 0, w, h);
      const vis = w < 500 ? 34 : 52;
      const cw = w / vis;
      const s = Math.floor(off) % 140;
      const fr = off % 1;
      const slice = bars.slice(s, s + vis + 1);
      const lo = Math.min(...slice.map((b) => b.l)) - 6;
      const hi = Math.max(...slice.map((b) => b.h)) + 6;
      const Y = (v) => 10 + (1 - (v - lo) / (hi - lo)) * (h - 20);
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (h / 6) * i);
        ctx.lineTo(w, (h / 6) * i);
        ctx.stroke();
      }
      slice.forEach((b, i) => {
        const x = i * cw - fr * cw + cw / 2;
        const up = b.c >= b.o;
        ctx.strokeStyle = ctx.fillStyle = up ? "#22c55e" : "#ef4444";
        ctx.beginPath();
        ctx.moveTo(x, Y(b.h));
        ctx.lineTo(x, Y(b.l));
        ctx.stroke();
        ctx.fillRect(x - cw * 0.3, Y(Math.max(b.o, b.c)), cw * 0.6, Math.max(1.5, Math.abs(Y(b.o) - Y(b.c))));
      });
      const lastB = slice[slice.length - 6] || slice[0];
      const e = lastB.c;
      [
        [e, "rgba(245,243,255,0.9)", "Entrada"],
        [e - 7, "rgba(239,68,68,0.9)", "Stop"],
        [e + 7, "rgba(229, 83, 74,0.9)", "Objetivo 1"],
        [e + 13, "rgba(229, 83, 74,0.9)", "Objetivo 2"],
      ].forEach(([v, col, t]) => {
        const y = Y(v);
        if (y < 6 || y > h - 6) return;
        ctx.strokeStyle = col;
        ctx.setLineDash(t === "Entrada" ? [] : [3, 4]);
        ctx.beginPath();
        ctx.moveTo(w * 0.55, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = col;
        ctx.font = `600 10px Poppins, ${FONT}`;
        ctx.textAlign = "right";
        ctx.fillText(t, w - 8, y - 4);
      });

    };
    if (reduced) {
      draw(performance.now());
      return;
    }
    loop(cv, draw);
  }

  window.QT = { rng, fit, loop, whenVisible, roundRect, lerp, clamp, ease, reduced, C, FONT, STATES, $, $$ };

  /* ───────── Arranque ───────── */
  runLoader();
  shader($("#heroShader"), 0);
  shader($("#endShader"), 1);
  reveals();
  nav();
  cardGlow();
  diagram();
  magDemo();
  parity();
  counters();
  flowDemo();
  scoreboard();
  goldViz();
  liveDemo();
})();
