// Turns the two claim records into a step-by-step walkthrough.
// Without JavaScript, both records are shown in full.
(() => {
  const claims = { a: document.getElementById("claim-a"), b: document.getElementById("claim-b") };
  const picks = [...document.querySelectorAll("#pick button")];
  const next = document.getElementById("next");
  const reset = document.getElementById("reset");
  const progress = document.getElementById("progress");
  const shown = { a: 1, b: 1 };
  document.querySelectorAll(".bytes b").forEach((b) => b.style.setProperty("--n", [...b.parentNode.children].indexOf(b)));
  let current = "a";

  function draw(isNew) {
    for (const [name, record] of Object.entries(claims)) record.hidden = name !== current;
    for (const b of picks) b.setAttribute("aria-pressed", String(b.dataset.claim === current));
    const steps = [...claims[current].querySelectorAll("li")];
    const n = shown[current];
    steps.forEach((li, i) => {
      li.classList.toggle("wait", i >= n);
      li.classList.toggle("just", isNew && i === n - 1);
    });
    const title = steps[n - 1].querySelector("h4").textContent;
    progress.textContent = `Step ${n} of ${steps.length}: ${title}`;
    const done = n === steps.length;
    next.textContent = done ? (current === "a" ? "See the other claim" : "See the first claim") : "Next step";
    reset.disabled = n === 1;
  }

  picks.forEach((b) => b.addEventListener("click", () => { current = b.dataset.claim; draw(false); }));
  next.addEventListener("click", () => {
    if (shown[current] < claims[current].querySelectorAll("li").length) {
      shown[current] += 1;
      draw(true);
      claims[current].querySelectorAll("li")[shown[current] - 1].scrollIntoView({ block: "nearest" });
    } else {
      current = current === "a" ? "b" : "a";
      shown[current] = 1;
      draw(false);
      document.getElementById("pick").scrollIntoView({ block: "nearest" });
    }
  });
  reset.addEventListener("click", () => { shown[current] = 1; draw(false); next.focus(); });

  document.getElementById("pick").hidden = false;
  document.getElementById("controls").hidden = false;
  draw(false);
})();

const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Hero: a small, invented case that plays in a loop.
(() => {
  const CLAIMS = [
    { text: "transfer-plan.docx was deleted", ok: true, why: "the file record is marked unused", at: [37, 38, 39, 40] },
    { text: "Photo taken on 14 March", ok: false, why: "the camera recorded 17 March", at: [151, 152, 153] },
    { text: "Picture is on the lab's hash list", ok: true, why: "the hashes are equal", at: [98, 99, 100, 101, 102] },
    { text: "backup.zip is in /Users/mara", ok: false, why: "no record has that path", at: [203, 204] },
  ];
  const COLS = 28, ROWS = 9, N = COLS * ROWS;
  // Length of each phase in seconds: read, propose, verify, verdict.
  const T = [1.9, 3.1, 5.0, 7.8];
  const $ = (id) => document.getElementById(id);
  const canvas = $("disk"), ctx = canvas.getContext("2d"), box = $("live-claim"), chain = $("live-chain"), button = $("live-pause");
  // A fixed pattern, so that the disk looks the same on every visit.
  const used = Array.from({ length: N }, (_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1);
  let i = 0, t = 0, phase = -1, last = 0, paused = calm.matches, visible = true, frame = 0;

  function link() {
    const li = document.createElement("li");
    li.className = "new";
    li.textContent = Array.from({ length: 8 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
    chain.append(li);
    while (chain.children.length > 6) chain.firstChild.remove();
  }

  function enter(p) {
    const c = CLAIMS[i];
    phase = p;
    if (p === 0) {
      box.className = "live-claim open";
      $("live-who").textContent = "AI agent is reading";
      $("live-text").textContent = "";
      $("live-state").textContent = "";
      $("disk-cap").textContent = "Disk image";
    } else if (p === 1) {
      $("live-who").textContent = "AI agent proposes";
      $("live-state").textContent = "Unverified";
      link();
    } else if (p === 2) {
      $("live-text").textContent = c.text;
      $("live-who").textContent = "Verifier goes back to the evidence";
      $("live-state").textContent = "Checking with separate code";
      link();
    } else {
      $("live-seal").src = document.querySelector(c.ok ? ".verdict.ok img" : ".verdict.no img").src;
      box.className = `live-claim hit ${c.ok ? "ok" : "no"}`;
      $("live-who").textContent = "Verdict";
      $("live-state").textContent = `${c.ok ? "Confirmed" : "Refuted"}: ${c.why}`;
      link();
    }
  }

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, r = devicePixelRatio || 1;
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const c = CLAIMS[i], cw = w / COLS, ch = h / ROWS;
    const sweep = Math.min(1, t / T[0]) * (COLS + 6);
    const check = Math.max(0, Math.min(1, (t - T[1]) / (T[2] - T[1] - 0.5)));
    for (let k = 0; k < N; k++) {
      const x = k % COLS, y = Math.floor(k / COLS), hit = c.at.includes(k);
      const glow = t < T[0] ? Math.max(0, 1 - Math.abs(sweep - x - 1) / 4) : 0;
      const base = Math.abs(used[k]) > 0.42 ? 0.3 : 0.1;
      ctx.globalAlpha = Math.min(1, base + glow * 0.7);
      ctx.fillStyle = "#7FB2F5";
      if (hit && (t >= T[0] || sweep > x + 1)) ctx.globalAlpha = 1;
      if (hit && phase >= 2 && check > 0.75) ctx.fillStyle = phase === 3 ? (c.ok ? "#5FD0BF" : "#F2A07B") : "#fff";
      ctx.fillRect(x * cw + 1.5, y * ch + 1.5, cw - 3, ch - 3);
    }
    ctx.globalAlpha = 1;
    if (phase >= 2) {
      // The verifier's frame closes in on the sectors that the claim is about.
      const x0 = (c.at[0] % COLS) * cw, y0 = Math.floor(c.at[0] / COLS) * ch, x1 = x0 + c.at.length * cw, y1 = y0 + ch;
      const e = 1 - Math.pow(1 - Math.min(1, check / 0.75), 3), g = 4 * e;
      const L = (x0 - g) * e + 2 * (1 - e), U = (y0 - g) * e + 2 * (1 - e);
      const R = (x1 + g) * e + (w - 2) * (1 - e), D = (y1 + g) * e + (h - 2) * (1 - e);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.strokeRect(L, U, R - L, D - U);
    }
  }

  function tick(now) {
    frame = 0;
    if (paused || !visible) return;
    t += Math.min(0.1, (now - last) / 1000);
    last = now;
    if (t >= T[3]) { t = 0; i = (i + 1) % CLAIMS.length; }
    const p = t < T[0] ? 0 : t < T[1] ? 1 : t < T[2] ? 2 : 3;
    if (p !== phase) enter(p);
    if (p === 1) $("live-text").textContent = CLAIMS[i].text.slice(0, Math.ceil(((t - T[0]) / 0.75) * CLAIMS[i].text.length));
    draw();
    frame = requestAnimationFrame(tick);
  }
  function go() {
    button.textContent = paused ? "Play" : "Pause";
    if (!paused && visible && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  button.hidden = false;
  button.addEventListener("click", () => { paused = !paused; go(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; go(); }).observe($("live"));
  addEventListener("resize", draw);
  if (paused) { t = T[2] + 1; phase = 3; box.className = "live-claim ok"; }
  draw();
  go();
})();

// The steps of a case draw themselves once, when they come into view.
(() => {
  const steps = document.getElementById("steps");
  if (calm.matches) return;
  steps.classList.add("armed");
  const watch = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    steps.classList.add("run");
    watch.disconnect();
  }, { threshold: 0.3 });
  watch.observe(steps);
})();

// A working miniature of the ledger's hash chain.
(() => {
  // SHA-256, written out because crypto.subtle is missing on pages without HTTPS.
  function sha256(text) {
    const rot = (x, n) => (x >>> n) | (x << (32 - n));
    const K = [], H = [];
    for (let n = 2; K.length < 64; n++) {
      let prime = true;
      for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
      if (!prime) continue;
      const bits = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
      if (H.length < 8) H.push(bits(Math.sqrt(n)));
      K.push(bits(Math.cbrt(n)));
    }
    const data = new TextEncoder().encode(text);
    const size = ((data.length + 8) >> 6 << 6) + 64;
    const view = new DataView(new ArrayBuffer(size));
    data.forEach((b, n) => view.setUint8(n, b));
    view.setUint8(data.length, 0x80);
    view.setUint32(size - 4, data.length * 8);
    for (let o = 0; o < size; o += 64) {
      const w = Array.from({ length: 16 }, (_, n) => view.getInt32(o + n * 4));
      let [a, b, c, d, e, f, g, h] = H;
      for (let n = 0; n < 64; n++) {
        if (n >= 16) {
          const x = w[n - 15], y = w[n - 2];
          w[n] = (w[n - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + w[n - 7] + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10))) | 0;
        }
        const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[n] + w[n]) | 0;
        const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        [h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
      }
      [a, b, c, d, e, f, g, h].forEach((x, n) => { H[n] = (H[n] + x) | 0; });
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }
  window.sealhoundSha256 = sha256;

  const inputs = [...document.querySelectorAll("#chain input")];
  const original = inputs.map((x) => x.value);
  const msg = document.getElementById("forge-msg");
  const edit = document.getElementById("forge-edit"), cover = document.getElementById("forge-cover"), reset = document.getElementById("forge-reset");
  const signed = document.getElementById("signed"), signedText = document.getElementById("signed-text"), seal = signed.querySelector("img");
  const okSeal = seal.src, badSeal = document.querySelector(".verdict.no img").src;
  const compute = () => inputs.reduce((h, x) => [...h, sha256((h.at(-1) || "") + x.value)], []);
  let hashes = compute();
  const signature = hashes.at(-1);

  function check() {
    let broken = -1;
    inputs.forEach((input, n) => {
      const good = sha256((hashes[n - 1] || "") + input.value) === hashes[n];
      const li = input.parentElement;
      if (!good && broken < 0) broken = n;
      const after = good && broken >= 0;
      li.classList.toggle("bad", !good);
      li.classList.toggle("after", after);
      li.querySelector("output").innerHTML = `<span>Hash ${hashes[n].slice(0, 12)}</span><span class="st">${!good ? "Doesn't match its text" : after ? "Follows a broken entry" : "Matches"}</span>`;
    });
    const signatureOk = broken < 0 && hashes.at(-1) === signature;
    signed.classList.toggle("bad", !signatureOk);
    seal.src = signatureOk ? okSeal : badSeal;
    signedText.textContent = signatureOk ? "Signed over the last hash" : broken >= 0 ? "Covers a record that has been changed" : "Doesn't match the last hash";
    msg.textContent = broken >= 0
      ? `Caught. Entry ${broken + 1} no longer matches its hash, so nothing from there on can be relied on. A forger would now recompute every hash. Try it: cover it up.`
      : signatureOk ? "The record is intact, and the signature matches it."
      : "Every hash matches again, but the examiner signed the original record. Without the examiner's private key, the forger can't sign the new one. Still caught.";
    cover.disabled = broken < 0;
    reset.disabled = signatureOk;
  }
  inputs.forEach((x) => x.addEventListener("input", check));
  edit.addEventListener("click", () => {
    inputs[2].value = inputs[2].value === "Verifier confirms the claim" ? original[2] : "Verifier confirms the claim";
    check();
  });
  cover.addEventListener("click", () => { hashes = compute(); check(); });
  reset.addEventListener("click", () => { inputs.forEach((x, n) => { x.value = original[n]; }); hashes = compute(); check(); });
  document.getElementById("forge-actions").hidden = false;
  check();
})();
