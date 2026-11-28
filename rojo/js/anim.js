/* QuanTrade × 1HOUSE.TV — mini-demos animadas de cada bloque (datos simulados).
   Mismo lenguaje que la landing de QuanTrade: cada pieza cuenta su historia en bucle
   y solo se mueve mientras está a la vista. */
(() => {
  "use strict";
  const Q = window.QT;
  if (!Q) return;
  const { rng, fit, loop, whenVisible, roundRect, lerp, clamp, ease, reduced, C, FONT, STATES, $, $$ } = Q;

  /* Corre fn cada ms mientras el elemento se ve */
  function every(el, ms, fn) {
    if (!el) return;
    let t = 0;
    whenVisible(
      el,
      () => {
        clearInterval(t);
        fn();
        if (!reduced) t = setInterval(fn, ms);
      },
      () => clearInterval(t),
      "0px",
    );
  }
  function once(el, fn, margin = "-12% 0px") {
    if (!el) return;
    let done = false;
    whenVisible(el, () => {
      if (done) return;
      done = true;
      fn();
    }, null, margin);
  }
  const fmtEs = (n) => Math.abs(n).toLocaleString("es-CO");

  /* ───────── Titulares que entran palabra por palabra ───────── */
  function splitHeads() {
    $$(".secHead h2, .planHead h3, .delta h3, .endIn h2").forEach((h) => {
      let i = 0;
      const out = [];
      h.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) out.push(document.createTextNode(w));
            else {
              const sp = document.createElement("span");
              sp.className = "wd";
              sp.style.setProperty("--i", i++);
              sp.textContent = w;
              out.push(sp);
            }
          });
        } else {
          n.classList.add("wd");
          n.style.setProperty("--i", i++);
          out.push(n);
        }
      });
      h.replaceChildren(...out);
      h.classList.add("split");
    });
    // los que no viven dentro de un .reveal se revelan solos
    $$("h2.split, h3.split").forEach((h) => {
      if (!h.closest(".reveal")) once(h, () => h.classList.add("in"), "0px 0px -10% 0px");
    });
  }

  /* ───────── Las cuatro piezas ───────── */
  function minis() {
    // Indicadores: lee la apertura, detecta y dibuja niveles
    const ind = $('canvas[data-mini="ind"]');
    const tag = $("[data-mini-tag]");
    if (ind) {
      const r = rng(77);
      const bars = [];
      let p = 50;
      for (let i = 0; i < 28; i++) {
        const drift = i < 8 ? 0 : i < 13 ? 2.2 : i < 19 ? -1.3 : 1.8;
        const o = p;
        const c = p + drift + (r() - 0.5) * 3;
        bars.push({ o, c, h: Math.max(o, c) + r() * 1.6, l: Math.min(o, c) - r() * 1.6 });
        p = c;
      }
      const SIG = 19;
      let lastTag = "";
      loop(ind, (now) => {
        const { ctx, w, h } = fit(ind);
        const t = reduced ? 4 : (now / 1000) % 5;
        ctx.clearRect(0, 0, w, h);
        const n = Math.min(bars.length, Math.floor(lerp(9, bars.length, clamp(t / 2.4, 0, 1))));
        const lo = Math.min(...bars.map((b) => b.l)) - 4;
        const hi = Math.max(...bars.map((b) => b.h)) + 10;
        const Y = (v) => 30 + (1 - (v - lo) / (hi - lo)) * (h - 38);
        const cw = w / bars.length;
        for (let i = 0; i < n; i++) {
          const b = bars[i];
          const x = i * cw + cw / 2;
          ctx.globalAlpha = i < 8 ? 0.35 : 1;
          ctx.strokeStyle = ctx.fillStyle = b.c >= b.o ? C.buy : C.sell;
          ctx.beginPath();
          ctx.moveTo(x, Y(b.h));
          ctx.lineTo(x, Y(b.l));
          ctx.stroke();
          ctx.fillRect(x - cw * 0.3, Y(Math.max(b.o, b.c)), cw * 0.6, Math.max(1, Math.abs(Y(b.o) - Y(b.c))));
        }
        ctx.globalAlpha = 1;
        if (t < 2.4) {
          const x = n * cw;
          ctx.fillStyle = "rgba(229, 83, 74,0.85)";
          ctx.fillRect(x, 4, 1.5, h - 8);
        }
        let txt = t < 2.4 ? "Leyendo la apertura" : "Entrada, stop y objetivos";
        if (t >= 2.4) {
          const e = bars[SIG].c;
          const xs = SIG * cw + cw / 2;
          const a = ease((t - 2.4) / 0.6);
          const xe = lerp(xs, w - 4, a);
          [
            [e, "#F5F3FF", []],
            [e - 6, C.sell, [3, 3]],
            [e + 5, "#FB7701", [2, 3]],
            [e + 9, "#FB7701", [2, 3]],
            [e + 13, "#FB7701", [2, 3]],
          ].forEach(([v, col, d]) => {
            ctx.strokeStyle = col;
            ctx.setLineDash(d);
            ctx.beginPath();
            ctx.moveTo(xs, Y(v));
            ctx.lineTo(xe, Y(v));
            ctx.stroke();
          });
          ctx.setLineDash([]);
          ctx.fillStyle = C.buy;
          ctx.beginPath();
          ctx.moveTo(xs, Y(bars[SIG].l) + 3);
          ctx.lineTo(xs + 5, Y(bars[SIG].l) + 11);
          ctx.lineTo(xs - 5, Y(bars[SIG].l) + 11);
          ctx.fill();
        }
        if (tag && txt !== lastTag) {
          lastTag = txt;
          tag.textContent = txt;
          tag.classList.toggle("ok", t >= 2.4);
        }
      });
    }
    // API: el estado del cerebro llega a 1house
    const msg = $("#miniApiMsg");
    let k = 0;
    every(msg, 2600, () => {
      k = (k + 1) % STATES.length;
      msg.classList.remove("in");
      void msg.offsetWidth;
      msg.textContent = STATES[k].txt;
      msg.classList.add("in");
    });
    // Canal: velas en vivo con el motor de mercado
    const live = $('canvas[data-mini="live"]');
    if (live) runTerminal(live, market({ seed: 5, price: 21640, vol: 0.0008, tick: 0.25, n: 40 }), { accent: C.blue2, fmt: fmtP(2), axis: false }, 160);
    // Seguridad: revisa punto por punto
    const sec = $(".mini--sec");
    if (sec) {
      const lis = $$("li", sec);
      let i = 0;
      every(sec, 700, () => {
        if (i === 0) lis.forEach((l) => l.classList.remove("on"));
        if (i < lis.length) lis[i].classList.add("on");
        i = (i + 1) % (lis.length + 3);
      });
    }
  }

  /* ───────── Conexión: cinta de operaciones, QuanTrade trabajando, salidas que reciben ───────── */
  function connection() {
    const tape = $("#tape");
    if (tape) {
      const r = rng(4262);
      let px = 4262.4;
      const mk = () => {
        const buy = r() > 0.48;
        px = Math.round((px + (r() - 0.5) * 0.6) * 10) / 10;
        const qty = 1 + Math.floor(Math.pow(r(), 3) * 40);
        const row = document.createElement("div");
        row.className = `tr ${buy ? "b" : "s"}${qty > 20 ? " big" : ""}`;
        row.innerHTML = `<span>${r() > 0.5 ? "GC" : "NQ"}</span><span class="num">${px.toFixed(1)}</span><span class="num">${qty}</span><b>${buy ? "compra" : "venta"}</b>`;
        tape.prepend(row);
        while (tape.children.length > 4) tape.lastChild.remove();
      };
      for (let i = 0; i < 4; i++) mk();
      every(tape, 420, mk);
    }
    const lis = $$("#nQt li");
    let w = 0;
    every($("#nQt"), 1300, () => {
      lis.forEach((l, i) => l.classList.toggle("on", i === w));
      w = (w + 1) % lis.length;
    });
    const flash = (el) => {
      if (!el) return;
      el.classList.remove("hit");
      void el.offsetWidth;
      el.classList.add("hit");
    };
    let st = 0;
    const s1t = $("#s1t");
    const s3t = $("#s3t");
    document.addEventListener("qt:hit", (e) => {
      const i = e.detail;
      if (i === 0) flash($("#nQt"));
      if (i === 1) {
        flash($("#s1"));
        st = (st + 1) % STATES.length;
        s1t.innerHTML = `<i class="dotL"></i>${STATES[st].txt}`;
      }
      if (i === 3) {
        flash($("#s3"));
        s3t.innerHTML = `<i class="dotR"></i>En vivo ahora · Nasdaq`;
      }
    });
    // Los scripts se entregan una sola vez: un pulso por la línea punteada y quedan entregados
    const diag = $("#diagram");
    const deliver = () => {
      if (!diag.classList.contains("online")) {
        setTimeout(deliver, 1500);
        return;
      }
      const path = $$("#wires path.wire")[2];
      const shot = (pth, cb) => {
        if (!pth) return cb && cb();
        const NS = "http://www.w3.org/2000/svg";
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", "4");
        c.setAttribute("class", "pkt pkt--code");
        const am = document.createElementNS(NS, "animateMotion");
        am.setAttribute("dur", "1.4s");
        am.setAttribute("fill", "freeze");
        am.setAttribute("path", pth.getAttribute("d"));
        c.appendChild(am);
        $("#wires").appendChild(c);
        am.beginElement();
        setTimeout(() => {
          c.remove();
          cb && cb();
        }, 1450);
      };
      shot(path, () => {
        flash($("#s2"));
        $("#s2").classList.add("done");
        $("#s2t").innerHTML = `<i class="ckI">✓</i>Seis scripts entregados`;
      });
    };
    if (diag && !reduced) every(diag, 9000, deliver);
  }

  /* ───────── Davinci MAG: lo que se ajusta ───────── */
  function adjust() {
    const mkt = $(".adv--mkt");
    if (mkt) {
      const sp = $$("span", mkt);
      const clock = $(".clock", mkt);
      const clocks = ["24/7", "09:30 NY", "09:30 NY"];
      let i = 0;
      every(mkt, 1800, () => {
        sp.forEach((s, j) => s.classList.toggle("on", j === i));
        clock.textContent = clocks[i];
        clock.classList.remove("in");
        void clock.offsetWidth;
        clock.classList.add("in");
        i = (i + 1) % sp.length;
      });
    }
    const tf = $(".adv--tf");
    if (tf) {
      const box = $(".tfBars", tf);
      const lbl = $(".tfLbl", tf);
      const r = rng(15);
      const seq = [
        ["3 min", 15],
        ["5 min", 9],
        ["15 min", 3],
      ];
      let i = 0;
      every(tf, 1800, () => {
        const [t, n] = seq[i];
        lbl.textContent = t;
        box.innerHTML = Array.from({ length: n }, () => {
          const up = r() > 0.45;
          return `<i class="${up ? "u" : "d"}" style="height:${30 + r() * 60}%"></i>`;
        }).join("");
        i = (i + 1) % 3;
      });
    }
    const md = $(".adv--md");
    if (md) {
      const sp = $$("span", md);
      let i = 0;
      every(md, 1500, () => {
        sp.forEach((s, j) => s.classList.toggle("on", j === i));
        i = (i + 1) % 3;
      });
    }
    // Paridad: barrido que compara y confirma
    const scan = $("#matchScan");
    once(scan, () => {
      setTimeout(() => scan.classList.add("go"), reduced ? 0 : 1600);
      setTimeout(() => $("#matchOk").classList.add("on"), reduced ? 0 : 3300);
    });
  }

  /* ───────── Quant Flow ───────── */
  function flow() {
    // el delta cuenta
    $$("[data-delta]").forEach((el) => {
      const to = Number(el.dataset.delta);
      once(el, () => {
        const t0 = performance.now();
        const step = (now) => {
          const p = reduced ? 1 : ease((now - t0 - 300) / 1300);
          const v = Math.round(to * Math.max(0, p));
          el.textContent = `${to > 0 ? "+" : "−"}${fmtEs(v)}`;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    });
    // confirmación en dos velas
    const cf = $("#confirm");
    if (cf) {
      const bars = $$("i", cf);
      const lbl = $(".cfLbl", cf);
      let st = 0;
      every(cf, 900, () => {
        bars.forEach((b, i) => b.classList.toggle("show", i < 3 + Math.min(st, 2)));
        lbl.textContent = st === 0 ? "Leyendo" : st === 1 ? "1 de 2 velas" : "Confirmado";
        lbl.classList.toggle("ok", st >= 2);
        cf.classList.toggle("ok", st >= 2);
        st = (st + 1) % 5;
      });
    }
    // marcador de la subasta, ronda por ronda
    const rounds = $$("#rounds .round");
    const total = $("#sbTotal");
    if (rounds.length) {
      let i = 0;
      const tally = () => {
        let b = 0;
        let s = 0;
        rounds.slice(0, i).forEach((r) => (r.querySelector(".win").textContent === "Compra" ? b++ : s++));
        total.innerHTML = `<span>Desde la apertura</span><b style="color:${C.buy}">Compradores · ${b} ${b === 1 ? "ronda" : "rondas"}</b><b style="color:${C.sell}">Vendedores · ${s} ${s === 1 ? "ronda" : "rondas"}</b>`;
      };
      every($("#rounds"), 650, () => {
        if (i === 0)
          rounds.forEach((r) => {
            r.classList.remove("on");
            $$(".rb i", r).forEach((x) => (x.style.height = "0"));
          });
        if (i < rounds.length) {
          const r = rounds[i];
          r.classList.add("on");
          $$(".rb i", r).forEach((x) => (x.style.height = `${x.dataset.h}%`));
          i++;
          tally();
        } else if (i < rounds.length + 5) i++;
        else i = 0;
      });
    }
  }

  /* ───────── Oro: las tres pruebas, animadas ───────── */
  function gold() {
    const sp = $("#gSpread");
    const vals = [1.6, 1.5, 1.4, 1.3, 1.0, 0.8, 0.7, 0.7, 1.9, 0.75, 0.6, 0.6, 0.6, 0.65, 0.7, 0.8, 1.0, 2.6, 2.2, 1.8, 1.7, 1.7, 1.6, 1.6];
    if (sp)
      loop(sp, (now) => {
        const { ctx, w, h } = fit(sp);
        const t = reduced ? 5 : (now / 1000) % 6;
        const hour = Math.min(24, t * 6);
        ctx.clearRect(0, 0, w, h);
        const bw = (w - 24) / 24;
        vals.forEach((v, i) => {
          const g = ease(hour - i);
          if (g <= 0) return;
          const bh = (v / 2.8) * (h - 34) * g;
          const x = 12 + i * bw;
          ctx.fillStyle = v > 1.75 ? C.amber : v > 1.2 ? "rgba(251,176,59,0.45)" : "rgba(229, 83, 74,0.35)";
          roundRect(ctx, x + 1.5, h - 20 - bh, bw - 3, bh, 2);
          ctx.fill();
        });
        if (hour < 24) {
          const x = 12 + hour * bw;
          ctx.fillStyle = "rgba(245,243,255,0.8)";
          ctx.fillRect(x, 18, 1.2, h - 38);
          ctx.font = `700 10px ${FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(`${String(Math.floor(hour)).padStart(2, "0")}:00`, clamp(x, 22, w - 22), h - 6);
        }
        ctx.font = `600 10px ${FONT}`;
        ctx.fillStyle = "rgba(229, 229, 230,0.45)";
        ctx.textAlign = "center";
        [
          [3, "Asia"],
          [8, "Noticias"],
          [17, "Cambio de día"],
        ].forEach(([i, txt]) => hour > i && ctx.fillText(txt, 12 + i * bw + bw / 2, 13));
      });
    const rd = $("#gRandom");
    if (rd) {
      const r = rng(1060);
      const pts = [];
      let v = 0;
      for (let i = 0; i <= 80; i++) {
        v = lerp(v, Math.pow(i / 80, 2.1), 0.5) + (r() - 0.5) * 0.04;
        pts.push([i / 80, clamp(v, 0, 1)]);
      }
      const dots = Array.from({ length: 18 }, () => Math.floor(r() * 78) + 1).sort((a, b) => a - b);
      loop(rd, (now) => {
        const { ctx, w, h } = fit(rd);
        const t = reduced ? 5 : (now / 1000) % 6;
        const p = clamp(t / 3.5, 0, 1);
        ctx.clearRect(0, 0, w, h);
        const P = ([x, y]) => [12 + x * (w - 24), h - 18 - y * (h - 40)];
        const n = Math.floor(p * 80);
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 2;
        ctx.beginPath();
        pts.slice(0, n + 1).forEach((q, i) => {
          const [x, y] = P(q);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.stroke();
        ctx.lineWidth = 1;
        dots.forEach((d) => {
          if (d > n) return;
          const [x, y] = P(pts[d]);
          ctx.fillStyle = "rgba(229, 83, 74,0.95)";
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillStyle = "rgba(229, 229, 230,0.6)";
        ctx.textAlign = "left";
        ctx.fillText("US$1.060", 12, h - 24);
        if (p >= 1) {
          ctx.textAlign = "right";
          ctx.fillStyle = C.amber;
          ctx.fillText("US$4.260", w - 12, 16);
          ctx.fillStyle = "rgba(229, 83, 74,0.9)";
          ctx.textAlign = "left";
          ctx.fillText("● entradas al azar", 12, 16);
        }
      });
    }
    const pe = $("#gPeriods");
    if (pe) {
      const r = rng(2016);
      const ys = [];
      let v = 0.55;
      for (let i = 0; i <= 90; i++) {
        v = clamp(v + (r() - 0.5) * (i > 50 ? 0.09 : 0.045), 0.15, 0.9);
        ys.push(v);
      }
      loop(pe, (now) => {
        const { ctx, w, h } = fit(pe);
        const t = reduced ? 5 : (now / 1000) % 6;
        const p = clamp(t / 3, 0, 1);
        const sep = ease((t - 3) / 0.6);
        ctx.clearRect(0, 0, w, h);
        const mid = w * 0.55;
        if (sep > 0) {
          ctx.globalAlpha = sep;
          ctx.fillStyle = "rgba(229, 83, 74,0.07)";
          ctx.fillRect(12, 22, mid - 18, h - 44);
          ctx.fillStyle = "rgba(251,176,59,0.08)";
          ctx.fillRect(mid + 6, 22, w - mid - 18, h - 44);
          ctx.strokeStyle = "rgba(229, 229, 230,0.4)";
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(mid, 16);
          ctx.lineTo(mid, h - 16);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = `700 10.5px ${FONT}`;
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(229, 83, 74,0.9)";
          ctx.fillText("El mercado de antes", (12 + mid) / 2, 14);
          ctx.fillStyle = C.amber;
          ctx.fillText("El de ahora", (mid + w - 12) / 2, 14);
          ctx.globalAlpha = 1;
        }
        const n = Math.floor(p * 90);
        ctx.strokeStyle = C.blue2;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const x = 12 + (i / 90) * (w - 24);
          const y = 22 + (1 - ys[i]) * (h - 44);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
      });
    }
  }

  /* ───────── Estándar: se verifica punto por punto ───────── */
  function standard() {
    const items = $$(".stdItem");
    if (!items.length) return;
    let i = 0;
    every($(".stdGrid"), 800, () => {
      if (i === 0) items.forEach((x) => x.classList.remove("on", "now"));
      items.forEach((x) => x.classList.remove("now"));
      if (i < items.length) items[i].classList.add("on", "now");
      i = (i + 1) % (items.length + 4);
    });
    const ok = $$(".okList > div");
    once($("#secu"), () => ok.forEach((d, j) => setTimeout(() => d.classList.add("on"), reduced ? 0 : 500 + j * 450)));
  }

  /* ───────── Motor de mercado realista (datos simulados) ─────────
     Caminata aleatoria tick a tick con volatilidad que se agrupa y tendencias que cambian de régimen:
     las velas salen de los ticks, así que las mechas y los cuerpos son de verdad. */
  function market({ seed, price, vol, tick, bias = 0, n = 56, ticksPerBar = 12 }) {
    const r = rng(seed);
    const normal = () => {
      let u = 0;
      while (!u) u = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
    };
    let sigma = vol;
    let drift = 0;
    let id = 0;
    const round = (v) => Math.round(v / tick) * tick;
    const stepPrice = (p) => {
      if (r() < 0.04) drift = (normal() * 0.35 + bias) * vol;
      sigma = clamp(0.97 * sigma + 0.03 * vol * (0.5 + Math.abs(normal()) * 1.2), vol * 0.45, vol * 2.6);
      return round(p * (1 + drift * 0.18 + sigma * 0.32 * normal()));
    };
    const newBar = (o) => ({ id: id++, o, h: o, l: o, c: o, v: 0, t: 0 });
    const tickBar = (b) => {
      b.c = stepPrice(b.c);
      b.h = Math.max(b.h, b.c);
      b.l = Math.min(b.l, b.c);
      b.v += 0.4 + Math.abs(normal()) * (1 + sigma / vol);
      b.t++;
    };
    const bars = [];
    let b = newBar(round(price));
    for (let i = 0; i < n; i++) {
      for (let t = 0; t < ticksPerBar; t++) tickBar(b);
      bars.push(b);
      b = newBar(b.c);
    }
    bars[bars.length - 1].t = Math.floor(ticksPerBar / 2);
    return {
      bars,
      tick() {
        const last = bars[bars.length - 1];
        if (last.t >= ticksPerBar) {
          bars.push(newBar(last.c));
          bars.shift();
        }
        tickBar(bars[bars.length - 1]);
      },
      shock(size) {
        const b = bars[bars.length - 1];
        b.c = round(b.c * (1 + size));
        b.h = Math.max(b.h, b.c);
        b.l = Math.min(b.l, b.c);
        b.v += 8;
        sigma = Math.min(sigma * 1.8, vol * 2.6);
        drift = size > 0 ? vol * 0.5 : -vol * 0.5;
      },
    };
  }

  function ema(values, period) {
    const k = 2 / (period + 1);
    const out = [];
    values.forEach((v, i) => out.push(i ? v * k + out[i - 1] * (1 - k) : v));
    return out;
  }

  /* Dibuja un gráfico de terminal: rejilla, volumen, velas (o área), EMA, eje y etiqueta del último precio.
     Devuelve la geometría para que cada escena dibuje encima lo suyo. */
  function terminal(ctx, w, h, m, o) {
    const { bars } = m;
    const axisW = o.axis === false ? 0 : w < 340 ? 46 : 54;
    const volH = h * 0.15;
    const top = o.padTop || 8;
    const bottom = h - volH - 6;
    const cw = (w - axisW) / bars.length;
    let lo = Infinity;
    let hi = -Infinity;
    bars.forEach((b) => {
      lo = Math.min(lo, b.l);
      hi = Math.max(hi, b.h);
    });
    (o.extra ? o.extra() : []).forEach((v) => {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    });
    const pad = (hi - lo) * 0.08 || 1;
    o.range = o.range || { lo: lo - pad, hi: hi + pad };
    o.range.lo = lerp(o.range.lo, lo - pad, 0.12);
    o.range.hi = lerp(o.range.hi, hi + pad, 0.12);
    const L = o.range.lo;
    const H = o.range.hi;
    const Y = (v) => top + (1 - (v - L) / (H - L)) * (bottom - top);
    const X = (i) => i * cw + cw / 2;
    if (!o.noClear) ctx.clearRect(0, 0, w, h);
    // rejilla y eje
    ctx.strokeStyle = "rgba(229, 229, 230,0.05)";
    ctx.lineWidth = 1;
    ctx.font = `500 9.5px ${FONT}`;
    ctx.textAlign = "left";
    for (let g = 0; g <= 3; g++) {
      const y = top + (g / 3) * (bottom - top);
      ctx.beginPath();
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(w - axisW, Math.round(y) + 0.5);
      ctx.stroke();
      if (axisW) {
        ctx.fillStyle = "rgba(229, 229, 230,0.38)";
        ctx.fillText(o.fmt(H - (g / 3) * (H - L)), w - axisW + 6, y + 3);
      }
    }
    if (o.under) o.under({ X, Y, cw, axisW, top, bottom, w, h });
    // volumen
    const vmax = Math.max(...bars.map((b) => b.v)) || 1;
    bars.forEach((b, i) => {
      const vh = (b.v / vmax) * volH;
      ctx.globalAlpha = o.dim ? o.dim(b, i) : 1;
      ctx.fillStyle = b.c >= b.o ? "rgba(34,197,94,0.28)" : "rgba(239,68,68,0.28)";
      ctx.fillRect(X(i) - cw * 0.32, h - vh, cw * 0.64, vh);
    });
    ctx.globalAlpha = 1;
    const closes = bars.map((b) => b.c);
    if (o.style === "area") {
      const g = ctx.createLinearGradient(0, top, 0, bottom);
      g.addColorStop(0, o.areaTop || "rgba(251,176,59,0.35)");
      g.addColorStop(1, "rgba(251,176,59,0)");
      ctx.beginPath();
      closes.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.lineTo(X(closes.length - 1), bottom);
      ctx.lineTo(X(0), bottom);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      closes.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.strokeStyle = o.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineWidth = 1;
    } else {
      bars.forEach((b, i) => {
        const up = b.c >= b.o;
        ctx.globalAlpha = o.dim ? o.dim(b, i) : 1;
        ctx.strokeStyle = ctx.fillStyle = up ? C.buy : C.sell;
        const x = Math.round(X(i)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, Y(b.h));
        ctx.lineTo(x, Y(b.l));
        ctx.stroke();
        const bw = Math.max(1.5, cw * 0.66);
        const y1 = Y(Math.max(b.o, b.c));
        ctx.fillRect(x - bw / 2, y1, bw, Math.max(1, Y(Math.min(b.o, b.c)) - y1));
      });
      ctx.globalAlpha = 1;
    }
    const fast = ema(closes, 9);
    const slow = ema(closes, 21);
    if (o.ema !== false) {
      ctx.strokeStyle = o.accent;
      ctx.globalAlpha = o.style === "area" ? 0.5 : 1;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      fast.forEach((v, i) => (i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))));
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.globalAlpha = 1;
    }
    const sigs = [];
    for (let i = 22; i < bars.length; i++) {
      const up = fast[i - 1] <= slow[i - 1] && fast[i] > slow[i];
      const dn = fast[i - 1] >= slow[i - 1] && fast[i] < slow[i];
      if ((up && o.side !== "sell") || (dn && o.side !== "buy")) sigs.push({ i, dir: up ? 1 : -1 });
    }
    if (!o.noSignals)
      sigs.forEach(({ i, dir }) => {
        if (o.dim && o.dim(bars[i], i) < 1) return;
        const b = bars[i];
        const x = X(i);
        const y = dir > 0 ? Y(b.l) + 8 : Y(b.h) - 8;
        ctx.fillStyle = dir > 0 ? C.buy : C.sell;
        ctx.beginPath();
        ctx.moveTo(x, y + (dir > 0 ? -5 : 5));
        ctx.lineTo(x + 5, y + (dir > 0 ? 4 : -4));
        ctx.lineTo(x - 5, y + (dir > 0 ? 4 : -4));
        ctx.fill();
      });
    if (o.levels && sigs.length) {
      const { i, dir } = sigs[sigs.length - 1];
      const b = bars[i];
      const ext = dir > 0 ? Math.min(...bars.slice(Math.max(0, i - 3), i + 1).map((x) => x.l)) : Math.max(...bars.slice(Math.max(0, i - 3), i + 1).map((x) => x.h));
      const bh = Math.max(...bars.map((x) => x.h));
      const bl = Math.min(...bars.map((x) => x.l));
      const risk = Math.min(Math.abs(b.c - ext) || b.c * 0.001, (bh - bl) * 0.16);
      const lv = [
        [b.c, "rgba(245,243,255,0.9)", []],
        [b.c - dir * risk, C.sell, [4, 3]],
        [b.c + dir * risk, "#FB7701", [2, 3]],
        [b.c + dir * risk * 2, "#FB7701", [2, 3]],
        [b.c + dir * risk * 3, "#FB7701", [2, 3]],
      ];
      o.extra = () => lv.map((l) => l[0]);
      const xs = Math.min(X(i), (w - axisW) * 0.62);
      const names = ["Entrada", "Stop", "Objetivo 1", "Objetivo 2", "Objetivo 3"];
      lv.forEach(([v, col, d], j) => {
        const done = o.checks !== undefined && j >= 2 && j - 2 < o.checks;
        ctx.strokeStyle = done ? C.buy : col;
        ctx.setLineDash(done ? [] : d);
        ctx.beginPath();
        ctx.moveTo(xs, Y(v));
        ctx.lineTo(w - axisW, Y(v));
        ctx.stroke();
        if (o.labels || (o.checks !== undefined && j >= 2)) {
          ctx.fillStyle = done ? C.buy : col;
          ctx.font = `700 10px ${FONT}`;
          ctx.textAlign = "right";
          ctx.fillText(done ? `${names[j]} ✓` : names[j], w - axisW - 6, Y(v) - 4);
          ctx.textAlign = "left";
        }
      });
      ctx.setLineDash([]);
    }
    const last = bars[bars.length - 1];
    const ly = Y(last.c);
    const col = last.c >= last.o ? C.buy : C.sell;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.6;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(0, ly);
    ctx.lineTo(w - axisW, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    if (axisW) {
      ctx.fillStyle = col;
      roundRect(ctx, w - axisW + 2, ly - 8, axisW - 4, 16, 3);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = `700 9.5px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(o.fmt(last.c), w - axisW / 2, ly + 3.5);
      ctx.textAlign = "left";
    }
    return { X, Y, cw, axisW, top, bottom, w, h, sigs, L, H };
  }

  function runTerminal(cv, m, o, msPerTick = 200) {
    let acc = 0;
    let last = 0;
    loop(cv, (now) => {
      const dt = last ? Math.min(250, now - last) : 0;
      last = now;
      if (!reduced) {
        acc += dt;
        while (acc > msPerTick) {
          m.tick();
          acc -= msPerTick;
        }
      }
      const { ctx, w, h } = fit(cv);
      terminal(ctx, w, h, m, o);
    });
  }

  const fmtP = (dec) => (v) => v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });

  /* Chip de texto sobre el gráfico */
  function chip(ctx, x, y, txt, fg, bg, align = "left") {
    ctx.font = `700 10.5px ${FONT}`;
    const tw = ctx.measureText(txt).width + 14;
    const x0 = align === "right" ? x - tw : align === "center" ? x - tw / 2 : x;
    ctx.fillStyle = bg;
    roundRect(ctx, x0, y, tw, 19, 5);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = "left";
    ctx.fillText(txt, x0 + 7, y + 13);
    return tw;
  }

  /* Corre una escena: el mercado avanza tick a tick y la escena dibuja con su propio reloj */
  function scene(cv, msPerTick, draw) {
    let acc = 0;
    let last = 0;
    let t0 = 0;
    loop(cv, (now) => {
      if (!t0) t0 = now;
      const dt = last ? Math.min(250, now - last) : 0;
      last = now;
      if (!reduced) acc += dt;
      const ticks = Math.floor(acc / msPerTick);
      acc -= ticks * msPerTick;
      const { ctx, w, h } = fit(cv);
      draw(ctx, w, h, reduced ? 4000 : now - t0, ticks);
    });
  }

  /* ───────── Recreación de TradingView (tema claro) con repetición de barras ─────────
     El gráfico arranca quieto, hace zoom, carga el script, lo lee vela por vela con la cámara
     siguiendo la acción, marca cada operación con la herramienta de posición (1:1) y la cumple. */
  const fmtEU = (dec) => (v) => v.toLocaleString("de-DE", { minimumFractionDigits: dec, maximumFractionDigits: dec });

  function tvScene(cv, cfg) {
    let r, round, bars, tradeAt, segs, zonesAt, events, trades, band, slowMA, zones, N, fmt, emaLine, magLines;
    const variants = cfg.variants || [null];
    let vi = 0;
    const build = () => {
      const v = variants[vi % variants.length];
      if (v) Object.assign(cfg, v);
      r = rng(cfg.seed);
      round = (v) => Math.round(v / cfg.tick) * cfg.tick;
      // 1) precio a partir de tramos: [velas, movimiento, ¿operación al final del tramo?]
      bars = [];
      tradeAt = [];
      segs = [];
      zonesAt = [];
      events = [];
      let p = cfg.start;
      cfg.path.forEach(([n, move, mark, tag]) => {
        const from = bars.length;
        for (let i = 0; i < n; i++) {
          const o = p;
          let h = o;
          let l = o;
          for (let t = 0; t < 8; t++) {
            p += (move * (cfg.pathScale || 1)) / n / 8 + (r() - 0.5) * cfg.noise;
            h = Math.max(h, p);
            l = Math.min(l, p);
          }
          h += r() * cfg.noise * 0.6;
          l -= r() * cfg.noise * 0.6;
          bars.push({ o: round(o), h: round(h), l: round(l), c: round(p) });
        }
        const to = bars.length - 1;
        if (tag) String(tag).split("|").forEach((tg) => segs.push({ from, to, tag: tg }));
        if (tag && tag.startsWith("news:")) events.push({ i: from, txt: tag.slice(5) });
        String(mark || "")
          .split(" ")
          .filter(Boolean)
          .forEach((tok) => {
            if (tok.startsWith("zone:")) zonesAt.push({ i: to, kind: tok.slice(5) });
            else {
              const [sd, res] = tok.includes(":") ? tok.split(":") : [cfg.side === "buy" ? "b" : "s", tok];
              tradeAt.push({ i: to, win: res === "win", dir: sd === "b" ? 1 : -1 });
            }
          });
      });
      // 2) operaciones 1:1 que se cumplen dentro de las velas siguientes
      const avgRange = bars.reduce((s2, b) => s2 + (b.h - b.l), 0) / bars.length;
      trades = tradeAt.map(({ i, win, dir }) => {
        const entry = bars[i].c;
        const ahead = bars.slice(i + 1, i + 16);
        let R;
        if (win) {
          const best = dir < 0 ? entry - Math.min(...ahead.map((b) => b.l)) : Math.max(...ahead.map((b) => b.h)) - entry;
          R = cfg.pills || cfg.mag ? (best / 2) * 0.92 : cfg.scaling ? (best / 3) * 0.92 : best * 0.82;
        } else {
          const worst = dir < 0 ? Math.max(...ahead.map((b) => b.h)) - entry : entry - Math.min(...ahead.map((b) => b.l));
          R = worst * 0.82;
        }
        if (cfg.rMax) R = Math.min(R, cfg.rMax * avgRange);
        R = cfg.fixedR || Math.max(cfg.tick * 8, round(R));
        const stop = entry - dir * R;
        const target = entry + dir * R * (cfg.pills || cfg.mag ? 2 : cfg.scaling ? 3 : 1);
        const look = cfg.fixedR ? 40 : 15;
        let end = i + look;
        let res = win;
        for (let j = i + 1; j < Math.min(bars.length, i + look + 1); j++) {
          const b = bars[j];
          const hitT = dir < 0 ? b.l <= target : b.h >= target;
          const hitS = dir < 0 ? b.h >= stop : b.l <= stop;
          if (hitT || hitS) {
            end = j;
            if (cfg.fixedR) res = hitT && !hitS;
            break;
          }
        }
        return { i, entry, stop, target, end, win: res, dir, R };
      });
      band = cfg.zoneBand || cfg.tick * 20;
      slowMA = [];
      if (cfg.dottedMA) {
        let sum = 0;
        bars.forEach((b, i) => {
          sum += b.c;
          if (i >= cfg.dottedMA) sum -= bars[i - cfg.dottedMA].c;
          slowMA.push(sum / Math.min(i + 1, cfg.dottedMA) - (cfg.maOffset || 0));
        });
      }
      zones = zonesAt.map(({ i, kind }) =>
        kind === "supply" ? { i, kind, top: bars[i].h + band * 0.15, bot: bars[i].h - band } : { i, kind, top: bars[i].l + band, bot: bars[i].l - band * 0.15 },
      );
      N = bars.length;
      fmt = fmtEU(cfg.dec);
      magLines = (cfg.magLines || []).map(({ p: per, color }) => {
        const kk = 2 / (per + 1);
        const out = [];
        bars.forEach((b, i) => out.push(i ? b.c * kk + out[i - 1] * (1 - kk) : b.c));
        return { out, color };
      });
      emaLine = [];
      if (cfg.emaLine) {
        const kk = 2 / (cfg.emaLine + 1);
        bars.forEach((b, i) => emaLine.push(i ? b.c * kk + emaLine[i - 1] * (1 - kk) : b.c));
      }
    };
    build();
    const VIEW = cfg.view || 60;
    const AHEAD = 14;
    const cam = { start: null, lo: null, hi: null };
    const START = cfg.revealFrom;

    // 3) máquina de estados del video
    const st = { phase: "idle", t: 0, idx: START, acc: 0, pause: 0, z: 1, fx: null, fy: null, boxes: [], load: 0, toast: null };
    const reset = () => {
      st.phase = "idle";
      st.t = 0;
      st.idx = START;
      st.acc = 0;
      st.pause = 0;
      st.boxes = [];
      st.load = 0;
      st.toast = null;
      if (variants.length > 1) {
        vi++;
        build();
      }
      st.fx = null;
      st.fy = null;
      st.z = 1;
      cam.start = null;
      cam.lo = null;
      cam.hi = null;
    };

    const BAR_MS = cfg.barMs || 150;
    let last = 0;
    loop(cv, (now) => {
      const dt = last ? Math.min(60, now - last) : 16;
      last = now;
      if (reduced) {
        st.phase = "done";
        st.idx = N - 1;
        st.boxes = trades.map((t) => ({ t, grow: 1, done: true }));
      } else {
        st.t += dt;
        if (st.phase === "idle" && st.t > 900) {
          st.phase = "load";
          st.t = 0;
        } else if (st.phase === "load") {
          st.load = Math.min(1, st.t / 1500);
          if (st.t > 1700) {
            st.phase = "play";
            st.t = 0;
          }
        } else if (st.phase === "play") {
          if (st.pause > 0) st.pause -= dt;
          else {
            st.acc += dt;
            while (st.acc > BAR_MS && st.pause <= 0) {
              st.acc -= BAR_MS;
              if (st.idx < N - 1) {
                st.idx++;
                const ev = events.find((e) => e.i === st.idx);
                if (ev) {
                  st.toast = { txt: ev.txt, age: 0 };
                  st.pause = Math.max(st.pause, 700);
                }
                const tr = trades.find((t) => t.i === st.idx);
                if (tr) {
                  st.boxes.push({ t: tr, grow: 0, done: false, flash: 0 });
                  st.pause = 900;
                }
                st.boxes.forEach((b) => {
                  if (!b.done && st.idx >= b.t.end) {
                    b.done = true;
                    b.flash = 1;
                    st.pause = Math.max(st.pause, 650);
                  }
                });
              } else {
                st.phase = "hold";
                st.t = 0;
              }
            }
          }
        } else if (st.phase === "hold" && st.t > 1600) {
          st.phase = "out";
          st.t = 0;
        } else if (st.phase === "out" && st.t > 900) reset();
        if (st.toast) st.toast.age += dt;
        st.boxes.forEach((b) => {
          b.grow = Math.min(1, b.grow + dt / 450);
          if (b.flash > 0) b.flash = Math.max(0, b.flash - dt / 900);
        });
      }

      const { ctx, w, h } = fit(cv);
      const axisW = w < 420 ? 52 : 64;
      const timeH = 18;
      const plotW = w - axisW;
      const plotH = h - timeH;
      const cw = plotW / VIEW;
      // ventana que avanza con la vela leída, con espacio libre a la derecha
      const wantStart = Math.max(0, st.idx - (VIEW - AHEAD));
      cam.start = cam.start === null || st.phase === "idle" ? wantStart : lerp(cam.start, wantStart, 0.12);
      const s0 = Math.max(0, Math.floor(cam.start) - 1);
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = s0; i <= st.idx; i++) {
        lo = Math.min(lo, bars[i].l);
        hi = Math.max(hi, bars[i].h);
      }
      if (slowMA.length) for (let i = s0; i <= st.idx; i++) lo = Math.min(lo, slowMA[i]);
      st.boxes.forEach((bx) => {
        if (cfg.signals || cfg.gold || cfg.tags) return;
        if (bx.t.i + 12 < cam.start) return;
        lo = Math.min(lo, bx.t.stop, bx.t.target);
        hi = Math.max(hi, bx.t.stop, bx.t.target);
      });
      const pad = (hi - lo) * 0.12 || 1;
      const padLo = cfg.gold ? pad * 4.3 : cfg.tags ? pad * 2.2 : pad;
      cam.lo = cam.lo === null || st.phase === "idle" ? lo - padLo : lerp(cam.lo, lo - padLo, 0.08);
      cam.hi = cam.hi === null || st.phase === "idle" ? hi + pad : lerp(cam.hi, hi + pad, 0.08);
      lo = cam.lo;
      hi = cam.hi;
      const X = (i) => (i - cam.start) * cw + cw / 2;
      const topPad = w > 330 ? 84 : 48;
      const Y = (v) => topPad + (1 - (v - lo) / (hi - lo)) * (plotH - topPad - 8);

      // cámara: zoom suave que sigue la vela que se está leyendo
      const ZMAX = 1.15;
      const zTarget = st.phase === "idle" || st.phase === "out" ? 1 : st.phase === "load" ? 1 + (ZMAX - 1) * ease(st.t / 1300) : ZMAX;
      st.z = lerp(st.z, zTarget, st.phase === "out" ? 0.08 : 0.06);
      const headX = X(st.idx);
      const headY = lerp((Y(hi) + Y(lo)) / 2, Y(bars[st.idx].c), 0.3);
      st.fx = st.fx === null ? headX : lerp(st.fx, headX, 0.1);
      st.fy = st.fy === null ? headY : lerp(st.fy, headY, 0.08);
      const k = (st.z - 1) / (ZMAX - 1);
      const sx = lerp(st.fx, plotW * 0.62, k);
      const sy = lerp(st.fy, (plotH + topPad) * 0.5, k);

      let bgFill = "#ffffff";
      if (cfg.grayBg) {
        bgFill = ctx.createLinearGradient(0, 0, 0, h);
        bgFill.addColorStop(0, "#f3f3f3");
        bgFill.addColorStop(1, "#d4d4d4");
      }
      ctx.fillStyle = bgFill;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, plotW, plotH);
      ctx.clip();
      ctx.translate(sx, sy);
      ctx.scale(st.z, st.z);
      ctx.translate(-st.fx, -st.fy);

      // sesión (franja gris)
      if (cfg.session) {
        const [a, b] = cfg.session;
        ctx.fillStyle = cfg.sessionColor || "#ebebef";
        ctx.fillRect(X(a) - cw / 2, -h, (b - a) * cw, h * 3);
      }
      const fnt = (sz, wt = 600) => `${wt} ${sz / st.z + 0.5}px -apple-system, "Segoe UI", Roboto, sans-serif`;
      // zonas de oferta y demanda (herramienta de rectángulo)
      zones.forEach((zn) => {
        if (st.idx < zn.i) return;
        const cur = bars[st.idx];
        const inside = cur.h >= zn.bot && cur.l <= zn.top && st.idx > zn.i + 2;
        const col = zn.kind === "supply" ? "242,54,69" : "8,153,129";
        const x0 = X(zn.i) - cw / 2;
        const x1 = X(st.idx) + cw * 8;
        ctx.fillStyle = `rgba(${col},${inside ? 0.26 : 0.12})`;
        ctx.fillRect(x0, Y(zn.top), x1 - x0, Y(zn.bot) - Y(zn.top));
        ctx.strokeStyle = `rgba(${col},${inside ? 1 : 0.7})`;
        ctx.lineWidth = (inside ? 1.6 : 1) / st.z;
        ctx.strokeRect(x0, Y(zn.top), x1 - x0, Y(zn.bot) - Y(zn.top));
        ctx.lineWidth = 1;
        ctx.fillStyle = `rgb(${col})`;
        ctx.font = fnt(10);
        ctx.textAlign = "left";
        ctx.fillText(zn.kind === "supply" ? "Oferta" : "Demanda", x0 + 4 / st.z, zn.kind === "supply" ? Y(zn.top) - 4 / st.z : Y(zn.bot) + 11 / st.z);
      });
      // sesiones: caja de Asia y apertura de Londres
      segs.forEach((sg) => {
        if (sg.from > st.idx) return;
        if (sg.tag === "asia" || sg.tag.startsWith("box:")) {
          const boxLbl = sg.tag === "asia" ? "Asia" : sg.tag.slice(4);
          const to = Math.min(sg.to, st.idx);
          const part = bars.slice(sg.from, to + 1);
          const bh = Math.max(...part.map((b) => b.h));
          const bl = Math.min(...part.map((b) => b.l));
          const x0 = X(sg.from) - cw / 2;
          const x1 = X(to) + cw / 2;
          ctx.fillStyle = "rgba(41,98,255,0.08)";
          ctx.fillRect(x0, Y(bh), x1 - x0, Y(bl) - Y(bh));
          ctx.strokeStyle = "rgba(41,98,255,0.65)";
          ctx.lineWidth = 1 / st.z;
          ctx.strokeRect(x0, Y(bh), x1 - x0, Y(bl) - Y(bh));
          if (to === sg.to) {
            ctx.setLineDash([4 / st.z, 3 / st.z]);
            ctx.beginPath();
            ctx.moveTo(x1, Y(bh));
            ctx.lineTo(X(st.idx) + cw * 6, Y(bh));
            ctx.moveTo(x1, Y(bl));
            ctx.lineTo(X(st.idx) + cw * 6, Y(bl));
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.fillStyle = "#2962ff";
          ctx.font = fnt(10);
          ctx.textAlign = "left";
          ctx.fillText(boxLbl, x0 + 3 / st.z, Y(bh) - 4 / st.z);
        }
        if (sg.tag === "london" || sg.tag.startsWith("line:")) {
          const lineLbl = sg.tag === "london" ? "Londres" : sg.tag.slice(5);
          const x = X(sg.from) - cw / 2;
          ctx.strokeStyle = "#787b86";
          ctx.lineWidth = 1 / st.z;
          ctx.beginPath();
          ctx.moveTo(x, -h);
          ctx.lineTo(x, h * 2);
          ctx.stroke();
          ctx.fillStyle = "#131722";
          ctx.font = fnt(10);
          ctx.textAlign = "left";
          ctx.fillText(lineLbl, x + 4 / st.z, Y(lo) - 8 / st.z);
        }
      });
      segs.forEach((sg) => {
        if (sg.tag !== "cone" || sg.from > st.idx) return;
        const to = Math.min(sg.to, st.idx);
        const part = bars.slice(sg.from, to + 1);
        const bh = Math.max(...part.map((b) => b.h));
        const bl = Math.min(...part.map((b) => b.l));
        const x0 = X(sg.from) - cw / 2;
        const x1 = X(to) + cw / 2;
        ctx.fillStyle = "rgba(41,98,255,0.08)";
        ctx.beginPath();
        if (st.idx > sg.to + 1) {
          const after = bars.slice(sg.to + 1, st.idx + 1);
          const ch = Math.max(bh, ...after.map((b) => b.h));
          const cl = Math.min(bl, ...after.map((b) => b.l));
          const xe = X(Math.min(st.idx + 6, N)) + cw / 2;
          const xc = Math.min(xe, x1 + cw * 1.5);
          ctx.moveTo(x0, Y(bh));
          ctx.lineTo(x1, Y(bh));
          ctx.lineTo(xc, Y(ch));
          ctx.lineTo(xe, Y(ch));
          ctx.lineTo(xe, Y(cl));
          ctx.lineTo(xc, Y(cl));
          ctx.lineTo(x1, Y(bl));
          ctx.lineTo(x0, Y(bl));
        } else ctx.rect(x0, Y(bh), x1 - x0, Y(bl) - Y(bh));
        ctx.closePath();
        ctx.fill();
      });
      (magLines || []).forEach((ml) => {
        ctx.strokeStyle = ml.color;
        ctx.lineWidth = 2 / st.z;
        ctx.beginPath();
        for (let i = s0; i <= st.idx; i++) (i === s0 ? ctx.moveTo(X(i), Y(ml.out[i])) : ctx.lineTo(X(i), Y(ml.out[i])));
        ctx.stroke();
        ctx.lineWidth = 1;
      });
      // media azul
      if (emaLine && emaLine.length) {
        ctx.strokeStyle = "#2196f3";
        ctx.lineWidth = 2 / st.z;
        ctx.beginPath();
        for (let i = s0; i <= st.idx; i++) (i === s0 ? ctx.moveTo(X(i), Y(emaLine[i])) : ctx.lineTo(X(i), Y(emaLine[i])));
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      // noticias: línea de evento e icono abajo
      events.forEach((ev) => {
        if (ev.i > st.idx) return;
        const x = X(ev.i) - cw / 2;
        ctx.strokeStyle = "rgba(255,152,0,0.9)";
        ctx.lineWidth = 1 / st.z;
        ctx.setLineDash([3 / st.z, 3 / st.z]);
        ctx.beginPath();
        ctx.moveTo(x, -h);
        ctx.lineTo(x, h * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const yb = st.fy + (plotH - 14 - sy) / st.z;
        ctx.fillStyle = "#ff9800";
        ctx.beginPath();
        ctx.arc(x, yb, 7 / st.z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = fnt(9, 800);
        ctx.textAlign = "center";
        ctx.fillText("!", x, yb + 3.5 / st.z);
        ctx.textAlign = "left";
      });
      if (slowMA.length) {
        ctx.strokeStyle = "#131722";
        ctx.lineWidth = 2.2 / st.z;
        ctx.lineCap = "round";
        ctx.setLineDash([0.1, 4.2 / st.z]);
        ctx.beginPath();
        for (let i = s0; i <= st.idx; i++) (i === s0 ? ctx.moveTo(X(i), Y(slowMA[i])) : ctx.lineTo(X(i), Y(slowMA[i])));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineCap = "butt";
        ctx.lineWidth = 1;
      }
      // señales: triángulo bajo la vela y nivel punteado (estilo del indicador del petróleo)
      if (cfg.signals)
        st.boxes.forEach((bx) => {
          const tr = bx.t;
          const b = bars[tr.i];
          const x = X(tr.i);
          const up = tr.dir > 0;
          const y = up ? Y(b.l) + 9 / st.z : Y(b.h) - 9 / st.z;
          const sz = (5.5 / st.z) * (0.6 + 0.4 * ease(bx.grow));
          ctx.fillStyle = up ? "#4caf50" : "#f23645";
          ctx.beginPath();
          ctx.moveTo(x, y + (up ? -sz : sz));
          ctx.lineTo(x + sz, y + (up ? sz : -sz));
          ctx.lineTo(x - sz, y + (up ? sz : -sz));
          ctx.fill();
          if (bx.grow < 1) {
            ctx.strokeStyle = `rgba(76,175,80,${1 - bx.grow})`;
            ctx.lineWidth = 1.5 / st.z;
            ctx.beginPath();
            ctx.arc(x, y, (6 + 18 * bx.grow) / st.z, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 1;
          }
          ctx.strokeStyle = "#131722";
          ctx.lineWidth = 1 / st.z;
          ctx.setLineDash([1 / st.z, 2.5 / st.z]);
          ctx.beginPath();
          ctx.moveTo(-w, Y(tr.entry));
          ctx.lineTo(w * 3, Y(tr.entry));
          ctx.stroke();
          ctx.setLineDash([]);
        });
      // Davinci Gold: punto rojo/azul pegado a la vela y flecha roja/verde en la vela siguiente
      if (cfg.gold)
        st.boxes.forEach((bx) => {
          const tr = bx.t;
          const b = bars[tr.i];
          const up = tr.dir > 0;
          const g = ease(bx.grow);
          ctx.fillStyle = up ? "#2196f3" : "#f23645";
          ctx.beginPath();
          ctx.arc(X(tr.i), up ? Y(b.l) + 9 / st.z : Y(b.h) - 9 / st.z, (2.3 * (0.5 + 0.5 * g)) / st.z, 0, Math.PI * 2);
          ctx.fill();
          if (st.idx < tr.i + 1) return;
          const b2 = bars[tr.i + 1];
          const xa = X(tr.i + 1);
          const ya = up ? Y(Math.min(b.l, b2.l)) + 30 / st.z : Y(Math.max(b.h, b2.h)) - 34 / st.z;
          const col = up ? "#00c853" : "#f23645";
          const len = 11 / st.z;
          const hw = 3.6 / st.z;
          ctx.globalAlpha = Math.min(1, g * 1.4);
          ctx.strokeStyle = col;
          ctx.fillStyle = col;
          ctx.lineWidth = 1.8 / st.z;
          ctx.beginPath();
          // up: la punta arriba; down: la punta abajo
          const tip = up ? ya - len / 2 : ya + len / 2;
          const tail = up ? ya + len / 2 : ya - len / 2;
          ctx.moveTo(xa, tail);
          ctx.lineTo(xa, tip + (up ? hw : -hw));
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(xa, tip);
          ctx.lineTo(xa + hw, tip + (up ? hw * 1.3 : -hw * 1.3));
          ctx.lineTo(xa - hw, tip + (up ? hw * 1.3 : -hw * 1.3));
          ctx.fill();
          ctx.globalAlpha = 1;
          if (bx.grow < 1) {
            ctx.strokeStyle = up ? `rgba(0,200,83,${1 - bx.grow})` : `rgba(242,54,69,${1 - bx.grow})`;
            ctx.lineWidth = 1.5 / st.z;
            ctx.beginPath();
            ctx.arc(xa, ya, (6 + 18 * bx.grow) / st.z, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.lineWidth = 1;
        });
      // cajas de posición
      const num = (v) => String(+v.toFixed(cfg.dec));
      const pill = (x, y, txt, bg) => {
        ctx.font = `700 ${8.5 / st.z + 0.4}px -apple-system, "Segoe UI", Roboto, sans-serif`;
        const tw = ctx.measureText(txt).width + 10 / st.z;
        const maxX = st.fx + (plotW - 6 - sx) / st.z;
        if (x + tw > maxX) x = maxX - tw;
        ctx.fillStyle = bg;
        roundRect(ctx, x, y - 7 / st.z, tw, 14 / st.z, 2 / st.z);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.fillText(txt, x + 5 / st.z, y + 3 / st.z);
      };
      if (cfg.pills)
        st.boxes.forEach((bx) => {
          const t = bx.t;
          const x0 = X(t.i);
          const wBox = cw * (cfg.boxBars || 12) * ease(bx.grow);
          const yE = Y(t.entry);
          ctx.fillStyle = "rgba(120,123,134,0.16)";
          ctx.fillRect(x0, Math.min(yE, Y(t.stop)), wBox, Math.abs(Y(t.stop) - yE));
          ctx.fillStyle = "rgba(41,98,255,0.13)";
          ctx.fillRect(x0, Math.min(yE, Y(t.target)), wBox, Math.abs(Y(t.target) - yE));
          let best = -Infinity;
          for (let q2 = t.i + 1; q2 <= Math.min(st.idx, t.end); q2++) best = Math.max(best, t.dir > 0 ? bars[q2].h - t.entry : t.entry - bars[q2].l);
          bx.hits = [0.5, 1, 2].map((m) => best >= t.R * m - 1e-9);
          const lv = [0.5, 1, 2].map((m) => round(t.entry + t.dir * t.R * m));
          lv.forEach((v, k2) => {
            const last2 = k2 === 2;
            ctx.strokeStyle = last2 ? "#2962ff" : "rgba(120,123,134,0.9)";
            ctx.lineWidth = (last2 ? 1.6 : 1) / st.z;
            ctx.setLineDash(last2 ? [] : [4 / st.z, 3 / st.z]);
            ctx.beginPath();
            ctx.moveTo(x0, Y(v));
            ctx.lineTo(x0 + wBox, Y(v));
            ctx.stroke();
            ctx.setLineDash([]);
          });
          ctx.lineWidth = 1;
          // triángulo de la señal
          const b0 = bars[t.i];
          const ty = t.dir < 0 ? Y(b0.h) - 7 / st.z : Y(b0.l) + 7 / st.z;
          const sz = 4.5 / st.z;
          ctx.fillStyle = "#2962ff";
          ctx.beginPath();
          ctx.moveTo(X(t.i), ty + (t.dir < 0 ? sz : -sz));
          ctx.lineTo(X(t.i) + sz, ty + (t.dir < 0 ? -sz : sz));
          ctx.lineTo(X(t.i) - sz, ty + (t.dir < 0 ? -sz : sz));
          ctx.fill();
          if (bx.grow < 0.7 || bx !== st.boxes[st.boxes.length - 1]) return;
          const px2 = x0 + wBox * 0.5;
          const pip = (v) => Math.abs(round(v) - t.entry);
          pill(px2, Y(t.stop), `✕ SL ${num(t.stop)} (-${num(pip(t.stop))} pips)`, "rgba(120,123,134,0.92)");
          ctx.fillStyle = "rgba(120,123,134,0.95)";
          ctx.font = `600 ${8.5 / st.z + 0.4}px -apple-system, "Segoe UI", Roboto, sans-serif`;
          const entTxt = `▶ ENTRY ${num(t.entry)}`;
          const maxE = st.fx + (plotW - 6 - sx) / st.z - ctx.measureText(entTxt).width;
          ctx.fillText(entTxt, Math.min(px2 + 4 / st.z, maxE), yE + 3 / st.z);
          pill(px2, Y(lv[0]), `● TP1 ${num(lv[0])} (+${num(pip(lv[0]))} pips)`, "rgba(120,123,134,0.92)");
          pill(px2, Y(lv[1]), `● TP2 ${num(lv[1])} (+${num(pip(lv[1]))} pips)`, "rgba(120,123,134,0.92)");
          pill(px2 - 14 / st.z, Y(lv[2]), `TP3 ${num(lv[2])} (+${num(pip(lv[2]))} pips)${bx.hits[2] ? " ✓" : ""}`, "#2962ff");
        });
      if (cfg.mag)
        st.boxes.forEach((bx) => {
          const t = bx.t;
          const x0 = X(t.i) + cw / 2;
          const wBox = cw * (cfg.boxBars || 4) * ease(bx.grow);
          const yE = Y(t.entry);
          ctx.fillStyle = "rgba(120,123,134,0.18)";
          ctx.fillRect(x0, Math.min(yE, Y(t.stop)), wBox, Math.abs(Y(t.stop) - yE));
          ctx.fillStyle = "rgba(41,98,255,0.22)";
          ctx.fillRect(x0, Math.min(yE, Y(t.target)), wBox, Math.abs(Y(t.target) - yE));
          const b0 = bars[t.i];
          const ty = t.dir < 0 ? Y(b0.h) - 9 / st.z : Y(b0.l) + 9 / st.z;
          const sz = 5.5 / st.z;
          ctx.fillStyle = "#5ec8f2";
          ctx.beginPath();
          ctx.moveTo(X(t.i), ty + (t.dir < 0 ? sz : -sz));
          ctx.lineTo(X(t.i) + sz, ty + (t.dir < 0 ? -sz : sz));
          ctx.lineTo(X(t.i) - sz, ty + (t.dir < 0 ? -sz : sz));
          ctx.fill();
          let best = -Infinity;
          for (let q2 = t.i + 1; q2 <= Math.min(st.idx, t.end); q2++) best = Math.max(best, t.dir > 0 ? bars[q2].h - t.entry : t.entry - bars[q2].l);
          bx.hits = [1, 1.5, 2].map((m) => best >= t.R * m - 1e-9);
          if (bx.grow < 0.7) return;
          const nh = bx.hits.filter(Boolean).length;
          const rr = nh === 3 ? 2 : nh === 2 ? 1.5 : nh === 1 ? 1 : 0;
          const parts = [`${nh ? "✓ " : ""}+${rr.toFixed(1).replace(".", ",")}R`];
          bx.hits.forEach((hh, k2) => hh && parts.push(`TP${k2 + 1} ✓`));
          if (nh) parts.push("★".repeat(nh));
          const txt = parts.join("  ·  ");
          ctx.font = `700 ${8.5 / st.z + 0.4}px -apple-system, "Segoe UI", Roboto, sans-serif`;
          const tw = ctx.measureText(txt).width + 10 / st.z;
          ctx.fillStyle = "#2962ff";
          roundRect(ctx, x0 + wBox + 2 / st.z, yE - 7 / st.z, tw, 14 / st.z, 2 / st.z);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "left";
          ctx.fillText(txt, x0 + wBox + 7 / st.z, yE + 3 / st.z);
        });
      if (!cfg.signals && !cfg.pills && !cfg.mag && !cfg.gold && !cfg.tags) st.boxes.forEach((bx) => {
        const t = bx.t;
        const x0 = X(t.i);
        const wBox = cw * (cfg.boxBars || 11) * ease(bx.grow);
        const yE = Y(t.entry);
        ctx.fillStyle = "rgba(242,54,69,0.22)";
        ctx.fillRect(x0, Math.min(yE, Y(t.stop)), wBox, Math.abs(Y(t.stop) - yE));
        ctx.fillStyle = "rgba(76,175,80,0.22)";
        ctx.fillRect(x0, Math.min(yE, Y(t.target)), wBox, Math.abs(Y(t.target) - yE));
        if (cfg.scaling && bx.grow > 0.6) {
          let best = -Infinity;
          for (let q2 = t.i + 1; q2 <= Math.min(st.idx, t.end); q2++) best = Math.max(best, t.dir > 0 ? bars[q2].h - t.entry : t.entry - bars[q2].l);
          for (let k2 = 1; k2 <= 3; k2++) {
            const lv = t.entry + t.dir * t.R * k2;
            const hit = best >= t.R * k2 - 1e-9;
            ctx.strokeStyle = hit ? "#089981" : "rgba(8,153,129,0.55)";
            ctx.lineWidth = (hit ? 1.4 : 1) / st.z;
            ctx.setLineDash(hit ? [] : [3 / st.z, 3 / st.z]);
            ctx.beginPath();
            ctx.moveTo(x0, Y(lv));
            ctx.lineTo(x0 + wBox, Y(lv));
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.lineWidth = 1;
            ctx.fillStyle = hit ? "#089981" : "rgba(8,153,129,0.8)";
            ctx.font = `700 ${9.5 / st.z + 0.5}px -apple-system, "Segoe UI", Roboto, sans-serif`;
            ctx.textAlign = "right";
            ctx.fillText(hit ? `TP${k2} ✓` : `TP${k2}`, x0 + wBox - 3 / st.z, Y(lv) + (t.dir > 0 ? -3 : 10) / st.z);
            ctx.textAlign = "left";
          }
        }
        if (bx.done) {
          const hitWin = t.win;
          const yy = hitWin ? Y(t.target) : Y(t.stop);
          ctx.fillStyle = hitWin ? `rgba(76,175,80,${0.25 * bx.flash})` : `rgba(242,54,69,${0.25 * bx.flash})`;
          ctx.fillRect(x0, Math.min(yE, yy), wBox, Math.abs(yy - yE));
        }
      });
      if (cfg.band) {
        ctx.strokeStyle = cfg.bandColor || "rgba(226,222,165,0.75)";
        ctx.lineWidth = 13 / st.z;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = s0; i <= st.idx; i++) {
          const m = (bars[i].h + bars[i].l) / 2;
          i === s0 ? ctx.moveTo(X(i), Y(m)) : ctx.lineTo(X(i), Y(m));
        }
        ctx.stroke();
        ctx.lineJoin = "miter";
        ctx.lineCap = "butt";
        ctx.lineWidth = 1;
      }
      // velas (huecas al alza, negras a la baja)
      const lw = 1 / st.z;
      for (let i = s0; i <= st.idx; i++) {
        const b = bars[i];
        const x = X(i);
        const up = b.c >= b.o;
        ctx.strokeStyle = "#131722";
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x, Y(b.h));
        ctx.lineTo(x, Y(Math.max(b.o, b.c)));
        ctx.moveTo(x, Y(Math.min(b.o, b.c)));
        ctx.lineTo(x, Y(b.l));
        ctx.stroke();
        const bw = Math.max(2, cw * 0.62);
        const y1 = Y(Math.max(b.o, b.c));
        const bh = Math.max(1, Y(Math.min(b.o, b.c)) - y1);
        if (up) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x - bw / 2, y1, bw, bh);
          ctx.strokeRect(x - bw / 2, y1, bw, bh);
        } else {
          ctx.fillStyle = "#131722";
          ctx.fillRect(x - bw / 2, y1, bw, bh);
        }
      }
      // etiquetas de las operaciones
      if (!cfg.signals && !cfg.pills && !cfg.mag && !cfg.gold && !cfg.tags && !cfg.fixedR) st.boxes.forEach((bx) => {
        if (bx.grow < 1) return;
        const t = bx.t;
        const x0 = X(t.i) + 3;
        ctx.font = `600 ${10 / st.z + 1}px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "left";
        if (bx.done) {
          ctx.fillStyle = t.win ? "#089981" : "#f23645";
          const below = (t.win && t.dir < 0) || (!t.win && t.dir > 0);
          if (!cfg.scaling || !t.win) ctx.fillText(t.win ? "Objetivo 1:1 ✓" : "Stop", x0, below ? Y(t.win ? t.target : t.stop) + 13 / st.z : Y(t.win ? t.target : t.stop) - 4 / st.z);
        } else {
          ctx.fillStyle = "#f23645";
          ctx.fillStyle = t.dir < 0 ? "#f23645" : "#089981";
          const tag2 = cfg.scaling ? "Smart Scaling" : "1:1";
          ctx.fillText(t.dir < 0 ? `Venta · ${tag2}` : `Compra · ${tag2}`, x0, t.dir < 0 ? Y(t.stop) - 4 / st.z : Y(t.stop) + 12 / st.z);
        }
      });
      if (cfg.replay) {
        ctx.strokeStyle = "#131722";
        ctx.lineWidth = 1 / st.z;
        ctx.setLineDash([1 / st.z, 2.5 / st.z]);
        ctx.beginPath();
        const yLive = Y(bars[N - 1].c);
        const ysLive = sy + (yLive - st.fy) * st.z;
        const xFrom = ysLive < 88 && w > 330 ? st.fx + (184 - sx) / st.z : -w;
        ctx.moveTo(xFrom, yLive);
        ctx.lineTo(w * 3, yLive);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
      }
      if (cfg.tags)
        st.boxes.forEach((bx) => {
          const tr = bx.t;
          const b = bars[tr.i];
          const up = tr.dir > 0;
          const g = ease(bx.grow);
          const x = X(tr.i);
          const tw = (up ? 24 : 26) / st.z;
          const th = 14 / st.z;
          const nh = 4 / st.z;
          const y0 = up ? Y(b.l) + 3 / st.z : Y(b.h) - 3 / st.z;
          ctx.globalAlpha = Math.min(1, g * 1.5);
          ctx.fillStyle = up ? "#0f8a1f" : "#ff0000";
          ctx.beginPath();
          if (up) {
            ctx.moveTo(x, y0);
            ctx.lineTo(x + nh, y0 + nh);
            ctx.lineTo(x + tw / 2, y0 + nh);
            ctx.lineTo(x + tw / 2, y0 + nh + th);
            ctx.lineTo(x - tw / 2, y0 + nh + th);
            ctx.lineTo(x - tw / 2, y0 + nh);
            ctx.lineTo(x - nh, y0 + nh);
          } else {
            ctx.moveTo(x, y0);
            ctx.lineTo(x + nh, y0 - nh);
            ctx.lineTo(x + tw / 2, y0 - nh);
            ctx.lineTo(x + tw / 2, y0 - nh - th);
            ctx.lineTo(x - tw / 2, y0 - nh - th);
            ctx.lineTo(x - tw / 2, y0 - nh);
            ctx.lineTo(x - nh, y0 - nh);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 ${7.5 / st.z + 0.3}px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(up ? "BUY" : "SELL", x, up ? y0 + nh + th * 0.72 : y0 - nh - th * 0.28);
          ctx.textAlign = "left";
          ctx.globalAlpha = 1;
          if (bx.grow < 1) {
            ctx.strokeStyle = up ? `rgba(15,138,31,${1 - bx.grow})` : `rgba(255,0,0,${1 - bx.grow})`;
            ctx.lineWidth = 1.5 / st.z;
            ctx.beginPath();
            ctx.arc(x, up ? y0 + nh + th / 2 : y0 - nh - th / 2, (8 + 18 * bx.grow) / st.z, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 1;
          }
        });
      // retícula sobre la vela leída
      if (st.phase === "play") {
        ctx.strokeStyle = "#9598a1";
        ctx.lineWidth = lw;
        ctx.setLineDash([4 / st.z, 4 / st.z]);
        ctx.beginPath();
        ctx.moveTo(headX + cw / 2, -h);
        ctx.lineTo(headX + cw / 2, h * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();

      // eje de precios fijo al borde, con la escala que ve la cámara
      const Ys = (v) => sy + (Y(v) - st.fy) * st.z;
      ctx.fillStyle = bgFill;
      ctx.fillRect(plotW, 0, axisW, plotH);
      ctx.strokeStyle = "#e0e3eb";
      ctx.beginPath();
      ctx.moveTo(plotW + 0.5, 0);
      ctx.lineTo(plotW + 0.5, plotH);
      ctx.stroke();
      ctx.font = `500 10.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
      ctx.textAlign = "left";
      ctx.fillStyle = "#131722";
      let stepP = cfg.axisStep;
      const pxPer = ((plotH - topPad - 8) * st.z) / (hi - lo);
      const mults = [2, 2.5, 2];
      let mi = 0;
      while (stepP * pxPer < 26 && mi < 20) stepP *= mults[mi++ % 3];
      const span = hi - lo;
      const avoid = [Ys(bars[st.idx].c)];
      if (cfg.replay) avoid.push(Ys(bars[N - 1].c));
      else if (cfg.signals && st.boxes.length) avoid.push(Ys(st.boxes[st.boxes.length - 1].t.entry));
      for (let v = Math.ceil((lo - span) / stepP) * stepP; v < hi + span; v += stepP) {
        const yv = Ys(v);
        if (avoid.some((a2) => Math.abs(a2 - yv) < 15)) continue;
        if (yv > 10 && yv < plotH - 6) ctx.fillText(fmt(v), plotW + 7, yv + 4);
      }
      if ((cfg.signals && st.boxes.length) || cfg.replay) {
        const lv = cfg.replay ? bars[N - 1].c : st.boxes[st.boxes.length - 1].t.entry;
        const yl = Ys(lv);
        if (yl > 8 && yl < plotH - 8) {
          ctx.fillStyle = "#131722";
          roundRect(ctx, plotW + 2, yl - 8, axisW - 4, 16, 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(fmt(lv), plotW + 7, yl + 4);
          ctx.fillStyle = "#131722";
        }
      }
      const lastBar = bars[st.idx];
      const ly = Math.max(8, Math.min(plotH - 8, Ys(lastBar.c)));
      const whiteLbl = cfg.signals || cfg.replay;
      ctx.fillStyle = whiteLbl ? "#ffffff" : "#131722";
      roundRect(ctx, plotW + 2, ly - 8, axisW - 4, 16, 2);
      ctx.fill();
      if (whiteLbl) {
        ctx.strokeStyle = "#131722";
        ctx.stroke();
      }
      ctx.fillStyle = whiteLbl ? "#131722" : "#ffffff";
      ctx.fillText(fmt(lastBar.c), plotW + 7, ly + 4);

      // interfaz fija de TradingView
      ctx.fillStyle = cfg.grayBg ? "#d4d4d4" : "#ffffff";
      ctx.fillRect(0, plotH, w, timeH);
      ctx.strokeStyle = "#e0e3eb";
      ctx.beginPath();
      ctx.moveTo(0, plotH + 0.5);
      ctx.lineTo(w, plotH + 0.5);
      ctx.stroke();
      ctx.fillStyle = "#787b86";
      ctx.font = `500 10px -apple-system, "Segoe UI", Roboto, sans-serif`;
      if (cfg.tf) {
        const hhmm = (i) => {
          const mm = cfg.t0 + i * cfg.tf;
          return [Math.floor(mm / 60) % 24, mm % 60];
        };
        ctx.textAlign = "center";
        const tStep = [15, 30, 60, 120, 180, 240].find((m) => (m / cfg.tf) * cw * st.z >= 48) || 240;
        for (let i = Math.max(0, Math.floor(cam.start) - 2); i <= Math.min(N - 1, Math.floor(cam.start) + VIEW + 4); i++) {
          const [hh2, mm2] = hhmm(i);
          if ((hh2 * 60 + mm2) % tStep) continue;
          const xs = sx + (X(i) - st.fx) * st.z;
          if (xs < 12 || xs > plotW - 12) continue;
          ctx.font = `${mm2 === 0 ? 700 : 500} 10px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillStyle = mm2 === 0 ? "#131722" : "#787b86";
          const dayN = cfg.dates && hh2 === 0 && mm2 === 0 ? (cfg.dates[Math.floor((cfg.t0 + i * cfg.tf) / 1440)] || "").split(" ")[1] : null;
          ctx.fillText(dayN || `${String(hh2).padStart(2, "0")}:${String(mm2).padStart(2, "0")}`, xs, plotH + 13);
        }
        if (st.phase === "play") {
          const [hh3, mm3] = hhmm(st.idx);
          const xs = sx + (X(st.idx) + cw / 2 - st.fx) * st.z;
          const dLbl = cfg.dates ? cfg.dates[Math.floor((cfg.t0 + st.idx * cfg.tf) / 1440)] || cfg.dateLabel : cfg.dateLabel;
          const lbl = `${dLbl} ${String(hh3).padStart(2, "0")}:${String(mm3).padStart(2, "0")}`;
          ctx.font = `600 10px -apple-system, "Segoe UI", Roboto, sans-serif`;
          const lw2 = ctx.measureText(lbl).width + 12;
          ctx.fillStyle = "#131722";
          roundRect(ctx, Math.min(plotW - lw2, Math.max(0, xs - lw2 / 2)), plotH + 1, lw2, timeH - 2, 2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(lbl, Math.min(plotW - lw2 / 2, Math.max(lw2 / 2, xs)), plotH + 13);
        }
        ctx.textAlign = "left";
      } else ["09:00", "10:00", "11:00", "12:00", "13:00"].forEach((tt, q) => ctx.fillText(tt, 14 + (q * plotW) / 5, plotH + 13));
      // leyenda
      ctx.textAlign = "left";
      ctx.font = `600 12px -apple-system, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = "#131722";
      ctx.fillText(cfg.symbol, 10, 18);
      const sw = ctx.measureText(cfg.symbol).width;
      if (cfg.replay) {
        // bandera azul
        const fx0 = cfg.noFlag ? sw - 1 : 18 + sw;
        ctx.fillStyle = "#2962ff";
        if (!cfg.noFlag) {
          ctx.fillRect(fx0, 6, 1.6, 13);
          ctx.beginPath();
          ctx.moveTo(fx0 + 1.6, 6.5);
          ctx.lineTo(fx0 + 11, 6.5);
          ctx.lineTo(fx0 + 8.2, 10);
          ctx.lineTo(fx0 + 11, 13.5);
          ctx.lineTo(fx0 + 1.6, 13.5);
          ctx.closePath();
          ctx.fill();
        }
        // botón de repetición
        const rx = fx0 + 24;
        ctx.beginPath();
        ctx.arc(rx, 13, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        [-0.6, 3.2].forEach((dx) => {
          ctx.beginPath();
          ctx.moveTo(rx - 3.6 + dx, 13);
          ctx.lineTo(rx + dx, 10.4);
          ctx.lineTo(rx + dx, 15.6);
          ctx.closePath();
          ctx.fill();
        });
      } else {
        ctx.fillStyle = "#f0f3fa";
        roundRect(ctx, 16 + sw, 7, 50, 15, 7);
        ctx.fill();
        ctx.fillStyle = "#131722";
        ctx.beginPath();
        ctx.arc(24 + sw, 14.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `500 9.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText("Closed", 30 + sw, 18);
      }
      const px = cfg.replay ? bars[N - 1].c : bars[st.idx].c;
      const box = (x, y, val, lbl, col) => {
        ctx.strokeStyle = col;
        ctx.fillStyle = cfg.solidButtons ? col : "#ffffff";
        roundRect(ctx, x, y, 68, 30, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = cfg.solidButtons ? "#ffffff" : col;
        ctx.textAlign = "center";
        ctx.font = `600 11px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(val, x + 34, y + 13);
        ctx.font = `600 8px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(lbl, x + 34, y + 24);
        ctx.textAlign = "left";
      };
      if (w > 330) {
        box(8, 26, fmt(px - cfg.spread / 2), "VENDER", "#f23645");
        ctx.fillStyle = "#131722";
        ctx.font = `500 9px -apple-system, "Segoe UI", Roboto, sans-serif`;
        if (cfg.solidButtons) {
          ctx.textAlign = "center";
          if (cfg.dec >= 4) ctx.font = `500 7.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(fmt(cfg.spread), 90, 36);
          ctx.font = `500 11px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(String(cfg.qty || 5), 90, 50);
          ctx.textAlign = "left";
        } else if (cfg.dec <= 2) ctx.fillText(fmt(cfg.spread), 81, 44);
        box(104, 26, fmt(px + cfg.spread / 2), "COMPRAR", "#2962ff");
      }
      // indicadores plegados, como en la captura
      const indX = cfg.indCount && w > 330 ? 40 : 0;
      if (indX) {
        ctx.strokeStyle = "#e0e3eb";
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, 8, 62, 26, 16, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#131722";
        ctx.font = `500 10px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "left";
        ctx.fillText(`⌄ ${cfg.indCount}`, 12, 74);
      }
      // línea del indicador cargado
      if (st.phase !== "idle" && st.load > 0.6) {
        ctx.globalAlpha = Math.min(1, (st.load - 0.6) / 0.3);
        const ly = w > 330 ? (indX ? 74 : 72) : 36;
        ctx.fillStyle = "#2962ff";
        ctx.beginPath();
        ctx.arc(14 + indX, ly - 4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#131722";
        ctx.font = `600 11px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(cfg.script, 22 + indX, ly);
        ctx.globalAlpha = 1;
      }
      // tabla del indicador (solo conteos de esta demostración, sin cifras de rendimiento)
      if (cfg.stats && w > 400 && st.phase !== "idle" && st.load > 0.8) {
        const tw3 = cfg.statsBig ? 150 : 138;
        const bigH = cfg.statsBig ? 34 : 0;
        const tx = plotW - tw3 - 8;
        const ty = 8;
        const bigLine = cfg.statsBig || null;
        const hitN = (k4) => st.boxes.filter((b) => b.hits && b.hits[k4]).length;
        const rowsT = [
          ["POSICIONES", String(st.boxes.length)],
          ["TP1 · TP2 · TP3", `${hitN(0)} · ${hitN(1)} · ${hitN(2)}`],
          ["ESTADO HOY", "OPERATIVO"],
        ];
        const rh = 14;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(tx, ty, tw3, 16 + bigH + rh * rowsT.length);
        ctx.strokeStyle = "#e0e3eb";
        ctx.strokeRect(tx + 0.5, ty + 0.5, tw3, 16 + bigH + rh * rowsT.length);
        if (bigLine) {
          ctx.fillStyle = "#eaf3fe";
          ctx.fillRect(tx + 1, ty + 16, tw3 - 1, bigH);
          ctx.fillStyle = "#2962ff";
          ctx.textAlign = "center";
          ctx.font = `700 15px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(bigLine[0], tx + tw3 / 2, ty + 34);
          ctx.fillStyle = "#787b86";
          ctx.font = `600 6.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(bigLine[1], tx + tw3 / 2, ty + 45);
        }
        ctx.fillStyle = "#131722";
        ctx.fillRect(tx, ty, tw3, 16);
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 8px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(cfg.statsTitle || "D A V I N C I   N & S", tx + tw3 / 2, ty + 11);
        rowsT.forEach(([k3, v3], n3) => {
          const yy = ty + 16 + bigH + n3 * rh;
          ctx.strokeStyle = "#eef0f4";
          ctx.beginPath();
          ctx.moveTo(tx, yy + 0.5);
          ctx.lineTo(tx + tw3, yy + 0.5);
          ctx.stroke();
          const isState = k3 === "ESTADO HOY";
          if (isState) {
            ctx.fillStyle = "#e8f7ef";
            ctx.fillRect(tx + tw3 * 0.5, yy + 1, tw3 * 0.5 - 1, rh - 1);
          }
          ctx.textAlign = "left";
          ctx.fillStyle = "#787b86";
          ctx.font = `600 7.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(k3, tx + 6, yy + 10);
          ctx.textAlign = "center";
          ctx.fillStyle = isState ? "#089981" : k3.startsWith("TP") ? "#089981" : "#131722";
          ctx.font = `${isState ? 700 : 600} ${isState ? 8 : 10}px -apple-system, "Segoe UI", Roboto, sans-serif`;
          ctx.fillText(v3, tx + tw3 * 0.75, yy + 10.5);
        });
        ctx.textAlign = "left";
      }
      // aviso de noticia
      if (st.toast && st.toast.age < 2800) {
        const a = Math.min(1, st.toast.age / 200) * Math.min(1, (2800 - st.toast.age) / 300);
        ctx.globalAlpha = Math.max(0, a);
        const below = plotW - 190 < 170;
        const tw2 = below ? Math.min(250, plotW - 20) : Math.min(250, plotW - 190);
        const tx = plotW - tw2 - 10;
        const ty = (below ? 86 : 10) + (1 - Math.min(1, st.toast.age / 200)) * -8;
        ctx.shadowColor = "rgba(19,23,34,0.18)";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, tx, ty, tw2, 44, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ff9800";
        ctx.fillRect(tx, ty + 6, 3, 32);
        ctx.font = `700 9.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText("NOTICIA", tx + 12, ty + 16);
        ctx.fillStyle = "#131722";
        ctx.font = `600 11px -apple-system, "Segoe UI", Roboto, sans-serif`;
        let txt = st.toast.txt;
        while (ctx.measureText(txt).width > tw2 - 22 && txt.length > 4) txt = txt.slice(0, -2);
        ctx.fillText(txt === st.toast.txt ? txt : `${txt}…`, tx + 12, ty + 33);
        ctx.globalAlpha = 1;
      }
      // tarjeta de carga del script
      if (st.phase === "load") {
        const a = Math.min(1, st.t / 250) * Math.min(1, (1700 - st.t) / 250);
        ctx.globalAlpha = Math.max(0, a);
        const cwid = Math.min(260, w - 40);
        const cx0 = (plotW - cwid) / 2;
        const cy0 = plotH / 2 - 30;
        ctx.shadowColor = "rgba(19,23,34,0.18)";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, cx0, cy0, cwid, 60, 8);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#2962ff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const ang = now / 160;
        ctx.arc(cx0 + 24, cy0 + 24, 8, ang, ang + Math.PI * 1.4);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.fillStyle = "#131722";
        ctx.font = `600 11.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText("Cargando script…", cx0 + 42, cy0 + 21);
        ctx.fillStyle = "#787b86";
        ctx.font = `500 10.5px -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.fillText(cfg.script, cx0 + 42, cy0 + 36);
        ctx.fillStyle = "#e0e3eb";
        ctx.fillRect(cx0 + 14, cy0 + 47, cwid - 28, 3);
        ctx.fillStyle = "#2962ff";
        ctx.fillRect(cx0 + 14, cy0 + 47, (cwid - 28) * st.load, 3);
        ctx.globalAlpha = 1;
      }
    });
  }

  /* ───────── Davinci Flow (terminal oscuro de QuanTrade) aplicado a la libra ─────────
     Velas de 15 s que entran en vivo, defensas marcadas en el gráfico, histograma MCI abajo y,
     al lado, el panel: estado del mercado, Market Control Index, radar de 8 ejes y matriz temporal. */
  function flowScene(cv, cfg) {
    const BUY = "#2ec4a6";
    const SELL = "#f26b4f";
    const L = !!cfg.light;
    const AMBER = L ? "#d99100" : "#f0b429";
    const BG = L ? "#ffffff" : "#07090d";
    const PANEL = L ? "#f7f8fa" : "#0d1118";
    const GRID = L ? "#eef0f4" : "#141a23";
    const TXT = L ? "#131722" : "#c9d1dd";
    const MUTED = L ? "#787b86" : "#6f7a8c";
    const BOX = L ? "#eef1f6" : "#121824";
    const LINE = L ? "#e0e3eb" : "#1c2330";
    const RING = L ? "#dfe3ea" : "#232b3a";
    const TRACK = L ? "#e6e9ef" : "#1a2130";
    const r = rng(cfg.seed);
    const fmt = fmtEU(cfg.dec);
    const round = (v) => Math.round(v / cfg.tick) * cfg.tick;
    const bars = [];
    let p = cfg.start;
    let vol = cfg.noise;
    let drift = 0;
    const pushBar = () => {
      if (r() < 0.04) drift = (r() - 0.5) * cfg.noise * 0.9;
      vol = clamp(vol * (0.9 + r() * 0.22), cfg.noise * 0.5, cfg.noise * 2.4);
      const o = p;
      let h = o;
      let l = o;
      for (let k = 0; k < 6; k++) {
        p += drift / 6 + (r() - 0.5) * vol;
        h = Math.max(h, p);
        l = Math.min(l, p);
      }
      h += r() * vol * 0.5;
      l -= r() * vol * 0.5;
      const b = { o: round(o), h: round(h), l: round(l), c: round(p), mci: 0, def: null };
      // índice de control: agresión de la vela suavizada
      const prev = bars.length ? bars[bars.length - 1].mci : 0;
      b.mci = clamp(prev * 0.6 + ((b.c - b.o) / (cfg.noise * 1.2)) * 40 + (r() - 0.5) * 18, -100, 100);
      bars.push(b);
      if (bars.length > 400) bars.shift();
      return b;
    };
    for (let i = 0; i < 90; i++) pushBar();
    const VIEW = cfg.view || 64;
    const radarB = Array.from({ length: 8 }, () => 0.35 + r() * 0.4);
    const radarS = Array.from({ length: 8 }, () => 0.3 + r() * 0.4);
    const radarBt = radarB.slice();
    const radarSt = radarS.slice();
    const COLS = ["1 s", "5 s", "15 s", "1 min", "5 min"];
    const ROWS = ["Agresión", "OFI", "True OFI", "MLOFI", "Δ medio", "Velocidad"];
    const events = [];
    const mat = ROWS.map(() => COLS.map(() => Math.round((r() - 0.5) * 140)));
    let acc = 0;
    let last = 0;
    let mciShow = 0;
    let clock = cfg.clock0;
    let since = cfg.clock0;
    let state = "EQUILIBRIO";
    const STATES2 = {
      EQUILIBRIO: ["EQUILIBRIO", "Actividad sin dominio claro de ningún lado."],
      UP: ["EXPANSIÓN ALCISTA", "Compradores empujan y el precio acepta arriba."],
      DOWN: ["EXPANSIÓN BAJISTA", "Vendedores empujan y el precio acepta abajo."],
    };
    const hhmmss = (s) => [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((v) => String(v).padStart(2, "0")).join(":");
    const BAR_MS = cfg.barMs || 420;

    loop(cv, (now) => {
      const dt = last ? Math.min(80, now - last) : 16;
      last = now;
      if (!reduced) acc += dt;
      while (acc > BAR_MS) {
        acc -= BAR_MS;
        const b = pushBar();
        clock += 15;
        // defensas: una zona que el flujo sostiene, marcada en la vela
        const lastDef = bars.slice(-14, -1).some((x) => x.def);
        if (!lastDef && r() < 0.09) {
          const up = b.mci > 0;
          b.def = { up, n: 1 + Math.floor(r() * 9) };
        }
        if (Math.abs(b.mci) > 42 && r() < 0.5) {
          const buy = b.mci > 0;
          const n = 10 + Math.floor(r() * 45);
          const lv = 4 + Math.floor(r() * 12);
          events.unshift({ t: clock, buy, txt: `Barrido ${buy ? "comprador" : "vendedor"} de ${n} contratos por ${lv} precios` });
          if (events.length > 4) events.pop();
        }
        const m = b.mci;
        const nst = m > 34 ? "UP" : m < -34 ? "DOWN" : "EQUILIBRIO";
        if (nst !== state) {
          state = nst;
          since = clock;
        }
        for (let k = 0; k < 8; k++) {
          radarBt[k] = clamp(0.42 + m / 260 + (r() - 0.5) * 0.5, 0.12, 0.96);
          radarSt[k] = clamp(0.42 - m / 260 + (r() - 0.5) * 0.5, 0.12, 0.96);
        }
        mat.forEach((row, i) =>
          row.forEach((v, j) => {
            const target = m * (0.4 + j * 0.15) + (r() - 0.5) * 90;
            row[j] = Math.round(clamp(v * 0.55 + target * 0.45, -99, 99));
          }),
        );
      }
      for (let k = 0; k < 8; k++) {
        radarB[k] = lerp(radarB[k], radarBt[k], 0.06);
        radarS[k] = lerp(radarS[k], radarSt[k], 0.06);
      }
      const cur = bars[bars.length - 1];
      mciShow = lerp(mciShow, cur.mci, 0.08);

      const { ctx, w, h } = fit(cv);
      const s = clamp(w / 520, 0.72, 1.6);
      const f = (px, wt = 500, mono = false) => `${wt} ${px * s}px ${mono ? '"JetBrains Mono", ui-monospace, Consolas, monospace' : '-apple-system, "Segoe UI", Roboto, sans-serif'}`;
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);

      // ── gráfico ──
      const panelW = Math.round(w * 0.36);
      const chartW = w - panelW;
      ctx.font = f(8, 700, true);
      const axisW = Math.max(44 * s, ctx.measureText(fmt(bars[bars.length - 1].c)).width + 12 * s);
      const top = 22 * s;
      const timeH = 14 * s;
      const mciH = 34 * s;
      const plotW = chartW - axisW;
      const plotB = h - timeH - mciH - 4 * s;
      const startI = Math.max(0, bars.length - VIEW + 6);
      const vis = bars.slice(startI);
      let lo = Infinity;
      let hi = -Infinity;
      vis.forEach((b) => {
        lo = Math.min(lo, b.l);
        hi = Math.max(hi, b.h);
      });
      const pad = (hi - lo) * 0.1;
      lo -= pad;
      hi += pad;
      const cw = plotW / VIEW;
      const X = (i) => (i - startI) * cw + cw / 2;
      const Y = (v) => top + (1 - (v - lo) / (hi - lo)) * (plotB - top);
      // retícula
      ctx.strokeStyle = GRID;
      ctx.lineWidth = 1;
      const stepP = cfg.axisStep;
      let st2 = stepP;
      while (((plotB - top) / ((hi - lo) / st2)) < 22 * s) st2 *= 2;
      ctx.font = f(8, 500, true);
      ctx.textAlign = "left";
      for (let v = Math.ceil(lo / st2) * st2; v < hi; v += st2) {
        const y = Math.round(Y(v)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
        ctx.fillStyle = MUTED;
        if (Math.abs(y - Y(bars[bars.length - 1].c)) > 12 * s) ctx.fillText(fmt(v), plotW + 5 * s, y + 3 * s);
      }
      // velas
      vis.forEach((b, k) => {
        const i = startI + k;
        const x = X(i);
        const up = b.c >= b.o;
        const col = L ? "#131722" : up ? BUY : SELL;
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(x, Y(b.h));
        ctx.lineTo(x, Y(Math.max(b.o, b.c)));
        ctx.moveTo(x, Y(Math.min(b.o, b.c)));
        ctx.lineTo(x, Y(b.l));
        ctx.stroke();
        const bw = Math.max(1.5, cw * 0.66);
        const y1 = Y(Math.max(b.o, b.c));
        const bh2 = Math.max(1, Y(Math.min(b.o, b.c)) - y1);
        if (L && up) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x - bw / 2, y1, bw, bh2);
          ctx.strokeRect(x - bw / 2 + 0.5, y1 + 0.5, bw - 1, bh2 - 1);
        } else {
          ctx.fillStyle = col;
          ctx.fillRect(x - bw / 2, y1, bw, bh2);
        }
      });
      // defensas activas
      const defs = vis.filter((b) => b.def);
      const labeled = defs.slice(-2);
      vis.forEach((b, k) => {
        if (!b.def) return;
        const i = startI + k;
        const x = X(i);
        const y = b.def.up ? Y(b.l) + 6 * s : Y(b.h) - 6 * s;
        const col = b.def.up ? BUY : SELL;
        ctx.strokeStyle = col;
        ctx.fillStyle = BG;
        ctx.beginPath();
        ctx.arc(x, y, 3 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!labeled.includes(b)) return;
        const lbl = `DEFENSA ${b.def.up ? "C" : "V"} ${String(b.def.n).padStart(2, "0")} · activo`;
        ctx.font = f(6.5, 600, true);
        const tw = ctx.measureText(lbl).width + 8 * s;
        const lx = Math.min(x + 6 * s, plotW - tw - 2);
        ctx.fillStyle = L ? "rgba(255,255,255,0.95)" : "rgba(7,9,13,0.92)";
        roundRect(ctx, lx, y - 6 * s, tw, 12 * s, 2 * s);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.stroke();
        ctx.fillStyle = TXT;
        ctx.fillText(lbl, lx + 4 * s, y + 2.5 * s);
      });
      // precio actual
      const ly = Y(cur.c);
      ctx.strokeStyle = L ? "rgba(19,23,34,0.35)" : "rgba(201,209,221,0.35)";
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(plotW, ly);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = L ? "#131722" : cur.c >= cur.o ? BUY : SELL;
      roundRect(ctx, plotW + 1, ly - 7 * s, axisW - 2, 14 * s, 2 * s);
      ctx.fill();
      ctx.fillStyle = L ? "#ffffff" : BG;
      ctx.font = f(8, 700, true);
      ctx.fillText(fmt(cur.c), plotW + 5 * s, ly + 3 * s);
      // cabecera del gráfico
      ctx.fillStyle = TXT;
      ctx.font = f(8.5, 700);
      ctx.fillText(cfg.symbol, 8 * s, 12 * s);
      const sw = ctx.measureText(cfg.symbol).width;
      ctx.fillStyle = AMBER;
      ctx.font = f(7.5, 700, true);
      ctx.fillText("REPLAY ▶ 1×", 14 * s + sw, 12 * s);
      ctx.fillStyle = MUTED;
      ctx.font = f(7, 500, true);
      const chg = cur.c - bars[Math.max(0, bars.length - 60)].c;
      ctx.fillText(`O ${fmt(cur.o)}  H ${fmt(cur.h)}  L ${fmt(cur.l)}  C ${fmt(cur.c)}`, 8 * s, top + 4 * s);
      ctx.fillStyle = chg >= 0 ? BUY : SELL;
      ctx.fillText(`${chg >= 0 ? "+" : ""}${fmt(chg)}`, 8 * s + ctx.measureText(`O ${fmt(cur.o)}  H ${fmt(cur.h)}  L ${fmt(cur.l)}  C ${fmt(cur.c)}  `).width, top + 4 * s);
      // MCI abajo
      const my0 = plotB + 4 * s;
      const mMid = my0 + mciH / 2;
      ctx.strokeStyle = GRID;
      ctx.beginPath();
      ctx.moveTo(0, my0 + 0.5);
      ctx.lineTo(chartW, my0 + 0.5);
      ctx.stroke();
      ctx.fillStyle = MUTED;
      ctx.font = f(6.5, 600);
      ctx.fillText("Davinci Flow · MCI", 6 * s, my0 + 8 * s);
      vis.forEach((b, k) => {
        const x = X(startI + k);
        const hh = (b.mci / 100) * (mciH / 2 - 2);
        ctx.fillStyle = b.mci >= 0 ? "rgba(46,196,166,0.85)" : "rgba(242,107,79,0.85)";
        ctx.fillRect(x - Math.max(1, cw * 0.3), Math.min(mMid, mMid - hh), Math.max(1.5, cw * 0.6), Math.abs(hh));
      });
      ctx.strokeStyle = "rgba(240,180,41,0.8)";
      ctx.beginPath();
      vis.forEach((b, k) => {
        const x = X(startI + k);
        const sm = (vis[Math.max(0, k - 1)].mci + b.mci + vis[Math.max(0, k - 2)].mci) / 3;
        const y = mMid - (sm / 100) * (mciH / 2 - 2);
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
      // eje de tiempo
      ctx.fillStyle = MUTED;
      ctx.font = f(7, 500, true);
      ctx.textAlign = "center";
      vis.forEach((b, k) => {
        const tsec = clock - (vis.length - 1 - k) * 15;
        if (tsec % 300) return;
        ctx.fillText(hhmmss(tsec).slice(0, 5), X(startI + k), h - 4 * s);
      });
      ctx.textAlign = "left";

      // ── panel Davinci Flow ──
      const px = chartW;
      ctx.fillStyle = PANEL;
      ctx.fillRect(px, 0, panelW, h);
      ctx.strokeStyle = LINE;
      ctx.beginPath();
      ctx.moveTo(px + 0.5, 0);
      ctx.lineTo(px + 0.5, h);
      ctx.stroke();
      const x0 = px + 8 * s;
      const pw = panelW - 16 * s;
      let y = 15 * s;
      ctx.font = f(12, 700);
      ctx.fillStyle = TXT;
      ctx.fillText("DAVINCI ", x0, y);
      ctx.fillStyle = AMBER;
      ctx.fillText("FLOW", x0 + ctx.measureText("DAVINCI ").width, y);
      ctx.font = f(7.5, 700, true);
      ctx.textAlign = "right";
      ctx.fillText(hhmmss(clock), x0 + pw, y);
      ctx.textAlign = "left";
      y += 10 * s;
      ctx.fillStyle = MUTED;
      ctx.font = f(6.5, 500);
      ctx.fillText(cfg.market, x0, y);
      // estado del mercado
      y += 7 * s;
      const sbH = 30 * s;
      ctx.fillStyle = BOX;
      roundRect(ctx, x0, y, pw, sbH, 3 * s);
      ctx.fill();
      ctx.fillStyle = state === "UP" ? BUY : state === "DOWN" ? SELL : "#8a96aa";
      ctx.fillRect(x0, y, 2 * s, sbH);
      ctx.fillStyle = TXT;
      ctx.font = f(9.5, 600);
      ctx.fillText(STATES2[state][0], x0 + 7 * s, y + 11 * s);
      ctx.fillStyle = MUTED;
      ctx.font = f(6, 500);
      ctx.fillText(`desde las ${hhmmss(since).slice(0, 5)}`, x0 + 7 * s, y + 19 * s);
      ctx.fillStyle = TXT;
      let desc = STATES2[state][1];
      ctx.font = f(6, 500);
      while (ctx.measureText(desc).width > pw - 12 * s && desc.length > 6) desc = desc.slice(0, -2);
      ctx.fillText(desc === STATES2[state][1] ? desc : `${desc}…`, x0 + 7 * s, y + 26.5 * s);
      // market control index
      y += sbH + 11 * s;
      ctx.fillStyle = MUTED;
      ctx.font = f(6, 600);
      ctx.fillText("MARKET CONTROL INDEX", x0, y);
      y += 14 * s;
      const mv = Math.round(mciShow);
      ctx.fillStyle = mv >= 0 ? BUY : SELL;
      ctx.font = f(15, 700);
      const mtxt = `${mv >= 0 ? "+" : ""}${mv}`;
      ctx.fillText(mtxt, x0, y);
      const bx = x0 + 34 * s;
      const bwid = pw - 34 * s;
      ctx.fillStyle = TRACK;
      roundRect(ctx, bx, y - 13 * s, bwid, 4 * s, 2 * s);
      ctx.fill();
      const cx = bx + bwid / 2 + (mciShow / 100) * (bwid / 2);
      ctx.fillStyle = mv >= 0 ? BUY : SELL;
      roundRect(ctx, cx - 6 * s, y - 13.5 * s, 12 * s, 5 * s, 2.5 * s);
      ctx.fill();
      ctx.fillStyle = TXT;
      ctx.font = f(6, 500);
      ctx.fillText(mv > 15 ? "Compradores controlan" : mv < -15 ? "Vendedores controlan" : "Sin control claro", bx, y);
      // radar de 8 ejes
      y += 8 * s;
      const rad = Math.min(pw * 0.28, 31 * s * (w > 900 ? 1.35 : 1));
      const rcx = x0 + pw / 2;
      const rcy = y + rad + 6 * s;
      ctx.strokeStyle = RING;
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) {
          const a = -Math.PI / 2 + (k * Math.PI * 2) / 8;
          const rr = (rad * ring) / 3;
          k ? ctx.lineTo(rcx + Math.cos(a) * rr, rcy + Math.sin(a) * rr) : ctx.moveTo(rcx + Math.cos(a) * rr, rcy + Math.sin(a) * rr);
        }
        ctx.stroke();
      }
      const poly = (vals, col, fill) => {
        ctx.beginPath();
        vals.forEach((v, k) => {
          const a = -Math.PI / 2 + (k * Math.PI * 2) / 8;
          const xx = rcx + Math.cos(a) * rad * v;
          const yy = rcy + Math.sin(a) * rad * v;
          k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
        });
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.lineWidth = 1;
      };
      poly(radarS, SELL, "rgba(242,107,79,0.16)");
      poly(radarB, BUY, "rgba(46,196,166,0.2)");
      const AX = ["AGRESIÓN", "TRUE OFI", "DEFENSA", "ICEBERGS", "COLAS", "IMPACTO", "ACEPTACIÓN", "VELOCIDAD"];
      ctx.font = f(5.2, 600);
      ctx.fillStyle = MUTED;
      AX.forEach((lbl, k) => {
        const a = -Math.PI / 2 + (k * Math.PI * 2) / 8;
        const ca = Math.cos(a);
        ctx.textAlign = Math.abs(ca) < 0.2 ? "center" : ca > 0 ? "left" : "right";
        ctx.fillText(lbl, rcx + ca * (rad + 4 * s), rcy + Math.sin(a) * (rad + 5 * s) + 2 * s);
      });
      ctx.textAlign = "left";
      // matriz temporal
      y = rcy + rad + 12 * s;
      ctx.fillStyle = MUTED;
      ctx.font = f(6, 600);
      ctx.fillText("MATRIZ TEMPORAL", x0, y);
      y += 4 * s;
      const lblW = 30 * s;
      const cellW = (pw - lblW) / COLS.length;
      const cellH = 10 * s;
      ctx.font = f(5.2, 500, true);
      ctx.textAlign = "center";
      COLS.forEach((c, j) => ctx.fillText(c, x0 + lblW + cellW * j + cellW / 2, y + 5 * s));
      y += 7 * s;
      ROWS.forEach((rw, i) => {
        if (y + cellH > h - 16 * s) return;
        ctx.textAlign = "left";
        ctx.fillStyle = TXT;
        ctx.font = f(5.6, 500);
        ctx.fillText(rw, x0, y + 6.5 * s);
        ctx.textAlign = "center";
        ctx.font = f(5.6, 600, true);
        mat[i].forEach((v, j) => {
          const a = 0.18 + (Math.abs(v) / 99) * 0.55;
          ctx.fillStyle = v >= 0 ? `rgba(46,196,166,${a})` : `rgba(242,107,79,${a})`;
          ctx.fillRect(x0 + lblW + cellW * j + 0.5, y, cellW - 1, cellH - 1);
          ctx.fillStyle = TXT;
          ctx.fillText(`${v > 0 ? "+" : ""}${v}`, x0 + lblW + cellW * j + cellW / 2, y + 6.5 * s);
        });
        y += cellH;
      });
      ctx.textAlign = "left";
      // línea de tiempo de eventos
      y += 9 * s;
      if (y < h - 30 * s) {
        ctx.fillStyle = MUTED;
        ctx.font = f(6, 600);
        ctx.fillText("TIMELINE DE EVENTOS", x0, y);
        y += 3 * s;
        events.forEach((ev) => {
          if (y + 10 * s > h - 16 * s) return;
          y += 9 * s;
          ctx.fillStyle = ev.buy ? BUY : SELL;
          ctx.beginPath();
          ctx.arc(x0 + 2 * s, y - 2 * s, 2 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = MUTED;
          ctx.font = f(5.4, 500, true);
          ctx.fillText(hhmmss(ev.t), x0 + 6 * s, y);
          const tx0 = x0 + 9 * s + ctx.measureText("00:00:00").width;
          ctx.fillStyle = TXT;
          ctx.font = f(5.6, 500);
          let tx = ev.txt;
          const room = x0 + pw - tx0;
          while (ctx.measureText(tx).width > room && tx.length > 6) tx = tx.slice(0, -2);
          ctx.fillText(tx === ev.txt ? tx : `${tx}…`, tx0, y);
        });
      }
      // dominio de la subasta
      const dy = h - 12 * s;
      const buyPct = clamp(50 + mciShow / 6, 5, 95);
      ctx.fillStyle = BUY;
      ctx.fillRect(x0, dy, (pw * buyPct) / 100, 3 * s);
      ctx.fillStyle = SELL;
      ctx.fillRect(x0 + (pw * buyPct) / 100, dy, pw - (pw * buyPct) / 100, 3 * s);
      ctx.font = f(5.6, 600, true);
      ctx.fillStyle = BUY;
      ctx.fillText(`compra ${buyPct.toFixed(1).replace(".", ",")} %`, x0, dy + 9 * s);
      ctx.fillStyle = SELL;
      ctx.textAlign = "right";
      ctx.fillText(`${(100 - buyPct).toFixed(1).replace(".", ",")} % venta`, x0 + pw, dy + 9 * s);
      ctx.textAlign = "left";
    });
  }

  /* ───────── Los seis scripts: cada uno con su propia escena ───────── */
  function scripts() {
    const cvs = $$("canvas[data-scr]");
    const get = (k) => cvs.find((c) => Number(c.dataset.scr) === k);

    // 01 · Smart Scaling · Davinci MAG: como el indicador real, recorriendo bitcoin, Nasdaq y S&P 500
    const magPath = [
      [12, 90],
      [6, -30],
      [6, 60],
      [3, 12, "s:win"],
      [8, -115],
      [10, 25],
      [6, -12],
      [4, 14, "b:win"],
      [10, 140],
      [8, 20],
    ];
    tvScene(get(0), {
      side: "buy",
      mag: true,
      rMax: 1.3,
      view: 40,
      stats: true,
      solidButtons: true,
      statsTitle: "D A V I N C I   M A G",
      statsBig: ["1:2", "SMART SCALING · DÍA FUERTE"],
      magLines: [
        { p: 9, color: "#5ec8f2" },
        { p: 21, color: "#1e5bd8" },
        { p: 55, color: "#a3adc2" },
      ],
      script: "QuanTrade · Davinci MAG",
      tf: 5,
      t0: 8 * 60 + 30,
      dateLabel: "jue 24 Sep '26",
      revealFrom: 18,
      boxBars: 3,
      barMs: 160,
      path: magPath,
      variants: [
        { seed: 30606, symbol: "MNQZ2026 · 5 · CME", start: 30480, tick: 0.25, dec: 2, noise: 13, spread: 0, axisStep: 10, pathScale: 1 },
        { seed: 9701, symbol: "MBTZ2026 · 5 · CME", start: 97200, tick: 5, dec: 0, noise: 48, spread: 0, axisStep: 50, pathScale: 3.2 },
        { seed: 7160, symbol: "MESZ2026 · 5 · CME", start: 7120, tick: 0.25, dec: 2, noise: 3.2, spread: 0, axisStep: 5, pathScale: 0.25 },
      ],
    });

    // 02 · Nasdaq en apertura: como el indicador real (rango que se abre en embudo, SL/ENTRY/TP1-TP3 y tabla)
    tvScene(get(1), {
      seed: 28346,
      start: 28336,
      tick: 0.25,
      dec: 2,
      noise: 11,
      rMax: 0.9,
      view: 50,
      side: "sell",
      pills: true,
      stats: true,
      solidButtons: true,
      emaLine: 20,
      symbol: "MNQZ2026 · 5 · CME",
      script: "QuanTrade · Nasdaq en apertura",
      spread: 0,
      axisStep: 20,
      session: [0, 10],
      sessionColor: "rgba(242,54,69,0.10)",
      revealFrom: 16,
      boxBars: 9,
      barMs: 170,
      path: [
        [6, -18],
        [4, 34],
        [8, 22],
        [6, -38],
        [6, 30],
        [5, 40],
        [10, -6, "s:win", "cone"],
        [7, -95],
        [8, 40],
        [6, 30],
        [6, -14],
        [5, 10, "b:win"],
        [9, 70],
        [8, -10],
      ],
    });

    // 03 · S&P 500 en ventas: recreación de TradingView, solo ventas, 1:1 con stop fijo y proporciones reales
    tvScene(get(2), {
      seed: 7311,
      start: 7141,
      tick: 0.25,
      dec: 2,
      noise: 3.8,
      side: "sell",
      symbol: "MES1! · 1 · CME",
      script: "QuanTrade · S&P 500 en ventas",
      spread: 1.5,
      axisStep: 10,
      fixedR: 10,
      pathScale: 1.7,
      tf: 1,
      t0: 9 * 60 + 12,
      dateLabel: "jue 24 Sep '26",
      view: 84,
      session: [22, 112],
      revealFrom: 72,
      boxBars: 9,
      barMs: 120,
      path: [
        [14, 6],
        [16, 26],
        [10, -8],
        [8, 9],
        [18, -30],
        [4, 4, "win"],
        [12, -15],
        [6, 5, "win"],
        [10, -12],
        [6, 4, "win"],
        [8, 11],
        [12, -22],
        [5, 6, "win"],
        [14, -14],
      ],
    });

    // 04 · Oro · Davinci Gold: como el indicador real (MGC1! 15 min, punto en la señal y flecha en la vela siguiente)
    tvScene(get(3), {
      seed: 40137,
      start: 4029,
      tick: 0.1,
      dec: 1,
      noise: 3.4,
      side: "buy",
      gold: true,
      replay: true,
      solidButtons: true,
      qty: 1,
      indCount: 6,
      view: 64,
      symbol: "MGC1! · 15 · COMEX",
      script: "QuanTrade · Davinci Gold",
      spread: 0,
      axisStep: 4,
      tf: 15,
      t0: 9 * 60,
      dateLabel: "mar 17 Nov '26",
      dates: ["mar 17 Nov '26", "mié 18 Nov '26", "jue 19 Nov '26"],
      revealFrom: 34,
      barMs: 120,
      path: [
        [8, 5],
        [6, -10, "b:win"],
        [8, 13],
        [5, 7, "s:win"],
        [6, -4],
        [8, 9],
        [4, -26, "", "news:EE. UU. · Datos de empleo"],
        [3, -9, "b:win"],
        [6, 13],
        [8, -9],
        [5, -4, "b:win"],
        [8, 5],
        [6, -12, "b:win"],
        [8, 22],
        [3, 6, "s:win"],
        [8, -10],
        [8, 7],
        [4, 6, "s:win"],
        [10, 4, "", "news:Fed · Discurso del presidente"],
        [4, 7, "s:win"],
        [6, -24, "b:win"],
        [6, 28],
        [8, -5],
      ],
    });

    // 05 · Petróleo: como el indicador real (1 min, muchas velas, media lenta punteada debajo, triángulo verde y nivel)
    tvScene(get(4), {
      seed: 8331,
      start: 82.32,
      tick: 0.01,
      dec: 2,
      noise: 0.055,
      side: "buy",
      signals: true,
      dottedMA: 140,
      maOffset: 0.3,
      indCount: 7,
      view: 120,
      symbol: "CL1! · 1 · NYMEX",
      script: "QuanTrade · Petróleo",
      spread: 0.12,
      axisStep: 0.1,
      tf: 1,
      t0: 9 * 60 + 10,
      dateLabel: "mar 22 Sep '26",
      session: [40, 150],
      revealFrom: 100,
      barMs: 85,
      path: [
        [20, -0.08],
        [12, 0.5],
        [20, -0.1],
        [16, -0.2],
        [20, 0.15],
        [12, -0.08, "b:win"],
        [20, 0.45],
        [16, -0.12],
        [20, 0.55],
        [16, -0.22],
        [20, -0.08],
        [12, 0.02, "b:win"],
        [16, 0.42],
        [24, 0.06],
        [12, -0.12],
        [12, 0.2, "b:win"],
        [20, 0.08],
      ],
    });

    // Davinci Flow (sección Quant Flow): el terminal de la captura en modo claro
    const dfc = $("#dfCanvas");
    if (dfc)
      flowScene(dfc, {
        light: true,
        seed: 30777,
        start: 30777.5,
        tick: 0.25,
        dec: 2,
        noise: 4.2,
        axisStep: 5,
        view: 80,
        barMs: 380,
        clock0: 10 * 3600 + 30 * 60,
        symbol: "NQZ6 · 15s",
        market: "NQZ6 · E-mini Nasdaq-100 · CME · MBO",
      });

    // 06 · Libra: como el indicador real (GBPUSD 5 min, banda que sigue el precio y etiquetas BUY / SELL), con colores nuevos
    tvScene(get(5), {
      seed: 13384,
      start: 1.3331,
      tick: 0.00001,
      dec: 5,
      noise: 0.00042,
      side: "buy",
      tags: true,
      band: true,
      replay: true,
      noFlag: true,
      solidButtons: true,
      qty: "1K",
      indCount: 5,
      view: 110,
      symbol: "Libra esterlina/Dólar estadounidense · 5 · FXCM",
      script: "QuanTrade · Libra",
      spread: 0,
      axisStep: 0.0005,
      tf: 5,
      t0: 60,
      dateLabel: "mié 28 Oct '26",
      dates: ["mié 28 Oct '26", "jue 29 Oct '26", "vie 30 Oct '26"],
      revealFrom: 96,
      barMs: 85,
      path: [
        [16, 0.001],
        [8, 0.0012, "s:win"],
        [14, -0.002],
        [10, -0.0006],
        [20, 0.005],
        [12, -0.0008],
        [10, 0.002],
        [8, -0.0016, "b:win"],
        [16, 0.003],
        [10, 0.0014],
        [8, -0.004],
        [6, -0.001, "b:win"],
        [6, 0.0018, "s:win"],
        [14, -0.0012],
        [10, 0.0006],
        [8, -0.001, "b:win"],
        [8, 0.0006],
      ],
    });
  }

  /* ───────── Conexión viva: circuito de fondo, arranque, haces de datos y barrido de seguridad ───────── */
  function connectionFx() {
    const diag = $("#diagram");
    if (!diag) return;
    const bg = $("#diagBg");
    const msg = $("#diagMsg");
    const bar = $("#diagBar");
    const safe = $("#diagSafe");
    const sweep = $("#secSweep");
    const nodes = ["#nData", "#nQt", "#nHouse"].map((q) => $(q));
    const scanTargets = ["#nData", "#nQt", "#s1", "#s2", "#s3"].map((q) => $(q));
    nodes.forEach((n) => {
      const g = document.createElement("span");
      g.className = "nGlow";
      g.setAttribute("aria-hidden", "true");
      n.prepend(g);
    });

    // haces: una copia de cada línea con un destello que viaja
    const NS = "http://www.w3.org/2000/svg";
    const beams = () => {
      const svg = $("#wires");
      $$("path.beam", svg).forEach((b) => b.remove());
      $$("path.wire", svg).forEach((p, i) => {
        p.dataset.i = i;
        const b = document.createElementNS(NS, "path");
        b.setAttribute("d", p.getAttribute("d"));
        b.setAttribute("pathLength", "1");
        b.setAttribute("class", `beam ${p.classList.contains("wire--house") ? "beam--house" : ""} ${p.classList.contains("wire--dash") ? "beam--dash" : ""}`);
        b.dataset.i = i;
        b.style.animationDelay = `${i * 0.25}s`;
        p.after(b);
      });
      syncWires();
    };
    let stage = 0;
    const syncWires = () => {
      $$("#wires path").forEach((p) => {
        const i = Number(p.dataset.i);
        p.classList.toggle("on", (i === 0 && stage >= 2) || (i > 0 && stage >= 4));
      });
    };
    document.addEventListener("qt:wires", beams);
    beams();

    // arranque por etapas
    const STEPS = [
      { at: 0, txt: "Iniciando motor gráfico", pct: 12 },
      { at: 500, txt: "Iniciando motor gráfico", pct: 30, lit: 0 },
      { at: 1100, txt: "Conectando la data", pct: 52, wire: true },
      { at: 1700, txt: "Sincronizando gráfico", pct: 76, lit: 1 },
      { at: 2300, txt: "Transmitiendo a 1house", pct: 92, lit: 2, wires: true },
      { at: 2900, txt: "En línea", pct: 100, online: true },
    ];
    let timers = [];
    const boot = () => {
      timers.forEach(clearTimeout);
      timers = [];
      stage = 0;
      diag.classList.remove("online");
      const s2 = $("#s2");
      if (s2) {
        s2.classList.remove("done");
        $("#s2t").textContent = "BTC, NQ, ES, oro, petróleo y libra";
      }
      nodes.forEach((n) => n.classList.remove("lit"));
      syncWires();
      STEPS.forEach((st, k) => {
        timers.push(
          setTimeout(() => {
            msg.textContent = st.txt;
            bar.style.width = `${st.pct}%`;
            if (st.lit !== undefined) nodes[st.lit].classList.add("lit");
            if (st.wire) stage = 2;
            if (st.wires) stage = 4;
            if (st.online) diag.classList.add("online");
            syncWires();
          }, reduced ? 0 : st.at),
        );
      });
    };
    whenVisible(diag, boot, () => {
      timers.forEach(clearTimeout);
    }, "-25% 0px");

    // circuito de fondo con pulsos de luz
    if (bg) {
      const r = rng(77);
      let traces = [];
      let lastW = 0;
      const makeTraces = (w, h) => {
        traces = [];
        const step = 28;
        for (let k = 0; k < 26; k++) {
          let x = Math.round((r() * w) / step) * step;
          let y = Math.round((r() * h) / step) * step;
          const pts = [[x, y]];
          for (let s2 = 0; s2 < 4; s2++) {
            if (s2 % 2 === 0) x = Math.max(0, Math.min(w, x + (r() > 0.5 ? 1 : -1) * step * (2 + Math.floor(r() * 6))));
            else y = Math.max(0, Math.min(h, y + (r() > 0.5 ? 1 : -1) * step * (1 + Math.floor(r() * 3))));
            pts.push([x, y]);
          }
          let len = 0;
          for (let q = 1; q < pts.length; q++) len += Math.abs(pts[q][0] - pts[q - 1][0]) + Math.abs(pts[q][1] - pts[q - 1][1]);
          traces.push({ pts, len, speed: 60 + r() * 90, off: r() * 1000, green: r() > 0.7 });
        }
      };
      const at = (tr, d) => {
        for (let q = 1; q < tr.pts.length; q++) {
          const [x0, y0] = tr.pts[q - 1];
          const [x1, y1] = tr.pts[q];
          const sl = Math.abs(x1 - x0) + Math.abs(y1 - y0);
          if (d <= sl) return [x0 + ((x1 - x0) * d) / (sl || 1), y0 + ((y1 - y0) * d) / (sl || 1)];
          d -= sl;
        }
        return tr.pts[tr.pts.length - 1];
      };
      loop(bg, (now) => {
        const { ctx, w, h } = fit(bg);
        if (Math.abs(w - lastW) > 2) {
          lastW = w;
          makeTraces(w, h);
        }
        ctx.clearRect(0, 0, w, h);
        const on = diag.classList.contains("online") ? 1 : 0.45;
        // puntos de la placa
        ctx.fillStyle = "rgba(229, 83, 74,0.07)";
        for (let x = 14; x < w; x += 28) for (let y = 14; y < h; y += 28) ctx.fillRect(x, y, 1.5, 1.5);
        traces.forEach((tr) => {
          ctx.strokeStyle = tr.green ? "rgba(47,208,106,0.08)" : "rgba(229, 83, 74,0.08)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          tr.pts.forEach(([x, y], q) => (q ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
          const d = ((now / 1000) * tr.speed + tr.off) % (tr.len + 120);
          if (d > tr.len) return;
          for (let s2 = 0; s2 < 10; s2++) {
            const [x, y] = at(tr, Math.max(0, d - s2 * 4));
            ctx.fillStyle = tr.green ? `rgba(47,208,106,${(0.5 - s2 * 0.05) * on})` : `rgba(229, 83, 74,${(0.55 - s2 * 0.055) * on})`;
            ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
          }
        });
      });
    }

    // barrido de seguridad: marca cada parte como verificada cuando lo cruza
    if (sweep) {
      const seen = new Map();
      loop(sweep, () => {
        if (!diag.classList.contains("online")) return;
        const sx = sweep.getBoundingClientRect().left;
        let any = false;
        scanTargets.forEach((el) => {
          if (!el) return;
          const rc = el.getBoundingClientRect();
          if (rc.width && sx >= rc.left && sx <= rc.right) {
            any = true;
            if (!seen.get(el)) {
              seen.set(el, true);
              el.classList.remove("scanned");
              void el.offsetWidth;
              el.classList.add("scanned");
            }
          } else seen.set(el, false);
        });
        safe.textContent = any ? "Verificando conexión" : "Conexión segura";
      });
    }
  }

  /* Presentar con el teclado: flechas, Av Pág / Re Pág y espacio saltan de sección en sección */
  function slides() {
    const secs = $$("main > section");
    const top = (el) => el.getBoundingClientRect().top + scrollY;
    addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
      const back = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      const fwd = !back && (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ");
      if (!fwd && !back) return;
      e.preventDefault();
      const y = scrollY;
      let target = null;
      if (fwd) target = secs.find((el) => top(el) > y + 12);
      else target = secs.slice().reverse().find((el) => top(el) < y - 12);
      const dest = target ? top(target) : fwd ? document.documentElement.scrollHeight : 0;
      scrollTo({ top: Math.max(0, dest), behavior: reduced ? "auto" : "smooth" });
    });
  }

  splitHeads();
  slides();
  connectionFx();
  scripts();
  const player = $("#liveCanvas");
  if (player) runTerminal(player, market({ seed: 1015, price: 21640, vol: 0.0007, tick: 0.25, n: 64 }), { accent: C.blue2, fmt: fmtP(2), levels: true, labels: true }, 170);
  minis();
  connection();
  adjust();
  flow();
  gold();
  standard();
})();
