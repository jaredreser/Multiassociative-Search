const SVG_NS = 'http://www.w3.org/2000/svg';
const TAU = Math.PI * 2;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const v = clamp(value); return v * v * (3 - 2 * v); };

function node(tag, attrs, parent) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs || {})) element.setAttribute(name, String(value));
  parent?.appendChild(element);
  return element;
}

function opacity(element, value) {
  element.setAttribute('opacity', Math.max(0, Math.min(1, value)).toFixed(3));
}

function pointOnCurve(start, control, end, t) {
  const s = 1 - t;
  return [s * s * start[0] + 2 * s * t * control[0] + t * t * end[0],
    s * s * start[1] + 2 * s * t * control[1] + t * t * end[1]];
}

// Overlay coordinates refer directly to the unmodified 975 x 473 original.
// The moving letter copies represent continuity between printed STATE rows.
// They do not depict neurons changing their physical locations.
export function mountMemory(container) {
  const svg = node('svg', {
    viewBox: '0 0 975 473', class: 'diagram-svg', role: 'img',
    'aria-label': 'Original Figure 14: three successive working-memory states, with animated continuity and one-item updates.',
    preserveAspectRatio: 'xMidYMid meet', 'data-figure': '14',
  });
  node('image', {
    href: './diagrams/assets/aithought-figure14.png',
    x: 0, y: 0, width: 975, height: 473,
    preserveAspectRatio: 'xMidYMid meet',
  }, svg);
  const overlay = node('g', { class: 'motion-overlay', 'pointer-events': 'none', 'aria-hidden': 'true' }, svg);
  const rowY = [164, 289, 414];
  const rowX = [483.5, 569, 654.5, 740];
  const rowLetters = [['B', 'C', 'D', 'E'], ['C', 'D', 'E', 'F'], ['C', 'E', 'F', 'G']];

  // Scrims dim the original symbols only. Printed headings, row labels and
  // the horizontal/diagonal arrows remain visible throughout the animation.
  const rows = rowY.map((y, index) => {
    const scrim = node('g', { opacity: 0 }, overlay);
    for (const [x, width] of [[164, 244], [433, 356], [845, 75]]) {
      node('rect', { x, y: y - 52, width, height: 105, rx: 9, fill: '#fff' }, scrim);
    }
    const frame = node('rect', {
      x: 429, y: y - 56, width: 365, height: 112, rx: 17,
      fill: 'none', stroke: '#242424', 'stroke-width': 2.2, opacity: 0,
    }, overlay);
    const rings = rowX.map((x, slot) => node('circle', {
      cx: x, cy: y, r: 38.5, fill: 'none', stroke: '#191919',
      'stroke-width': 2, opacity: 0, 'data-item': rowLetters[index][slot],
    }, overlay));
    const candidate = node('circle', {
      cx: 880.5, cy: y, r: 38.5, fill: 'none', stroke: '#333',
      'stroke-width': 2.1, 'stroke-dasharray': index === 2 ? '3 4' : 'none', opacity: 0,
    }, overlay);
    const arrowPulse = node('circle', {
      cx: 797, cy: y, r: 4.2, fill: '#fff', stroke: '#171717',
      'stroke-width': 1.5, opacity: 0,
    }, overlay);
    return { scrim, frame, rings, candidate, arrowPulse };
  });

  const retained = [
    [{ letter: 'C', from: 569, to: 483.5 }, { letter: 'D', from: 654.5, to: 569 }, { letter: 'E', from: 740, to: 654.5 }],
    [{ letter: 'C', from: 483.5, to: 483.5 }, { letter: 'E', from: 654.5, to: 569 }, { letter: 'F', from: 740, to: 654.5 }],
  ];
  const transitions = retained.map((items, index) => {
    const group = node('g', { opacity: 0 }, overlay);
    const tokens = items.map(item => {
      const start = [item.from, rowY[index] + 32];
      const end = [item.to, rowY[index + 1] - 32];
      const control = [(start[0] + end[0]) / 2 + 13, (start[1] + end[1]) / 2];
      const trail = node('path', {
        d: `M ${start.join(' ')} Q ${control.join(' ')} ${end.join(' ')}`,
        fill: 'none', stroke: '#666', 'stroke-width': 1.5,
        'stroke-dasharray': '2.5 5', opacity: 0.5,
      }, group);
      const token = node('g', { transform: `translate(${start.join(' ')})` }, group);
      node('circle', { r: 11.5, fill: '#fff', stroke: '#222', 'stroke-width': 1.6 }, token);
      const letter = node('text', {
        x: 0, y: 0.8, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
        fill: '#171717', 'font-family': 'Arial, sans-serif', 'font-size': 14, 'font-weight': 600,
      }, token);
      letter.textContent = item.letter;
      return { start, control, end, token, trail };
    });
    const outgoingSlot = index === 0 ? 0 : 1;
    const outgoing = node('circle', {
      cx: rowX[outgoingSlot], cy: rowY[index], r: 39, fill: 'none',
      stroke: '#444', 'stroke-width': 2, 'stroke-dasharray': '3 4',
    }, group);
    const displaced = node('circle', {
      cx: 367.5, cy: rowY[index + 1], r: 38.5, fill: 'none',
      stroke: '#555', 'stroke-width': 1.8, 'stroke-dasharray': '3 4',
    }, group);
    const incoming = node('circle', {
      cx: 740, cy: rowY[index + 1], r: 43, fill: 'none',
      stroke: '#161616', 'stroke-width': 2.2,
    }, group);
    const diagonal = node('circle', {
      cx: 849, cy: rowY[index] + 28, r: 4.5,
      fill: '#fff', stroke: '#171717', 'stroke-width': 1.6,
    }, group);
    return { group, tokens, outgoing, displaced, incoming, diagonal };
  });

  container.replaceChildren(svg);

  function render(progress = 0) {
    const p = clamp(Number(progress) || 0);
    let state = 0;
    let transition = -1;
    let local = 0;
    if (p < 0.18) {
      local = p / 0.18;
    } else if (p < 0.38) {
      transition = 0; local = (p - 0.18) / 0.20;
    } else if (p < 0.53) {
      state = 1; local = (p - 0.38) / 0.15;
    } else if (p < 0.78) {
      state = 1; transition = 1; local = (p - 0.53) / 0.25;
    } else {
      state = 2; local = (p - 0.78) / 0.22;
    }
    const blend = transition < 0 ? 0 : smooth(local);
    const rowWeights = [0, 0, 0];
    rowWeights[state] = 1 - blend;
    if (transition >= 0) rowWeights[state + 1] = blend;

    rows.forEach((row, index) => {
      const weight = rowWeights[index];
      const inactiveDim = index < state ? 0.52 : 0.60;
      opacity(row.scrim, (1 - weight) * inactiveDim);
      opacity(row.frame, weight * 0.63);
      row.rings.forEach((ring, slot) => {
        const isOutgoing = transition >= 0 && index === state && slot === (transition === 0 ? 0 : 1);
        const strength = isOutgoing ? weight * (1 - smooth(local * 1.6)) : weight;
        opacity(ring, 0.63 * strength);
        ring.setAttribute('r', (38.5 + 1.4 * Math.sin(p * TAU * 5 + slot * 0.14)).toFixed(2));
      });
      const searching = index === state;
      const candidatePulse = 0.5 + 0.5 * Math.sin(local * TAU * (transition < 0 ? 2 : 3));
      opacity(row.candidate, searching ? (index === 2 ? 0.32 : 0.48) + candidatePulse * 0.26 : 0);
      row.candidate.setAttribute('r', (38.5 + candidatePulse * 4).toFixed(2));
      const arrowT = (local * 3) % 1;
      row.arrowPulse.setAttribute('cx', (797 + 34 * arrowT).toFixed(2));
      opacity(row.arrowPulse, searching ? Math.sin(arrowT * Math.PI) * 0.95 : 0);
    });

    transitions.forEach((item, index) => {
      const active = index === transition;
      if (!active) { opacity(item.group, 0); return; }
      opacity(item.group, 1);
      const motion = smooth(local);
      const tokenOpacity = Math.pow(Math.sin(Math.PI * local), 1.3);
      item.tokens.forEach((token, slot) => {
        const t = clamp(motion + (slot - 1) * 0.035 * Math.sin(Math.PI * local));
        const point = pointOnCurve(token.start, token.control, token.end, t);
        token.token.setAttribute('transform', `translate(${point[0].toFixed(2)} ${point[1].toFixed(2)})`);
        opacity(token.token, tokenOpacity);
        opacity(token.trail, tokenOpacity * 0.50);
        token.trail.setAttribute('stroke-dashoffset', (-local * 24).toFixed(2));
      });
      opacity(item.outgoing, Math.sin(Math.PI * local) * 0.8);
      item.outgoing.setAttribute('r', (39 + local * 7).toFixed(2));
      item.outgoing.setAttribute('stroke-dashoffset', (local * 22).toFixed(2));
      opacity(item.displaced, smooth((local - 0.25) / 0.55) * (1 - smooth((local - 0.90) / 0.10)) * 0.78);
      opacity(item.incoming, Math.sin(Math.PI * local) * smooth(local * 2.8) * 0.95);
      item.incoming.setAttribute('r', (43 + Math.sin(Math.PI * local * 2) * 3).toFixed(2));
      const arrowT = clamp((local - 0.18) / 0.70);
      item.diagonal.setAttribute('cx', (849 - 55 * arrowT).toFixed(2));
      item.diagonal.setAttribute('cy', (rowY[index] + 28 + 49 * arrowT).toFixed(2));
      opacity(item.diagonal, Math.sin(Math.PI * arrowT) * 0.98);
    });
  }

  render(0);
  return { render, destroy() { svg.remove(); } };
}
