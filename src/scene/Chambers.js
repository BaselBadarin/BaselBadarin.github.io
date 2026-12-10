import * as THREE from 'three';
import { createArchitecture } from './ChamberArchitecture.js';

/**
 * Dedicated 3D environment objects shown when traveling into one of the 6 academic chambers.
 * Gives each portal destination its own custom mathematical 3D focal architecture.
 */
export function createChambersStage(scene) {
  const stageGroup = new THREE.Group();
  stageGroup.name = 'AcademicChambers';
  stageGroup.visible = false;
  scene.add(stageGroup);

  // Ambient chamber starfield & holographic grid so every dedicated chamber feels spatially rich
  const chamberGrid = new THREE.GridHelper(18, 24, '#2aa8ff', '#10294d');
  chamberGrid.position.set(-1.2, -2.25, 0);
  chamberGrid.material.transparent = true;
  chamberGrid.material.opacity = 0.28;
  stageGroup.add(chamberGrid);

  const starPos = new Float32Array(450 * 3);
  for (let i = 0; i < 450; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 18;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    starPos[i * 3 + 2] = -2 - Math.random() * 12;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  stageGroup.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#7be8ff', size: 0.055, transparent: true, opacity: 0.55 })
    )
  );

  const chambers = {};

  // Helper: circular glowing chamber floor pedestal
  function addChamberFloor(parent, colorHex) {
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.03, 12, 72),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
      })
    );
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = -2.2;
    parent.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.02, 10, 64),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending
      })
    );
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = -2.2;
    parent.add(ring2);
  }

  // 1. ABOUT CHAMBER: Intersecting Polyhedra & Constellation
  {
    const g = new THREE.Group();
    addChamberFloor(g, '#4df0ff');
    const ico = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.75, 1)),
      new THREE.LineBasicMaterial({
        color: '#4df0ff',
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending
      })
    );
    const dodeca = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(1.15, 0)),
      new THREE.LineBasicMaterial({
        color: '#ff9fe5',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      })
    );
    g.add(ico, dodeca);
    g.position.set(-1.6, 0.2, 0);
    stageGroup.add(g);
    chambers.about = {
      group: g,
      update: (t) => {
        ico.rotation.y = t * 0.25;
        ico.rotation.x = Math.sin(t * 0.4) * 0.2;
        dodeca.rotation.y = -t * 0.38;
        dodeca.rotation.z = t * 0.22;
      }
    };
  }

  // 2. EDUCATION CHAMBER: Planar Polygon Midpoint Convergence Sequence (M.Sc. Thesis homage)
  {
    const g = new THREE.Group();
    addChamberFloor(g, '#62d9ff');
    const n = 7;
    const baseVerts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 1.9 + 0.65 * Math.cos(a * 2) + 0.35 * Math.sin(a * 3);
      baseVerts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r * 0.85, 0));
    }

    const layers = [];
    let current = baseVerts.map((v) => v.clone());
    for (let k = 0; k < 8; k++) {
      const pts = [...current, current[0]];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const col = new THREE.Color('#4df0ff').lerp(new THREE.Color('#ffce80'), k / 7);
      const poly = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.88 - k * 0.06,
          blending: THREE.AdditiveBlending
        })
      );
      poly.position.z = (k - 3.5) * 0.36;
      g.add(poly);
      layers.push(poly);

      // Midpoint averaging step
      current = current.map((v, idx) => v.clone().add(current[(idx + 1) % n]).multiplyScalar(0.54));
    }
    g.position.set(-1.6, 0.2, 0);
    stageGroup.add(g);
    chambers.education = {
      group: g,
      update: (t) => {
        g.rotation.y = Math.sin(t * 0.45) * 0.55;
        layers.forEach((l, idx) => {
          l.rotation.z = t * 0.14 * (idx % 2 === 0 ? 1 : -1);
        });
      }
    };
  }

  // 3. RESEARCH CHAMBER: Swelling Soil Damped Elastic Wave + Energy Envelope
  {
    const g = new THREE.Group();
    addChamberFloor(g, '#ff9fe5');
    const nx = 44;
    const nz = 24;
    const positions = [];
    const colors = [];
    const indices = [];
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) {
        positions.push((i / nx - 0.5) * 4.8, 0, (j / nz - 0.5) * 2.8);
        const c = new THREE.Color('#4df0ff').lerp(new THREE.Color('#ff72c6'), i / nx);
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const a = i * (nz + 1) + j;
        const b = (i + 1) * (nz + 1) + j;
        const d = i * (nz + 1) + j + 1;
        indices.push(a, b, a, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const wave = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending
      })
    );
    g.add(wave);
    g.position.set(-1.6, 0.1, 0);
    stageGroup.add(g);

    chambers.research = {
      group: g,
      update: (t) => {
        const cycle = t % 8;
        const decay = Math.pow(1 + cycle * 0.45, -0.9);
        const attr = geo.attributes.position;
        for (let i = 0; i <= nx; i++) {
          for (let j = 0; j <= nz; j++) {
            const idx = i * (nz + 1) + j;
            const u = i / nx;
            const v = j / nz;
            const y =
              1.15 *
              decay *
              Math.sin(Math.PI * u) *
              Math.sin(Math.PI * v) *
              Math.cos(cycle * 3.4);
            attr.setY(idx, y);
          }
        }
        attr.needsUpdate = true;
        g.rotation.y = Math.sin(t * 0.3) * 0.35;
      }
    };
  }

  // 4. OPENMATHLAB CHAMBER: Computational Node Graph / Modular Lattice
  {
    const g = new THREE.Group();
    addChamberFloor(g, '#4df0ff');
    const nodes = [];
    for (let i = 0; i < 18; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.75;
      nodes.push(
        new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(theta)
        )
      );
    }
    const edgePts = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].distanceTo(nodes[j]) < 1.9) {
          edgePts.push(nodes[i], nodes[j]);
        }
      }
    }
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(edgePts);
    const lattice = new THREE.LineSegments(
      edgeGeo,
      new THREE.LineBasicMaterial({
        color: '#4df0ff',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending
      })
    );
    g.add(lattice);
    nodes.forEach((nPos, idx) => {
      const nodeMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({
          color: idx % 3 === 0 ? '#ffd37a' : '#80f5ff',
          transparent: true,
          opacity: 0.95
        })
      );
      nodeMesh.position.copy(nPos);
      g.add(nodeMesh);
    });
    g.position.set(-1.6, 0.25, 0);
    stageGroup.add(g);
    chambers.openmathlab = {
      group: g,
      update: (t) => {
        g.rotation.y = t * 0.32;
        g.rotation.x = Math.sin(t * 0.4) * 0.25;
      }
    };
  }

  // 5. TEACHING CHAMBER: Harmonic Epicycles & Wave Pedagogical Display
  {
    const g = new THREE.Group();
    addChamberFloor(g, '#7be8ff');
    const rings = [1.4, 0.7, 0.35, 0.18].map((r, i) => {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.024, 10, 48),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#4df0ff' : '#b47cff',
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending
        })
      );
      g.add(mesh);
      return mesh;
    });
    g.position.set(-1.6, 0.25, 0);
    stageGroup.add(g);
    chambers.teaching = {
      group: g,
      update: (t) => {
        rings.forEach((ring, idx) => {
          ring.rotation.x = t * (0.4 + idx * 0.25);
          ring.rotation.y = t * (0.3 - idx * 0.18);
        });
      }
    };
  }

  // 6. CONTACT CHAMBER: Pulsing Signal Beacon
  {
    const g = new THREE.Group();
    addChamberFloor(g, '#ffce80');
    const beaconCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 2),
      new THREE.MeshBasicMaterial({
        color: '#ffce80',
        wireframe: true,
        transparent: true,
        opacity: 0.82
      })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.03, 12, 64),
      new THREE.MeshBasicMaterial({
        color: '#4df0ff',
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
      })
    );
    g.add(beaconCore, halo);
    g.position.set(-1.6, 0.2, 0);
    stageGroup.add(g);
    chambers.contact = {
      group: g,
      update: (t) => {
        beaconCore.rotation.y = t * 0.45;
        halo.rotation.x = Math.PI / 3 + Math.sin(t * 0.7) * 0.25;
        halo.rotation.y = t * 0.5;
      }
    };
  }

  const architecture = {};
  for (const id of Object.keys(chambers)) {
    architecture[id] = createArchitecture(id);
    architecture[id].group.visible = false;
    stageGroup.add(architecture[id].group);
  }
  let activeArchitecture = null;
  let activeChamber = null;

  function showChamber(id) {
    Object.entries(chambers).forEach(([key, ch]) => {
      ch.group.visible = key === id && id !== 'about' && id !== 'education';
    });
    for (const [key, arch] of Object.entries(architecture)) arch.group.visible = key === id && id !== 'about' && id !== 'education';
    activeArchitecture = architecture[id] || null;
    activeChamber = chambers[id] || null;
    stageGroup.visible = Boolean(activeChamber);
  }

  function hide() {
    activeChamber = null;
    stageGroup.visible = false;
  }

  function update(elapsed, dt) {
    if (stageGroup.visible && activeChamber) {
      activeChamber.update(elapsed, dt);
      activeArchitecture?.update(elapsed);
    }
  }

  return {
    showChamber,
    hide,
    update
  };
}
