import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function clamp(v: number, a: number, b: number) {
  return Math.min(Math.max(v, a), b);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createGlowTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createHeartTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,77,121,0.82)');
    g.addColorStop(0.45, 'rgba(255,148,172,0.3)');
    g.addColorStop(1, 'rgba(255,77,121,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.save();
    ctx.translate(64, 58);
    ctx.scale(2.05, 2.05);
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-14, -2, -10, -16, 0, -9);
    ctx.bezierCurveTo(10, -16, 14, -2, 0, 10);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,240,236,0.95)';
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    g.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTabletScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 256, 320);
    bg.addColorStop(0, '#fff5f7');
    bg.addColorStop(1, '#e6fffa');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 320);

    // Header bar
    ctx.fillStyle = '#ff4d79';
    ctx.fillRect(28, 34, 96, 12);
    ctx.fillStyle = 'rgba(11, 21, 34, 0.18)';
    ctx.fillRect(28, 58, 148, 8);

    // Soft ECG trace
    ctx.strokeStyle = '#ff4d79';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(24, 152);
    ctx.lineTo(82, 152);
    ctx.lineTo(98, 114);
    ctx.lineTo(116, 192);
    ctx.lineTo(132, 128);
    ctx.lineTo(148, 152);
    ctx.lineTo(232, 152);
    ctx.stroke();

    // Two subtle wellness bars
    ctx.fillStyle = 'rgba(20, 184, 166, 0.22)';
    ctx.fillRect(28, 224, 200, 16);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(28, 224, 148, 16);

    ctx.fillStyle = 'rgba(255, 77, 121, 0.2)';
    ctx.fillRect(28, 256, 200, 16);
    ctx.fillStyle = '#ff7a9c';
    ctx.fillRect(28, 256, 124, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function CareScene3D() {
  const layerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    const layer = layerRef.current;
    if (!mount || !layer) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia('(hover: none)').matches;
    const isSoftwareGl = detectSoftwareGl();

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.setAttribute('aria-hidden', 'true');
    mount.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      mount.removeChild(canvas);
      setWebglFailed(true);
      return;
    }

    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.45;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.42, 7.6);
    camera.lookAt(0, 0.15, 0);

    // Warm/cool studio three-point lighting + rose/teal accent rims
    scene.add(new THREE.HemisphereLight(0xf5f9ff, 0x2a2233, 0.9));

    const keyLight = new THREE.DirectionalLight(0xfff4eb, 1.95);
    keyLight.position.set(4, 6.2, 6);
    scene.add(keyLight);

    const rimRose = new THREE.PointLight(0xff4d79, 26, 20);
    rimRose.position.set(-4.2, 1.9, 2.6);
    scene.add(rimRose);

    const rimTeal = new THREE.PointLight(0x14b8a6, 22, 20);
    rimTeal.position.set(4.6, -0.8, 3.2);
    scene.add(rimTeal);

    const fillLight = new THREE.PointLight(0xffffff, 8, 18);
    fillLight.position.set(0, 3.4, 5);
    scene.add(fillLight);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const texGlow = createGlowTexture(maxAniso);
    const texHeart = createHeartTexture(maxAniso);
    const texShadow = createContactShadowTexture();
    const texScreen = createTabletScreenTexture(maxAniso);

    const disposables: Array<{ dispose: () => void }> = [texGlow, texHeart, texShadow, texScreen];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const makeStd = (color: number, opts: THREE.MeshStandardMaterialParameters = {}) =>
      trackMat(new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, ...opts }));

    const skinMat = makeStd(0xf2cdb8, { roughness: 0.78 });
    const coatMat = makeStd(0xfdf8fa, { roughness: 0.56 });
    const scrubsMat = makeStd(0x14b8a6, { roughness: 0.58 });
    const hairDocMat = makeStd(0x2b2230, { roughness: 0.72 });
    const hairPatMat = makeStd(0x4a3540, { roughness: 0.74 });
    const coralMat = makeStd(0xff4d79, { roughness: 0.54 });
    const tealMat = makeStd(0x14b8a6, { roughness: 0.52 });
    const trousersMat = makeStd(0x333c4d, { roughness: 0.82 });
    const metalMat = makeStd(0xdbe4ee, { roughness: 0.2, metalness: 0.88 });
    const eyeMat = makeStd(0x241c29, { roughness: 0.25 });
    const blushMat = makeStd(0xff8da8, { roughness: 0.9, transparent: true, opacity: 0.42 });

    const root = new THREE.Group();
    root.position.set(0, 0.28, 0);
    scene.add(root);

    // Shared geometries
    const torsoGeo = trackGeo(new THREE.CapsuleGeometry(0.41, 0.68, 12, 24));
    const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.48, 24, 20));
    const neckGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.145, 0.18, 16));
    const headGeo = trackGeo(new THREE.SphereGeometry(0.305, 28, 24));
    const hairGeo = trackGeo(
      new THREE.SphereGeometry(0.33, 26, 22, 0, Math.PI * 2, 0, Math.PI * 0.62),
    );
    const bunGeo = trackGeo(new THREE.SphereGeometry(0.155, 18, 16));
    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.027, 10, 10));
    const blushGeo = trackGeo(new THREE.CircleGeometry(0.042, 14));
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.48, 8, 14));
    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.135, 0.36, 10, 16));
    const shoeGeo = trackGeo(new THREE.SphereGeometry(0.125, 14, 12));

    function buildFigure(opts: {
      topMat: THREE.Material;
      hairMat: THREE.Material;
      flipBun: boolean;
      isDoctor: boolean;
    }) {
      const g = new THREE.Group();

      const torso = new THREE.Mesh(torsoGeo, opts.topMat);
      torso.position.y = 0.52;
      g.add(torso);

      const shoulders = new THREE.Mesh(shoulderGeo, opts.topMat);
      shoulders.position.y = 0.92;
      shoulders.scale.set(1, 0.66, 0.84);
      g.add(shoulders);

      if (opts.isDoctor) {
        // Subtle inner teal scrub V-neck & lapel detail
        const lapel = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.34, 4)), scrubsMat);
        lapel.position.set(0, 0.96, 0.34);
        lapel.rotation.z = Math.PI;
        lapel.rotation.y = Math.PI / 4;
        lapel.scale.set(1.05, 1, 0.22);
        g.add(lapel);
      }

      const neck = new THREE.Mesh(neckGeo, skinMat);
      neck.position.y = 1.15;
      g.add(neck);

      // Head pivot for smooth nodding
      const headPivot = new THREE.Group();
      headPivot.position.y = 1.24;
      g.add(headPivot);

      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 0.24;
      head.scale.set(0.94, 1.03, 0.94);
      headPivot.add(head);

      const hair = new THREE.Mesh(hairGeo, opts.hairMat);
      hair.position.y = 0.28;
      headPivot.add(hair);

      const bun = new THREE.Mesh(bunGeo, opts.hairMat);
      bun.position.set(opts.flipBun ? -0.19 : 0.19, 0.53, -0.16);
      bun.scale.set(1, 0.9, 1);
      headPivot.add(bun);

      const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
      eyeL.position.set(-0.088, 0.25, 0.275);
      const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
      eyeR.position.set(0.088, 0.25, 0.275);
      headPivot.add(eyeL, eyeR);

      const blushL = new THREE.Mesh(blushGeo, blushMat);
      blushL.position.set(-0.145, 0.2, 0.255);
      blushL.rotation.y = -0.35;
      const blushR = new THREE.Mesh(blushGeo, blushMat);
      blushR.position.set(0.145, 0.2, 0.255);
      blushR.rotation.y = 0.35;
      headPivot.add(blushL, blushR);

      // Shoulder-pivoted arms
      const armLPivot = new THREE.Group();
      armLPivot.position.set(-0.46, 0.94, 0.02);
      const armL = new THREE.Mesh(armGeo, opts.topMat);
      armL.position.y = -0.24;
      armLPivot.add(armL);
      armLPivot.rotation.z = -0.28;
      g.add(armLPivot);

      const armRPivot = new THREE.Group();
      armRPivot.position.set(0.46, 0.94, 0.02);
      const armR = new THREE.Mesh(armGeo, opts.topMat);
      armR.position.y = -0.24;
      armRPivot.add(armR);
      armRPivot.rotation.z = 0.28;
      g.add(armRPivot);

      // Legs grounded flush on pod top (y = -0.49)
      const legL = new THREE.Mesh(legGeo, trousersMat);
      legL.position.set(-0.18, -0.175, 0);
      const legR = new THREE.Mesh(legGeo, trousersMat);
      legR.position.set(0.18, -0.175, 0);
      g.add(legL, legR);

      const shoeL = new THREE.Mesh(shoeGeo, opts.isDoctor ? coatMat : trousersMat);
      shoeL.position.set(-0.18, -0.425, 0.05);
      shoeL.scale.set(0.95, 0.52, 1.3);
      const shoeR = new THREE.Mesh(shoeGeo, opts.isDoctor ? coatMat : trousersMat);
      shoeR.position.set(0.18, -0.425, 0.05);
      shoeR.scale.set(0.95, 0.52, 1.3);
      g.add(shoeL, shoeR);

      return { g, headPivot, armLPivot, armRPivot };
    }

    // Doctor figure (left, turned gently inward toward patient)
    const doctor = buildFigure({
      topMat: coatMat,
      hairMat: hairDocMat,
      flipBun: false,
      isDoctor: true,
    });
    doctor.g.position.set(-1.18, 0, 0);
    doctor.g.rotation.y = 0.42;
    root.add(doctor.g);

    // Stethoscope + metallic chestpiece attached to doctor
    const steth = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.19, 0.023, 10, 28, Math.PI * 1.32)),
      makeStd(0x14b8a6, { roughness: 0.34, metalness: 0.32 }),
    );
    steth.position.set(0, 0.96, 0.35);
    steth.rotation.z = Math.PI * 0.84;
    doctor.g.add(steth);

    const chestpiece = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.022, 18)),
      metalMat,
    );
    chestpiece.rotation.x = Math.PI / 2;
    chestpiece.position.set(0.12, 0.77, 0.41);
    doctor.g.add(chestpiece);

    // Patient figure (right, turned gently inward toward doctor)
    const patient = buildFigure({
      topMat: coralMat,
      hairMat: hairPatMat,
      flipBun: true,
      isDoctor: false,
    });
    patient.g.position.set(1.18, 0, 0);
    patient.g.rotation.y = -0.42;
    root.add(patient.g);

    // Soft teal draped shawl attached to patient
    const shawl = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.45, 0.22, 10, 22)), tealMat);
    shawl.position.set(0, 0.34, 0);
    shawl.scale.set(1.06, 0.68, 0.96);
    patient.g.add(shawl);

    // Floating clinical tablet between doctor and patient
    const tabletGroup = new THREE.Group();
    tabletGroup.position.set(-0.56, 0.72, 0.56);
    tabletGroup.rotation.set(-0.14, 0.44, 0.08);
    const tabletBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.34, 0.44, 0.028)),
      makeStd(0xe2e8f0, { roughness: 0.24, metalness: 0.55 }),
    );
    const tabletScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.29, 0.38)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: texScreen,
          roughness: 0.2,
          emissive: 0xffd6e0,
          emissiveMap: texScreen,
          emissiveIntensity: 0.28,
        }),
      ),
    );
    tabletScreen.position.z = 0.016;
    tabletGroup.add(tabletBody, tabletScreen);
    root.add(tabletGroup);

    // Care pod platform
    const pod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.08, 2.4, 0.18, 64)),
      makeStd(0xffffff, { roughness: 0.65, metalness: 0.08, transparent: true, opacity: 0.72 }),
    );
    pod.position.y = -0.58;
    root.add(pod);

    const podRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.08, 0.018, 12, 72)),
      metalMat,
    );
    podRim.rotation.x = Math.PI / 2;
    podRim.position.y = -0.492;
    root.add(podRim);

    // Contact shadows directly beneath each figure on pod top
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: texShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.18, 1.18));
    const shadowDoc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDoc.rotation.x = -Math.PI / 2;
    shadowDoc.position.set(-1.18, -0.486, 0.02);
    const shadowPat = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPat.rotation.x = -Math.PI / 2;
    shadowPat.position.set(1.18, -0.486, 0.02);
    root.add(shadowDoc, shadowPat);

    const podGlow = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.52, 2.18, 64)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff4d79,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    podGlow.rotation.x = -Math.PI / 2;
    podGlow.position.y = -0.484;
    root.add(podGlow);

    const podGlow2 = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(2.3, 2.86, 64)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x14b8a6,
          transparent: true,
          opacity: 0.13,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    podGlow2.rotation.x = -Math.PI / 2;
    podGlow2.position.y = -0.6;
    root.add(podGlow2);

    // Holographic shader arc rings
    const createArcMaterial = (color: number, speed: number, phase: number) =>
      trackMat(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: { value: phase },
            uProgress: { value: 0.62 },
            uColor: { value: new THREE.Color(color) },
            uOpacity: { value: 0.85 },
            uSpeed: { value: speed },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            varying vec2 vUv;
            uniform float uTime, uProgress, uOpacity, uSpeed;
            uniform vec3 uColor;
            void main() {
              float a = fract(vUv.x + uTime * uSpeed);
              float fill = 1.0 - smoothstep(uProgress - 0.09, uProgress, a);
              float head = smoothstep(uProgress - 0.17, uProgress, a) * (1.0 - smoothstep(uProgress, uProgress + 0.055, a));
              float alpha = 0.08 + fill * 0.40 + head * 0.92;
              vec3 col = mix(uColor, vec3(1.0), head * 0.72);
              gl_FragColor = vec4(col, alpha * uOpacity);
            }
          `,
        }),
      );

    const arcConfigs = [
      { r: 2.42, color: 0xff4d79, speed: 0.085, tilt: 0.3, phase: 0 },
      { r: 2.74, color: 0x14b8a6, speed: -0.062, tilt: -0.5, phase: 1.4 },
      { r: 2.1, color: 0xff7a9c, speed: 0.11, tilt: 0.74, phase: 2.8 },
    ];
    const arcRings = arcConfigs.map((cfg) => {
      const mat = createArcMaterial(cfg.color, cfg.speed, cfg.phase);
      const mesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(cfg.r, 0.017, 8, 144)), mat);
      mesh.rotation.x = Math.PI / 2 + cfg.tilt;
      mesh.rotation.z = cfg.tilt * 0.55;
      root.add(mesh);
      return { mesh, mat };
    });

    // Floating care particles (with separate baseX so they never drift off-screen)
    const particleCount = isTouch ? 80 : 160;
    const pGeo = trackGeo(new THREE.BufferGeometry());
    const pPos = new Float32Array(particleCount * 3);
    const pBaseX = new Float32Array(particleCount);
    const pPhase = new Float32Array(particleCount);
    const pSpeed = new Float32Array(particleCount);
    const pSway = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const bx = (Math.random() - 0.5) * 8.4;
      pBaseX[i] = bx;
      pPos[i * 3] = bx;
      pPos[i * 3 + 1] = -1.6 + Math.random() * 5.2;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 4.8 - 1;
      pPhase[i] = Math.random() * Math.PI * 2;
      pSpeed[i] = 0.22 + Math.random() * 0.45;
      pSway[i] = 0.22 + Math.random() * 0.5;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.085,
        map: texGlow,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffb4c6,
        sizeAttenuation: true,
      }),
    );
    const particles = new THREE.Points(pGeo, pMat);
    root.add(particles);

    // Rose-gold heart orbs
    interface HeartData {
      baseX: number;
      baseY: number;
      speed: number;
      phase: number;
      sway: number;
      baseScale: number;
    }
    const heartCount = isTouch ? 7 : 13;
    const hearts: Array<{ sprite: THREE.Sprite; data: HeartData }> = [];
    for (let i = 0; i < heartCount; i++) {
      const mat = trackMat(
        new THREE.SpriteMaterial({
          map: texHeart,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.8,
        }),
      );
      const sprite = new THREE.Sprite(mat);
      const sc = 0.16 + Math.random() * 0.18;
      sprite.scale.setScalar(sc);
      const baseX = (Math.random() - 0.5) * 6;
      const baseY = -1.7 + Math.random() * 5.2;
      sprite.position.set(baseX, baseY, (Math.random() - 0.5) * 3.2 - 0.4);
      root.add(sprite);
      hearts.push({
        sprite,
        data: {
          baseX,
          baseY,
          speed: 0.18 + Math.random() * 0.3,
          phase: Math.random() * Math.PI * 2,
          sway: 0.2 + Math.random() * 0.45,
          baseScale: sc,
        },
      });
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer tracking
    const pointer = { x: 0, y: 0 };
    const smoothed = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    if (!isTouch) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave);
    }

    // Layout & scroll-scrubbed docking state
    let originX = window.innerWidth * 0.68;
    let originY = window.innerHeight * 0.45;
    let heroH = window.innerHeight;
    let currentDockT = 0;
    let docked = false;

    const applyLayout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const aspect = vw / Math.max(vh, 1);
      renderer.setSize(vw, vh, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const wide = aspect > 1.25 && vw >= 1024;
      root.position.x = wide ? 1.62 : 0;
      root.position.y = wide ? 0.25 : -0.15;
      root.scale.setScalar(wide ? 1 : clamp(aspect / 1.35, 0.55, 0.9));

      const visH = 2 * 7.6 * Math.tan((34 * Math.PI) / 360);
      const visW = visH * aspect;
      originX = vw * (0.5 + root.position.x / visW);
      originY = vh * (0.5 - root.position.y / visH);

      const heroEl = document.getElementById('home');
      heroH = heroEl ? heroEl.offsetHeight : vh;
    };
    applyLayout();
    window.addEventListener('resize', applyLayout);

    const updateDock = (immediate = false) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 860;
      const raw = clamp(window.scrollY / Math.max(heroH * 0.78, 1), 0, 1);
      currentDockT = immediate ? raw : lerp(currentDockT, raw, 0.16);
      const e = currentDockT * currentDockT * (3 - 2 * currentDockT);

      if (isMobile) {
        layer.style.transform = 'none';
        layer.style.opacity = String(clamp(1 - e * 1.35, 0, 1));
        layer.classList.remove('docked');
        docked = false;
        return;
      }

      const scale = 1 - e * 0.7;
      const targetX = 112;
      const targetY = vh - 146;
      const dx = (targetX - originX) * e;
      const dy = (targetY - originY) * e;

      layer.style.transformOrigin = `${originX}px ${originY}px`;
      layer.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      layer.style.opacity = String(lerp(1, 0.95, e));

      docked = e > 0.55;
      layer.classList.toggle('docked', docked);
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let disposed = false;
    let frameId = 0;
    let timeoutId = 0;
    let frameCount = 0;
    let elapsed = 0;
    let lastTime = performance.now();

    const renderFrame = (dt: number) => {
      if (contextLost || disposed) return;
      elapsed += dt;
      const t = elapsed;

      smoothed.x = THREE.MathUtils.damp(smoothed.x, pointer.x, 4.2, dt);
      smoothed.y = THREE.MathUtils.damp(smoothed.y, pointer.y, 4.2, dt);

      camera.position.x = smoothed.x * 0.56;
      camera.position.y = 0.42 + smoothed.y * 0.3;
      camera.lookAt(0, 0.15, 0);

      root.rotation.y = smoothed.x * 0.13;
      root.rotation.x = -smoothed.y * 0.06;

      // Subtle breathing & conversing motion
      doctor.g.position.y = Math.sin(t * 1.15) * 0.025;
      patient.g.position.y = Math.sin(t * 1.15 + 1.1) * 0.025;
      doctor.g.rotation.y = 0.42 + Math.sin(t * 0.78) * 0.06;
      patient.g.rotation.y = -0.42 - Math.sin(t * 0.78 + 0.6) * 0.06;

      // Shoulder-pivoted arm gestures
      doctor.armRPivot.rotation.z = 0.28 + Math.sin(t * 1.3) * 0.14;
      doctor.armRPivot.rotation.x = -0.25 + Math.sin(t * 1.3) * 0.1;
      doctor.armLPivot.rotation.z = -0.28 - Math.sin(t * 1.05) * 0.07;
      patient.armLPivot.rotation.z = -0.28 - Math.sin(t * 0.95 + 0.7) * 0.1;
      patient.armRPivot.rotation.z = 0.28 + Math.sin(t * 0.95) * 0.08;

      // Gentle nods
      doctor.headPivot.rotation.z = Math.sin(t * 0.85) * 0.045;
      doctor.headPivot.rotation.x = Math.sin(t * 1.4) * 0.035;
      patient.headPivot.rotation.z = Math.sin(t * 0.85 + 1.5) * 0.05;
      patient.headPivot.rotation.x = Math.sin(t * 1.2 + 0.8) * 0.035;

      // Floating tablet
      tabletGroup.position.y = 0.72 + Math.sin(t * 1.65) * 0.045;
      tabletGroup.rotation.y = 0.44 + Math.sin(t * 0.6) * 0.1;

      // Holographic rings
      arcRings.forEach((r, i) => {
        r.mat.uniforms.uTime.value = t;
        r.mat.uniforms.uProgress.value = 0.55 + Math.sin(t * 0.55 + i * 1.7) * 0.25;
        r.mesh.rotation.z += (i % 2 ? -1 : 1) * dt * 0.11;
      });

      // Particles drift upward & sway cleanly around pBaseX
      const posAttr = particles.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        let y = arr[i * 3 + 1] + pSpeed[i] * dt * 0.55;
        if (y > 4.0) y = -1.7;
        arr[i * 3 + 1] = y;
        arr[i * 3] = pBaseX[i] + Math.sin(t * 0.45 + pPhase[i]) * pSway[i] * 0.42;
      }
      posAttr.needsUpdate = true;

      // Rising heart orbs
      hearts.forEach(({ sprite, data }) => {
        data.baseY += data.speed * dt * 0.52;
        if (data.baseY > 4.2) data.baseY = -1.8;
        sprite.position.y = data.baseY;
        sprite.position.x = data.baseX + Math.sin(t * 0.7 + data.phase) * data.sway;
        sprite.material.opacity = 0.42 + Math.sin(t * 1.35 + data.phase) * 0.3;
        sprite.scale.setScalar(data.baseScale * (1 + Math.sin(t * 1.6 + data.phase) * 0.12));
      });

      // Accent rim pulse
      rimRose.intensity = 24 + Math.sin(t * 1.25) * 7;
      rimTeal.intensity = 20 + Math.sin(t * 1.05 + 1.4) * 6;
      (podGlow.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.sin(t * 1.2) * 0.05;

      renderer.render(scene, camera);
    };

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext();
      if (gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      } else {
        timeoutId = window.setTimeout(cb, 90);
      }
    };

    const onScrollReduced = () => updateDock(true);

    if (reducedMotion) {
      renderFrame(0.016);
      updateDock(true);
      window.addEventListener('scroll', onScrollReduced, { passive: true });
    } else {
      const tick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        updateDock(false);

        if (!document.hidden) {
          frameCount++;
          if (!docked || frameCount % 2 === 0) {
            renderFrame(dt);
          }
        }

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', applyLayout);
      window.removeEventListener('scroll', onScrollReduced);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === mount) {
        mount.removeChild(canvas);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="sc-scene-layer flex items-center justify-end pr-[8vw]" aria-hidden="true">
        <div
          className="hidden lg:block h-[420px] w-[420px] rounded-full opacity-50"
          style={{
            background:
              'radial-gradient(circle at 35% 35%, rgba(255,122,156,0.55), rgba(20,184,166,0.35) 60%, transparent 72%)',
          }}
        />
      </div>
    );
  }

  return (
    <div ref={layerRef} className="sc-scene-layer" aria-hidden="true">
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}
