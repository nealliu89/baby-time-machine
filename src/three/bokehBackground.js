import * as THREE from 'three';

/**
 * Fullscreen Three.js Juicy 3D Blurred Particle Bokeh Background
 * - Automatically pauses rendering when browser tab is hidden to save battery/GPU
 * - Reduces particle count slightly on narrow mobile screens for silky 60fps across devices
 */
export function createBokehBackground(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    130
  );
  camera.position.set(0, 0, 22);

  // Warm-White + Bright Hot-Pink + Electric Grass-Green Bokeh Palette
  const palette = [
    new THREE.Color('#FFFDF9'),
    new THREE.Color('#FFE8DC'),
    new THREE.Color('#FF3E9D'),
    new THREE.Color('#B4F429'),
    new THREE.Color('#FF8CC6'),
    new THREE.Color('#74EBD5'),
    new THREE.Color('#C9B6FF'),
  ];

  const isCompactDevice = window.innerWidth <= 768;
  const PARTICLE_COUNT = isCompactDevice ? 240 : 440;
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);
  const scales = new Float32Array(PARTICLE_COUNT);
  const phases = new Float32Array(PARTICLE_COUNT);
  const speeds = new Float32Array(PARTICLE_COUNT);
  const kinds = new Float32Array(PARTICLE_COUNT);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 48;
    positions[i3 + 1] = (Math.random() - 0.5) * 32;
    positions[i3 + 2] = (Math.random() - 0.5) * 34 - 4;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;

    const r = Math.random();
    if (r < 0.36) {
      kinds[i] = 0.0;
      scales[i] = 2.0 + Math.random() * 3.0;
    } else if (r < 0.74) {
      kinds[i] = 0.5;
      scales[i] = 0.85 + Math.random() * 1.4;
    } else {
      kinds[i] = 1.0;
      scales[i] = 0.42 + Math.random() * 0.65;
    }

    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.32 + Math.random() * 0.82;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  particleGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  particleGeo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uPulse: { value: 0 },
    uEnergy: { value: 0 },
    uPulseColor: { value: new THREE.Color('#FF3E9D') },
    uFocusDepth: { value: 21.5 },
    uMouse: { value: new THREE.Vector2(0, 0) },
  };

  const particleMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uPulse;
      uniform float uEnergy;
      uniform float uFocusDepth;
      uniform vec2 uMouse;

      attribute vec3 aColor;
      attribute float aScale;
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aKind;

      varying vec3 vColor;
      varying float vBlur;
      varying float vAlpha;
      varying float vKind;
      varying float vTwinkle;

      void main() {
        vec3 pos = position;

        float t = uTime * aSpeed + aPhase;
        float driftAmp = 1.0 + uEnergy * 0.38;
        pos.y += sin(t * 0.95) * 1.45 * driftAmp + cos(t * 0.35 + pos.x * 0.12) * 0.65;
        pos.x += cos(t * 0.72) * 1.25 * driftAmp + sin(t * 0.4 + pos.y * 0.12) * 0.55;
        pos.z += sin(t * 0.55) * 1.2;

        vec2 mouseWorld = uMouse * vec2(18.0, 11.0);
        vec2 toMouse = pos.xy - mouseWorld;
        float mouseDist = length(toMouse) + 0.001;
        float repel = exp(-mouseDist * 0.18) * 1.65;
        pos.xy += (toMouse / mouseDist) * repel;
        pos.z += repel * 0.7;

        float distFromCenter = length(pos.xy) + 0.001;
        float wave = sin(distFromCenter * 0.52 - uTime * 5.2) * 0.5 + 0.5;
        pos.xy += normalize(pos.xy) * uPulse * (2.6 * wave + 0.55);
        pos.z += uPulse * 2.2 * cos(aPhase + uTime * 2.8);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float camDist = -mvPosition.z;

        float coc = clamp(abs(camDist - uFocusDepth) / 14.0, 0.1, 1.0);
        vBlur = mix(coc, coc * 0.45, aKind);
        vKind = aKind;

        float breathe = 0.86 + 0.24 * sin(t * 1.9);
        float pointSize = (46.0 * aScale * breathe * (0.68 + vBlur * 1.25) + uPulse * 28.0 + uEnergy * 8.0) * uPixelRatio;
        gl_PointSize = clamp(pointSize * (16.5 / max(camDist, 2.0)), 4.0, 195.0);

        float twinkle = 0.72 + 0.28 * sin(t * 2.8 + aPhase);
        vTwinkle = twinkle;
        vAlpha = mix(0.76, 0.38, vBlur) * twinkle + uPulse * 0.16;
        vColor = aColor;

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPulse;
      uniform vec3 uPulseColor;

      varying vec3 vColor;
      varying float vBlur;
      varying float vAlpha;
      varying float vKind;
      varying float vTwinkle;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float innerEdge = mix(0.28, 0.04, vBlur);
        float softDisc = 1.0 - smoothstep(innerEdge, 0.5, d);
        float bokehRim = exp(-pow((d - 0.35) * 13.0, 2.0)) * 0.38 * (0.4 + vBlur * 0.8);

        float starCross = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.0)
                        + exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.0);
        float sparkle = starCross * 0.55 * vKind * vTwinkle;
        float coreGlow = exp(-d * d * 12.0) * 0.52;

        float alpha = clamp((softDisc * 0.78 + bokehRim + coreGlow + sparkle) * vAlpha, 0.0, 0.94);
        vec3 col = mix(vColor, uPulseColor, uPulse * 0.44);
        col = mix(col, vec3(1.0, 0.995, 0.98), clamp(coreGlow * 0.65 + sparkle * 0.7, 0.0, 0.85));

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  const ringGroup = new THREE.Group();
  const ringConfigs = [
    { radius: 10.2, tube: 0.045, color: 0xff3e9d, pos: [-9.5, 4.4, -10], rot: [0.6, 0.4, 0] },
    { radius: 7.8, tube: 0.042, color: 0xb4f429, pos: [10.6, -4.2, -12], rot: [-0.5, 0.7, 0.2] },
    { radius: 6.0, tube: 0.032, color: 0x5eead4, pos: [2.4, 6.4, -14], rot: [0.9, -0.3, 0.5] },
  ];

  const rings = ringConfigs.map((cfg) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 100),
      new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.36,
      })
    );
    mesh.position.set(...cfg.pos);
    mesh.rotation.set(...cfg.rot);
    ringGroup.add(mesh);
    return mesh;
  });
  scene.add(ringGroup);

  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let pulseTarget = 0;
  let energyTarget = 0;
  let elapsed = 0;

  function onPointerMove(e) {
    pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
  }
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();

  function renderFrame() {
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    uniforms.uTime.value = elapsed;

    pulseTarget = Math.max(0, pulseTarget - dt * 1.25);
    uniforms.uPulse.value += (pulseTarget - uniforms.uPulse.value) * Math.min(1, dt * 8.0);
    uniforms.uEnergy.value += (energyTarget - uniforms.uEnergy.value) * Math.min(1, dt * 4.5);

    pointer.x += (pointer.targetX - pointer.x) * Math.min(1, dt * 4.0);
    pointer.y += (pointer.targetY - pointer.y) * Math.min(1, dt * 4.0);
    uniforms.uMouse.value.set(pointer.x, pointer.y);

    camera.position.x = pointer.x * 2.4;
    camera.position.y = pointer.y * 1.6;
    camera.position.z = 22 - uniforms.uEnergy.value * 1.4 - uniforms.uPulse.value * 0.9;
    camera.lookAt(0, 0, -2);

    particles.rotation.y = elapsed * 0.036 + pointer.x * 0.1;
    particles.rotation.x = Math.sin(elapsed * 0.1) * 0.045 - pointer.y * 0.06;

    rings.forEach((r, idx) => {
      const boost = 1 + uniforms.uPulse.value * 2.2;
      r.rotation.z += dt * (0.11 + idx * 0.045) * boost;
      r.rotation.x += dt * 0.05 * (idx % 2 === 0 ? 1 : -1) * boost;
      const s = 1 + uniforms.uPulse.value * 0.08;
      r.scale.set(s, s, s);
    });

    renderer.render(scene, camera);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      clock.stop();
    } else {
      clock.start();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  renderer.setAnimationLoop(renderFrame);

  return {
    pulse(hexColor = '#FF3E9D', strength = 1.15) {
      uniforms.uPulseColor.value.set(hexColor);
      pulseTarget = Math.min(1.65, Math.max(pulseTarget, strength));
    },
    setEnergy(val) {
      energyTarget = val;
    },
    destroy() {
      renderer.setAnimationLoop(null);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    },
  };
}
