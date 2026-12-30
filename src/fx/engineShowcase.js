import * as THREE from 'three';
import p5 from 'p5';
import gsap from 'gsap';
import Matter from 'matter-js';
import paper from 'paper/dist/paper-core.js';
import lottie from 'lottie-web';
import Typed from 'typed.js';
import { animate as motionAnimate, stagger as motionStagger } from 'motion';
import { getProject, types as theatreTypes } from '@theatre/core';
import Swiper from 'swiper';
import { EffectCards, Autoplay } from 'swiper/modules';
import barba from '@barba/core';
import AOS from 'aos';

import { WARM_CYBER_LOTTIE_DATA } from './lottieData.js';

const THEATRE_PROJECT_STATE = {
  sheetsById: {
    CyberAstrolabe: {
      staticOverrides: { byObject: {} },
      sequence: {
        subUnitsPerUnit: 30,
        length: 4,
        type: 'PositionalSequence',
        tracksByObject: {
          Astrolabe: {
            trackData: {
              rotTrack: {
                type: 'BasicKeyframedTrack',
                __debugName: 'Astrolabe:["rotate"]',
                keyframes: [
                  { id: 'k1', position: 0, connectedRight: true, handles: [0.4, 0, 0.6, 1], value: 0 },
                  { id: 'k2', position: 2, connectedRight: true, handles: [0.4, 0, 0.6, 1], value: 180 },
                  { id: 'k3', position: 4, connectedRight: true, handles: [0.4, 0, 0.6, 1], value: 360 },
                ],
              },
              scaleTrack: {
                type: 'BasicKeyframedTrack',
                __debugName: 'Astrolabe:["scale"]',
                keyframes: [
                  { id: 's1', position: 0, connectedRight: true, handles: [0.5, 0, 0.5, 1], value: 0.88 },
                  { id: 's2', position: 1.2, connectedRight: true, handles: [0.5, 0, 0.5, 1], value: 1.12 },
                  { id: 's3', position: 2.6, connectedRight: true, handles: [0.5, 0, 0.5, 1], value: 0.94 },
                  { id: 's4', position: 4, connectedRight: true, handles: [0.5, 0, 0.5, 1], value: 0.88 },
                ],
              },
              orbitTrack: {
                type: 'BasicKeyframedTrack',
                __debugName: 'Astrolabe:["orbit"]',
                keyframes: [
                  { id: 'o1', position: 0, connectedRight: true, handles: [0.33, 0.33, 0.66, 0.66], value: 0 },
                  { id: 'o2', position: 4, connectedRight: true, handles: [0.33, 0.33, 0.66, 0.66], value: 6.283185 },
                ],
              },
            },
            trackIdByPropPath: {
              '["rotate"]': 'rotTrack',
              '["scale"]': 'scaleTrack',
              '["orbit"]': 'orbitTrack',
            },
          },
        },
      },
    },
  },
  definitionVersion: '0.4.0',
  revisionHistory: [],
};

let theatreProject = null;
let theatreSheet = null;
let theatreObj = null;

function ensureTheatre() {
  if (!theatreProject) {
    theatreProject = getProject('TimeMachineCalendar', { state: THEATRE_PROJECT_STATE });
    theatreSheet = theatreProject.sheet('CyberAstrolabe');
    theatreObj = theatreSheet.object('Astrolabe', {
      rotate: theatreTypes.number(0, { range: [0, 360] }),
      scale: theatreTypes.number(1, { range: [0.5, 1.5] }),
      orbit: theatreTypes.number(0, { range: [0, 6.2832] }),
    });
  }
  return { theatreSheet, theatreObj };
}

let barbaInitialized = false;
const barbaTransitionEngine = {
  name: 'cozy-cyber-curtain',
  async leave(el) {
    return gsap.to(el, {
      opacity: 0,
      y: -14,
      scale: 0.94,
      filter: 'blur(6px)',
      duration: 0.28,
      ease: 'power2.in',
    });
  },
  async enter(el) {
    return gsap.fromTo(
      el,
      { opacity: 0, y: 18, scale: 0.94, filter: 'blur(6px)' },
      { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.42, ease: 'back.out(1.4)' }
    );
  },
};

function ensureBarba() {
  if (barbaInitialized) return;
  barbaInitialized = true;
  try {
    barba.init({
      preventRunning: true,
      prevent: () => true,
      transitions: [
        {
          name: barbaTransitionEngine.name,
          leave(data) {
            return barbaTransitionEngine.leave(data.current.container);
          },
          enter(data) {
            return barbaTransitionEngine.enter(data.next.container);
          },
        },
      ],
    });
  } catch (err) {
    console.warn('Barba init fallback:', err);
  }
}

export function createEngineShowcase({ stageEl, globalFxEl, bokehBg, getCalendarCells }) {
  ensureBarba();

  let activeCleanup = null;
  let fxEpoch = 0;

  function clearActive() {
    fxEpoch += 1;
    if (typeof activeCleanup === 'function') {
      try {
        activeCleanup();
      } catch (e) {
        console.warn('FX cleanup notice:', e);
      }
      activeCleanup = null;
    }
    stageEl.innerHTML = '';
  }

  function spawnClickRing(originRect, accentColor) {
    if (!originRect || !globalFxEl) return;
    const cx = originRect.left + originRect.width / 2;
    const cy = originRect.top + originRect.height / 2;

    const ring = document.createElement('div');
    ring.className = 'fx-burst-ring';
    ring.style.left = `${cx}px`;
    ring.style.top = `${cy}px`;
    ring.style.borderColor = accentColor;
    ring.style.boxShadow = `0 0 22px ${accentColor}`;
    globalFxEl.appendChild(ring);

    gsap.fromTo(
      ring,
      { scale: 0.45, opacity: 0.92 },
      {
        scale: 6.2,
        opacity: 0,
        duration: 0.78,
        ease: 'power2.out',
        onComplete: () => ring.remove(),
      }
    );

    const sparkColors = [accentColor, '#C8F526', '#FF3E9D', '#FFFDF9', '#3EDAC4'];
    const sparkCount = 12;
    for (let i = 0; i < sparkCount; i++) {
      const dot = document.createElement('div');
      dot.className = 'fx-spark-dot';
      const col = sparkColors[i % sparkColors.length];
      const size = 5 + Math.random() * 6;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${cx}px`;
      dot.style.top = `${cy}px`;
      dot.style.background = col;
      dot.style.boxShadow = `0 0 12px ${col}`;
      globalFxEl.appendChild(dot);

      const angle = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = 46 + Math.random() * 68;
      gsap.fromTo(
        dot,
        { x: 0, y: 0, scale: 1.2, opacity: 1 },
        {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 12,
          scale: 0,
          opacity: 0,
          duration: 0.65 + Math.random() * 0.35,
          ease: 'power3.out',
          onComplete: () => dot.remove(),
        }
      );
    }
  }

  function mountThree({ variant, engine }) {
    bokehBg.pulse(engine.accent, 1.35);
    const canvas = document.createElement('canvas');
    stageEl.appendChild(canvas);

    const w = stageEl.clientWidth || 360;
    const h = stageEl.clientHeight || 274;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0, 0, 6.2);

    scene.add(new THREE.AmbientLight(0xfff5ec, 1.35));
    const keyLight = new THREE.DirectionalLight(0xffcbb0, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xc8f526, 3.0, 16);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    const geo =
      variant === 1
        ? new THREE.TorusKnotGeometry(1.15, 0.34, 96, 18)
        : variant === 2
          ? new THREE.OctahedronGeometry(1.5, 0)
          : new THREE.IcosahedronGeometry(1.42, 1);

    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fff5ee'),
      emissive: new THREE.Color(engine.accent),
      emissiveIntensity: 0.24,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      flatShading: variant !== 1,
    });

    const coreMesh = new THREE.Mesh(geo, coreMat);
    group.add(coreMesh);

    const wireRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.036, 14, 72),
      new THREE.MeshBasicMaterial({ color: 0xc8f526, transparent: true, opacity: 0.85 })
    );
    wireRing.rotation.x = Math.PI * 0.36;
    group.add(wireRing);

    const orbiters = [];
    const orbColors = [0xff3e9d, 0xc8f526, 0x3edac4, 0xb292ff];
    for (let i = 0; i < 8; i++) {
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.12 + (i % 2) * 0.05, 16, 16),
        new THREE.MeshStandardMaterial({
          color: orbColors[i % orbColors.length],
          emissive: orbColors[i % orbColors.length],
          emissiveIntensity: 0.38,
          roughness: 0.25,
        })
      );
      group.add(bead);
      orbiters.push({ mesh: bead, angle: (i / 8) * Math.PI * 2, radius: 2.15, yAmp: 0.55 });
    }

    let mx = 0;
    let my = 0;
    const onMove = (e) => {
      const r = stageEl.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    stageEl.addEventListener('pointermove', onMove);

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      if (document.hidden) return;
      const t = clock.getElapsedTime();
      coreMesh.rotation.y = t * 0.65 + mx * 0.85;
      coreMesh.rotation.x = t * 0.42 + my * 0.65;
      wireRing.rotation.z = -t * 0.5;
      wireRing.rotation.y = t * 0.25;

      orbiters.forEach((o, idx) => {
        const a = o.angle + t * (0.9 + (idx % 3) * 0.15);
        o.mesh.position.set(
          Math.cos(a) * o.radius,
          Math.sin(a * 1.5) * o.yAmp,
          Math.sin(a) * o.radius * 0.65
        );
      });
      renderer.render(scene, camera);
    });

    return () => {
      stageEl.removeEventListener('pointermove', onMove);
      renderer.setAnimationLoop(null);
      geo.dispose();
      coreMat.dispose();
      renderer.dispose();
    };
  }

  function mountP5({ variant }) {
    const epoch = fxEpoch;
    const ripples = [];
    const petalsCount = 5 + variant * 2;

    const sketch = (p) => {
      const w = stageEl.clientWidth || 360;
      const h = stageEl.clientHeight || 274;

      p.setup = () => {
        if (epoch !== fxEpoch) {
          try { p.remove(); } catch {}
          return;
        }
        p.createCanvas(w, h);
        p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
        ripples.push({ x: w / 2, y: h / 2, r: 10, maxR: 130, alpha: 190 });
      };

      p.draw = () => {
        if (document.hidden || epoch !== fxEpoch) return;
        p.clear();
        const t = p.millis() * 0.001;
        const cx = w / 2 + (p.mouseX > 0 && p.mouseX < w ? (p.mouseX - w / 2) * 0.16 : 0);
        const cy = h / 2 + (p.mouseY > 0 && p.mouseY < h ? (p.mouseY - h / 2) * 0.16 : 0);

        p.push();
        p.translate(cx, cy);
        p.noFill();

        const palette = [
          [255, 62, 157],
          [194, 240, 32],
          [62, 218, 196],
          [178, 146, 255],
        ];

        for (let layer = 0; layer < 4; layer++) {
          const [r, g, b] = palette[layer];
          p.stroke(r, g, b, 155 - layer * 22);
          p.strokeWeight(2.2 - layer * 0.35);
          p.beginShape();
          for (let a = 0; a <= p.TWO_PI + 0.12; a += 0.08) {
            const wave = Math.sin(a * petalsCount + t * (1.4 + layer * 0.35)) * (16 + layer * 6);
            const rad = 46 + layer * 18 + wave;
            p.vertex(Math.cos(a + t * 0.25 * (layer % 2 ? -1 : 1)) * rad, Math.sin(a + t * 0.25 * (layer % 2 ? -1 : 1)) * rad);
          }
          p.endShape(p.CLOSE);
        }

        for (let i = 0; i < 10; i++) {
          const ang = t * 0.8 + (i * p.TWO_PI) / 10;
          const dist = 76 + Math.sin(t * 2 + i) * 18;
          p.noStroke();
          p.fill(i % 2 === 0 ? '#FF3E9D' : '#9EE825');
          p.circle(Math.cos(ang) * dist, Math.sin(ang) * dist, 6 + Math.sin(t * 3 + i) * 2.5);
        }
        p.pop();

        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 2.2;
          rp.alpha -= 3.2;
          p.noFill();
          p.stroke(255, 62, 157, Math.max(0, rp.alpha));
          p.strokeWeight(2);
          p.circle(rp.x, rp.y, rp.r * 2);
          if (rp.alpha <= 0) ripples.splice(i, 1);
        }
      };

      p.mousePressed = () => {
        if (p.mouseX >= 0 && p.mouseX <= w && p.mouseY >= 0 && p.mouseY <= h) {
          ripples.push({ x: p.mouseX, y: p.mouseY, r: 6, maxR: 150, alpha: 220 });
        }
      };
    };

    const instance = new p5(sketch, stageEl);
    return () => {
      try { instance.remove(); } catch {}
    };
  }

  function mountGSAP({ day, variant }) {
    const cells = getCalendarCells();
    if (cells.length > 0) {
      gsap.fromTo(
        cells,
        { scale: 1, z: 0 },
        {
          scale: 1.06,
          z: 16,
          duration: 0.24,
          yoyo: true,
          repeat: 1,
          ease: 'sine.inOut',
          stagger: { amount: 0.42, from: Math.max(0, day - 1) },
        }
      );
    }

    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';
    wrap.innerHTML = `
      <div class="gsap-orbit-wrap">
        <div class="gsap-ring r1"></div>
        <div class="gsap-ring r2"></div>
        <div class="gsap-ring r3"></div>
        <div class="gsap-core">D${String(day).padStart(2, '0')}</div>
        ${Array.from({ length: 6 }).map((_, i) => `<div class="gsap-petal" data-idx="${i}"></div>`).join('')}
      </div>
    `;
    stageEl.appendChild(wrap);

    const tl = gsap.timeline({ repeat: -1 });
    const petals = wrap.querySelectorAll('.gsap-petal');

    petals.forEach((petal, idx) => {
      const angle = (idx / petals.length) * Math.PI * 2;
      const rad = 58 + (idx % 2) * 24;
      gsap.set(petal, {
        x: Math.cos(angle) * rad,
        y: Math.sin(angle) * rad,
        rotation: (angle * 180) / Math.PI,
      });
    });

    gsap.to(wrap.querySelector('.r1'), { rotation: 360, duration: 11, repeat: -1, ease: 'none' });
    gsap.to(wrap.querySelector('.r2'), { rotation: -360, duration: 7.5, repeat: -1, ease: 'none' });
    gsap.to(wrap.querySelector('.r3'), { rotation: 360, duration: 5.2, repeat: -1, ease: 'none' });

    tl.fromTo(
      wrap.querySelector('.gsap-core'),
      { scale: 0.84, rotation: 0 },
      { scale: 1.12, rotation: 90 * variant, duration: 1.2, ease: 'elastic.out(1, 0.45)' }
    )
      .to(
        petals,
        {
          scale: 1.35,
          borderRadius: '50%',
          duration: 0.55,
          stagger: 0.08,
          yoyo: true,
          repeat: 1,
          ease: 'back.out(2)',
        },
        '-=0.8'
      )
      .to(wrap.querySelector('.gsap-core'), { scale: 0.88, duration: 0.7, ease: 'power2.inOut' });

    return () => {
      tl.kill();
      gsap.killTweensOf(wrap.querySelectorAll('*'));
    };
  }

  function mountMatter({ variant }) {
    const canvas = document.createElement('canvas');
    stageEl.appendChild(canvas);

    const w = stageEl.clientWidth || 360;
    const h = stageEl.clientHeight || 274;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    const engine = Matter.Engine.create({ gravity: { x: 0, y: 0.92 } });
    const world = engine.world;

    const wallOpts = { isStatic: true, restitution: 0.8 };
    Matter.Composite.add(world, [
      Matter.Bodies.rectangle(w / 2, h + 18, w + 80, 36, wallOpts),
      Matter.Bodies.rectangle(-18, h / 2, 36, h * 2, wallOpts),
      Matter.Bodies.rectangle(w + 18, h / 2, 36, h * 2, wallOpts),
      Matter.Bodies.rectangle(w / 2, -60, w + 80, 36, wallOpts),
    ]);

    const pastelPalette = ['#FF4CA8', '#C8F526', '#4FD1BE', '#C3AEFF', '#FF99C2', '#FFFDF9'];
    const labels = ['✦', '♡', '01', '★', '◈', '☾', '⚡', '✿'];

    const dynamicBodies = [];
    const count = 11 + variant * 2;
    for (let i = 0; i < count; i++) {
      const x = 56 + Math.random() * (w - 112);
      const y = -20 - i * 18;
      const color = pastelPalette[i % pastelPalette.length];
      const label = labels[i % labels.length];
      const shapeType = i % 3;

      let body;
      if (shapeType === 0) {
        body = Matter.Bodies.circle(x, y, 16 + (i % 3) * 3, { restitution: 0.72, friction: 0.15 });
      } else if (shapeType === 1) {
        body = Matter.Bodies.rectangle(x, y, 42, 24, { chamfer: { radius: 11 }, restitution: 0.65, friction: 0.18 });
      } else {
        body = Matter.Bodies.polygon(x, y, 6, 18, { restitution: 0.75, friction: 0.15 });
      }

      body.plugin = { color, label };
      dynamicBodies.push(body);
    }
    Matter.Composite.add(world, dynamicBodies);

    const mouse = Matter.Mouse.create(canvas);
    mouse.pixelRatio = dpr;
    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.25, render: { visible: false } },
    });
    Matter.Composite.add(world, mouseConstraint);

    let rafId = 0;
    function tick() {
      if (!document.hidden) {
        Matter.Engine.update(engine, 1000 / 60);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        dynamicBodies.forEach((b) => {
          ctx.save();
          ctx.beginPath();
          const verts = b.vertices;
          ctx.moveTo(verts[0].x, verts[0].y);
          for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
          ctx.closePath();

          ctx.fillStyle = b.plugin.color;
          ctx.shadowColor = 'rgba(154, 118, 96, 0.22)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 4;
          ctx.fill();

          ctx.shadowBlur = 0;
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.stroke();

          ctx.translate(b.position.x, b.position.y);
          ctx.rotate(b.angle);
          ctx.fillStyle = b.plugin.color === '#FFFDF9' ? '#FF3E9D' : '#FFFFFF';
          ctx.font = '700 12px "Space Grotesk", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(b.plugin.label, 0, 1);
          ctx.restore();
        });
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    }
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      Matter.World.clear(world, false);
      Matter.Engine.clear(engine);
    };
  }

  function mountPaper({ variant }) {
    const canvas = document.createElement('canvas');
    const w = stageEl.clientWidth || 360;
    const h = stageEl.clientHeight || 274;
    canvas.width = w;
    canvas.height = h;
    stageEl.appendChild(canvas);

    const scope = new paper.PaperScope();
    scope.setup(canvas);

    const ribbonConfigs = [
      { color: '#FF3E9D', amp: 22, freq: 1.5, yOff: -24 },
      { color: '#A6E618', amp: 18, freq: 2.0, yOff: 0 },
      { color: '#3EDAC4', amp: 24, freq: 1.2 + variant * 0.2, yOff: 24 },
    ];

    const pointsPerRibbon = 9;
    const ribbons = ribbonConfigs.map((cfg) => {
      const path = new scope.Path({
        strokeColor: cfg.color,
        strokeWidth: 3.5,
        strokeCap: 'round',
        opacity: 0.78,
      });
      for (let i = 0; i <= pointsPerRibbon; i++) {
        path.add(new scope.Point((i / pointsPerRibbon) * w, h / 2 + cfg.yOff));
      }
      return { path, cfg };
    });

    const halo = new scope.Path.RegularPolygon({
      center: [w / 2, h / 2],
      sides: 6 + variant,
      radius: 44,
      strokeColor: '#FFB668',
      strokeWidth: 2.5,
      fillColor: new scope.Color(1, 0.96, 0.92, 0.58),
    });

    let mousePt = new scope.Point(w / 2, h / 2);
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mousePt = new scope.Point(e.clientX - r.left, e.clientY - r.top);
    };
    canvas.addEventListener('pointermove', onMove);

    scope.view.onFrame = (event) => {
      if (document.hidden) return;
      const t = event.time;
      ribbons.forEach(({ path, cfg }, rIdx) => {
        for (let i = 0; i <= pointsPerRibbon; i++) {
          const seg = path.segments[i];
          const x = (i / pointsPerRibbon) * w;
          const pull = Math.exp(-Math.pow((x - mousePt.x) / 90, 2)) * (mousePt.y - h / 2) * 0.45;
          const wave = Math.sin(t * 2.4 * cfg.freq + i * 0.75 + rIdx) * cfg.amp;
          seg.point.y = h / 2 + cfg.yOff + wave + pull;
        }
        path.smooth({ type: 'continuous' });
      });

      halo.position = halo.position.add(mousePt.subtract(halo.position).multiply(0.08));
      halo.rotate(0.75);
      halo.scaling = 1 + Math.sin(t * 3.0) * 0.04;
    };

    return () => {
      canvas.removeEventListener('pointermove', onMove);
      scope.view.onFrame = null;
      scope.project.remove();
    };
  }

  function mountLottie({ variant }) {
    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';
    const lottieBox = document.createElement('div');
    lottieBox.className = 'lottie-wrap';
    wrap.appendChild(lottieBox);
    stageEl.appendChild(wrap);

    const anim = lottie.loadAnimation({
      container: lottieBox,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: JSON.parse(JSON.stringify(WARM_CYBER_LOTTIE_DATA)),
    });

    let dir = 1;
    let speed = variant === 1 ? 1.0 : variant === 2 ? 1.45 : 0.75;
    anim.setSpeed(speed);

    const onClick = () => {
      dir *= -1;
      speed = speed === 1.6 ? 0.9 : 1.6;
      anim.setDirection(dir);
      anim.setSpeed(speed);
      gsap.fromTo(lottieBox, { scale: 0.9 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.45)' });
    };
    lottieBox.addEventListener('click', onClick);

    return () => {
      lottieBox.removeEventListener('click', onClick);
      anim.destroy();
    };
  }

  function mountTyped({ day, monthShort }) {
    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';
    wrap.innerHTML = `
      <div class="typed-card">
        <div class="typed-card-head">
          <span class="typed-dot" style="background:#FF3E9D"></span>
          <span class="typed-dot" style="background:#C8F526"></span>
          <span class="typed-dot" style="background:#4FD1BE"></span>
          <span>TIME_MACHINE://${monthShort}_${String(day).padStart(2, '0')}.LOG</span>
        </div>
        <div class="typed-stage-output"><span class="typed-inner-target"></span></div>
      </div>
    `;
    stageEl.appendChild(wrap);

    const typed = new Typed(wrap.querySelector('.typed-inner-target'), {
      strings: [
        `✦ 欢迎进入 ${monthShort} ${String(day).padStart(2, '0')} 暖白时光频段\n(｡･ω･｡)ﾉ♡ 这一天暂时还没有照片\n连接宝宝相册文件夹后，它会自动亮起来_`,
        `✧ Baby Time Machine · 时光机 在线\n> 3D 粒子虚化背景：ACTIVE\n> 每晚 00:00 自动精选同步已就绪_`,
      ],
      typeSpeed: 32,
      backSpeed: 16,
      backDelay: 2200,
      loop: true,
      cursorChar: '▌',
    });

    return () => {
      typed.destroy();
    };
  }

  function mountMotion({ day }) {
    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';

    const grid = document.createElement('div');
    grid.className = 'motion-grid';
    const symbols = ['✦', '♡', '01', '★', '◈', '☾', '✿', '⚡', '◎', '✧', '△', '❖'];
    symbols.forEach((sym, i) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'motion-tile';
      tile.textContent = i === day % 12 ? `D${day}` : sym;
      grid.appendChild(tile);
    });
    wrap.appendChild(grid);
    stageEl.appendChild(wrap);

    const tiles = Array.from(grid.querySelectorAll('.motion-tile'));

    const playWave = () => {
      motionAnimate(
        tiles,
        { scale: [0.65, 1.12, 1], y: [14, -8, 0], rotate: [-8, 6, 0] },
        { duration: 0.72, delay: motionStagger(0.045), ease: [0.22, 1.4, 0.36, 1] }
      );
    };

    playWave();

    const cells = getCalendarCells();
    if (cells.length > 0) {
      motionAnimate(cells, { y: [0, -5, 0] }, { duration: 0.48, delay: motionStagger(0.012), ease: 'easeOut' });
    }

    const onGridClick = (e) => {
      const btn = e.target.closest('.motion-tile');
      if (!btn) return;
      motionAnimate(btn, { scale: [1, 1.28, 0.92, 1], rotate: [0, 12, -6, 0] }, { duration: 0.5 });
      playWave();
    };
    grid.addEventListener('click', onGridClick);

    return () => {
      grid.removeEventListener('click', onGridClick);
    };
  }

  function mountTheatre({ day }) {
    const { theatreSheet: sheet, theatreObj: obj } = ensureTheatre();

    const wrap = document.createElement('div');
    wrap.className = 'theatre-stage';
    wrap.innerHTML = `
      <div class="theatre-rig">
        <div class="theatre-halo"></div>
        <div class="theatre-diamond">SEQ·${String(day).padStart(2, '0')}</div>
        <div class="theatre-sat"></div>
      </div>
      <div class="theatre-timeline">
        <span>THEATRE</span>
        <div class="theatre-track"><div class="theatre-fill"></div></div>
        <span class="theatre-time">0.00s</span>
      </div>
    `;
    stageEl.appendChild(wrap);

    const halo = wrap.querySelector('.theatre-halo');
    const diamond = wrap.querySelector('.theatre-diamond');
    const sat = wrap.querySelector('.theatre-sat');
    const fill = wrap.querySelector('.theatre-fill');
    const timeLabel = wrap.querySelector('.theatre-time');

    const unsubscribe = obj.onValuesChange((vals) => {
      halo.style.transform = `rotate(${vals.rotate}deg) scale(${vals.scale})`;
      diamond.style.transform = `rotate(${-vals.rotate * 0.5}deg) scale(${2 - vals.scale})`;
      sat.style.transform = `translate(${Math.cos(vals.orbit) * 68}px, ${Math.sin(vals.orbit) * 68}px)`;
    });

    sheet.sequence.position = 0;
    sheet.sequence.play({ iterationCount: Infinity, range: [0, 4] });

    let rafId = 0;
    const syncBar = () => {
      const pos = sheet.sequence.position;
      fill.style.width = `${Math.min(100, Math.max(0, (pos / 4) * 100))}%`;
      timeLabel.textContent = `${pos.toFixed(2)}s`;
      rafId = requestAnimationFrame(syncBar);
    };
    syncBar();

    return () => {
      cancelAnimationFrame(rafId);
      sheet.sequence.pause();
      unsubscribe();
    };
  }

  function mountSwiper({ day, monthShort }) {
    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';
    wrap.innerHTML = `
      <div class="swiper fx-inner-swiper">
        <div class="swiper-wrapper">
          <div class="swiper-slide fx-card-slide" data-tone="peach">
            <span class="aos-mini-tag">TIME PASS 01</span>
            <div>
              <strong style="font-size:1.1rem">${monthShort} ${String(day).padStart(2, '0')}</strong>
              <p style="margin:4px 0 0;font-size:0.74rem;color:#7c6d66">暖白赛博空白日卡 · 向左轻滑翻页</p>
            </div>
          </div>
          <div class="swiper-slide fx-card-slide" data-tone="mint">
            <span class="aos-mini-tag" style="color:#5c8600">TIME PASS 02</span>
            <div>
              <strong style="font-size:1.1rem">3D DECK</strong>
              <p style="margin:4px 0 0;font-size:0.74rem;color:#7c6d66">连接宝宝文件夹后自动填充当日照片</p>
            </div>
          </div>
          <div class="swiper-slide fx-card-slide" data-tone="lilac">
            <span class="aos-mini-tag" style="color:#785bd1">TIME PASS 03</span>
            <div>
              <strong style="font-size:1.1rem">AUTO 00:00</strong>
              <p style="margin:4px 0 0;font-size:0.74rem;color:#7c6d66">每晚零点自动精选一张成长瞬间</p>
            </div>
          </div>
        </div>
      </div>
    `;
    stageEl.appendChild(wrap);

    const innerSwiper = new Swiper(wrap.querySelector('.fx-inner-swiper'), {
      modules: [EffectCards, Autoplay],
      effect: 'cards',
      grabCursor: true,
      autoplay: { delay: 2400, disableOnInteraction: false },
    });

    return () => {
      innerSwiper.destroy(true, true);
    };
  }

  function mountBarba({ day }) {
    const scenes = [
      { tag: 'BARBA VIEW · 01', title: '暖白时光频段', sub: `Day ${day} · 全息玻璃幕布无缝过渡就绪`, accent: '#FF3E9D' },
      { tag: 'BARBA VIEW · 02', title: '青柠霓虹手账', sub: '零刷新切换日期记忆，保持 3D 粒子背景流畅运行', accent: '#A6E618' },
      { tag: 'BARBA VIEW · 03', title: '本地隐私优先', sub: '所有宝宝照片仅保存在你的本地电脑，不上传云端', accent: '#3EDAC4' },
    ];

    let currentIdx = day % scenes.length;
    let transitioning = false;

    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';
    wrap.innerHTML = `
      <div class="barba-stage-box">
        <div class="barba-view-card" id="barba-view-card"></div>
        <div class="barba-trigger-row">
          ${scenes
            .map((_, i) => `<button type="button" class="mini-cyber-btn ${i === currentIdx ? 'is-active' : ''}" data-scene="${i}">VIEW 0${i + 1}</button>`)
            .join('')}
        </div>
      </div>
    `;
    stageEl.appendChild(wrap);

    const card = wrap.querySelector('#barba-view-card');
    const btns = Array.from(wrap.querySelectorAll('.mini-cyber-btn'));

    function renderScene(idx) {
      const s = scenes[idx];
      card.style.borderColor = s.accent;
      card.innerHTML = `
        <span class="barba-view-tag">${s.tag}</span>
        <h3 class="barba-view-title">${s.title}</h3>
        <p class="barba-view-sub">${s.sub}</p>
      `;
      btns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    }

    renderScene(currentIdx);
    barbaTransitionEngine.enter(card);

    async function transitionTo(nextIdx) {
      if (transitioning || nextIdx === currentIdx) return;
      transitioning = true;
      await barbaTransitionEngine.leave(card);
      currentIdx = nextIdx;
      renderScene(currentIdx);
      bokehBg.pulse(scenes[currentIdx].accent, 0.85);
      await barbaTransitionEngine.enter(card);
      transitioning = false;
    }

    const onClick = (e) => {
      const btn = e.target.closest('.mini-cyber-btn');
      if (btn) transitionTo(Number(btn.dataset.scene));
    };
    wrap.addEventListener('click', onClick);

    const timer = window.setInterval(() => {
      transitionTo((currentIdx + 1) % scenes.length);
    }, 3200);

    return () => {
      window.clearInterval(timer);
      wrap.removeEventListener('click', onClick);
      gsap.killTweensOf(card);
    };
  }

  function mountAOS({ day }) {
    const wrap = document.createElement('div');
    wrap.className = 'fx-dom-scene';
    wrap.innerHTML = `
      <div class="aos-stage-grid">
        <div class="aos-mini-card" data-aos="fade-right" data-aos-duration="550">
          <div class="aos-mini-tag">AOS · FADE-RIGHT</div>
          <div class="aos-mini-title">Day ${String(day).padStart(2, '0')} 暖白面板</div>
        </div>
        <div class="aos-mini-card" data-aos="fade-left" data-aos-duration="550" data-aos-delay="120">
          <div class="aos-mini-tag">AOS · FADE-LEFT</div>
          <div class="aos-mini-title">点击左上角连接文件夹</div>
        </div>
        <div class="aos-mini-card" data-aos="zoom-in-up" data-aos-duration="550" data-aos-delay="220">
          <div class="aos-mini-tag">AOS · ZOOM-IN-UP</div>
          <div class="aos-mini-title">照片与视频原画回放</div>
        </div>
        <div class="aos-mini-card" data-aos="flip-up" data-aos-duration="550" data-aos-delay="320">
          <div class="aos-mini-tag">AOS · FLIP-UP</div>
          <div class="aos-mini-title">每晚 00:00 自动更新</div>
        </div>
      </div>
    `;
    stageEl.appendChild(wrap);

    AOS.refreshHard();
    const cards = wrap.querySelectorAll('[data-aos]');
    cards.forEach((el) => el.classList.remove('aos-animate'));
    const timer = window.setTimeout(() => {
      cards.forEach((el) => el.classList.add('aos-animate'));
    }, 45);

    return () => {
      window.clearTimeout(timer);
    };
  }

  const runners = {
    three: mountThree,
    p5: mountP5,
    gsap: mountGSAP,
    matter: mountMatter,
    paper: mountPaper,
    lottie: mountLottie,
    typed: mountTyped,
    motion: mountMotion,
    theatre: mountTheatre,
    swiper: mountSwiper,
    barba: mountBarba,
    aos: mountAOS,
  };

  return {
    play({ engine, day, monthShort, variant, originRect }) {
      clearActive();
      bokehBg.pulse(engine.accent, 0.95);
      spawnClickRing(originRect, engine.accent);
      const runner = runners[engine.id];
      if (runner) {
        activeCleanup = runner({ engine, day, monthShort, variant });
      }
    },
    /**
     * Performance optimization: when a date already has a photo/video covering #fx-stage,
     * only fire the global click sparkle burst & bokeh pulse instead of burning GPU behind an opaque photo.
     */
    burstOnly({ engine, originRect } = {}) {
      clearActive();
      if (engine) {
        bokehBg.pulse(engine.accent, 0.95);
        spawnClickRing(originRect, engine.accent);
      }
    },
    stop() {
      clearActive();
    },
    destroy() {
      clearActive();
    },
  };
}
