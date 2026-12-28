import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildAllHardwareModels, createSharedMaterials } from '../three/hardwareModels';
import { createProceduralTextures } from '../three/proceduralTextures';
import type { ThemeMode } from '../utils/portfolioLogic';
import {
  CHAPTER_ANCHORS,
  computeFocusScale,
  computeScrollProgress,
  computeViewportScale,
  computeWorldSlotPosition,
  type ChapterId,
  type DomSlotSample,
} from '../utils/scrollChoreography';

interface ScrollStageCanvasProps {
  theme: ThemeMode;
  explodedMap: Partial<Record<ChapterId, boolean>>;
  onToggleModelExplode: (id: ChapterId) => void;
  onProgressChange: (progress: number) => void;
  onStageReady?: () => void;
}

const _offset = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
_raycaster.layers.set(1);

const CAMERA_FOV = 36;
const CAMERA_Z = 10.2;

function detectSoftwareGl(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const rendererString = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);
}

interface MeasuredSlots {
  samples: DomSlotSample[];
}

function measureDomSlots(): MeasuredSlots {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const scrollY = window.scrollY;
  const narrow = w < 1024;
  const samples: DomSlotSample[] = [];

  for (const anchor of CHAPTER_ANCHORS) {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-stage-slot="${anchor.id}"]`)
    );
    const visibleSlot = candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 20 && r.height > 20;
    });

    if (visibleSlot) {
      const r = visibleSlot.getBoundingClientRect();
      samples.push({
        id: anchor.id,
        docCenterY: r.top + scrollY + r.height * 0.5,
        slotCenterX: r.left + r.width * 0.5,
        slotWidth: r.width,
        slotHeight: r.height,
        el: visibleSlot,
      });
      continue;
    }

    const section = document.querySelector<HTMLElement>(anchor.scrollTarget);
    if (!section) continue;
    const r = section.getBoundingClientRect();
    const slotCenterX = narrow ? w * 0.5 : anchor.side > 0 ? w * 0.76 : w * 0.24;
    samples.push({
      id: anchor.id,
      docCenterY: r.top + scrollY + (narrow ? Math.min(200, r.height * 0.22) : r.height * 0.5),
      slotCenterX,
      slotWidth: narrow ? Math.min(w - 48, 340) : Math.min(500, w * 0.34),
      slotHeight: narrow ? 240 : 410,
    });
  }

  if (samples.length === 0) {
    CHAPTER_ANCHORS.forEach((anchor, i) => {
      samples.push({
        id: anchor.id,
        docCenterY: i * h + h * 0.5,
        slotCenterX: narrow ? w * 0.5 : anchor.side > 0 ? w * 0.76 : w * 0.24,
        slotWidth: narrow ? 320 : 420,
        slotHeight: narrow ? 240 : 410,
      });
    });
  }

  return { samples };
}

function isInteractiveUiTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, label, [role="dialog"], header, form, table, code'
    )
  );
}

// Deterministic pseudo-random helper for repeatable ambient dust placement
function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function ScrollStageCanvas({
  theme,
  explodedMap,
  onToggleModelExplode,
  onProgressChange,
  onStageReady,
}: ScrollStageCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const themeRef = useRef<ThemeMode>(theme);
  const explodedMapRef = useRef<Partial<Record<ChapterId, boolean>>>(explodedMap);
  const onToggleRef = useRef(onToggleModelExplode);
  const onProgressChangeRef = useRef(onProgressChange);
  const onStageReadyRef = useRef(onStageReady);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    explodedMapRef.current = explodedMap;
  }, [explodedMap]);

  useEffect(() => {
    onToggleRef.current = onToggleModelExplode;
    onProgressChangeRef.current = onProgressChange;
    onStageReadyRef.current = onStageReady;
  }, [onToggleModelExplode, onProgressChange, onStageReady]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      onStageReadyRef.current?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(window.innerWidth, window.innerHeight);

    const domCanvas = renderer.domElement;
    domCanvas.setAttribute('aria-hidden', 'true');
    domCanvas.style.width = '100%';
    domCanvas.style.height = '100%';
    domCanvas.style.display = 'block';
    container.appendChild(domCanvas);

    const scene = new THREE.Scene();
    const darkBg = new THREE.Color('#090a0d');
    const lightBg = new THREE.Color('#e6e3dc');
    scene.background = themeRef.current === 'dark' ? darkBg.clone() : lightBg.clone();
    scene.fog = new THREE.FogExp2(themeRef.current === 'dark' ? 0x090a0d : 0xe6e3dc, 0.032);

    const camera = new THREE.PerspectiveCamera(
      CAMERA_FOV,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, CAMERA_Z);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.38;
    pmrem.dispose();

    // Balanced overhead off-axis studio lighting rig (prevents front-facing glare hotspots)
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    keyLight.position.set(6.5, 8.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x2b241d, 1.2);
    scene.add(hemiLight);

    const rimCool = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimCool.position.set(-6.0, 2.8, -3.5);
    scene.add(rimCool);

    const rimWarm = new THREE.DirectionalLight(0xf59e0b, 1.1);
    rimWarm.position.set(4.5, -3.2, -3.2);
    scene.add(rimWarm);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const mats = createSharedMaterials(textures, isSoftwareGl);
    const rigs = buildAllHardwareModels(mats);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const shadowDiscMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const shadowDiscGeo = new THREE.PlaneGeometry(3.8, 1.8);
    const proxyGeo = new THREE.SphereGeometry(2.1, 12, 10);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

    const shadowDiscs = {} as Record<ChapterId, THREE.Mesh>;
    const proxyMeshes: THREE.Mesh[] = [];
    const explodeSmooth = {} as Record<ChapterId, number>;
    const hoverSmooth = {} as Record<ChapterId, number>;
    const spinKick = {} as Record<ChapterId, number>;

    CHAPTER_ANCHORS.forEach((anchor) => {
      stageGroup.add(rigs[anchor.id].root);

      const sd = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
      sd.position.set(0, -1.35, -0.2);
      stageGroup.add(sd);
      shadowDiscs[anchor.id] = sd;

      // Dedicated raycast proxy mesh on Layer 1 for crisp zero-lag click-to-explode
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.userData.chapterId = anchor.id;
      proxy.layers.set(1);
      scene.add(proxy);
      proxyMeshes.push(proxy);

      explodeSmooth[anchor.id] = explodedMapRef.current[anchor.id] ? 1 : 0;
      hoverSmooth[anchor.id] = 0;
      spinKick[anchor.id] = 0;
    });

    // Subtle atmospheric dust motes only — zero lines, curves, or streams connecting the 3D models
    const moteCount = 90;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = (seeded(i * 3 + 1) - 0.5) * 18;
      motePositions[i * 3 + 1] = (seeded(i * 3 + 2) - 0.5) * 14;
      motePositions[i * 3 + 2] = (seeded(i * 3 + 3) - 0.5) * 10 - 3;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf59e0b,
      size: 0.032,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    let slots: DomSlotSample[] = [];
    let lastScrollHeight = 0;
    let viewportScale = computeViewportScale(CAMERA_FOV, CAMERA_Z, window.innerWidth, window.innerHeight);

    const remeasureAll = () => {
      lastScrollHeight = document.documentElement.scrollHeight;
      viewportScale = computeViewportScale(CAMERA_FOV, CAMERA_Z, window.innerWidth, window.innerHeight);
      const measured = measureDomSlots();
      slots = measured.samples;
    };
    remeasureAll();

    const resizeObserver = new ResizeObserver(() => {
      if (Math.abs(document.documentElement.scrollHeight - lastScrollHeight) > 8) {
        remeasureAll();
      }
    });
    resizeObserver.observe(document.documentElement);
    document.fonts?.ready?.then(() => {
      remeasureAll();
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;
    let hoveredChapter: ChapterId | null = null;
    let lastProgressReport = -1;
    let lastRaycastTime = 0;

    const raycastModel = (clientX: number, clientY: number): ChapterId | null => {
      _pointer.x = (clientX / window.innerWidth) * 2 - 1;
      _pointer.y = -(clientY / window.innerHeight) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const visibleProxies = proxyMeshes.filter((p) => p.visible);
      const hits = _raycaster.intersectObjects(visibleProxies, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.chapterId as ChapterId) ?? null;
    };

    const updateScene = (elapsed: number, dt: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const scrollY = window.scrollY;
      const narrow = w < 1024;
      const docScrollWorldY = scrollY * viewportScale.pxToWorld;

      // Update each independent 3D model locked to its own DOM section slot.
      // As a section opens into view, its model swells BIG; scrolling away up or down shrinks it smoothly.
      let needsRemeasure = false;
      for (const s of slots) {
        const anchor = CHAPTER_ANCHORS.find((a) => a.id === s.id);
        const rig = rigs[s.id];
        if (!anchor || !rig) continue;

        let wx: number;
        let wy: number;
        let liveSlotWidth = s.slotWidth;
        let liveSlotHeight = s.slotHeight ?? (narrow ? 240 : 410);
        let scrollDeltaX = 0;

        if (s.el && s.el.isConnected) {
          const r = s.el.getBoundingClientRect();
          if (r.width > 20 && r.height > 20) {
            liveSlotWidth = r.width;
            liveSlotHeight = r.height;
            const screenCenterX = r.left + r.width * 0.5;
            const screenCenterY = r.top + r.height * 0.5;
            wx = (screenCenterX - w * 0.5) * viewportScale.pxToWorld;
            wy = -(screenCenterY - h * 0.5) * viewportScale.pxToWorld;

            if (!narrow) {
              if (screenCenterX < r.width * 0.35) {
                scrollDeltaX = (r.width * 0.35 - screenCenterX) / (w * 0.58);
              } else if (screenCenterX > w - r.width * 0.35) {
                scrollDeltaX = (w - r.width * 0.35 - screenCenterX) / (w * 0.58);
              }
            }
          } else {
            needsRemeasure = true;
            [wx, wy] = computeWorldSlotPosition(
              s.docCenterY,
              s.slotCenterX,
              scrollY,
              w,
              h,
              viewportScale
            );
          }
        } else {
          [wx, wy] = computeWorldSlotPosition(
            s.docCenterY,
            s.slotCenterX,
            scrollY,
            w,
            h,
            viewportScale
          );
        }

        const halfVisY = viewportScale.worldHeight * 0.5 + 3.4;
        const halfVisX = viewportScale.worldWidth * 0.5 + 3.8;
        const visible = Math.abs(wy) <= halfVisY && Math.abs(wx) <= halfVisX;
        rig.root.visible = visible;
        shadowDiscs[s.id].visible = visible;

        const proxy = proxyMeshes[anchor.index];
        proxy.visible = visible;
        if (!visible) continue;

        const scrollDeltaY = THREE.MathUtils.clamp(
          -wy / (viewportScale.worldHeight * 0.62),
          -1.4,
          1.4
        );
        const scrollDelta =
          Math.abs(scrollDeltaX) > Math.abs(scrollDeltaY)
            ? THREE.MathUtils.clamp(scrollDeltaX, -1.4, 1.4)
            : scrollDeltaY;
        const focus = computeFocusScale(scrollDelta);

        const slotWorldWidth = liveSlotWidth * viewportScale.pxToWorld;
        const slotWorldHeight = liveSlotHeight * viewportScale.pxToWorld;
        const fitScale = narrow
          ? THREE.MathUtils.clamp(
              Math.min(slotWorldWidth / 3.9, slotWorldHeight / 3.15),
              0.38,
              0.58
            )
          : THREE.MathUtils.clamp(
              Math.min(slotWorldWidth / 4.0, slotWorldHeight / 3.35),
              0.68,
              0.96
            );

        // Smooth per-model hover scale lift & click explode interpolation
        const isHovered = hoveredChapter === s.id;
        hoverSmooth[s.id] = THREE.MathUtils.damp(hoverSmooth[s.id], isHovered ? 1 : 0, 10, dt);
        const targetExplode = explodedMapRef.current[s.id] ? 1 : 0;
        explodeSmooth[s.id] = THREE.MathUtils.damp(
          explodeSmooth[s.id],
          targetExplode,
          isSoftwareGl ? 10 : 6.5,
          dt
        );
        spinKick[s.id] = THREE.MathUtils.damp(spinKick[s.id], 0, 4.5, dt);

        const finalScale =
          fitScale * anchor.scale * (focus.scaleFactor + hoverSmooth[s.id] * 0.045);

        rig.root.position.set(
          wx + smoothPointerX * (narrow ? 0.06 : 0.14) * focus.presence,
          wy + smoothPointerY * (narrow ? 0.05 : 0.09) * focus.presence,
          focus.depthOffsetZ
        );
        rig.root.rotation.set(
          anchor.rotation[0] + scrollDelta * 0.22 + smoothPointerY * 0.12,
          anchor.rotation[1] +
            scrollDelta * anchor.side * 0.42 +
            smoothPointerX * 0.18 +
            spinKick[s.id] * 1.4 +
            (prefersReduced ? 0 : Math.sin(elapsed * 0.35 + anchor.index) * 0.12),
          anchor.rotation[2]
        );
        rig.root.scale.setScalar(finalScale);

        // Sync invisible click proxy right over model silhouette
        proxy.position.set(wx, wy, focus.depthOffsetZ);
        proxy.scale.setScalar(Math.max(0.42, finalScale * 1.08));

        const sd = shadowDiscs[s.id];
        const shadowOffset = s.id === 'core' ? 1.24 : narrow ? 1.32 : 1.56;
        sd.position.set(wx, wy - finalScale * shadowOffset, focus.depthOffsetZ - 0.3);
        sd.scale.setScalar(finalScale * (s.id === 'core' ? 0.62 : 0.92));

        // Explode ONLY when this specific model was clicked
        const ex = explodeSmooth[s.id];
        for (const part of rig.explodable) {
          _offset.copy(part.explodeOffset).multiplyScalar(ex);
          part.object.position.copy(part.basePos).add(_offset);
        }

        if (!prefersReduced) {
          for (const sp of rig.spinners) {
            sp.object.rotation[sp.axis] = elapsed * sp.speed * 0.55;
          }
          rig.animate?.(elapsed, scrollDelta);
        }
      }

      if (needsRemeasure) {
        remeasureAll();
      }

      motes.position.y = docScrollWorldY * 0.14;
      motes.rotation.y = smoothPointerX * 0.03 + elapsed * 0.012;
    };

    const onScroll = () => {
      if (Math.abs(document.documentElement.scrollHeight - lastScrollHeight) > 8) {
        remeasureAll();
      }
      const progress = computeScrollProgress(
        window.scrollY,
        document.documentElement.scrollHeight,
        window.innerHeight
      );
      if (Math.abs(progress - lastProgressReport) > 0.006) {
        lastProgressReport = progress;
        onProgressChangeRef.current(progress);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = -(e.clientY / window.innerHeight) * 2 + 1;

      const now = performance.now();
      if (now - lastRaycastTime < 45) return;
      lastRaycastTime = now;

      if (isInteractiveUiTarget(e.target)) {
        hoveredChapter = null;
        document.body.style.cursor = '';
        return;
      }
      const hit = raycastModel(e.clientX, e.clientY);
      hoveredChapter = hit;
      document.body.style.cursor = hit ? 'pointer' : '';
    };

    const onClick = (e: MouseEvent) => {
      if (isInteractiveUiTarget(e.target)) return;
      const hit = raycastModel(e.clientX, e.clientY);
      if (!hit) return;
      spinKick[hit] = 1.0;
      onToggleRef.current(hit);
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      remeasureAll();
      onScroll();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };

    const onContextRestored = () => {
      setWebglFailed(false);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick);
    window.addEventListener('resize', onResize);
    domCanvas.addEventListener('webglcontextlost', onContextLost);
    domCanvas.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    const startTime = prevTime;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let firstFrameSent = false;

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      const isDark = themeRef.current === 'dark';
      const targetBg = isDark ? darkBg : lightBg;
      (scene.background as THREE.Color).lerp(targetBg, 1 - Math.exp(-8 * dt));
      (scene.fog as THREE.FogExp2).color.copy(scene.background as THREE.Color);
      moteMat.color.setHex(isDark ? 0xf59e0b : 0x334155);
      moteMat.opacity = isDark ? 0.16 : 0.1;
      shadowDiscMat.opacity = isDark ? 0.36 : 0.18;
      renderer.toneMappingExposure = isDark ? 1.02 : 0.96;

      smoothPointerX = THREE.MathUtils.damp(smoothPointerX, pointerX, 5.5, dt);
      smoothPointerY = THREE.MathUtils.damp(smoothPointerY, pointerY, 5.5, dt);

      updateScene(elapsed, dt);
      renderer.render(scene, camera);

      if (!firstFrameSent) {
        firstFrameSent = true;
        onStageReadyRef.current?.();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    updateScene(0, 0.016);
    onProgressChangeRef.current(
      computeScrollProgress(window.scrollY, document.documentElement.scrollHeight, window.innerHeight)
    );
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.body.style.cursor = '';
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      resizeObserver.disconnect();
      domCanvas.removeEventListener('webglcontextlost', onContextLost);
      domCanvas.removeEventListener('webglcontextrestored', onContextRestored);

      proxyGeo.dispose();
      proxyMat.dispose();
      shadowDiscGeo.dispose();
      shadowDiscMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      mats.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (domCanvas.parentNode === container) {
        container.removeChild(domCanvas);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_72%_35%,rgba(245,158,11,0.18),transparent_55%),radial-gradient(ellipse_at_25%_75%,rgba(56,189,248,0.14),transparent_50%)] bg-[#090a0d] dark:bg-[#090a0d]"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="scroll-stage-canvas"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
