type Point = { x: number; y: number };

type Flow = {
  radius: number;
  front: number;
  rear: number;
  fullness: number;
  time: number;
  thickness: number;
};

const outlineSteps = 96;
const layers = [1, .79, .59];
const outline = Array.from({ length: outlineSteps }, (_, index) => ({
  along: Math.cos(index / outlineSteps * 2 * Math.PI),
  side: index < outlineSteps / 2 ? 1 : -1,
}));

function ease(value: number) {
  return value * value * (3 - 2 * value);
}

function contour(flow: Flow, layer: number, along: number, side: number) {
  const { radius, fullness, time } = flow;
  const base = radius * .94;
  const reach = along >= 0 ? flow.front : flow.rear;
  const x = (base + (reach - base) * layer) * along;
  const envelope = Math.sqrt(Math.max(0, 1 - along * along));
  // The same bends travel through all three layers, with the inner flow lagging slightly.
  const distance = x / radius;
  const phase = time * .83 + (1 - layer) * .55;
  const bend = Math.sin(distance / 1.2 - phase) + Math.sin(phase)
    + .56 * (Math.sin(distance / 2.2 + .65) - Math.sin(.65));
  const shoulder = 1 + fullness * (.18 * Math.cos(distance * 1.14 - phase + side)
    + .11 * Math.sin(distance * .56 - phase * .73));
  const width = (base + fullness * radius * 1.72 * layer) * shoulder;
  const drift = .48 * Math.tanh(distance * .62);
  const center = fullness * radius * layer * (.38 * bend + drift);
  const y = (center + side * width * envelope) * flow.thickness;
  return { x, y };
}

function sampleFlow(flow: Flow, layer: number, ripple: number, rippleTime: number) {
  const amplitude = ripple * (1 - layer) * flow.radius * flow.fullness * .55;
  return outline.map(({ along, side }) => {
    const point = contour(flow, layer, along, side);
    point.y += amplitude * (1 - along * along)
      * Math.sin(point.x / flow.radius * 1.65 - rippleTime * 2.25 + side * .9);
    return point;
  });
}

function smoothPath(points: Point[]) {
  const coordinates = ({ x, y }: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const mid = (a: Point, b: Point) => coordinates({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let path = `M${mid(points.at(-1)!, points[0])}`;
  for (const [index, point] of points.entries()) {
    path += `Q${coordinates(point)} ${mid(point, points[(index + 1) % points.length])}`;
  }
  return path + "Z";
}

function touchesCloud(flow: Flow, cloud: Point[]) {
  for (const point of cloud) {
    const along = point.x / (point.x >= 0 ? flow.front : flow.rear);
    if (Math.abs(along) > 1) continue;
    if (point.y >= contour(flow, 1, along, -1).y && point.y <= contour(flow, 1, along, 1).y) return true;
  }
  return false;
}

function flowAt(radius: number, reach: number, time: number, duration: number): Flow {
  const progress = Math.min(1, time / duration);
  const spread = .42 * progress + .58 * ease(progress);
  const rearSpread = 1 - (1 - progress) ** 2;
  const base = radius * .94;
  // Carry the leading edge's velocity past contact, then let the flow lose momentum.
  const dragRate = 1.55;
  const afterContact = Math.max(0, time - duration) * dragRate;
  const damping = Math.exp(-afterContact);
  const arrivalVelocity = .42 * (reach - base) / duration;
  const carry = arrivalVelocity * (1 - damping) / dragRate;
  const settling = 1 - (1 + afterContact) * damping;
  return {
    radius,
    // As the front makes contact, its shape settles briefly while it keeps moving.
    time: time - .34 * Math.tanh((time - duration) / .34),
    front: base + (reach - base) * spread + carry + reach * .44 * settling,
    rear: base + (reach * .98 - base) * rearSpread + reach * .22 * settling,
    fullness: ease(progress ** .63) + .08 * settling,
    thickness: 1,
  };
}

function measureFlow(svg: SVGSVGElement, orb: HTMLElement, target: SVGPathElement, duration: number) {
  const stage = svg.getBoundingClientRect();
  const source = orb.getBoundingClientRect();
  const cloudBounds = target.getBoundingClientRect();
  const stroke = Number.parseFloat(getComputedStyle(target).strokeWidth) / 2;
  const matrix = target.getScreenCTM();
  if (!stage.width || !source.width || !matrix) return;

  const radius = source.width / 2;
  const origin = { x: source.left + radius, y: source.top + radius };
  const angle = Math.atan2(cloudBounds.top + cloudBounds.height / 2 - origin.y,
    cloudBounds.left + cloudBounds.width / 2 - origin.x);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const length = target.getTotalLength();
  const cloud = Array.from({ length: outlineSteps }, (_, index) => {
    const position = length * index / outlineSteps;
    const point = target.getPointAtLength(position);
    const before = target.getPointAtLength((position - .25 + length) % length);
    const after = target.getPointAtLength((position + .25) % length);
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const tangent = Math.hypot(dx, dy) || 1;
    // Include the visible cloud stroke in the contact calculation.
    point.x += dy / tangent * stroke;
    point.y -= dx / tangent * stroke;
    const screen = point.matrixTransform(matrix);
    const x = screen.x - origin.x;
    const y = screen.y - origin.y;
    return { x: cos * x + sin * y, y: -sin * x + cos * y };
  });

  // Solve for the distance at which the leading contour meets the cloud at the end of the hold.
  let low = radius;
  let high = Math.max(radius, ...cloud.map((point) => point.x)) + radius;
  for (let step = 0; step < 18; step++) {
    const mid = (low + high) / 2;
    if (touchesCloud(flowAt(radius, mid, duration, duration), cloud)) high = mid;
    else low = mid;
  }

  return {
    radius,
    cloud,
    reach: high,
    transform: `translate(${origin.x - stage.left} ${origin.y - stage.top}) rotate(${angle * 180 / Math.PI})`,
  };
}

export function startLava(
  svg: SVGSVGElement, orb: HTMLElement, target: SVGPathElement, holdMs: number,
  alreadyLogged: boolean, onReach: () => void,
) {
  const group = svg.querySelector("g")!;
  const paths = group.querySelectorAll("path");
  const edge = svg.querySelector("clipPath path")!;
  const duration = holdMs / 1000;
  const start = performance.now();
  // Show a little color on even the shortest replay press.
  const initialProgress = alreadyLogged ? .14 : 0;
  let growthStart = start;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let geometry = measureFlow(svg, orb, target, duration);
  let frame = 0;
  let resize = false;
  let arrived = false;
  let releaseTime: number | null = null;
  let pausedAt: number | null = null;
  let lastDraw = start - 34;
  let ripple = 0;
  let drawStatic = true;

  function growthTime(now: number) {
    return duration * initialProgress + Math.max(0, (now - growthStart) / 1000) * (1 - initialProgress);
  }

  function scheduleFrame() {
    if (!frame) frame = window.requestAnimationFrame(animate);
  }

  function onResize() {
    resize = true;
    scheduleFrame();
  }
  window.addEventListener("resize", onResize);

  function stop() {
    pausedAt = null;
    window.cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("resize", onResize);
    group.setAttribute("opacity", "0");
  }

  function animate(now: number) {
    frame = 0;
    if (resize || !geometry) {
      geometry = measureFlow(svg, orb, target, duration);
      resize = false;
      drawStatic = true;
    }

    const time = growthTime(pausedAt ?? now);
    const tail = releaseTime === null ? 0 : Math.max(0, (now - releaseTime) / 1000);
    const fade = ease(Math.min(1, tail / (arrived ? .94 : .55)));
    if (fade === 1) { stop(); return; }

    if (geometry) {
      let flowTime = time;
      if (reducedMotion) flowTime = duration * .19;
      else if (releaseTime !== null && !arrived) {
        const releasedAt = growthTime(releaseTime);
        const coast = Math.max(0, Math.min(.24, (duration - releasedAt) * .8));
        flowTime = releasedAt + coast * (1 - Math.exp(-tail * 6));
      }

      const flow = flowAt(geometry.radius, geometry.reach, flowTime, duration);
      const drawMotion = !reducedMotion && (pausedAt === null || now - lastDraw >= 33);
      if (drawMotion || drawStatic) {
        // While paused, only the layers inside the fixed outer edge move.
        const targetRipple = pausedAt === null ? 0 : 1;
        ripple += (targetRipple - ripple) * (1 - Math.exp(-Math.max(0, now - lastDraw) / 240));
        lastDraw = now;
        flow.thickness = 1 - fade * .47;
        group.setAttribute("transform", geometry.transform);
        group.setAttribute("opacity", String(1 - fade));
        for (const [index, layer] of layers.entries()) {
          const path = smoothPath(sampleFlow(flow, layer, ripple, (now - start) / 1000));
          paths[index].setAttribute("d", path);
          if (index === 0) edge.setAttribute("d", path);
        }
        drawStatic = false;
      }
      if (!arrived && pausedAt === null && releaseTime === null && time >= duration
        && (reducedMotion || touchesCloud(flow, geometry.cloud))) {
        arrived = true;
        onReach();
      }
    }
    if (!reducedMotion || pausedAt === null) scheduleFrame();
  }

  scheduleFrame();
  return {
    resume() {
      if (pausedAt === null) return false;
      growthStart += performance.now() - pausedAt;
      pausedAt = null;
      scheduleFrame();
      return true;
    },
    release(stayInPlace = false) {
      const now = performance.now();
      // A release can arrive after contact but before the next paint.
      if (!arrived && now - growthStart >= holdMs) {
        window.cancelAnimationFrame(frame);
        animate(now);
      }
      if (stayInPlace && !arrived) {
        pausedAt = now;
        drawStatic = true;
        window.cancelAnimationFrame(frame);
        animate(now);
      } else if (reducedMotion) stop();
      else releaseTime ??= now;
    },
    stop,
  };
}
