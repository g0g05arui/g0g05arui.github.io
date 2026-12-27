// Opposite faces are paired: 1/6, 2/5 and 3/4.
const scene = document.querySelector(".dice");
const {sin, cos} = Math;
const dots = [
  [[0, 0]],
  [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]],
  [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
  [[-1,-1],[1,1]],
  [[-1,-1],[1,-1],[-1,1],[1,1]],
  [[-1,-1],[0,0],[1,1]]
];

const tiles = Array.from({length: 36}, (_, i) =>
  `<rect x="${i%6 + .022}" y="${Math.floor(i/6) + .022}" width=".956" height=".956" rx=".09" fill="white"/>`
).join("");
const faces = dots.map(points => {
  const face = document.createElementNS(scene.namespaceURI, "g");
  face.innerHTML = `<rect width="6" height="6" rx=".09"/>${tiles}` +
    points.map(([x,y]) => `<circle cx="${3+x*1.6}" cy="${3+y*1.6}" r=".55" stroke="white" stroke-width=".08"/>`).join("");
  scene.append(face);
  return face;
});

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let frame, axes, lift;
function draw() {
  const [right, down, front] = axes;
  const planes = [[right, front, down], [right, down, front], [front, down, right]];
  faces.forEach((face, i) => {
    const [u, v, normal] = planes[Math.floor(i/2)];
    const sign = i === 0 || i === 3 || i === 5 ? -1 : 1;
    face.style.display = normal[2] * sign > 0 ? "" : "none";
    const x = 270 + 131 * sign * normal[0];
    const y = 239 + lift + 131 * sign * normal[1];
    face.setAttribute("transform", `translate(${x} ${y}) scale(${262/6}) matrix(${u[0]} ${u[1]} ${v[0]} ${v[1]} 0 0) translate(-3 -3)`);
  });
}

function animate(time) {
  const t = time / 3000;
  const yaw = Math.PI / 4 + .12 * sin(t);
  const pitch = Math.asin(1 / Math.sqrt(3)) + .08 * sin(2*t);
  axes = [
    [cos(yaw), sin(yaw)*sin(pitch), sin(yaw)*cos(pitch)],
    [0, cos(pitch), -sin(pitch)],
    [-sin(yaw), cos(yaw)*sin(pitch), cos(yaw)*cos(pitch)]
  ];
  lift = 9 * sin(2*t);
  draw();
  if (!reduced.matches) frame = requestAnimationFrame(animate);
}
function reset() {
  cancelAnimationFrame(frame);
  animate(0);
}
reduced.onchange = reset;
reset();

// Rotate about screen axes so dragging stays intuitive even upside down.
function rotate(dx, dy) {
  cancelAnimationFrame(frame);
  axes = axes.map(([x, y, z]) => {
    const depth = z*cos(dx) - x*sin(dx);
    return [x*cos(dx) + z*sin(dx), y*cos(dy) + depth*sin(dy), depth*cos(dy) - y*sin(dy)];
  });
  draw();
}

let drag, lastTap;
scene.addEventListener("pointerdown", e => {
  if (drag || e.button !== 0) return;
  scene.setPointerCapture(e.pointerId);
  drag = {id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0};
});
scene.addEventListener("pointermove", e => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag.distance += Math.hypot(dx, dy);
  drag.x = e.clientX;
  drag.y = e.clientY;
  const sensitivity = 5 / scene.clientWidth;
  if (drag.distance > 3) rotate(dx * sensitivity, dy * sensitivity);
});
scene.addEventListener("pointerup", e => {
  if (drag?.id !== e.pointerId) return;
  if (drag.distance < 4) {
    if (lastTap && e.timeStamp - lastTap.time < 400 &&
        Math.hypot(drag.x - lastTap.x, drag.y - lastTap.y) < 30) {
      reset();
      lastTap = null;
    } else lastTap = {...drag, time: e.timeStamp};
  } else lastTap = null;
  drag = null;
});
scene.addEventListener("lostpointercapture", e => {
  if (drag?.id === e.pointerId) drag = null;
});
scene.addEventListener("keydown", e => {
  const steps = {ArrowLeft: [-.2,0], ArrowRight: [.2,0], ArrowUp: [0,-.2], ArrowDown: [0,.2]};
  if (e.key === "Home") reset();
  else if (Object.hasOwn(steps, e.key)) rotate(...steps[e.key]);
  else return;
  e.preventDefault();
});
