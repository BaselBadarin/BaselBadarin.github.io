import * as THREE from 'three';
import gsap from 'gsap';
import { PORTAL_CONFIGS } from '../data/academicContent.js';
import { createPortalBadgeTexture, createGlowSpriteTexture } from '../utils/canvasTextures.js';
import { PORTAL_VORTEX_VERTEX_SHADER, PORTAL_VORTEX_FRAGMENT_SHADER } from '../shaders/mathShaders.js';

/**
 * Builds the 7 holographic navigation portals with animated segmented borders,
 * glowing energy tethers, GLSL dimensional vortex gateways, and a 240-particle
 * convergence vortex triggered when entering any portal.
 */
export function createPortalSystem(scene, camera, controls, postFxPass, callbacks) {
  const group = new THREE.Group();
  group.name = 'PortalSystem';
  scene.add(group);

  const glowSprite = createGlowSpriteTexture();
  const portals = [];
  const hitTargets = [];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredPortal = null;
  let isTransitioning = false;

  // Convergence particle vortex used during portal entry
  const convCount = 240;
  const convPos = new Float32Array(convCount * 3);
  const convCol = new Float32Array(convCount * 3);
  const convMeta = Array.from({ length: convCount }, (_, i) => ({
    angle: (i / convCount) * Math.PI * 10,
    radius: 1.5 + Math.random() * 4.2,
    zOff: (Math.random() - 0.5) * 2.5,
    speed: 2.2 + Math.random() * 2.5
  }));
  const cPal = [new THREE.Color('#4df0ff'), new THREE.Color('#b47cff'), new THREE.Color('#ff80d8')];
  for (let i = 0; i < convCount; i++) {
    const c = cPal[i % cPal.length];
    convCol[i * 3] = c.r;
    convCol[i * 3 + 1] = c.g;
    convCol[i * 3 + 2] = c.b;
  }
  const convGeo = new THREE.BufferGeometry();
  convGeo.setAttribute('position', new THREE.BufferAttribute(convPos, 3));
  convGeo.setAttribute('color', new THREE.BufferAttribute(convCol, 3));
  const convMat = new THREE.PointsMaterial({
    map: glowSprite,
    size: 0.16,
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const convPoints = new THREE.Points(convGeo, convMat);
  convPoints.visible = false;
  group.add(convPoints);

  const convState = { active: false, progress: 0, center: new THREE.Vector3() };

  PORTAL_CONFIGS.forEach((cfg, idx) => {
    const portalGroup = new THREE.Group();
    portalGroup.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    group.add(portalGroup);

    const accent = new THREE.Color(cfg.accentColor);

    // Inner glowing gateway ring
    const gateRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.028, 12, 64),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending
      })
    );
    gateRing.position.set(0, 0.14, -0.22);
    portalGroup.add(gateRing);

    // Animated segmented outer halo border arcs
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.14, -0.22);
    portalGroup.add(haloGroup);
    for (let s = 0; s < 3; s++) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(1.62, 0.02, 8, 32, Math.PI * 0.44),
        new THREE.MeshBasicMaterial({
          color: s % 2 === 0 ? accent : '#ffffff',
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending
        })
      );
      arc.rotation.z = (s * Math.PI * 2) / 3;
      haloGroup.add(arc);
    }

    // GLSL Swirling Portal Gateway Vortex Disc (opens on click)
    const vortexMat = new THREE.ShaderMaterial({
      vertexShader: PORTAL_VORTEX_VERTEX_SHADER,
      fragmentShader: PORTAL_VORTEX_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uAccent: { value: accent }
      }
    });
    const vortexMesh = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), vortexMat);
    vortexMesh.position.set(0, 0.14, -0.2);
    portalGroup.add(vortexMesh);

    // Main holographic badge plate
    const badgeTex = createPortalBadgeTexture(cfg.label, cfg.icon, cfg.accentColor);
    const plateMat = new THREE.MeshBasicMaterial({
      map: badgeTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false
    });
    const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.25), plateMat);
    plateMesh.position.y = 0.22;
    plateMesh.userData = { portalId: cfg.id };
    portalGroup.add(plateMesh);
    hitTargets.push(plateMesh);

    // Glowing holographic base disc + double torus emitter
    const baseRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.04, 0.028, 12, 48),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      })
    );
    baseRingOuter.rotation.x = Math.PI / 2;
    baseRingOuter.position.y = -0.34;
    portalGroup.add(baseRingOuter);

    const baseRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.02, 10, 40),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending
      })
    );
    baseRingInner.rotation.x = Math.PI / 2;
    baseRingInner.position.y = -0.34;
    portalGroup.add(baseRingInner);

    const glowPad = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 40),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glowPad.rotation.x = Math.PI / 2;
    glowPad.position.y = -0.34;
    portalGroup.add(glowPad);

    // Energy tether from central Brownian core to portal
    const start = new THREE.Vector3(...cfg.tetherStart);
    const end = new THREE.Vector3(...cfg.position).add(new THREE.Vector3(0, -0.32, 0));
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 0.3;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tetherPoints = curve.getPoints(36);
    const tetherGeo = new THREE.BufferGeometry().setFromPoints(tetherPoints);
    const tetherLine = new THREE.Line(
      tetherGeo,
      new THREE.LineBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending
      })
    );
    group.add(tetherLine);

    const pulseDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending
      })
    );
    group.add(pulseDot);

    const anchorDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      })
    );
    anchorDot.position.copy(start);
    group.add(anchorDot);

    portals.push({
      cfg,
      portalGroup,
      gateRing,
      haloGroup,
      vortexMat,
      plateMesh,
      plateMat,
      baseRingOuter,
      baseRingInner,
      glowPad,
      tetherLine,
      pulseDot,
      curve,
      phase: idx * 0.9,
      basePos: new THREE.Vector3(...cfg.position),
      hoverFactor: 0
    });
  });

  function update(elapsed, dt) {
    portals.forEach((p) => {
      const isHover = hoveredPortal && hoveredPortal.cfg.id === p.cfg.id;
      const targetHover = isHover ? 1 : 0;
      p.hoverFactor += (targetHover - p.hoverFactor) * Math.min(1, dt * 10);

      const floatY = Math.sin(elapsed * 1.4 + p.phase) * 0.08;
      p.portalGroup.position.y = p.basePos.y + floatY + p.hoverFactor * 0.14;
      p.portalGroup.lookAt(camera.position.x * 0.45, camera.position.y * 0.35, camera.position.z);

      if (!isTransitioning) {
        const scale = 1.04 + p.hoverFactor * 0.16;
        p.portalGroup.scale.setScalar(scale);
        p.gateRing.material.opacity = 0.34 + p.hoverFactor * 0.52;
      }

      p.gateRing.rotation.z = elapsed * (0.3 + p.hoverFactor * 0.9);
      p.haloGroup.rotation.z = -elapsed * (0.45 + p.hoverFactor * 1.1);
      p.vortexMat.uniforms.uTime.value = elapsed;
      p.baseRingOuter.rotation.z = elapsed * (0.4 + p.hoverFactor * 1.4);
      p.baseRingInner.rotation.z = -elapsed * (0.65 + p.hoverFactor * 1.6);
      p.glowPad.material.opacity = 0.14 + p.hoverFactor * 0.26;
      p.tetherLine.material.opacity = 0.45 + p.hoverFactor * 0.48;

      const u = (elapsed * 0.32 + p.phase * 0.17) % 1;
      p.curve.getPoint(u, p.pulseDot.position);
    });

    if (convState.active) {
      const p = convState.progress;
      const rScale = Math.max(0.05, 1.0 - p * 0.92);
      for (let i = 0; i < convCount; i++) {
        const m = convMeta[i];
        const ang = m.angle + elapsed * m.speed + p * 6.5;
        const rad = m.radius * rScale;
        convPos[i * 3] = convState.center.x + Math.cos(ang) * rad;
        convPos[i * 3 + 1] = convState.center.y + Math.sin(ang) * rad;
        convPos[i * 3 + 2] = convState.center.z + m.zOff * rScale;
      }
      convGeo.attributes.position.needsUpdate = true;
    }
  }

  function handlePointerMove(clientX, clientY, domElement) {
    if (!group.visible || isTransitioning) {
      if (hoveredPortal) {
        hoveredPortal = null;
        domElement.style.cursor = 'grab';
        callbacks.onHover?.(null, clientX, clientY);
      }
      return;
    }

    const rect = domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitTargets, false);

    if (hits.length > 0) {
      const hitId = hits[0].object.userData.portalId;
      const found = portals.find((p) => p.cfg.id === hitId);
      if (found) {
        hoveredPortal = found;
        domElement.style.cursor = 'pointer';
        callbacks.onHover?.(found.cfg, clientX, clientY);
        return;
      }
    }

    if (hoveredPortal) {
      hoveredPortal = null;
      domElement.style.cursor = 'grab';
      callbacks.onHover?.(null, clientX, clientY);
    }
  }

  function handlePointerClick(clientX, clientY, domElement) {
    if (!group.visible || isTransitioning) return false;
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitTargets, false);
    if (hits.length > 0) {
      const hitId = hits[0].object.userData.portalId;
      callbacks.onSelect?.(hitId);
      return true;
    }
    return false;
  }

  /**
   * Physical gateway transformation & fly-through:
   * 1. Particles converge rapidly in a spiral vortex onto the selected portal.
   * 2. The portal rings expand & ignite while the swirling GLSL vortex gateway opens.
   * 3. The camera physically flies toward and straight through the gateway into the chamber.
   */
  function enterPortal(portalId, onArrive) {
    const portal = portals.find((p) => p.cfg.id === portalId);
    if (!portal || isTransitioning) return;

    isTransitioning = true;
    const prevAuto = controls.autoRotate;
    controls.autoRotate = false;
    controls.enabled = false;

    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);
    const pPos = portal.portalGroup.position.clone();
    const dirToPortal = pPos.clone().sub(camera.position).normalize();
    const approachPos = pPos.clone().sub(dirToPortal.clone().multiplyScalar(2.7));
    const throughPos = pPos.clone().add(dirToPortal.clone().multiplyScalar(2.2));

    convState.active = true;
    convState.progress = 0;
    convState.center.copy(pPos);
    convPoints.visible = true;

    const tl = gsap.timeline({
      onComplete: () => {
        convState.active = false;
        convPoints.visible = false;
        convMat.opacity = 0;
        portal.gateRing.scale.setScalar(1);
        portal.haloGroup.scale.setScalar(1);
        portal.vortexMat.uniforms.uOpen.value = 0;
        portal.plateMat.opacity = 0.96;
        isTransitioning = false;
        controls.enabled = true;
        controls.autoRotate = prevAuto;
      }
    });

    tl.to(convMat, { opacity: 0.95, duration: 0.3, ease: 'power2.out' }, 0)
      .to(convState, { progress: 1.0, duration: 0.95, ease: 'power2.in' }, 0)
      .to(portal.vortexMat.uniforms.uOpen, { value: 1.0, duration: 0.5, ease: 'power2.out' }, 0)
      .to(portal.plateMat, { opacity: 0.15, duration: 0.4, ease: 'power2.out' }, 0.1)
      .to(portal.gateRing.scale, { x: 2.15, y: 2.15, z: 2.15, duration: 0.65, ease: 'power2.out' }, 0)
      .to(portal.haloGroup.scale, { x: 2.3, y: 2.3, z: 2.3, duration: 0.65, ease: 'power2.out' }, 0)
      .to(portal.gateRing.material, { opacity: 1.0, duration: 0.45 }, 0)
      .to(
        camera.position,
        {
          x: approachPos.x,
          y: approachPos.y,
          z: approachPos.z,
          duration: 1.05,
          ease: 'power2.inOut',
          onUpdate: () => camera.lookAt(controls.target)
        },
        0
      )
      .to(
        controls.target,
        {
          x: pPos.x,
          y: pPos.y,
          z: pPos.z,
          duration: 1.05,
          ease: 'power2.inOut'
        },
        0
      )
      .to(postFxPass.uniforms.uWarp, { value: 1.0, duration: 0.48, ease: 'power2.in' })
      .to(controls.target, { x: throughPos.x + dirToPortal.x * 3, y: throughPos.y + dirToPortal.y * 3, z: throughPos.z + dirToPortal.z * 3, duration: 0.65, ease: 'power2.in' }, '<')
      .to(
        camera.position,
        {
          x: throughPos.x,
          y: throughPos.y,
          z: throughPos.z,
          duration: 0.65,
          ease: 'power3.in',
          onComplete: () => onArrive?.()
        },
        '<'
      )
      .to(postFxPass.uniforms.uWarp, { value: 0.0, duration: 0.58, ease: 'power2.out' });
  }

  function returnToHub(defaultCamPos, defaultTarget, onHubReady) {
    if (isTransitioning) return;
    isTransitioning = true;
    controls.enabled = false;
    const prevAuto = controls.autoRotate;
    controls.autoRotate = false;
    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);

    const tl = gsap.timeline({
      onComplete: () => {
        isTransitioning = false;
        controls.enabled = true;
        controls.autoRotate = prevAuto;
      }
    });

    tl.to(postFxPass.uniforms.uWarp, { value: 0.65, duration: 0.25, ease: 'power2.in' })
      .call(() => onHubReady?.())
      .to(camera.position, {
        x: defaultCamPos.x,
        y: defaultCamPos.y,
        z: defaultCamPos.z,
        duration: 0.95,
        ease: 'power3.out',
        onUpdate: () => camera.lookAt(controls.target)
      })
      .to(
        controls.target,
        {
          x: defaultTarget.x,
          y: defaultTarget.y,
          z: defaultTarget.z,
          duration: 0.95,
          ease: 'power3.out'
        },
        '<'
      )
      .to(postFxPass.uniforms.uWarp, { value: 0.0, duration: 0.45, ease: 'power2.out' }, '<+0.15');
  }

  function setIntroProgress(progress) {
    portals.forEach((p, i) => {
      const t = Math.max(0, Math.min(1, progress * 1.45 - i * 0.075));
      const center = new THREE.Vector3(0, 0.55, -0.2);
      p.portalGroup.position.copy(center.lerp(p.basePos, t));
      p.portalGroup.scale.setScalar(Math.max(0.001, 1.04 * t));
      p.tetherLine.visible = progress >= 0.99;
      p.pulseDot.visible = progress >= 0.99;
    });
  }
  function setVisible(visible) {
    group.visible = visible;
    if (!visible) hoveredPortal = null;
  }

  return {
    group,
    setIntroProgress,
    isTransitioning: () => isTransitioning,
    update,
    handlePointerMove,
    handlePointerClick,
    enterPortal,
    returnToHub,
    setVisible
  };
}
