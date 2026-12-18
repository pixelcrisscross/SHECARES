import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CareHubTab, Theme } from '../data/shecares';

interface AuthScene3DProps {
  mode: 'login' | 'register';
  theme: Theme;
  focusAccent: CareHubTab;
  energized: boolean;
}

const FOCUS_COLORS: Record<CareHubTab, { a: number; b: number; tilt: number }> = {
  pregnancy: { a: 0xff4d79, b: 0xffb3c6, tilt: 0.28 },
  period: { a: 0xe11d48, b: 0xf472b6, tilt: -0.22 },
  mental: { a: 0x14b8a6, b: 0x818cf8, tilt: 0.42 },
  safety: { a: 0xf43f5e, b: 0xfb923c, tilt: -0.35 },
  caretaker: { a: 0x0d9488, b: 0x5eead4, tilt: 0.16 },
  food: { a: 0x10b981, b: 0xff7a9c, tilt: -0.14 },
};

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uEnergy;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vViewDir;
  varying float vWave;

  void main() {
    vec3 pos = position;
    float freq = mix(2.2, 3.1, uMorph);
    float wave = sin(pos.x * freq + uTime * (1.35 + uEnergy * 0.6))
               * cos(pos.y * freq - uTime * 1.1)
               * sin(pos.z * freq + uTime * 0.9);
    float amp = 0.045 + uEnergy * 0.022;
    pos += normal * wave * amp;
    vWave = wave;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uTime;
  uniform float uDark;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vViewDir;
  varying float vWave;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.6);

    float sheen = 0.5 + 0.5 * sin(vWorldPos.y * 1.9 - vWorldPos.x * 1.2 + uTime * 0.8 + vWave * 2.5);
    vec3 base = mix(uColorA, uColorB, smoothstep(0.12, 0.88, sheen));
    base = mix(base, uColorC, fresnel * 0.78);

    // Crisp studio specular highlights
    vec3 L1 = normalize(vec3(2.8, 4.2, 3.5));
    vec3 L2 = normalize(vec3(-3.2, -1.8, 2.4));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 42.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 24.0);

    float diffuse = 0.55 + 0.45 * max(dot(N, L1), 0.0);
    vec3 col = base * mix(1.08, 0.92, uDark) * diffuse;
    col += vec3(1.0, 0.96, 0.98) * spec1 * mix(0.85, 0.95, uDark);
    col += uColorC * spec2 * 0.52;
    col += mix(uColorB, vec3(1.0), 0.5) * fresnel * mix(0.32, 0.48, uDark);

    gl_FragColor = vec4(col, 0.97);
  }
`;

function createSoftBokehTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function AuthScene3D({ mode, theme, focusAccent, energized }: AuthScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    mode,
    theme,
    focusAccent,
    energized,
    spinImpulse: 0,
    prevMode: mode,
  });

  useEffect(() => {
    if (stateRef.current.prevMode !== mode) {
      stateRef.current.spinImpulse = mode === 'register' ? Math.PI : -Math.PI;
      stateRef.current.prevMode = mode;
    }
    stateRef.current.mode = mode;
    stateRef.current.theme = theme;
    stateRef.current.focusAccent = focusAccent;
    stateRef.current.energized = energized;
  }, [mode, theme, focusAccent, energized]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      const rendererName = dbg && gl ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      if (/swiftshader|llvmpipe|software/i.test(rendererName)) {
        isSoftwareGl = true;
      }
    } catch {
      // Ignore probe failure
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.25 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.set(0, 0.1, 7.6);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xffd6e0, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff5f8, 1.5);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x5eead4, 1.1);
    rim.position.set(-5, -2, 3);
    scene.add(rim);

    // Main stage rig that glides across when swapping Login <-> Register
    const rig = new THREE.Group();
    scene.add(rig);

    // Hero iridescent liquid-glass TorusKnot
    const knotGeo = new THREE.TorusKnotGeometry(
      1.18,
      0.34,
      isSoftwareGl ? 128 : 220,
      isSoftwareGl ? 28 : 48,
      2,
      3,
    );
    const colorA = new THREE.Color(0xff4d79);
    const colorB = new THREE.Color(0xffa6be);
    const colorC = new THREE.Color(0x5eead4);
    const targetA = new THREE.Color();
    const targetB = new THREE.Color();
    const targetC = new THREE.Color();

    const knotMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: mode === 'register' ? 1 : 0 },
        uEnergy: { value: 0 },
        uDark: { value: theme === 'dark' ? 1 : 0 },
        uColorA: { value: colorA },
        uColorB: { value: colorB },
        uColorC: { value: colorC },
      },
    });
    const knot = new THREE.Mesh(knotGeo, knotMat);
    rig.add(knot);

    // Inner luminous core pearl
    const coreGeo = new THREE.OctahedronGeometry(0.46, 3);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xff7a9c,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    rig.add(core);

    // Two sleek orbital ribbon rings
    const ring1Geo = new THREE.TorusGeometry(2.15, 0.024, 16, isSoftwareGl ? 72 : 140);
    const ring1Mat = new THREE.MeshPhysicalMaterial({
      color: 0xff7a9c,
      emissive: 0xff4d79,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.65,
      transparent: true,
      opacity: 0.82,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.set(Math.PI * 0.38, 0.25, 0.1);
    rig.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.58, 0.016, 16, isSoftwareGl ? 72 : 140);
    const ring2Mat = new THREE.MeshPhysicalMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.6,
      transparent: true,
      opacity: 0.72,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-Math.PI * 0.32, -0.45, 0.3);
    rig.add(ring2);

    // 6 orbiting studio pearl satellites (6 Care Hub pillars)
    const pearlColors = [0xff4d79, 0x14b8a6, 0xff9eb5, 0x818cf8, 0x5eead4, 0xfda4af];
    const pearlGeo = new THREE.SphereGeometry(0.16, 24, 24);
    const pearls: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      radius: number;
      speed: number;
      phase: number;
      yAmp: number;
      scale: number;
    }> = [];

    pearlColors.forEach((hex, idx) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.12,
        metalness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      });
      const mesh = new THREE.Mesh(pearlGeo, mat);
      const scale = 0.72 + (idx % 3) * 0.28;
      mesh.scale.setScalar(scale);
      rig.add(mesh);
      pearls.push({
        mesh,
        mat,
        radius: 2.0 + (idx % 2) * 0.62,
        speed: 0.32 + idx * 0.07,
        phase: (idx / pearlColors.length) * Math.PI * 2,
        yAmp: 0.55 + (idx % 3) * 0.28,
        scale,
      });
    });

    // Soft floating stardust bokeh
    const particleCount = isSoftwareGl ? 65 : 130;
    const basePositions = new Float32Array(particleCount * 3);
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const cRose = new THREE.Color(0xff7a9c);
    const cTeal = new THREE.Color(0x5eead4);
    const cWhite = new THREE.Color(0xffffff);

    for (let i = 0; i < particleCount; i++) {
      const bx = (Math.random() - 0.5) * 14;
      const by = (Math.random() - 0.5) * 9;
      const bz = (Math.random() - 0.5) * 6 - 1.5;
      basePositions[i * 3] = bx;
      basePositions[i * 3 + 1] = by;
      basePositions[i * 3 + 2] = bz;
      positions[i * 3] = bx;
      positions[i * 3 + 1] = by;
      positions[i * 3 + 2] = bz;

      const pick = i % 3 === 0 ? cRose : i % 3 === 1 ? cTeal : cWhite;
      colors[i * 3] = pick.r;
      colors[i * 3 + 1] = pick.g;
      colors[i * 3 + 2] = pick.b;
    }

    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    ptGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const bokehTex = createSoftBokehTexture();
    const ptMat = new THREE.PointsMaterial({
      size: 0.16,
      map: bokehTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(ptGeo, ptMat);
    scene.add(points);

    // Resize handling
    let width = host.clientWidth || window.innerWidth;
    let height = host.clientHeight || window.innerHeight;
    const resize = () => {
      if (!host) return;
      width = Math.max(1, host.clientWidth);
      height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // Pointer parallax
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let hidden = document.hidden;
    let contextLost = false;
    const onVisibility = () => {
      hidden = document.hidden;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onRestored = () => {
      contextLost = false;
    };
    document.addEventListener('visibilitychange', onVisibility);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let twistAngle = 0;

    // Set initial rig offset cleanly so there is no snap on first frame
    const initialDesktop = width >= 1024;
    rig.position.set(
      initialDesktop ? (mode === 'login' ? -2.05 : 2.05) : 0,
      initialDesktop ? 0 : 1.05,
      0,
    );
    rig.scale.setScalar(initialDesktop ? 1.0 : 0.72);

    const renderFrame = (dt: number) => {
      const s = stateRef.current;
      const isReg = s.mode === 'register';
      const isDark = s.theme === 'dark';
      const isDesktop = width >= 1024;
      const focus = FOCUS_COLORS[s.focusAccent];

      elapsed += dt;

      // Damped transition values
      const targetMorph = isReg ? 1 : 0;
      const targetEnergy = s.energized ? 1 : 0;
      knotMat.uniforms.uTime.value = elapsed;
      knotMat.uniforms.uMorph.value = THREE.MathUtils.damp(
        knotMat.uniforms.uMorph.value,
        targetMorph,
        3.2,
        dt,
      );
      knotMat.uniforms.uEnergy.value = THREE.MathUtils.damp(
        knotMat.uniforms.uEnergy.value,
        targetEnergy,
        4.0,
        dt,
      );
      knotMat.uniforms.uDark.value = THREE.MathUtils.damp(
        knotMat.uniforms.uDark.value,
        isDark ? 1 : 0,
        4.0,
        dt,
      );

      // Smooth palette shift between Login (rose-pearl) and Register (focus-tinted teal-aurora)
      if (isReg) {
        targetA.setHex(focus.a);
        targetB.setHex(0x14b8a6);
        targetC.setHex(focus.b);
      } else {
        targetA.setHex(0xff4d79);
        targetB.setHex(0xff9eb5);
        targetC.setHex(0x5eead4);
      }
      colorA.lerp(targetA, 1 - Math.exp(-3.2 * dt));
      colorB.lerp(targetB, 1 - Math.exp(-3.2 * dt));
      colorC.lerp(targetC, 1 - Math.exp(-3.2 * dt));
      coreMat.emissive.copy(colorA);

      // Expressive twist when switching modes
      const impulseStep = s.spinImpulse * (1 - Math.exp(-4.5 * dt));
      twistAngle += impulseStep;
      s.spinImpulse -= impulseStep;

      // Slide sculpture horizontally to frame the showcase side on desktop
      const targetX = isDesktop ? (isReg ? 2.05 : -2.05) : 0;
      const targetY = isDesktop ? Math.sin(elapsed * 0.9) * 0.14 : 1.05 + Math.sin(elapsed * 0.8) * 0.08;
      const targetScale = isDesktop ? 1.02 : 0.72;
      rig.position.x = THREE.MathUtils.damp(rig.position.x, targetX, 3.8, dt);
      rig.position.y = THREE.MathUtils.damp(rig.position.y, targetY, 3.8, dt);
      const nextScale = THREE.MathUtils.damp(rig.scale.x, targetScale, 4.0, dt);
      rig.scale.setScalar(nextScale);

      // Gentle cursor parallax
      const targetRotY = pointer.x * 0.34 + twistAngle;
      const targetRotX = -pointer.y * 0.24 + (isReg ? focus.tilt * 0.4 : 0);
      rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, targetRotY, 3.2, dt);
      rig.rotation.x = THREE.MathUtils.damp(rig.rotation.x, targetRotX, 3.2, dt);

      const spinBoost = 1 + knotMat.uniforms.uEnergy.value * 0.45;
      knot.rotation.x = elapsed * 0.28 * spinBoost;
      knot.rotation.y = elapsed * 0.42 * spinBoost;
      core.rotation.x = -elapsed * 0.6;
      core.rotation.y = elapsed * 0.85;

      ring1.rotation.z = elapsed * 0.32 * spinBoost;
      ring1.rotation.x = THREE.MathUtils.damp(
        ring1.rotation.x,
        Math.PI * 0.38 + (isReg ? focus.tilt : 0),
        3.0,
        dt,
      );
      ring2.rotation.z = -elapsed * 0.26 * spinBoost;

      for (const p of pearls) {
        const a = elapsed * p.speed * spinBoost + p.phase;
        p.mesh.position.set(
          Math.cos(a) * p.radius,
          Math.sin(a * 1.4) * p.yAmp,
          Math.sin(a) * p.radius * 0.82,
        );
      }

      // Subtle floating stardust from immutable base positions
      const posAttr = ptGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        posAttr.setY(i, by + Math.sin(elapsed * 0.6 + bx * 0.7) * 0.24);
      }
      posAttr.needsUpdate = true;
      ptMat.opacity = isDark ? 0.72 : 0.48;

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderFrame(0.016);
    } else {
      const tick = (now: number) => {
        rafId = window.requestAnimationFrame(tick);
        if (hidden || contextLost) {
          lastNow = now;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        renderFrame(dt);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      knotGeo.dispose();
      knotMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      pearlGeo.dispose();
      pearls.forEach((p) => p.mat.dispose());
      ptGeo.dispose();
      ptMat.dispose();
      bokehTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1]" />;
}
