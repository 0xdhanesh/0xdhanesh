// Each selection owns one short-lived overlay. A new selection interrupts it.
let currentEffect;
const roarImage = new Image();
roarImage.src = "assets/beru-roar.jpg";

function paintFire(ctx, width, height, progress) {
  const rise = Math.min(1, progress / .48);
  const lift = Math.max(0, (progress - .62) / .38);
  const base = height * (1.05 - lift * 1.4);
  const colors = ["#55218b", "#9236d3", "#c865fa", "#f4beff"];
  colors.forEach((color, layer) => {
    const span = width / 12;
    const depth = height * rise * (1.35 - layer * .20);
    const gradient = ctx.createLinearGradient(0, base - depth, 0, base + 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, layer === 3 ? "#8229ba" : color);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-span, base);
    for (let i = -1; i <= 12; i++) {
      const x = (i + layer * .18) * span;
      const phase = i * 2.4 + progress * 17 + layer;
      const tip = base - depth * (1 + .19 * Math.sin(phase));
      const curl = span * .65 * Math.cos(phase);
      ctx.lineTo(x, base - depth * .6);
      ctx.bezierCurveTo(x, tip + depth * .2, x + span * .55 + curl, tip + depth * .3, x + span * .55 + curl, tip);
      ctx.bezierCurveTo(x + span * .4, tip + depth * .28, x + span, tip + depth * .2, x + span, base - depth * .6);
    }
    ctx.lineTo(width + span, base);
    ctx.closePath();
    ctx.fill();
  });
}

function paintChains(ctx, width, height, progress) {
  const reach = Math.min(1, progress / .36, (1 - progress) / .32);
  const eased = 1 - (1 - reach) ** 3;
  const step = Math.max(12, Math.min(width, height) * .027);
  ctx.fillStyle = "rgba(34, 9, 28, .48)";
  ctx.fillRect(0, 0, width, height);
  for (let strand = 0; strand < 10; strand++) {
    const angle = strand * Math.PI / 5 + .17;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const edge = Math.min(width / (2 * Math.abs(dx)), height / (2 * Math.abs(dy))) + step;
    ctx.save();
    ctx.translate(width / 2 + dx * edge, height / 2 + dy * edge);
    ctx.rotate(angle + Math.PI);
    const length = edge * (.83 + .15 * Math.sin(strand * 3)) * eased;
    for (let x = length, link = 0; x > -step; x -= step, link++) {
      const y = Math.sin(x / edge * Math.PI) * step * Math.sin(strand + progress * 8);
      ctx.beginPath();
      ctx.ellipse(x, y, step * .8, step * (link % 2 ? .16 : .39), 0, 0, 2 * Math.PI);
      ctx.strokeStyle = "#721e36";
      ctx.lineWidth = step * .33;
      ctx.stroke();
      ctx.strokeStyle = "#edc4c7";
      ctx.lineWidth = step * .14;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function playProjectEffect(name, portraitURL) {
  currentEffect?.abort();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const controller = new AbortController();
  currentEffect = controller;
  const layer = document.createElement("div");
  layer.className = "project-effect " + name.toLowerCase();
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  let frame;
  controller.signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    layer.remove();
    currentEffect = null;
  }, { once: true });

  const paint = { Kaisel: paintFire, Kurapika: paintChains }[name];
  let canvas, ctx;
  if (paint) {
    canvas = document.createElement("canvas");
    layer.append(canvas);
    ctx = canvas.getContext("2d");
  } else {
    const figure = new Image();
    figure.alt = "";
    figure.src = name === "Beru" ? roarImage.src : portraitURL;
    layer.append(figure);
  }
  const start = performance.now();
  function render(time) {
    const progress = Math.min(1, Math.max(0, (time - start) / 1650));
    if (progress === 1) { controller.abort(); return; }
    layer.style.opacity = Math.min(1, progress / .09, (1 - progress) / .21);
    if (ctx) {
      const width = layer.clientWidth, height = layer.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      paint(ctx, width, height, progress);
    }
    frame = requestAnimationFrame(render);
  }
  render(start);
}
