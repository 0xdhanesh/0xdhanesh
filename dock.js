const characters = [
  ["Violet", "Kaisel", "kaisel.png", "A shadow dragon with obsidian scales and wings lit by violet flame."],
  ["Shadow", "0xdhanesh", "0xdhanesh-fantasy.png", "An armored commander carrying a greatsword that glows in the dark."],
  ["Crimson-Eyed", "Bellion", "bellion.png", "Crimson eyes burn beneath the helm of this shadow knight."],
  ["Crimson", "Igris", "igris.png", "A knight wrapped in dark armor and streaks of crimson."],
  ["Scarlet", "Kurapika", "kurapika.png", "Kurapika draws a scarlet chain into a sweeping strike."],
  ["Shadow", "Beru", "beru.png", "Beru, the shadow ant warrior, stands poised with his claws raised."]
];

const dock = document.querySelector("#dock");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const springs = characters.map(() => ({ scale: 1, velocity: 0, target: 1 }));
let frame = 0;
let previousTime = 0;
let touchId = null;
let hot = -1;

function select(index) {
  const [first, last, file, description] = characters[index];
  const emphasis = document.createElement("em");
  emphasis.textContent = last;
  document.querySelector("#name").replaceChildren(first + " ", emphasis);
  const portrait = document.querySelector("#portrait");
  portrait.src = "assets/" + file;
  portrait.alt = first + " " + last;
  document.querySelector("#description").textContent = description;
  document.querySelector("#number").textContent = String(index + 1).padStart(2, "0");
  buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
}

const buttons = characters.map(([first, last, file], index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "item";
  button.setAttribute("aria-label", first + " " + last);
  button.setAttribute("aria-pressed", String(index === 0));
  const icon = new Image();
  icon.src = "assets/" + file;
  icon.alt = "";
  const tip = document.createElement("span");
  tip.className = "tip";
  tip.textContent = first + " " + last;
  tip.setAttribute("aria-hidden", "true");
  button.append(icon, tip);
  button.addEventListener("click", event => {
    if (event.pointerType !== "touch" && event.pointerType !== "pen") select(index);
  });
  button.addEventListener("focus", () => { if (button.matches(":focus-visible")) aim(index); });
  dock.append(button);
  return button;
});

function draw(time) {
  const dt = Math.min((time - previousTime) / 1000, 1 / 40);
  previousTime = time;
  const width = buttons[0].offsetWidth;
  let totalExtra = 0;
  let moving = false;
  for (const spring of springs) {
    const delta = spring.target - spring.scale;
    if (reducedMotion.matches || (Math.abs(delta) < .001 && Math.abs(spring.velocity) < .01)) {
      spring.scale = spring.target;
      spring.velocity = 0;
    } else {
      spring.velocity += (300 * delta - 29 * spring.velocity) * dt;
      spring.scale += spring.velocity * dt;
      moving = true;
    }
    totalExtra += width * (spring.scale - 1);
  }
  let left = -totalExtra / 2;
  buttons.forEach((button, index) => {
    const scale = springs[index].scale;
    const extra = width * (scale - 1);
    button.style.setProperty("--scale", scale);
    button.style.setProperty("--shift", (left + extra / 2) + "px");
    button.style.setProperty("--lift", (button.offsetHeight * (scale - 1)) + "px");
    left += extra;
  });
  frame = moving ? requestAnimationFrame(draw) : 0;
}

function aim(position, strength = 1) {
  hot = position === null ? -1 : Math.round(position);
  buttons.forEach((button, i) => {
    const distance = position === null ? 2 : Math.min(Math.abs(i - position), 2);
    const influence = (1 + Math.cos(distance * Math.PI / 2)) / 2;
    springs[i].target = 1 + influence * strength * (innerWidth <= 650 ? .46 : .68);
    button.classList.toggle("hot", i === hot);
  });
  if (!frame) {
    previousTime = performance.now();
    frame = requestAnimationFrame(draw);
  }
}

function track(event, touching = false) {
  const bounds = dock.getBoundingClientRect();
  const centers = buttons.map(button => {
    const box = button.getBoundingClientRect();
    return box.left + box.width / 2;
  });
  if (!touching && (event.clientX < bounds.left - 12 || event.clientX > bounds.right + 12 ||
      event.clientY < bounds.top - 48 || event.clientY > bounds.bottom + 8)) {
    if (hot !== -1) aim(null);
    return;
  }
  const right = centers.findIndex(center => center >= event.clientX);
  let position = 0;
  if (right < 0) position = centers.length - 1;
  else if (right > 0) position = right - 1 + (event.clientX - centers[right - 1]) / (centers[right] - centers[right - 1]);
  const verticalDistance = Math.max(0, bounds.top - event.clientY, event.clientY - bounds.bottom);
  aim(position, touching ? 1 : 1 - verticalDistance / 56);
}

window.addEventListener("pointermove", event => {
  if (event.pointerType === "mouse" && touchId === null) track(event);
  else if (event.pointerId === touchId) track(event, true);
});
dock.addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse" || touchId !== null) return;
  touchId = event.pointerId;
  dock.setPointerCapture(touchId);
  track(event, true);
});
dock.addEventListener("pointerup", event => {
  if (event.pointerId !== touchId) return;
  track(event, true);
  select(hot);
});
dock.addEventListener("lostpointercapture", event => {
  if (event.pointerId === touchId) { touchId = null; aim(null); }
});
window.addEventListener("pointerout", event => {
  if (!event.relatedTarget && touchId === null) aim(null);
});
dock.addEventListener("focusout", event => {
  if (!dock.contains(event.relatedTarget)) aim(null);
});
