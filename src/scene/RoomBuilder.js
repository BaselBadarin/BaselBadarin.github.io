import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {
  FLOOR_VERTEX_SHADER,
  FLOOR_FRAGMENT_SHADER,
  WALL_GRID_VERTEX_SHADER,
  WALL_GRID_FRAGMENT_SHADER,
  CEILING_VERTEX_SHADER,
  CEILING_FRAGMENT_SHADER,
  SPHERE_CORE_VERTEX_SHADER,
  SPHERE_CORE_FRAGMENT_SHADER,
  BEAM_VERTEX_SHADER,
  BEAM_FRAGMENT_SHADER
} from '../shaders/mathShaders.js';
import {
  createLeftWallMathBoard,
  createRightWallMathBoard,
  createBackWallMathBoard,
  createEquationTexture,
  createFloorAnnotationsTexture,
  createCeilingTileTexture,
  createSphereEquationTexture,
  createGlowSpriteTexture
} from '../utils/canvasTextures.js';

function gaussianRandom() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Reconstructs the entire futuristic 3D mathematical room:
 * - Glossy real-time Reflector circular floor + concentric holographic rings & etched markings
 * - Illuminated architectural mathematical walls with crisp equations, graphs & 3D reliefs
 * - Coffered ceiling with traveling light wave & multi-layered volumetric light cones
 * - Dominant transparent Brownian motion sphere with 3 dense luminous stochastic trails
 * - Large continuously deforming Möbius ribbon with glowing edge rails + layered particle depth
 */
export function buildMathematicalRoom(scene, { reflections = false } = {}) {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'MathematicalRoom';
  scene.add(roomGroup);

  const animatedUniforms = [];
  const updaters = [];
  const glowSprite = createGlowSpriteTexture();

  // 1. GLOSSY REAL-TIME REFLECTIVE CIRCULAR FLOOR + HOLOGRAPHIC OVERLAY
  const floorCenterZ = -0.7;
  const floorY = -3.65;

  const reflector = reflections ? new Reflector(new THREE.CircleGeometry(11.6, 96), {
    clipBias: 0.003,
    multisample: 0,
    textureWidth: 768,
    textureHeight: 768,
    color: 0x334d6e
  }) : new THREE.Mesh(new THREE.CircleGeometry(11.6, 96), new THREE.MeshBasicMaterial({ color: 0x081525 }));
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, floorY - 0.015, floorCenterZ);
  roomGroup.add(reflector);
  // Refresh the planar reflection at most 30 times per second. Keep the
  // previous valid reflection between updates and restore renderer state.
  if (reflections) {
    const renderReflection = reflector.onBeforeRender.bind(reflector);
    let lastReflection = -Infinity;
    reflector.onBeforeRender = function(renderer, scene, camera, ...args) {
      const now = performance.now();
      if (now - lastReflection < 1000 / 30) return;
      const target = renderer.getRenderTarget();
      const viewport = renderer.getViewport(new THREE.Vector4());
      const scissor = renderer.getScissor(new THREE.Vector4());
      const scissorTest = renderer.getScissorTest();
      const xr = renderer.xr.enabled;
      const shadowUpdate = renderer.shadowMap.autoUpdate;
      try {
        renderReflection(renderer, scene, camera, ...args);
        lastReflection = now;
      } finally {
        reflector.visible = true;
        renderer.xr.enabled = xr;
        renderer.shadowMap.autoUpdate = shadowUpdate;
        renderer.setRenderTarget(target);
        // Restore global viewport/scissor only for the default framebuffer;
        // offscreen targets already restore their own pixel-space state.
        if (target === null) {
          renderer.setViewport(viewport);
          renderer.setScissor(scissor);
          renderer.setScissorTest(scissorTest);
        }
      }
    };
  }

  const floorGeo = new THREE.CircleGeometry(11.6, 128);
  const floorMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX_SHADER,
    fragmentShader: FLOOR_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPrimaryColor: { value: new THREE.Color('#3de8ff') },
      uSecondaryColor: { value: new THREE.Color('#9a5cff') },
      uWarmColor: { value: new THREE.Color('#ff9d52') }
    }
  });
  animatedUniforms.push(floorMat.uniforms);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, floorY, floorCenterZ);
  roomGroup.add(floorMesh);

  // Polar ticks & etched mathematical equations rotating slowly on the circular floor
  const floorAnnotTex = createFloorAnnotationsTexture();
  const floorAnnotMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(21.4, 21.4),
    new THREE.MeshBasicMaterial({
      map: floorAnnotTex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  floorAnnotMesh.rotation.x = -Math.PI / 2;
  floorAnnotMesh.position.set(0, floorY + 0.03, floorCenterZ);
  roomGroup.add(floorAnnotMesh);

  // Central multi-ring emitter pedestal
  const pedestalGroup = new THREE.Group();
  pedestalGroup.position.set(0, floorY + 0.06, -0.2);
  roomGroup.add(pedestalGroup);

  const pedRings = [
    { r: 1.45, tube: 0.032, color: '#58ecff', y: 0.06 },
    { r: 2.08, tube: 0.024, color: '#3eb8ff', y: 0.02 },
    { r: 2.75, tube: 0.018, color: '#9c6bff', y: -0.01 },
    { r: 3.45, tube: 0.014, color: '#42d9ff', y: -0.03 }
  ];
  pedRings.forEach((cfg, idx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.r, cfg.tube, 12, 80),
      new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = cfg.y;
    pedestalGroup.add(ring);
    updaters.push((t) => {
      ring.rotation.z = t * (idx % 2 === 0 ? 0.32 : -0.22);
    });
  });

  // Upward volumetric holographic cone from pedestal to core
  const upBeamMat = new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX_SHADER,
    fragmentShader: BEAM_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#4de6ff') },
      uTime: { value: 0 },
      uDirection: { value: 1.0 },
      uStrength: { value: 0.14 }
    }
  });
  animatedUniforms.push(upBeamMat.uniforms);
  const upBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 0.95, 3.9, 44, 1, true), upBeamMat);
  upBeam.position.set(0, -1.65, -0.2);
  roomGroup.add(upBeam);
  updaters.push(t => { upBeamMat.uniforms.uStrength.value = 0.14 + 0.035 * Math.sin(t * 1.3); });

  // 2. ARCHITECTURAL MATHEMATICAL WALLS (LEFT, BACK, RIGHT)
  const makeWallMat = (seed, glowHex) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: WALL_GRID_VERTEX_SHADER,
      fragmentShader: WALL_GRID_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uGridColor: { value: new THREE.Color('#2c94ff') },
        uGlowColor: { value: new THREE.Color(glowHex) },
        uSeed: { value: seed }
      }
    });
    animatedUniforms.push(mat.uniforms);
    return mat;
  };

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(29, 12.6), makeWallMat(0.1, '#2a78ff'));
  backWall.position.set(0, 1.95, -12.6);
  roomGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 12.6), makeWallMat(0.45, '#7c4dff'));
  leftWall.position.set(-12.9, 1.95, -0.4);
  leftWall.rotation.y = Math.PI / 2;
  roomGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(26, 12.6), makeWallMat(0.8, '#28d7ff'));
  rightWall.position.set(12.9, 1.95, -0.4);
  rightWall.rotation.y = -Math.PI / 2;
  roomGroup.add(rightWall);

  function mountWallBoard(tex, pos, rotY, size, opacity = 0.92) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.y = rotY;
    roomGroup.add(mesh);
    return mesh;
  }

  mountWallBoard(createLeftWallMathBoard(), [-12.6, 2.05, -1.6], Math.PI / 2, [15.8, 9.8], 0.92);
  mountWallBoard(createRightWallMathBoard(), [12.6, 2.05, -1.6], -Math.PI / 2, [15.8, 9.8], 0.92);
  mountWallBoard(createBackWallMathBoard(), [0, 2.15, -12.3], 0, [19.5, 9.6], 0.78);

  // Parallax floating glass equation plaques
  const floatingEqLeft = mountWallBoard(
    createEquationTexture(['∂u/∂t = κ Δu', '‖u − u_h‖_{L²} ≤ Ch²'], { fontSize: 54, color: '#b4f4ff' }),
    [-10.9, 5.05, -5.8],
    Math.PI / 2.6,
    [4.6, 1.7],
    0.88
  );
  const floatingEqRight = mountWallBoard(
    createEquationTexture(['E(t) = ½(‖uₜ‖² + ‖∇u‖²)', 'dXₜ = μ dt + σ dWₜ'], { fontSize: 52, color: '#edd4ff' }),
    [10.9, 5.05, -5.8],
    -Math.PI / 2.6,
    [4.6, 1.7],
    0.88
  );
  updaters.push((t) => {
    floatingEqLeft.position.y = 5.05 + Math.sin(t * 0.8) * 0.14;
    floatingEqRight.position.y = 5.05 + Math.cos(t * 0.75) * 0.14;
  });

  // Animated 3D Wall Surface Reliefs
  function createWallWaveRelief(pos, rotY, colorA, colorB, phaseOffset, scaleX = 4.6, scaleY = 2.6) {
    const nx = 30;
    const ny = 18;
    const positions = [];
    const colors = [];
    const indices = [];
    const cA = new THREE.Color(colorA);
    const cB = new THREE.Color(colorB);

    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= ny; j++) {
        positions.push((i / nx - 0.5) * scaleX, (j / ny - 0.5) * scaleY, 0);
        const c = cA.clone().lerp(cB, i / nx);
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const a = i * (ny + 1) + j;
        const b = (i + 1) * (ny + 1) + j;
        const d = i * (ny + 1) + j + 1;
        indices.push(a, b, a, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mesh = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending
      })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.y = rotY;
    roomGroup.add(mesh);

    updaters.push((t) => {
      const attr = geo.attributes.position;
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j <= ny; j++) {
          const idx = i * (ny + 1) + j;
          const u = (i / nx - 0.5) * 2.4;
          const v = (j / ny - 0.5) * 2.0;
          const r2 = u * u + v * v;
          const z =
            0.88 * Math.exp(-r2 * 1.05) * Math.cos(2.7 * u - t * 2.0 + phaseOffset) +
            0.22 * Math.sin(3.4 * v + t * 1.4);
          attr.setZ(idx, z);
        }
      }
      attr.needsUpdate = true;
    });
  }

  createWallWaveRelief([-11.95, 2.35, -3.5], Math.PI / 2, '#4df0ff', '#ff70c8', 0);
  createWallWaveRelief([11.95, -1.25, -2.5], -Math.PI / 2, '#4df0ff', '#b47cff', 1.8);
  createWallWaveRelief([11.95, 2.35, -6.2], -Math.PI / 2, '#ffd37a', '#4df0ff', 3.1, 3.8, 2.1);

  // Back wall animated harmonic curve
  {
    const segs = 140;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      pts.push(new THREE.Vector3((i / segs - 0.5) * 11.2, 0, 0));
    }
    const curveGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const curveLine = new THREE.Line(
      curveGeo,
      new THREE.LineBasicMaterial({
        color: '#57ecff',
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending
      })
    );
    curveLine.position.set(0, 5.45, -12.1);
    roomGroup.add(curveLine);
    updaters.push((t) => {
      const attr = curveGeo.attributes.position;
      for (let i = 0; i <= segs; i++) {
        const u = (i / segs) * Math.PI * 4;
        const y = 0.58 * Math.sin(u - t * 1.8) + 0.24 * Math.sin(3 * u + t * 1.1);
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    });
  }

  // Left Wall Glowing 3D Lorenz Attractor Butterfly
  {
    const pts = [];
    const cols = [];
    let x = 0.1;
    let y = 0;
    let z = 0;
    const dt = 0.008;
    const c1 = new THREE.Color('#42e3ff');
    const c2 = new THREE.Color('#ff80d8');
    for (let i = 0; i < 2400; i++) {
      const dx = 10 * (y - x);
      const dy = x * (28 - z) - y;
      const dz = x * y - (8 / 3) * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
      pts.push(x * 0.075, (z - 24) * 0.075, y * 0.075);
      const c = c1.clone().lerp(c2, i / 2400);
      cols.push(c.r, c.g, c.b);
    }
    const lorenzGeo = new THREE.BufferGeometry();
    lorenzGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    lorenzGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const lorenzLine = new THREE.Line(
      lorenzGeo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending
      })
    );
    lorenzLine.position.set(-10.9, -1.35, -3.2);
    lorenzLine.rotation.y = Math.PI / 2.2;
    roomGroup.add(lorenzLine);
    updaters.push((t) => {
      lorenzLine.rotation.y = Math.PI / 2.2 + Math.sin(t * 0.45) * 0.25;
    });
  }

  // 3. COFFERED CEILING WITH ANIMATED LIGHT WAVE & OVERHEAD VOLUMETRIC CONES
  const ceilingTex = createCeilingTileTexture();
  const ceilingMat = new THREE.ShaderMaterial({
    vertexShader: CEILING_VERTEX_SHADER,
    fragmentShader: CEILING_FRAGMENT_SHADER,
    transparent: true,
    uniforms: {
      uMap: { value: ceilingTex },
      uTime: { value: 0 }
    }
  });
  animatedUniforms.push(ceilingMat.uniforms);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(30, 28), ceilingMat);
  ceiling.position.set(0, 7.8, -1.6);
  ceiling.rotation.x = Math.PI / 2;
  roomGroup.add(ceiling);

  const downBeamPositions = [
    [0, 4.2, -1.2],
    [-5.8, 4.3, -4.6],
    [5.8, 4.3, -4.6]
  ];
  downBeamPositions.forEach(([bx, by, bz], idx) => {
    const beamMat = new THREE.ShaderMaterial({
      vertexShader: BEAM_VERTEX_SHADER,
      fragmentShader: BEAM_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(idx === 0 ? '#50d8ff' : '#3a86ff') },
        uTime: { value: 0 },
        uDirection: { value: -1.0 },
        uStrength: { value: 0.17 }
      }
    });
    animatedUniforms.push(beamMat.uniforms);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 3.6, 7.2, 36, 1, true), beamMat);
    cone.position.set(bx, by, bz);
    roomGroup.add(cone);
    updaters.push(t => { beamMat.uniforms.uStrength.value = 0.17 + 0.045 * Math.sin(t * 0.9 + idx * 1.7); });
  });

  // Vertical glowing holographic light threads in background
  const threadPositions = [];
  for (let i = -10.5; i <= 10.5; i += 1.5) {
    threadPositions.push(i, floorY, -8.8 - Math.abs(i) * 0.2, i, 7.8, -8.8 - Math.abs(i) * 0.2);
  }
  const threadGeo = new THREE.BufferGeometry();
  threadGeo.setAttribute('position', new THREE.Float32BufferAttribute(threadPositions, 3));
  roomGroup.add(
    new THREE.LineSegments(
      threadGeo,
      new THREE.LineBasicMaterial({
        color: '#4ad8ff',
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending
      })
    )
  );

  // 4. DOMINANT CENTRAL BROWNIAN MOTION SPHERE (LARGE, BRIGHT, CRYSTAL-CLEAR)
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0.55, -0.2);
  roomGroup.add(coreGroup);

  const sphereRadius = 2.28;
  const sphereMat = new THREE.ShaderMaterial({
    vertexShader: SPHERE_CORE_VERTEX_SHADER,
    fragmentShader: SPHERE_CORE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } }
  });
  animatedUniforms.push(sphereMat.uniforms);
  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(sphereRadius, 64, 64), sphereMat);
  coreGroup.add(coreSphere);

  // Subtle holographic latitude/longitude grid on the sphere rim
  const innerCage = new THREE.Mesh(
    new THREE.SphereGeometry(sphereRadius * 0.992, 24, 16),
    new THREE.MeshBasicMaterial({
      color: '#5be4ff',
      wireframe: true,
      transparent: true,
      opacity: 0.075
    })
  );
  coreGroup.add(innerCage);

  // Three dense, luminous evolving stochastic trajectories inside the Brownian sphere
  // Uses interpolated sub-steps + glow sprite particle trails so paths shine unmistakably!
  const trailConfigs = [
    { start: new THREE.Vector3(-1.35, 0.2, 0.0), cStart: '#44f7ff', cEnd: '#528dff', nodes: 140, sub: 4 },
    { start: new THREE.Vector3(0.15, -0.85, 0.5), cStart: '#9f68ff', cEnd: '#ff5ed2', nodes: 130, sub: 4 },
    { start: new THREE.Vector3(0.75, 0.55, -0.45), cStart: '#ff6ec7', cEnd: '#ffd37a', nodes: 120, sub: 4 }
  ];

  const trails = trailConfigs.map((cfg) => {
    const nodes = [];
    let bp = cfg.start.clone();
    for (let i = 0; i < cfg.nodes; i++) {
      nodes.push(bp.clone());
      bp = bp.clone().add(
        new THREE.Vector3(
          gaussianRandom() * 0.14,
          gaussianRandom() * 0.14,
          gaussianRandom() * 0.14
        )
      );
      if (bp.length() > sphereRadius * 0.82) bp.multiplyScalar(0.68);
    }

    const totalPts = (cfg.nodes - 1) * cfg.sub + 1;
    const posArr = new Float32Array(totalPts * 3);
    const colArr = new Float32Array(totalPts * 3);
    const cA = new THREE.Color(cfg.cStart);
    const cB = new THREE.Color(cfg.cEnd);
    const trailColor = new THREE.Color();

    const sync = () => {
      let ptr = 0;
      for (let i = 0; i < cfg.nodes - 1; i++) {
        const p0 = nodes[i];
        const p1 = nodes[i + 1];
        for (let s = 0; s < cfg.sub; s++) {
          const frac = s / cfg.sub;
          const x = p0.x + (p1.x - p0.x) * frac;
          const y = p0.y + (p1.y - p0.y) * frac;
          const z = p0.z + (p1.z - p0.z) * frac;
          posArr[ptr * 3] = x;
          posArr[ptr * 3 + 1] = y;
          posArr[ptr * 3 + 2] = z;

          const tNorm = ptr / (totalPts - 1);
          const c = trailColor.copy(cA).lerp(cB, tNorm);
          const brightness = 0.25 + 0.85 * Math.pow(tNorm, 0.9);
          colArr[ptr * 3] = c.r * brightness;
          colArr[ptr * 3 + 1] = c.g * brightness;
          colArr[ptr * 3 + 2] = c.b * brightness;
          ptr++;
        }
      }
      const last = nodes[nodes.length - 1];
      posArr[ptr * 3] = last.x;
      posArr[ptr * 3 + 1] = last.y;
      posArr[ptr * 3 + 2] = last.z;
      colArr[ptr * 3] = cB.r;
      colArr[ptr * 3 + 1] = cB.g;
      colArr[ptr * 3 + 2] = cB.b;
    };
    sync();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending
      })
    );
    const particles = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: glowSprite,
        size: 0.17,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color: cfg.cEnd })
    );
    head.position.copy(nodes[nodes.length - 1]);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite, color: cfg.cEnd, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(0.48);
    head.add(halo);
    line.material.depthWrite = false;
    coreGroup.add(line, particles, head);
    return { nodes, geo, head, sync };
  });

  // Crisp `dX_t = μ dt + σ dW_t` label across the front equator
  const eqLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(3.15, 0.66),
    new THREE.MeshBasicMaterial({
      map: createSphereEquationTexture(),
      transparent: true,
      opacity: 0.98,
      depthWrite: false
    })
  );
  eqLabel.position.set(0, -0.58, sphereRadius + 0.12);
  coreGroup.add(eqLabel);

  // Double tilted glowing orbital gyroscope particle rings around the core
  function buildOrbitRing(radius, tiltX, tiltZ, colorHex) {
    const count = 720;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const th = (i / count) * Math.PI * 2;
      const rad = radius + (Math.random() - 0.5) * 0.24;
      pos[i * 3] = Math.cos(th) * rad;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.1;
      pos[i * 3 + 2] = Math.sin(th) * rad;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: glowSprite,
        color: colorHex,
        size: 0.08,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    pts.rotation.set(tiltX, 0, tiltZ);
    coreGroup.add(pts);
    return pts;
  }
  const orbitRing1 = buildOrbitRing(3.05, 0.28, -0.18, '#6cecff');
  const orbitRing2 = buildOrbitRing(3.52, -0.35, 0.24, '#b67cff');

  // 5. SOPHISTICATED DEFORMING MÖBIUS RIBBON WITH GLOWING EDGE SPINES
  const mobiusGroup = new THREE.Group();
  coreGroup.add(mobiusGroup);
  const uSegs = 150;
  const vSegs = 28;
  const mobPositions = new Float32Array((uSegs + 1) * (vSegs + 1) * 3);
  const mobColors = new Float32Array((uSegs + 1) * (vSegs + 1) * 3);
  const spinePositionsA = new Float32Array((uSegs + 1) * 3);
  const spinePositionsB = new Float32Array((uSegs + 1) * 3);
  const mobIndices = [];
  const mobColorA = new THREE.Color('#42f5ff');
  const mobColorB = new THREE.Color('#9e5cff');
  const mobColorC = new THREE.Color('#ff7ed6');

  function updateMobiusGeometry(t) {
    const R = 3.78;
    for (let i = 0; i <= uSegs; i++) {
      const u = (i / uSegs) * Math.PI * 2;
      const tNorm = 0.5 + 0.5 * Math.sin(u * 2.0 + t * 0.5);
      const col =
        tNorm < 0.5
          ? mobColorA.clone().lerp(mobColorB, tNorm * 2.0)
          : mobColorB.clone().lerp(mobColorC, (tNorm - 0.5) * 2.0);

      for (let j = 0; j <= vSegs; j++) {
        const idx = i * (vSegs + 1) + j;
        const vNorm = j / vSegs - 0.5;
        const breath = 1.0 + 0.14 * Math.sin(u * 3.0 - t * 1.4);
        const v = vNorm * 2.25 * breath;
        const halfU = u * 0.5;
        const wave = 0.18 * Math.sin(u * 4.0 + t * 1.6) * vNorm;
        const x = (R + v * Math.cos(halfU)) * Math.cos(u);
        const y = (R + v * Math.cos(halfU)) * Math.sin(u) * 0.72 + wave;
        const z = v * Math.sin(halfU) * 1.25;
        mobPositions[idx * 3] = x;
        mobPositions[idx * 3 + 1] = y;
        mobPositions[idx * 3 + 2] = z;
        mobColors[idx * 3] = col.r;
        mobColors[idx * 3 + 1] = col.g;
        mobColors[idx * 3 + 2] = col.b;

        if (j === 0) {
          spinePositionsA[i * 3] = x;
          spinePositionsA[i * 3 + 1] = y;
          spinePositionsA[i * 3 + 2] = z;
        } else if (j === vSegs) {
          spinePositionsB[i * 3] = x;
          spinePositionsB[i * 3 + 1] = y;
          spinePositionsB[i * 3 + 2] = z;
        }
      }
    }
  }
  updateMobiusGeometry(0);

  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * (vSegs + 1) + j;
      const b = (i + 1) * (vSegs + 1) + j;
      const c = i * (vSegs + 1) + (j + 1);
      mobIndices.push(a, b, a, c);
    }
  }

  const mobGeo = new THREE.BufferGeometry();
  mobGeo.setAttribute('position', new THREE.BufferAttribute(mobPositions, 3));
  mobGeo.setAttribute('color', new THREE.BufferAttribute(mobColors, 3));
  mobGeo.setIndex(mobIndices);

  const mobWire = new THREE.LineSegments(
    mobGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending
    })
  );
  const mobPoints = new THREE.Points(
    mobGeo,
    new THREE.PointsMaterial({
      map: glowSprite,
      size: 0.068,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  const spineGeoA = new THREE.BufferGeometry();
  spineGeoA.setAttribute('position', new THREE.BufferAttribute(spinePositionsA, 3));
  const spineGeoB = new THREE.BufferGeometry();
  spineGeoB.setAttribute('position', new THREE.BufferAttribute(spinePositionsB, 3));
  const spineA = new THREE.Line(
    spineGeoA,
    new THREE.LineBasicMaterial({ color: '#70f5ff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
  );
  const spineB = new THREE.Line(
    spineGeoB,
    new THREE.LineBasicMaterial({ color: '#ff8be0', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
  );

  mobiusGroup.add(mobWire, mobPoints, spineA, spineB);
  mobiusGroup.rotation.set(0.38, 0.25, -0.32);

  // Sweeping hyperbolic deforming ribbon behind core
  const ribU = 68;
  const ribV = 14;
  const ribPos = new Float32Array((ribU + 1) * (ribV + 1) * 3);
  const ribCol = new Float32Array((ribU + 1) * (ribV + 1) * 3);
  const ribIdx = [];
  for (let i = 0; i < ribU; i++) {
    for (let j = 0; j < ribV; j++) {
      const a = i * (ribV + 1) + j;
      const b = (i + 1) * (ribV + 1) + j;
      const c = i * (ribV + 1) + (j + 1);
      ribIdx.push(a, b, a, c);
    }
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(ribPos, 3));
  ribGeo.setAttribute('color', new THREE.BufferAttribute(ribCol, 3));
  ribGeo.setIndex(ribIdx);
  const ribMesh = new THREE.LineSegments(
    ribGeo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    })
  );
  const ribPts = new THREE.Points(
    ribGeo,
    new THREE.PointsMaterial({
      map: glowSprite,
      size: 0.068,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  roomGroup.add(ribMesh, ribPts);

  function updateSweepRibbon(t) {
    const c1 = new THREE.Color('#4df0ff');
    const c2 = new THREE.Color('#ff79d2');
    for (let i = 0; i <= ribU; i++) {
      const u = i / ribU;
      const col = c1.clone().lerp(c2, u);
      for (let j = 0; j <= ribV; j++) {
        const idx = i * (ribV + 1) + j;
        const v = j / ribV - 0.5;
        const x = -10.2 + u * 14.5;
        const y = 3.95 + Math.sin(u * 4.5 - t * 0.9) * 1.1 + v * 1.05 * Math.cos(u * 2.5 + t * 0.7);
        const z = -5.8 + Math.cos(u * 3.2 + t * 0.5) * 1.6 + v * 1.2 * Math.sin(u * 2.5 + t * 0.7);
        ribPos[idx * 3] = x;
        ribPos[idx * 3 + 1] = y;
        ribPos[idx * 3 + 2] = z;
        ribCol[idx * 3] = col.r;
        ribCol[idx * 3 + 1] = col.g;
        ribCol[idx * 3 + 2] = col.b;
      }
    }
    ribGeo.attributes.position.needsUpdate = true;
    ribGeo.attributes.color.needsUpdate = true;
  }
  updateSweepRibbon(0);

  // 6. FLOATING GEOMETRIC OBJECTS IN THE ROOM
  const octaWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1.05, 1)),
    new THREE.LineBasicMaterial({
      color: '#a8f2ff',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending
    })
  );
  octaWire.position.set(0, 6.2, -1.8);
  roomGroup.add(octaWire);

  const icoWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.98, 0)),
    new THREE.LineBasicMaterial({
      color: '#88ddff',
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending
    })
  );
  icoWire.position.set(-8.6, 0.9, -3.2);
  roomGroup.add(icoWire);

  const dodecaWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(0.78, 0)),
    new THREE.LineBasicMaterial({
      color: '#ff9be0',
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending
    })
  );
  dodecaWire.position.set(8.6, -2.0, -3.6);
  roomGroup.add(dodecaWire);

  const torusCount = 1800;
  const torusPos = new Float32Array(torusCount * 3);
  const torusCols = new Float32Array(torusCount * 3);
  for (let i = 0; i < torusCount; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI * 2;
    const R = 0.95;
    const r = 0.4;
    torusPos[i * 3] = (R + r * Math.cos(v)) * Math.cos(u);
    torusPos[i * 3 + 1] = (R + r * Math.cos(v)) * Math.sin(u);
    torusPos[i * 3 + 2] = r * Math.sin(v);
    const c = new THREE.Color('#4de6ff').lerp(new THREE.Color('#b46cff'), Math.sin(u) * 0.5 + 0.5);
    torusCols[i * 3] = c.r;
    torusCols[i * 3 + 1] = c.g;
    torusCols[i * 3 + 2] = c.b;
  }
  const torusGeo = new THREE.BufferGeometry();
  torusGeo.setAttribute('position', new THREE.BufferAttribute(torusPos, 3));
  torusGeo.setAttribute('color', new THREE.BufferAttribute(torusCols, 3));
  const particleTorus = new THREE.Points(
    torusGeo,
    new THREE.PointsMaterial({
      map: glowSprite,
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  particleTorus.position.set(5.0, 5.0, -4.9);
  roomGroup.add(particleTorus);

  // 7. LAYERED DEPTH PARTICLES (MID-ROOM STARDUST + FOREGROUND BOKEH SPARKS)
  function createDepthDust(count, zMin, zMax, size, opacity) {
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const pal = [
      new THREE.Color('#54eaff'),
      new THREE.Color('#8e7cff'),
      new THREE.Color('#ff9be0'),
      new THREE.Color('#ffd082')
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 24;
      pos[i * 3 + 1] = -3.3 + Math.random() * 10.6;
      pos[i * 3 + 2] = zMin + Math.random() * (zMax - zMin);
      const c = pal[i % pal.length];
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: glowSprite,
        size,
        vertexColors: true,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    roomGroup.add(pts);
    return pts;
  }

  const deepDust = createDepthDust(900, -11.5, 2.0, 0.08, 0.65);
  const foreDust = createDepthDust(220, 2.0, 10.5, 0.14, 0.42);

  // Slow, low-cost orbital light motes; decorative, not stochastic data.
  const motes = new THREE.Group();
  roomGroup.add(motes);
  const moteCount = 180;
  const motePositions = new Float32Array(moteCount * 3);
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const motePoints = new THREE.Points(moteGeo, new THREE.PointsMaterial({map: glowSprite, color: 0x73dcff, size: 0.09, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false}));
  motePoints.frustumCulled = false;
  motes.add(motePoints);
  updaters.push(t => {
    for (let i = 0; i < moteCount; i++) {
      const a = i * 2.399963 + t * (0.12 + (i % 5) * 0.025);
      const r = 3.4 + (i % 17) * 0.34;
      motePositions[i*3] = r * Math.cos(a);
      motePositions[i*3+1] = -2.7 + (i % 23) * 0.36 + 0.24 * Math.sin(a * 2 + t);
      motePositions[i*3+2] = -0.7 + r * Math.sin(a);
    }
    moteGeo.attributes.position.needsUpdate = true;
  });
  let brownAccum = 0;

  function update(elapsed, dt, camera) {
    animatedUniforms.forEach((u) => {
      u.uTime.value = elapsed;
    });

    floorAnnotMesh.rotation.z = elapsed * 0.036;

    coreSphere.rotation.y = elapsed * 0.14;
    innerCage.rotation.y = -elapsed * 0.08;
    orbitRing1.rotation.y = elapsed * 0.26;
    orbitRing2.rotation.y = -elapsed * 0.21;

    updateMobiusGeometry(elapsed);
    mobGeo.attributes.position.needsUpdate = true;
    mobGeo.attributes.color.needsUpdate = true;
    spineGeoA.attributes.position.needsUpdate = true;
    spineGeoB.attributes.position.needsUpdate = true;
    mobiusGroup.rotation.y = 0.25 + elapsed * 0.14;
    mobiusGroup.rotation.z = -0.32 + Math.sin(elapsed * 0.42) * 0.07;

    updateSweepRibbon(elapsed);

    if (camera) {
      eqLabel.lookAt(camera.position);
    }

    octaWire.rotation.y = elapsed * 0.35;
    octaWire.rotation.x = Math.sin(elapsed * 0.5) * 0.22;
    octaWire.position.y = 6.2 + Math.sin(elapsed * 1.1) * 0.12;

    icoWire.rotation.x = elapsed * 0.25;
    icoWire.rotation.y = elapsed * 0.32;
    icoWire.position.y = 0.9 + Math.cos(elapsed * 0.9) * 0.14;

    dodecaWire.rotation.y = -elapsed * 0.3;
    dodecaWire.rotation.z = elapsed * 0.2;

    particleTorus.rotation.x = 0.4 + elapsed * 0.22;
    particleTorus.rotation.y = elapsed * 0.3;

    deepDust.rotation.y = elapsed * 0.012;
    foreDust.rotation.y = -elapsed * 0.018;

    brownAccum += dt;
    if (brownAccum >= 0.04) {
      brownAccum = 0;
      trails.forEach((tr) => {
        const last = tr.nodes[tr.nodes.length - 1];
        const next = last.clone().add(
          new THREE.Vector3(
            gaussianRandom() * 0.14,
            gaussianRandom() * 0.14,
            gaussianRandom() * 0.14
          )
        );
        if (next.length() > sphereRadius * 0.82) {
          next.multiplyScalar(0.68);
        }
        tr.nodes.shift();
        tr.nodes.push(next);
        tr.sync();
        tr.geo.attributes.position.needsUpdate = true;
        tr.geo.attributes.color.needsUpdate = true;
        tr.head.position.copy(next);
      });
    }

    updaters.forEach((fn) => fn(elapsed, dt));
  }

  function setIntroProgress(floor, core, particles) {
    pedestalGroup.scale.setScalar(Math.max(0.001, floor));
    coreGroup.scale.setScalar(Math.max(0.001, core));
    // Decorative motes expand from the core; stochastic data is unchanged.
    motes.scale.setScalar(Math.max(0.001, particles));
    motes.position.set(0, 0.55 * (1-particles), -0.2 * (1-particles));
  }

  function setVisible(visible) {
    roomGroup.visible = visible;
  }

  return {
    roomGroup,
    coreGroup,
    setIntroProgress,
    update,
    setVisible
  };
}
