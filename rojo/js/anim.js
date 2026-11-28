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
    // Canal: velas en vivo
    const live = $('canvas[data-mini="live"]');
    if (live) {
      const r = rng(5);
      const bars = [];
      let p = 50;
      for (let i = 0; i < 160; i++) {
        const o = p;
        const c = clamp(p + (r() - 0.48) * 4, 20, 80);
        bars.push({ o, c, h: Math.max(o, c) + r() * 2, l: Math.min(o, c) - r() * 2 });
        p = c;
      }
      let off = 0;
      let last = 0;
      loop(live, (now) => {
        const { ctx, w, h } = fit(live);
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        off += dt * 2.2;
        ctx.clearRect(0, 0, w, h);
        const vis = 30;
        const cw = w / vis;
        const s = Math.floor(off) % 120;
        const fr = off % 1;
        const sl = bars.slice(s, s + vis + 1);
        const lo = Math.min(...sl.map((b) => b.l)) - 3;
        const hi = Math.max(...sl.map((b) => b.h)) + 3;
        const Y = (v) => 6 + (1 - (v - lo) / (hi - lo)) * (h - 12);
        sl.forEach((b, i) => {
          const x = i * cw - fr * cw + cw / 2;
          ctx.strokeStyle = ctx.fillStyle = b.c >= b.o ? C.buy : C.sell;
          ctx.beginPath();
          ctx.moveTo(x, Y(b.h));
          ctx.lineTo(x, Y(b.l));
          ctx.stroke();
          ctx.fillRect(x - cw * 0.3, Y(Math.max(b.o, b.c)), cw * 0.6, Math.max(1, Math.abs(Y(b.o) - Y(b.c))));
        });
        const lb = sl[sl.length - 2];
        ctx.strokeStyle = "rgba(245,243,255,0.7)";
        ctx.beginPath();
        ctx.moveTo(0, Y(lb.c));
        ctx.lineTo(w, Y(lb.c));
        ctx.stroke();
      });
    }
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
      const path = $$("#wires path")[2];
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

  /* ───────── Los seis scripts: cada uno con su gráfico en bucle ───────── */
  function scripts() {
    const ACC = [C.blue2, C.blue1, "#e5e5e6", C.amber, "#C9CED6", "#9AA7FF"];
    $$("canvas[data-scr]").forEach((cv) => {
      const k = Number(cv.dataset.scr);
      const r = rng(300 + k * 17);
      const bars = [];
      let p = 50;
      const amp = [3, 2.6, 3.4, 3, 2.4, 2][k];
      for (let i = 0; i < 40; i++) {
        const o = p;
        const c = p + Math.sin(i / (3.2 + k * 0.9) + k) * amp * 0.9 + (r() - 0.5) * amp - (k === 2 && i > 18 ? amp * 0.6 : 0) + (k === 1 && i > 8 && i < 16 ? amp * 0.8 : 0);
        bars.push({ o, c, h: Math.max(o, c) + r() * amp * 0.6, l: Math.min(o, c) - r() * amp * 0.6 });
        p = c;
      }
      const sig = 22 + (k % 3) * 3;
      const dir = k === 2 ? -1 : k === 1 ? 1 : bars[sig + 1].c > bars[sig].c ? 1 : -1;
      const offset = k * 0.7;
      loop(cv, (now) => {
        const { ctx, w, h } = fit(cv);
        const t = reduced ? 5 : (now / 1000 + offset) % 6;
        ctx.clearRect(0, 0, w, h);
        const n = Math.min(bars.length, Math.floor(lerp(6, bars.length, clamp(t / 4.2, 0, 1))));
        const vis = bars.slice(0, n);
        const lo = Math.min(...bars.map((b) => b.l)) - 2;
        const hi = Math.max(...bars.map((b) => b.h)) + 2;
        const Y = (v) => 10 + (1 - (v - lo) / (hi - lo)) * (h - 20);
        const cw = w / bars.length;
        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        for (let g = 1; g < 4; g++) {
          ctx.beginPath();
          ctx.moveTo(0, (h / 4) * g);
          ctx.lineTo(w, (h / 4) * g);
          ctx.stroke();
        }
        if (k === 1) {
          // la apertura del Nasdaq
          const xo = 8 * cw;
          ctx.strokeStyle = "rgba(229, 83, 74,0.7)";
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(xo, 4);
          ctx.lineTo(xo, h - 4);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = `700 10px ${FONT}`;
          ctx.fillStyle = "rgba(229, 83, 74,0.9)";
          ctx.textAlign = "left";
          ctx.fillText("09:30", xo + 4, 14);
        }
        if (k === 2) {
          ctx.font = `700 10px ${FONT}`;
          ctx.fillStyle = "rgba(239,68,68,0.9)";
          ctx.textAlign = "left";
          ctx.fillText("Ventas", 6, 14);
        }
        vis.forEach((b, i) => {
          const x = i * cw + cw / 2;
          ctx.strokeStyle = ctx.fillStyle = b.c >= b.o ? C.buy : C.sell;
          ctx.beginPath();
          ctx.moveTo(x, Y(b.h));
          ctx.lineTo(x, Y(b.l));
          ctx.stroke();
          ctx.fillRect(x - cw * 0.3, Y(Math.max(b.o, b.c)), cw * 0.6, Math.max(1, Math.abs(Y(b.o) - Y(b.c))));
        });
        // línea del indicador, en el color del mercado
        ctx.strokeStyle = ACC[k];
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        let m = vis.length ? vis[0].c : 0;
        vis.forEach((b, i) => {
          m = lerp(m, b.c, 0.25);
          const x = i * cw + cw / 2;
          i ? ctx.lineTo(x, Y(m)) : ctx.moveTo(x, Y(m));
        });
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1;
        if (n > sig) {
          const xs = sig * cw + cw / 2;
          const a = ease((t - (sig / bars.length) * 4.2) / 0.5);
          ctx.globalAlpha = a;
          ctx.fillStyle = dir > 0 ? C.buy : C.sell;
          const yb = dir > 0 ? Y(bars[sig].l) + 6 : Y(bars[sig].h) - 6;
          ctx.beginPath();
          ctx.moveTo(xs, yb + (dir > 0 ? -4 : 4));
          ctx.lineTo(xs + 5, yb + (dir > 0 ? 5 : -5));
          ctx.lineTo(xs - 5, yb + (dir > 0 ? 5 : -5));
          ctx.fill();
          if (k === 0) {
            const e = bars[sig].c;
            const rk = Math.abs(bars[sig].c - bars[sig].o) + amp;
            [
              [e, "#F5F3FF", []],
              [e - dir * rk, C.sell, [3, 3]],
              [e + dir * rk, "#FB7701", [2, 3]],
              [e + dir * rk * 1.9, "#FB7701", [2, 3]],
              [e + dir * rk * 3, "#FB7701", [2, 3]],
            ].forEach(([v, col, d]) => {
              ctx.strokeStyle = col;
              ctx.setLineDash(d);
              ctx.beginPath();
              ctx.moveTo(xs, Y(v));
              ctx.lineTo(w - 4, Y(v));
              ctx.stroke();
            });
            ctx.setLineDash([]);
          }
          ctx.globalAlpha = 1;
        }
      });
    });
  }

  splitHeads();
  scripts();
  minis();
  connection();
  adjust();
  flow();
  gold();
  standard();
})();
