import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

// This is a schematic cortex, not an anatomical assignment of concepts to regions.
// A concept owns several local assemblies on both hemispheres. The alternative
// view gathers those very same points into one ensemble, without changing state.
const TAU = Math.PI * 2;
const CLUSTERS = 6;
const NEURONS = 9;
const BACKGROUND = 0x090a0c;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

function randomFor(text) {
  let value = hash(text);
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function cortexPoint(theta, phi, side, out = new THREE.Vector3()) {
  const st = Math.sin(theta);
  const ct = Math.cos(theta);
  const sp = Math.sin(phi);
  const cp = Math.cos(phi);
  // Interlocking folds perturb the surface gently without losing its silhouette.
  const fold = 0.049 * Math.sin(theta * 13.4 + 1.8 * Math.sin(phi * 4.1))
    + 0.040 * Math.sin(phi * 17.0 + 1.7 * Math.sin(theta * 4.4))
    + 0.019 * Math.sin(theta * 24.0 + phi * 8.0);
  const radius = 1 + fold * Math.sqrt(Math.max(0, st * sp));
  const anteriorWidth = 1 + 0.07 * cp;
  const temporal = Math.exp(-Math.pow((ct + 0.58) / 0.27, 2)) * (0.04 + 0.11 * (cp + 1) / 2);
  out.set(
    side * (0.075 + (2.24 * st * sp * anteriorWidth + temporal * sp) * radius),
    (2.03 * ct + 0.13 * cp * st) * radius + 0.30,
    3.00 * st * cp * radius - 0.10 * ct,
  );
  return out;
}

function hemisphereGeometry(side) {
  const rows = 68;
  const cols = 100;
  const positions = [];
  const indices = [];
  const p = new THREE.Vector3();
  for (let row = 0; row <= rows; row++) {
    const theta = 0.008 + (Math.PI - 0.016) * row / rows;
    for (let col = 0; col <= cols; col++) {
      cortexPoint(theta, Math.PI * col / cols, side, p);
      positions.push(p.x, p.y, p.z);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const a = row * (cols + 1) + col;
      const b = a + cols + 1;
      if (side > 0) indices.push(a, b, a + 1, b, b + 1, a + 1);
      else indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeCortexMaterial(opacity = 0.30) {
  return new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: opacity } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }`,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec3 n = normalize(vNormal);
        float rim = pow(1.0 - abs(dot(n, normalize(vView))), 1.8);
        float light = abs(dot(n, normalize(vec3(-0.4, 0.8, 0.6))));
        float shade = 0.43 + 0.49 * light + 0.08 * rim;
        gl_FragColor = vec4(vec3(shade), uOpacity * (0.06 + 0.77 * rim + 0.16 * light));
      }`,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

const MORPH_VERTEX = `
  attribute vec3 aEnsemble;
  attribute float aStrength;
  attribute float aWinner;
  uniform float uMode;
  varying float vStrength;
  varying float vWinner;
  void main() {
    vStrength = aStrength;
    vWinner = aWinner;
    vec3 p = mix(position, aEnsemble, uMode);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

function morphLineMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uMode: { value: 0 }, uActivity: { value: 0.5 }, uConverge: { value: 0 } },
    vertexShader: MORPH_VERTEX,
    fragmentShader: `
      varying float vStrength;
      varying float vWinner;
      uniform float uActivity;
      uniform float uConverge;
      void main() {
        float focus = mix(1.0, mix(0.18, 1.8, vWinner), uConverge);
        gl_FragColor = vec4(vec3(0.92), vStrength * uActivity * focus);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function curveBetween(start, end, seed = 0, compact = false) {
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const normal = start.clone().cross(end);
  if (normal.lengthSq() < 0.02) normal.set(0, 1, 0);
  normal.normalize().multiplyScalar((compact ? 0.28 : 0.42) + 0.12 * Math.sin(seed * 1.7));
  mid.add(normal);
  mid.y += compact ? 0.23 : 0.38;
  return new THREE.QuadraticBezierCurve3(start.clone(), mid, end.clone());
}

function createLabel(concept, kind, onSelect) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = `brain-label brain-label--${kind}`;
  element.dataset.concept = concept.id;
  element.setAttribute('aria-label', `Inspect ${concept.label}`);
  Object.assign(element.style, {
    position: 'absolute', left: '0', top: '0', pointerEvents: 'auto',
    transform: 'translate(-50%, -50%)', background: 'rgba(9,10,12,.76)',
    color: concept.color || '#ffffff', border: '1px solid rgba(255,255,255,.14)',
    borderRadius: '7px', padding: kind === 'active' ? '7px 11px' : '5px 9px',
    fontFamily: 'inherit', fontSize: kind === 'active' ? '15px' : '13px',
    fontWeight: '550', lineHeight: '1.15', cursor: 'pointer',
    whiteSpace: 'nowrap', backdropFilter: 'blur(7px)',
    transition: 'border-color .2s, background .2s, opacity .2s',
  });
  const picture = document.createElement('span');
  picture.className = 'brain-label-picture';
  picture.textContent = concept.emoji || '';
  picture.setAttribute('aria-hidden', 'true');
  Object.assign(picture.style, { marginRight: '6px', fontSize: '18px', verticalAlign: '-1px' });
  const word = document.createElement('span');
  word.className = 'brain-label-word';
  word.textContent = concept.label;
  element.append(picture, word);
  element.addEventListener('click', (event) => { event.stopPropagation(); onSelect?.(concept.id); });
  return { element, picture, word, concept, kind, x: null, y: null };
}

export class BrainView {
  constructor(container, { concepts = [], onSelect, onError } = {}) {
    this.container = container;
    this.concepts = concepts;
    this.byId = new Map(concepts.map((concept, index) => [concept.id, { ...concept, index }]));
    this.onSelect = onSelect;
    this.onError = onError;
    this.mode = 'assemblies';
    this.modeMix = 0;
    this.selected = null;
    this.pictures = false;
    this.autoRotate = true;
    this.opacity = 0.30;
    this.labels = [];
    this.snapshot = null;
    this.routes = [];
    this.lastTime = null;
    this.disposed = false;
    this.contextLost = false;
    this._scratch = new THREE.Vector3();
    this._scratch2 = new THREE.Vector3();
    this._project = new THREE.Vector3();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BACKGROUND);
    this.camera = new THREE.PerspectiveCamera(37, 1, 0.05, 70);
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (error) {
      onError?.(error);
      throw error;
    }
    this.renderer.setClearColor(BACKGROUND, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'brain-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive three dimensional brain. Drag to rotate, scroll or pinch to zoom.');
    Object.assign(this.renderer.domElement.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none' });
    container.appendChild(this.renderer.domElement);

    this.labelLayer = document.createElement('div');
    this.labelLayer.className = 'brain-label-layer';
    Object.assign(this.labelLayer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', overflow: 'hidden', zIndex: '2' });
    container.appendChild(this.labelLayer);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.minDistance = 1.3;
    this.controls.maxDistance = 23;
    this.controls.rotateSpeed = 0.65;
    this.controls.panSpeed = 0.65;
    this.controls.zoomSpeed = 0.85;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.18;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI - 0.12;

    this._makeCortex();
    this._makeAssemblies();
    this._makeSelectionMarkers();
    this._makePulsePoints();
    this.resize();
    this.resetView();

    this._pointerDown = null;
    this._onPointerDown = (event) => { this._pointerDown = { x: event.clientX, y: event.clientY }; };
    this._onPointerUp = (event) => this._pick(event);
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this._onPointerUp);
    this._onContextLost = (event) => {
      event.preventDefault();
      this.contextLost = true;
      this.onError?.(new Error('The graphics context was interrupted. Reload to resume the 3D view.'));
    };
    this._onContextRestored = () => { this.contextLost = false; };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
  }

  _makeCortex() {
    this.cortex = new THREE.Group();
    this.scene.add(this.cortex);
    this.cortexMaterials = [];
    this.foldMaterials = [];
    for (const side of [-1, 1]) {
      const material = makeCortexMaterial(this.opacity);
      this.cortexMaterials.push(material);
      const geometry = hemisphereGeometry(side);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 0;
      this.cortex.add(mesh);

      // Curving cortical traces follow the wrinkled surface, rather than a grid.
      const segments = [];
      const previous = new THREE.Vector3();
      const p = new THREE.Vector3();
      for (let band = 0; band < 16; band++) {
        const thetaBase = 0.21 + band * 0.174;
        for (let j = 0; j <= 110; j++) {
          const phi = 0.035 + (Math.PI - 0.07) * j / 110;
          const theta = clamp(thetaBase + 0.064 * Math.sin(phi * 8.0 + band * 1.3)
            + 0.043 * Math.sin(phi * 17.0 - band * 0.4), 0.08, Math.PI - 0.08);
          cortexPoint(theta, phi, side, p).multiplyScalar(1.004);
          if (j) segments.push(previous.x, previous.y, previous.z, p.x, p.y, p.z);
          previous.copy(p);
        }
      }
      for (let band = 0; band < 8; band++) {
        const phiBase = 0.22 + band * 0.38;
        for (let j = 0; j <= 80; j++) {
          const theta = 0.20 + (Math.PI - 0.40) * j / 80;
          const phi = clamp(phiBase + 0.06 * Math.sin(theta * 7.0 + band)
            + 0.035 * Math.sin(theta * 19.0), 0.03, Math.PI - 0.03);
          cortexPoint(theta, phi, side, p).multiplyScalar(1.006);
          if (j) segments.push(previous.x, previous.y, previous.z, p.x, p.y, p.z);
          previous.copy(p);
        }
      }
      const foldGeometry = new THREE.BufferGeometry();
      foldGeometry.setAttribute('position', new THREE.Float32BufferAttribute(segments, 3));
      const folds = new THREE.LineBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.24, depthWrite: false });
      this.foldMaterials.push(folds);
      this.cortex.add(new THREE.LineSegments(foldGeometry, folds));
    }

    // Distinct cerebellar folia and a short brainstem make the silhouette legible.
    const cerebellumMaterial = makeCortexMaterial(0.23);
    this.cortexMaterials.push(cerebellumMaterial);
    const cerebellumGeometry = new THREE.SphereGeometry(1, 48, 32);
    const cerebellumPosition = cerebellumGeometry.attributes.position;
    for (let i = 0; i < cerebellumPosition.count; i++) {
      const x = cerebellumPosition.getX(i);
      const y = cerebellumPosition.getY(i);
      const z = cerebellumPosition.getZ(i);
      const fold = 1 + 0.045 * Math.sin(y * 28 + Math.atan2(z, x) * 1.5);
      cerebellumPosition.setXYZ(i, x * 1.50 * fold, y * 0.84 - 1.65, z * 1.18 * fold - 1.70);
    }
    cerebellumGeometry.computeVertexNormals();
    this.cortex.add(new THREE.Mesh(cerebellumGeometry, cerebellumMaterial));
    const folia = [];
    for (let band = 0; band < 11; band++) {
      const y = -0.79 + band * 0.15;
      const radial = Math.sqrt(Math.max(0.01, 1 - y * y));
      for (let j = 0; j < 100; j++) {
        for (const k of [j, j + 1]) {
          const a = k / 100 * TAU;
          folia.push(Math.cos(a) * radial * 1.51, y * 0.84 - 1.65 + Math.sin(a * 3) * 0.02, Math.sin(a) * radial * 1.19 - 1.70);
        }
      }
    }
    const foliaGeometry = new THREE.BufferGeometry();
    foliaGeometry.setAttribute('position', new THREE.Float32BufferAttribute(folia, 3));
    const foliaMaterial = new THREE.LineBasicMaterial({ color: 0xaaaaaa, transparent: true, opacity: 0.22, depthWrite: false });
    this.foldMaterials.push(foliaMaterial);
    this.cortex.add(new THREE.LineSegments(foliaGeometry, foliaMaterial));
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -1.05, -0.75), new THREE.Vector3(0, -1.65, -0.8),
      new THREE.Vector3(0.04, -2.35, -0.72), new THREE.Vector3(0.10, -2.94, -0.43),
    ]);
    const stemMaterial = makeCortexMaterial(0.32);
    this.cortexMaterials.push(stemMaterial);
    this.cortex.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 24, 0.26, 12, false), stemMaterial));
  }

  _makeAssemblies() {
    this.conceptGeometry = new Map();
    const positions = [];
    const ensembles = [];
    const brightness = [];
    const sizes = [];
    const winners = [];
    const segmentPositions = [];
    const segmentEnsembles = [];
    const segmentStrengths = [];
    const segmentWinners = [];
    const pointConcepts = [];
    const lineConcepts = [];
    const localPositions = [];
    for (const concept of this.concepts) {
      const random = randomFor(`assemblies:${concept.id}`);
      const centers = [];
      const ensemble = new THREE.Vector3((random() - 0.5) * 3.5, (random() - 0.5) * 2.8 + 0.35, (random() - 0.5) * 4.0);
      const points = [];
      for (let cluster = 0; cluster < CLUSTERS; cluster++) {
        const theta = 0.40 + random() * 2.28;
        const phi = 0.23 + random() * 2.66;
        const side = cluster % 2 === 0 ? -1 : 1;
        const center = cortexPoint(theta, phi, side).multiplyScalar(0.64 + random() * 0.27);
        centers.push(center);
        for (let neuron = 0; neuron < NEURONS; neuron++) {
          const azimuth = random() * TAU;
          const elevation = Math.acos(random() * 2 - 1);
          const radius = neuron === 0 ? 0 : 0.065 + random() * 0.11;
          const offset = new THREE.Vector3(Math.cos(azimuth) * Math.sin(elevation), Math.cos(elevation), Math.sin(azimuth) * Math.sin(elevation)).multiplyScalar(radius);
          const point = center.clone().add(offset);
          const unitOffset = new THREE.Vector3((random() - 0.5), (random() - 0.5), (random() - 0.5)).normalize().multiplyScalar(Math.pow(random(), 0.333) * 0.29);
          const pointIndex = positions.length / 3;
          positions.push(point.x, point.y, point.z);
          ensembles.push(ensemble.x + unitOffset.x, ensemble.y + unitOffset.y, ensemble.z + unitOffset.z);
          brightness.push(0.06);
          sizes.push(neuron === 0 ? 1.8 : 0.85 + random() * 0.5);
          winners.push(0);
          pointConcepts.push(concept.id);
          localPositions.push(unitOffset);
          points.push(pointIndex);
          if (neuron > 0) {
            segmentPositions.push(center.x, center.y, center.z, point.x, point.y, point.z);
            segmentEnsembles.push(ensemble.x, ensemble.y, ensemble.z, ensemble.x + unitOffset.x, ensemble.y + unitOffset.y, ensemble.z + unitOffset.z);
            segmentStrengths.push(0.025, 0.025);
            segmentWinners.push(0, 0);
            lineConcepts.push({ id: concept.id, offset: unitOffset });
          }
        }
      }
      this.conceptGeometry.set(concept.id, { centers, ensemble, homeEnsemble: ensemble.clone(), points });
    }
    this.pointConcepts = pointConcepts;
    this.lineConcepts = lineConcepts;
    this.localPositions = localPositions;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aEnsemble', new THREE.Float32BufferAttribute(ensembles, 3));
    geometry.setAttribute('aBrightness', new THREE.Float32BufferAttribute(brightness, 1));
    geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('aWinner', new THREE.Float32BufferAttribute(winners, 1));
    geometry.computeBoundingSphere();
    this.nodeMaterial = new THREE.ShaderMaterial({
      uniforms: { uMode: { value: 0 }, uConverge: { value: 0 }, uDpr: { value: 1 }, uTime: { value: 0 } },
      vertexShader: `
        attribute vec3 aEnsemble;
        attribute float aBrightness;
        attribute float aSize;
        attribute float aWinner;
        uniform float uMode;
        uniform float uConverge;
        uniform float uDpr;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = mix(position, aEnsemble, uMode);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float light = max(aBrightness, aWinner * (0.30 + 0.70 * uConverge));
          float flicker = 0.91 + 0.09 * sin(uTime * 1.5 + position.x * 9.0 + position.z * 4.0);
          vAlpha = light * flicker;
          gl_PointSize = uDpr * mix(0.80, 2.30, light) * aSize * clamp(11.0 / max(0.25, -mv.z), 0.45, 3.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
          if (radius > 1.0) discard;
          float core = 1.0 - smoothstep(0.15, 1.0, radius);
          gl_FragColor = vec4(vec3(1.0), core * vAlpha);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.nodes = new THREE.Points(geometry, this.nodeMaterial);
    this.nodes.frustumCulled = false;
    this.scene.add(this.nodes);
    const localGeometry = new THREE.BufferGeometry();
    localGeometry.setAttribute('position', new THREE.Float32BufferAttribute(segmentPositions, 3));
    localGeometry.setAttribute('aEnsemble', new THREE.Float32BufferAttribute(segmentEnsembles, 3));
    localGeometry.setAttribute('aStrength', new THREE.Float32BufferAttribute(segmentStrengths, 1));
    localGeometry.setAttribute('aWinner', new THREE.Float32BufferAttribute(segmentWinners, 1));
    this.localMaterial = morphLineMaterial();
    this.localMaterial.uniforms.uActivity.value = 0.65;
    this.localLines = new THREE.LineSegments(localGeometry, this.localMaterial);
    this.localLines.frustumCulled = false;
    this.scene.add(this.localLines);
  }

  _makeSelectionMarkers() {
    this.selectionMarkers = [];
    for (let i = 0; i < CLUSTERS; i++) {
      const element = document.createElement('span');
      element.className = 'brain-assembly-marker';
      Object.assign(element.style, {
        position: 'absolute', color: '#fff', font: '12px ui-monospace, monospace',
        padding: '3px 5px', border: '1px solid rgba(255,255,255,.45)', borderRadius: '50%',
        background: 'rgba(9,10,12,.7)', transform: 'translate(-50%, -50%)', display: 'none',
      });
      this.labelLayer.appendChild(element);
      this.selectionMarkers.push(element);
    }
  }

  _makePulsePoints() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(4 * 4 * CLUSTERS * 2 * 3), 3));
    geometry.setAttribute('aAlpha', new THREE.Float32BufferAttribute(new Float32Array(4 * 4 * CLUSTERS * 2), 1));
    geometry.setDrawRange(0, 0);
    this.pulseMaterial = new THREE.ShaderMaterial({
      uniforms: { uDpr: { value: 1 } },
      vertexShader: `
        attribute float aAlpha;
        uniform float uDpr;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vAlpha = aAlpha;
          gl_PointSize = 4.8 * uDpr * clamp(11.0 / max(.3, -mv.z), .5, 2.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float r = length(gl_PointCoord - vec2(.5)) * 2.0;
          if (r > 1.0) discard;
          gl_FragColor = vec4(vec3(1.0), (1.0 - smoothstep(.0, 1.0, r)) * vAlpha);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.pulses = new THREE.Points(geometry, this.pulseMaterial);
    this.pulses.frustumCulled = false;
    this.scene.add(this.pulses);
  }

  setSnapshot(snapshot) {
    if (this.disposed) return;
    this.snapshot = snapshot;
    this.activeIds = new Set(snapshot.active || []);
    this.candidateIds = new Set((snapshot.candidates || []).slice(0, 4).map(candidate => candidate.id));
    const slots = [
      [-1.40, 1.28, 1.18], [1.40, 1.18, 1.18],
      [-1.40, -0.73, 1.12], [1.40, -0.73, 1.12],
    ];
    for (const [id, info] of this.conceptGeometry) info.ensemble.copy(info.homeEnsemble);
    (snapshot.active || []).forEach((id, index) => this.conceptGeometry.get(id)?.ensemble.set(...slots[index % 4]));
    (snapshot.candidates || []).slice(0, 4).forEach((candidate, index) => {
      const positions = [[0, 0.36, -0.62], [0, 1.30, -1.95], [-1.35, -0.10, -1.9], [1.35, -0.10, -1.9]];
      this.conceptGeometry.get(candidate.id)?.ensemble.set(...positions[index]);
    });
    const ensembleAttribute = this.nodes.geometry.attributes.aEnsemble;
    for (let i = 0; i < this.pointConcepts.length; i++) {
      const center = this.conceptGeometry.get(this.pointConcepts[i]).ensemble;
      const offset = this.localPositions[i];
      const scale = this.activeIds.has(this.pointConcepts[i]) || this.candidateIds.has(this.pointConcepts[i]) ? 1 : 0.40;
      ensembleAttribute.setXYZ(i, center.x + offset.x * scale, center.y + offset.y * scale, center.z + offset.z * scale);
    }
    ensembleAttribute.needsUpdate = true;
    const lineEnsemble = this.localLines.geometry.attributes.aEnsemble;
    this.lineConcepts.forEach((line, index) => {
      const center = this.conceptGeometry.get(line.id).ensemble;
      const scale = this.activeIds.has(line.id) || this.candidateIds.has(line.id) ? 1 : 0.40;
      lineEnsemble.setXYZ(index * 2, center.x, center.y, center.z);
      lineEnsemble.setXYZ(index * 2 + 1, center.x + line.offset.x * scale, center.y + line.offset.y * scale, center.z + line.offset.z * scale);
    });
    lineEnsemble.needsUpdate = true;
    this._updateBrightness();
    this._rebuildRoutes();
    this._rebuildLabels();
  }

  _updateBrightness() {
    if (!this.snapshot) return;
    const brightness = this.nodes.geometry.attributes.aBrightness;
    const winners = this.nodes.geometry.attributes.aWinner;
    for (let i = 0; i < this.pointConcepts.length; i++) {
      const id = this.pointConcepts[i];
      const isActive = this.activeIds.has(id);
      let value = isActive ? 0.95 : this.candidateIds.has(id) ? 0.20 : 0.055;
      if (this.selected) value = id === this.selected ? 1 : value * 0.36;
      brightness.setX(i, value);
      winners.setX(i, id === this.snapshot.winner && (!this.selected || this.selected === id) ? 1 : 0);
    }
    brightness.needsUpdate = true;
    winners.needsUpdate = true;
    const strengths = this.localLines.geometry.attributes.aStrength;
    const lineWinner = this.localLines.geometry.attributes.aWinner;
    this.lineConcepts.forEach((line, index) => {
      let strength = this.activeIds.has(line.id) ? 0.38 : this.candidateIds.has(line.id) ? 0.12 : 0.025;
      if (this.selected) strength *= line.id === this.selected ? 1.55 : 0.25;
      const isWinner = line.id === this.snapshot.winner ? 1 : 0;
      for (const vertex of [index * 2, index * 2 + 1]) {
        strengths.setX(vertex, strength);
        lineWinner.setX(vertex, isWinner);
      }
    });
    strengths.needsUpdate = true;
    lineWinner.needsUpdate = true;
  }

  _rebuildRoutes() {
    if (this.routeLines) {
      this.scene.remove(this.routeLines);
      this.routeLines.geometry.dispose();
      this.routeLines.material.dispose();
    }
    const positions = [];
    const ensembles = [];
    const strengths = [];
    const winners = [];
    this.routes = [];
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const d = new THREE.Vector3();
    const candidates = (this.snapshot.candidates || []).slice(0, 4);
    candidates.forEach((candidate, candidateIndex) => {
      const destination = this.conceptGeometry.get(candidate.id);
      if (!destination) return;
      (this.snapshot.active || []).forEach((id, sourceIndex) => {
        const source = this.conceptGeometry.get(id);
        if (!source) return;
        const contribution = candidate.contributions?.find(value => value.id === id)?.value || 0;
        const maxContribution = Math.max(0.001, ...(candidate.contributions || []).map(value => value.value));
        const amount = clamp(contribution / maxContribution, 0.12, 1);
        for (let cluster = 0; cluster < CLUSTERS; cluster++) {
          const curve = curveBetween(source.centers[cluster], destination.centers[(cluster + sourceIndex) % CLUSTERS], cluster + sourceIndex * 4);
          const ensembleCurve = curveBetween(source.ensemble, destination.ensemble, sourceIndex + candidateIndex * 2, true);
          const winner = candidate.id === this.snapshot.winner;
          let strength = (winner ? 0.32 : 0.12) * (0.34 + amount * 0.66);
          if (this.selected) strength *= id === this.selected || candidate.id === this.selected ? 1.6 : 0.16;
          this.routes.push({ curve, ensembleCurve, winner, cluster, strength, amount, source: id, destination: candidate.id });
          for (let segment = 0; segment < 24; segment++) {
            curve.getPoint(segment / 24, a);
            curve.getPoint((segment + 1) / 24, b);
            ensembleCurve.getPoint(segment / 24, c);
            ensembleCurve.getPoint((segment + 1) / 24, d);
            positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
            ensembles.push(c.x, c.y, c.z, d.x, d.y, d.z);
            // Six distributed paths become one readable line at the ensemble scale.
            const lineStrength = strength / (cluster === 0 ? 1 : 1.5);
            strengths.push(lineStrength, lineStrength);
            winners.push(winner ? 1 : 0, winner ? 1 : 0);
          }
        }
      });
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aEnsemble', new THREE.Float32BufferAttribute(ensembles, 3));
    geometry.setAttribute('aStrength', new THREE.Float32BufferAttribute(strengths, 1));
    geometry.setAttribute('aWinner', new THREE.Float32BufferAttribute(winners, 1));
    this.routeMaterial = morphLineMaterial();
    this.routeLines = new THREE.LineSegments(geometry, this.routeMaterial);
    this.routeLines.frustumCulled = false;
    this.scene.add(this.routeLines);
    this.pulses.geometry.setDrawRange(0, this.routes.length * 2);
  }

  _rebuildLabels() {
    this.labels.forEach(label => label.element.remove());
    this.labels = [];
    const entries = [
      ...(this.snapshot.active || []).map((id, slot) => ({ id, kind: 'active', slot })),
      ...(this.snapshot.candidates || []).slice(0, 1).map((candidate, slot) => ({ id: candidate.id, kind: 'candidate', slot })),
    ];
    for (const { id, kind, slot } of entries) {
      const concept = this.byId.get(id);
      if (!concept) continue;
      const label = createLabel(concept, kind, this.onSelect);
      label.slot = slot;
      label.picture.style.display = this.pictures ? '' : 'none';
      this.labelLayer.appendChild(label.element);
      this.labels.push(label);
    }
    this._styleSelection();
  }

  setMode(mode) {
    this.mode = mode === 'ensembles' ? 'ensembles' : 'assemblies';
    this.container.dataset.brainMode = this.mode;
  }

  setSelected(id) {
    this.selected = id && this.byId.has(id) ? id : null;
    this._updateBrightness();
    if (this.snapshot) this._rebuildRoutes();
    this._styleSelection();
  }

  _styleSelection() {
    for (const label of this.labels) {
      const selected = label.concept.id === this.selected;
      label.element.classList.toggle('is-selected', selected);
      label.element.setAttribute('aria-pressed', String(selected));
      label.element.style.borderColor = selected ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.14)';
      label.element.style.background = selected ? 'rgba(25,26,28,.94)' : 'rgba(9,10,12,.76)';
    }
  }

  setPictures(value) {
    this.pictures = Boolean(value);
    for (const label of this.labels) label.picture.style.display = this.pictures ? '' : 'none';
  }

  setAutoRotate(value) {
    this.autoRotate = Boolean(value);
    this.controls.autoRotate = this.autoRotate;
  }

  setOpacity(value) {
    this.opacity = clamp(Number(value) || 0, 0, 1);
    for (const material of this.cortexMaterials) material.uniforms.uOpacity.value = this.opacity;
    for (const material of this.foldMaterials) material.opacity = this.opacity * 0.80;
  }

  resetView() {
    if (this.disposed) return;
    const portrait = this.width / this.height < 1.05;
    const scale = portrait ? 1.16 : 1;
    this.camera.position.set(7.0 * scale, 3.35 * scale, 9.45 * scale);
    this.controls.target.set(0, -0.02, 0);
    this.controls.update();
  }

  enterBrain() {
    if (this.disposed) return;
    this.camera.position.set(0.32, 0.60, 3.65);
    this.controls.target.set(0, 0.28, -0.60);
    this.controls.autoRotate = false;
    this.autoRotate = false;
    this.controls.update();
  }

  resize() {
    if (this.disposed) return;
    const bounds = this.container.getBoundingClientRect();
    this.width = Math.max(1, bounds.width);
    this.height = Math.max(1, bounds.height);
    const ratio = Math.min(window.devicePixelRatio || 1, this.width < 600 ? 1.5 : 1.75);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    if (this.nodeMaterial) this.nodeMaterial.uniforms.uDpr.value = ratio;
    if (this.pulseMaterial) this.pulseMaterial.uniforms.uDpr.value = ratio;
  }

  _screenPosition(point, out = this._project) {
    out.copy(point).project(this.camera);
    out.x = (out.x * 0.5 + 0.5) * this.width;
    out.y = (-out.y * 0.5 + 0.5) * this.height;
    return out;
  }

  _updateLabels(phase, phaseProgress) {
    const occupied = [];
    for (const label of this.labels) {
      const info = this.conceptGeometry.get(label.concept.id);
      const active = label.kind === 'active';
      let anchor = info.ensemble;
      if (this.modeMix < 0.95) {
        const slot = label.slot;
        const desiredX = this.width * (slot % 2 === 0 ? 0.28 : 0.72);
        const desiredY = this.height * (slot < 2 ? 0.30 : 0.64);
        let best = info.centers[0];
        let cost = Infinity;
        for (const center of info.centers) {
          const screen = this._screenPosition(center);
          const candidateCost = active
            ? Math.pow(screen.x - desiredX, 2) + Math.pow(screen.y - desiredY, 2) * 1.2
            : Math.pow(screen.x - this.width * 0.5, 2) + Math.pow(screen.y - this.height * 0.48, 2);
          if (candidateCost < cost) { cost = candidateCost; best = center; }
        }
        this._scratch.copy(best).lerp(info.ensemble, this.modeMix);
        anchor = this._scratch;
      }
      const position = this._screenPosition(anchor);
      const estimatedWidth = Math.max(80, label.concept.label.length * 8 + (this.pictures ? 42 : 22));
      let x = clamp(position.x, estimatedWidth / 2 + 12, this.width - estimatedWidth / 2 - 12);
      let y = clamp(position.y - (active ? 28 : -24), 56, this.height - 48);
      for (let attempt = 0; attempt < 3; attempt++) {
        const overlap = occupied.find(other => Math.abs(x - other.x) < (estimatedWidth + other.width) / 2 + 8 && Math.abs(y - other.y) < 38);
        if (!overlap) break;
        y = clamp(y + (y < this.height / 2 ? -40 : 40), 52, this.height - 44);
      }
      occupied.push({ x, y, width: estimatedWidth });
      label.x = label.x === null ? x : label.x + (x - label.x) * 0.22;
      label.y = label.y === null ? y : label.y + (y - label.y) * 0.22;
      label.element.style.left = `${label.x.toFixed(1)}px`;
      label.element.style.top = `${label.y.toFixed(1)}px`;
      let opacity = active ? 1 : phase === 'converge' || phase === 'update' ? 0.96 : 0.60;
      if (this.selected && label.concept.id !== this.selected) opacity *= 0.55;
      if (position.z < -1 || position.z > 1) opacity = 0;
      label.element.style.opacity = String(opacity);
      label.element.style.pointerEvents = opacity > 0 ? 'auto' : 'none';
      if (!active) label.element.title = phase === 'converge' || phase === 'update' ? 'Converging on the next concept' : 'Leading candidate from the four current concepts';
    }
    const selectedInfo = this.selected ? this.conceptGeometry.get(this.selected) : null;
    for (let i = 0; i < this.selectionMarkers.length; i++) {
      const marker = this.selectionMarkers[i];
      if (!selectedInfo || this.modeMix > 0.55) { marker.style.display = 'none'; continue; }
      const position = this._screenPosition(selectedInfo.centers[i]);
      marker.style.display = position.z > -1 && position.z < 1 ? '' : 'none';
      marker.style.left = `${position.x.toFixed(1)}px`;
      marker.style.top = `${position.y.toFixed(1)}px`;
      marker.textContent = `${this.byId.get(this.selected).label.charAt(0).toLowerCase()}${i + 1}`;
    }
  }

  _pick(event) {
    if (!this._pointerDown || !this.snapshot) return;
    const distance = Math.hypot(event.clientX - this._pointerDown.x, event.clientY - this._pointerDown.y);
    this._pointerDown = null;
    if (distance > 5) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    let best = null;
    let bestDistance = 27;
    for (const id of [...this.snapshot.active, this.snapshot.winner]) {
      const info = this.conceptGeometry.get(id);
      if (!info) continue;
      const targets = this.modeMix > 0.5 ? [info.ensemble] : info.centers;
      for (const point of targets) {
        const screen = this._screenPosition(point);
        const d = Math.hypot(screen.x - x, screen.y - y);
        if (d < bestDistance && screen.z > -1 && screen.z < 1) { best = id; bestDistance = d; }
      }
    }
    if (best) this.onSelect?.(best);
  }

  animate(timeSeconds, phase = 'hold', phaseProgress = 0) {
    if (this.disposed || this.contextLost) return;
    const dt = this.lastTime === null ? 1 / 60 : clamp(timeSeconds - this.lastTime, 0, 0.1);
    this.lastTime = timeSeconds;
    const desiredMode = this.mode === 'ensembles' ? 1 : 0;
    this.modeMix += (desiredMode - this.modeMix) * (1 - Math.exp(-dt * 5));
    if (Math.abs(desiredMode - this.modeMix) < 0.001) this.modeMix = desiredMode;
    this.controls.update(dt);
    const p = clamp(phaseProgress, 0, 1);
    const converge = phase === 'converge' ? p : phase === 'update' ? 1 : 0;
    const activity = phase === 'spread' ? 0.45 + p * 0.55 : phase === 'converge' ? 0.9 : phase === 'update' ? 0.8 : 0.20;
    this.nodeMaterial.uniforms.uMode.value = this.modeMix;
    this.nodeMaterial.uniforms.uConverge.value = converge;
    this.nodeMaterial.uniforms.uTime.value = timeSeconds;
    this.localMaterial.uniforms.uMode.value = this.modeMix;
    this.localMaterial.uniforms.uConverge.value = converge * 0.6;
    if (this.routeMaterial) {
      this.routeMaterial.uniforms.uMode.value = this.modeMix;
      this.routeMaterial.uniforms.uActivity.value = activity;
      this.routeMaterial.uniforms.uConverge.value = converge;
    }
    const positions = this.pulses.geometry.attributes.position;
    const alphas = this.pulses.geometry.attributes.aAlpha;
    this.routes.forEach((route, index) => {
      for (let trail = 0; trail < 2; trail++) {
        let t;
        if (phase === 'spread') t = (p * 1.25 + route.cluster * 0.11 + trail * 0.43) % 1;
        else if (phase === 'converge') t = clamp(0.35 + p * 0.65 - trail * 0.13, 0, 1);
        else if (phase === 'update') t = 0.98;
        else t = 0.04 + route.cluster * 0.025;
        route.curve.getPoint(t, this._scratch);
        route.ensembleCurve.getPoint(t, this._scratch2);
        this._scratch.lerp(this._scratch2, this.modeMix);
        const pointIndex = index * 2 + trail;
        positions.setXYZ(pointIndex, this._scratch.x, this._scratch.y, this._scratch.z);
        let alpha = activity * (route.winner ? 1 : 0.46) * (trail ? 0.45 : 1) * (0.40 + route.amount * 0.60);
        if (phase === 'hold') alpha = 0;
        if (phase === 'converge' && !route.winner) alpha *= 1 - p;
        if (this.modeMix > 0 && route.cluster > 0) alpha *= 1 - this.modeMix * 0.94;
        if (this.selected && route.source !== this.selected && route.destination !== this.selected) alpha *= 0.15;
        alphas.setX(pointIndex, alpha);
      }
    });
    positions.needsUpdate = true;
    alphas.needsUpdate = true;
    this.camera.updateMatrixWorld();
    this._updateLabels(phase, p);
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this.disposed) return;
    this.disposed = true;
    this.resizeObserver?.disconnect();
    this.controls.dispose();
    const geometries = new Set();
    const materials = new Set();
    this.scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored);
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelLayer.remove();
  }
}
