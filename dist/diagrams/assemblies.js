// AIThought Figure 25 remains the unmodified base image. Every animated mark is
// contained in .motion-overlay, so hiding that class restores the exact source.
const WIDTH = 4002;
const HEIGHT = 1743;
const RX = 55;
const RY = 48;

const LEFT = {
  b: [[779.5,310],[557,424],[1605,515.5],[463,655],[1457.5,639],[1357,832],[710,850],[361,916],[1507,1106],[665.5,1123]],
  c: [[1356,318],[385,473],[297,768],[1505,795.5],[449,1050],[1292,967],[746,1280]],
  d: [[710,441],[1427,456],[808,650.5],[463,779],[1618.5,999]],
  e: [[877,445],[1311,584],[297,612.5],[623,613],[1633.5,670.5],[546,913],[1474,955],[276.5,1027],[899,1208]],
};

const RIGHT = {
  b: [[2810,311],[2562,425.5],[3602,530.5],[2481,665.5],[3460,659.5],[2728.5,833.5],[3353.5,882.5],[2342.5,936.5],[3540.5,1123.5],[2698.5,1128.5]],
  c: [[3368,318],[2391.5,490],[2300,790.5],[3504,832],[3292.5,1015.5],[2455.5,1043],[2748,1286]],
  d: [[2744,441],[3450,461],[2854.5,650.5],[2449.5,799.5],[3664.5,1027]],
  e: [[2917,431],[3310,566],[2646,602],[2300,626],[3647.5,673],[2569.5,927],[3478.5,977],[2281.5,1050],[2898,1208]],
  f: [[2918,211],[3261,424],[3310,733],[2603,747],[3647.5,860],[2853,890],[2865.5,1070],[3368,1127]],
};

const FAMILIES = {
  b: { color: '#191919', dash: '' },
  c: { color: '#404040', dash: '15 9' },
  d: { color: '#292929', dash: '4 9' },
  e: { color: '#505050', dash: '22 8 4 8' },
  f: { color: '#111111', dash: '' },
};

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = (start, end, value) => {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};

function familyMarkup(panel, family, centers) {
  const { color, dash } = FAMILIES[family];
  const ellipses = centers.map(([x, y]) => `
    <ellipse class="assembly-support" cx="${x}" cy="${y}" rx="${RX + 7}" ry="${RY + 7}"
      stroke="${color}" stroke-width="4"${dash ? ` stroke-dasharray="${dash}"` : ''}/>
    <ellipse class="assembly-pulse" cx="${x}" cy="${y}" rx="${RX + 10}" ry="${RY + 10}"
      stroke="${color}" stroke-width="3"/>`).join('');
  return `<g data-family="${panel}-${family}" fill="none" opacity="0">${ellipses}</g>`;
}

function setOpacity(element, value) {
  element.setAttribute('opacity', clamp(value).toFixed(3));
}

/**
 * Mount the original two-panel distributed-assemblies diagram.
 * render(p) accepts one normalized 16-second cycle. Nothing is transported
 * between panels: the original node families are emphasized in their own places.
 */
export function mountAssemblies(container) {
  const left = Object.entries(LEFT).map(([family, centers]) => familyMarkup('left', family, centers)).join('');
  const right = Object.entries(RIGHT).map(([family, centers]) => familyMarkup('right', family, centers)).join('');
  const masks = RIGHT.f.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${RX + 1}" ry="${RY + 1}" fill="#fff"/>`).join('');

  container.innerHTML = `
    <svg class="diagram-svg" xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 ${WIDTH} ${HEIGHT}" width="100%" height="auto"
      preserveAspectRatio="xMidYMid meet" role="img"
      aria-label="Original AIThought diagram of distributed neural assemblies in two successive working-memory states. B, C, D and E at time one become C, D, E and F at time two."
      style="display:block;width:100%;height:auto;background:#fff">
      <image href="./diagrams/assets/aithought-figure25.jpg" x="0" y="0" width="${WIDTH}" height="${HEIGHT}"/>
      <g class="motion-overlay" aria-hidden="true" pointer-events="none">
        <rect data-future-veil x="2001" y="0" width="2001" height="${HEIGHT}" fill="#fff" opacity=".92"/>
        <g data-recruitment-mask opacity="1">${masks}</g>
        ${left}${right}
      </g>
    </svg>`;

  const svg = container.querySelector('svg');
  const veil = svg.querySelector('[data-future-veil]');
  const recruitmentMask = svg.querySelector('[data-recruitment-mask]');
  const groups = new Map();
  for (const element of svg.querySelectorAll('[data-family]')) {
    groups.set(element.dataset.family, {
      element,
      support: [...element.querySelectorAll('.assembly-support')],
      pulse: [...element.querySelectorAll('.assembly-pulse')],
    });
  }
  let disposed = false;

  function drawFamily(key, strength, expansion, waveOpacity = .45) {
    const group = groups.get(key);
    if (!group) return;
    setOpacity(group.element, strength);
    for (const ring of group.support) setOpacity(ring, .70);
    for (const ring of group.pulse) {
      ring.setAttribute('rx', (RX + 9 + expansion * 13).toFixed(2));
      ring.setAttribute('ry', (RY + 9 + expansion * 12).toFixed(2));
      setOpacity(ring, waveOpacity * (1 - expansion * .64));
    }
  }

  function render(progress = 0) {
    if (disposed) return;
    const p = clamp(Number.isFinite(progress) ? progress : 0);
    const seconds = p * 16;
    // All four families pulse together, emphasizing a coactive state rather than
    // implying that the model retrieves one cue at a time.
    const wave = (seconds / 1.65) % 1;
    const beat = .5 - .5 * Math.cos(wave * Math.PI * 2);
    const attention = smooth(.14, .23, p);
    const transition = smooth(.48, .67, p);
    // Retained C/D/E stay supported. The old B/new F handoff belongs to one
    // transition into t2, not an intervening stable three- or five-item state.
    const commit = smooth(.70, .80, p);
    const leftRelease = smooth(.50, .81, p);
    const recruitment = Math.pow(Math.sin(Math.PI * clamp((p - .72) / .22)), 2);
    const finalHold = smooth(.92, 1, p);

    setOpacity(veil, (.92 - .18 * transition) * (1 - commit));
    setOpacity(recruitmentMask, 1 - commit);

    const leftStrength = (.18 + attention * (.35 + .20 * beat)) * (1 - .91 * leftRelease);
    for (const family of ['b', 'c', 'd', 'e']) {
      // The historical t1 artwork is never recolored or relabelled.
      const strength = family === 'b' ? leftStrength * (1 - .56 * transition) : leftStrength;
      drawFamily(`left-${family}`, strength, wave, .63);
    }

    const retainedStrength = .18 * transition + commit * (.34 + .12 * beat);
    for (const family of ['c', 'd', 'e']) {
      drawFamily(`right-${family}`, retainedStrength, wave, .48 * (1 - finalHold) + .20);
    }

    // Existing black B nodes are only outlined briefly; their original inactive
    // fill and lettering remain untouched throughout the animation.
    const displacementFocus = transition * (1 - smooth(.61, .75, p));
    drawFamily('right-b', displacementFocus * .64, clamp((p - .48) / .23), .44);

    // Every F assembly is recruited in one coordinated pulse, followed by the
    // same sustained support used for the retained C/D/E ensembles.
    drawFamily('right-f', commit * (.48 + .34 * recruitment + .08 * beat),
      recruitment > .02 ? clamp((p - .72) / .22) : wave,
      .45 + .35 * recruitment);
    svg.dataset.phase = p < .18 ? 'current' : p < .48 ? 'coactive' : p < .72 ? 'updating' : 'next';
  }

  render(0);
  return {
    render,
    destroy() {
      disposed = true;
      groups.clear();
      svg.remove();
    },
  };
}
