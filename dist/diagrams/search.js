/** Animate the original AI Thought Figure 27 without replacing its diagram. */
const NS = 'http://www.w3.org/2000/svg';
const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t); };

function element(name, attributes = {}, text) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

function pointBetween(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function routePoint(points, progress) {
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let remaining = total * clamp(progress);
  for (let index = 0; index < lengths.length; index += 1) {
    if (remaining <= lengths[index]) return pointBetween(points[index], points[index + 1], remaining / lengths[index]);
    remaining -= lengths[index];
  }
  return points.at(-1);
}

function routeSection(points, from, to) {
  const a = routePoint(points, from);
  const b = routePoint(points, to);
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let distance = 0;
  const middle = [];
  for (let index = 0; index < lengths.length - 1; index += 1) {
    distance += lengths[index];
    const position = distance / total;
    if (position > from && position < to) middle.push(points[index + 1]);
  }
  return [a, ...middle, b].map((point, index) => `${index ? 'L' : 'M'}${point[0].toFixed(2)} ${point[1].toFixed(2)}`).join(' ');
}

/**
 * p is one normalized, 16-second cycle supplied by the parent player:
 * hold .00-.18; spread .18-.48; convergence .48-.72; recruitment .72-1.
 * All mutable drawing lives in g.motion-overlay so the original view can hide it.
 */
export function mountSearch(container) {
  const svg = element('svg', {
    viewBox: '0 0 975 555',
    width: '975',
    height: '555',
    class: 'diagram-svg diagram-search',
    preserveAspectRatio: 'xMidYMid meet',
    role: 'img',
    'aria-label': 'Original multiassociative search figure: B, C, D, and E jointly activate cortical f assemblies, then recruit ensemble F.',
  });
  svg.style.display = 'block';
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.append(element('image', {
    href: './diagrams/assets/aithought-figure27.png',
    x: 0, y: 0, width: 975, height: 555,
    preserveAspectRatio: 'none',
  }));

  const overlay = element('g', { class: 'motion-overlay', 'aria-hidden': 'true', 'pointer-events': 'none' });
  svg.append(overlay);

  // These straight routes follow the existing dashed associations. The source
  // letters, cortical nodes, and all arrows remain part of the unmodified image.
  const associationRoutes = [
    // B's distributed assemblies.
    [[265, 297], [232, 203]],
    [[235, 330], [270, 120]],
    [[305, 297], [326, 162]],
    [[305, 297], [385, 203]],
    // C's distributed assemblies.
    [[414, 297], [385, 203]],
    [[452, 297], [462, 120]],
    [[383, 330], [326, 162]],
    [[484, 330], [539, 203]],
    // D's distributed assemblies.
    [[560, 297], [539, 203]],
    [[600, 297], [577, 120]],
    [[530, 330], [462, 120]],
    [[631, 330], [672, 162]],
    // E's distributed assemblies.
    [[710, 297], [672, 162]],
    [[749, 297], [769, 120]],
    [[779, 330], [769, 203]],
    [[679, 330], [539, 203]],
  ];

  function signal(route, radius = 3.9) {
    const group = element('g', { opacity: 0 });
    const trail = element('path', { fill: 'none', stroke: '#b7b7b7', 'stroke-width': 4.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const dot = element('circle', { r: radius, fill: '#111', stroke: '#fff', 'stroke-width': 1.6 });
    group.append(trail, dot);
    overlay.append(group);
    return { route, group, trail, dot };
  }

  const upwardSignals = associationRoutes.map(route => signal(route));

  // Only the f nodes indicated by the original figure are recruited. In
  // particular, the black r node near (288, 162) is deliberately left alone.
  const corticalF = [
    [325, 78], [440, 78], [670, 78],
    [270, 120], [462, 120], [577, 120], [769, 120],
    [326, 162], [672, 162],
    [232, 203], [385, 203], [539, 203], [769, 203],
  ];
  const recruitedNodes = corticalF.map(([cx, cy]) => {
    const group = element('g', { opacity: 0 });
    const halo = element('circle', { cx, cy, r: 20, fill: 'none', stroke: '#fff', 'stroke-width': 5 });
    const ring = element('circle', { cx, cy, r: 20, fill: 'none', stroke: '#222', 'stroke-width': 1.7 });
    group.append(halo, ring);
    overlay.append(group);
    return { group, halo, ring };
  });

  // Follow the solid upward arrows to the shared return pathway. Several f
  // nodes share an existing column; no additional anatomical path is invented.
  const returnColumns = [
    [[270, 102], [270, 9]],
    [[324, 60], [324, 9]],
    [[385, 185], [385, 9]],
    [[439, 60], [439, 9]],
    [[461, 102], [461, 9]],
    [[539, 185], [539, 9]],
    [[577, 102], [577, 9]],
    [[672, 60], [672, 9]],
    [[769, 102], [769, 9]],
  ].map(route => signal(route, 3.5));
  const returnBus = signal([[200, 8], [886, 8], [886, 262]], 5.2);

  const nextEnsemble = element('g', { opacity: 0 });
  const nextHalo = element('ellipse', {
    cx: 886, cy: 349, rx: 69, ry: 69,
    fill: 'none', stroke: '#444', 'stroke-width': 1.8,
  });
  nextEnsemble.append(nextHalo);
  const fCells = [[866, 297], [905, 297], [835, 330], [885, 330], [936, 330], [835, 366], [885, 366], [936, 366], [866, 399], [905, 399]];
  for (const [cx, cy] of fCells) {
    // The white fill activates the original black cell at the same position.
    // Its original f label is retained at the same center as black-on-white.
    nextEnsemble.append(element('circle', { cx, cy, r: 15.1, fill: '#fff', stroke: '#666', 'stroke-width': 1 }));
    nextEnsemble.append(element('text', {
      x: cx, y: cy + .5, fill: '#111', 'font-family': 'Arial, sans-serif',
      'font-size': 17, 'text-anchor': 'middle', 'dominant-baseline': 'central',
    }, 'f'));
  }
  overlay.append(nextEnsemble);
  container.replaceChildren(svg);

  function moveSignal(item, t, opacity = 1, tailLength = .14) {
    const progress = clamp(t);
    const [cx, cy] = routePoint(item.route, progress);
    item.dot.setAttribute('cx', cx.toFixed(2));
    item.dot.setAttribute('cy', cy.toFixed(2));
    item.trail.setAttribute('d', routeSection(item.route, Math.max(0, progress - tailLength), progress));
    item.group.setAttribute('opacity', String(opacity));
  }

  function render(value) {
    const p = clamp(Number.isFinite(value) ? value : 0);
    const spreading = (p - .18) / .30;
    upwardSignals.forEach((item, index) => {
      const stagger = (index % 4) * .045;
      const t = (spreading - stagger) / (1 - stagger);
      const visible = p >= .18 && p < .49 && t >= 0;
      moveSignal(item, t, visible ? smooth(t * 12) * (1 - smooth((p - .477) / .013)) : 0);
    });

    const convergence = smooth((p - .48) / .19);
    const sharedPulse = .8 + .2 * Math.sin((p - .48) * Math.PI * 32);
    recruitedNodes.forEach((node, index) => {
      const arrival = smooth((p - .48 - (index % 4) * .012) / .10);
      const opacity = p >= .48 ? arrival * (.55 + .45 * convergence) * sharedPulse : 0;
      const radius = 19 + (1 - convergence) * 3 + .7 * Math.sin(p * Math.PI * 32);
      node.group.setAttribute('opacity', opacity.toFixed(3));
      node.halo.setAttribute('r', radius.toFixed(2));
      node.ring.setAttribute('r', radius.toFixed(2));
    });

    returnColumns.forEach((item, index) => {
      const t = (p - .72 - (index % 3) * .006) / .075;
      const visible = p >= .72 && p < .817 && t >= 0;
      moveSignal(item, t, visible ? (1 - smooth((p - .797) / .02)) : 0, .27);
    });

    const returning = (p - .795) / .135;
    const busVisible = p >= .795 && p < .951;
    moveSignal(returnBus, returning, busVisible ? 1 - smooth((p - .93) / .021) : 0, .09);

    const recruited = smooth((p - .918) / .06);
    nextEnsemble.setAttribute('opacity', recruited.toFixed(3));
    nextHalo.setAttribute('stroke-width', (1.5 + .8 * recruited * Math.sin(p * Math.PI * 48) ** 2).toFixed(2));
  }

  render(0);
  return { render, destroy() { svg.remove(); } };
}
