import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ThemeMode } from '../utils/portfolioLogic';

export type HobbyBagItemId =
  | 'photography'
  | 'riding'
  | 'gaming'
  | 'coding'
  | 'ai'
  | 'anime';

interface HobbiesDiorama3DProps {
  theme: ThemeMode;
  selectedId: HobbyBagItemId | null;
  onSelect: (id: HobbyBagItemId | null) => void;
}

const ITEM_ORDER: HobbyBagItemId[] = [
  'photography',
  'riding',
  'gaming',
  'coding',
  'ai',
  'anime',
];

const ITEM_LABELS: Record<HobbyBagItemId, string> = {
  photography: 'Photography · Camera',
  riding: 'Riding · Motorcycle',
  gaming: 'Gaming · Mouse & Keyboard',
  coding: 'Coding · Laptop',
  ai: 'AI · Daily Newspaper',
  anime: 'Anime · Action Figure',
};

const _pointer = new THREE.Vector2();
const _goalCam = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createCanvasTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#242933';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven explorer canvas crosshatch
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 256, 3);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, 0, 3, 256);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = aniso;
  return tex;
}

function createBagPatchTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18130d';
  ctx.fillRect(0, 0, 256, 128);

  // Dashed amber stitching border
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 6]);
  ctx.strokeRect(10, 10, 236, 108);
  ctx.setLineDash([]);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOBBIES', 128, 60);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px monospace';
  ctx.fillText('06 · GEAR PACK', 128, 92);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function createCodeScreenTexture(aniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c1118';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#151c27';
  ctx.fillRect(0, 0, 512, 34);
  ['#ef4444', '#f59e0b', '#10b981'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(20 + i * 18, 17, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13px monospace';
  ctx.fillText('hobby_pack.py', 86, 22);

  const lines: Array<[string, string]> = [
    ['import life, curiosity, torch', '#38bdf8'],
    ['from weekends import camera, bike', '#38bdf8'],
    ['', '#94a3b8'],
    ['def recharge():', '#f59e0b'],
    ['    photo = camera.shoot("sunset")', '#e2e8f0'],
    ['    miles = bike.ride("highway")', '#34d399'],
    ['    wins = game.play("late_night")', '#e2e8f0'],
    ['    watch = anime("Re:Zero")', '#c084fc'],
    ['    return ship_idea(photo, miles)', '#fbbf24'],
    ['', '#94a3b8'],
    ['if __name__ == "__main__":', '#f59e0b'],
    ['    recharge()', '#34d399'],
  ];
  ctx.font = '600 15px monospace';
  lines.forEach(([text, color], idx) => {
    ctx.fillStyle = '#334155';
    ctx.fillText(String(idx + 1).padStart(2, ' '), 14, 62 + idx * 21);
    ctx.fillStyle = color;
    ctx.fillText(text, 46, 62 + idx * 21);
  });

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(160, 286, 10, 15);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 508, 316);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function createAiNewspaperTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d')!;
  // Warm newsprint cream paper
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, 512, 640);

  // Subtle paper border
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 604);

  // Masthead banner
  ctx.fillStyle = '#111827';
  ctx.fillRect(30, 32, 452, 68);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 38px serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE AI DAILY', 256, 78);

  // Sub-header strip
  ctx.fillStyle = '#27272a';
  ctx.fillRect(30, 106, 452, 2);
  ctx.font = '700 13px monospace';
  ctx.fillStyle = '#52525b';
  ctx.fillText('EDITION · RESEARCH · AGENTS · MODELS', 256, 126);
  ctx.fillRect(30, 136, 452, 2);

  // Main headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#09090b';
  ctx.font = '900 30px sans-serif';
  ctx.fillText('New Reasoning Models', 36, 178);
  ctx.fillText('Ship Faster & Smarter', 36, 212);

  // Featured amber/slate graphic chart block
  ctx.fillStyle = '#18181b';
  ctx.fillRect(36, 232, 224, 156);
  const bars = [48, 76, 102, 122, 138];
  bars.forEach((bh, i) => {
    ctx.fillStyle = i === 4 ? '#f59e0b' : i % 2 === 0 ? '#38bdf8' : '#10b981';
    ctx.fillRect(58 + i * 38, 370 - bh, 24, bh);
  });
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 11px monospace';
  ctx.fillText('BENCHMARK TREND ↑', 54, 254);

  // Right-column fake article lines
  ctx.fillStyle = '#3f3f46';
  for (let i = 0; i < 9; i += 1) {
    ctx.fillRect(278, 238 + i * 17, i === 8 ? 140 : 196, 8);
  }

  // Secondary divider
  ctx.fillStyle = '#27272a';
  ctx.fillRect(36, 412, 440, 2);
  ctx.fillStyle = '#b45309';
  ctx.font = '800 19px sans-serif';
  ctx.fillText('OPEN-WEIGHT TOOLS & EVALS', 36, 442);

  // Bottom 2 columns of text bars
  ctx.fillStyle = '#52525b';
  for (let i = 0; i < 7; i += 1) {
    ctx.fillRect(36, 462 + i * 19, i === 6 ? 150 : 204, 8);
    ctx.fillRect(270, 462 + i * 19, i === 6 ? 120 : 204, 8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.58, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function HobbiesDiorama3D({ theme, selectedId, onSelect }: HobbiesDiorama3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<HobbyBagItemId | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const themeRef = useRef<ThemeMode>(theme);
  const selectedRef = useRef<HobbyBagItemId | null>(selectedId);
  const onSelectRef = useRef(onSelect);
  const triggerFocusRef = useRef<((id: HobbyBagItemId | null) => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    selectedRef.current = selectedId;
    triggerFocusRef.current?.(selectedId);
  }, [selectedId]);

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
      return;
    }

    const width = Math.max(280, container.clientWidth);
    const height = Math.max(280, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const darkBg = new THREE.Color('#0c0f15');
    const lightBg = new THREE.Color('#e6e2d8');
    scene.background = themeRef.current === 'dark' ? darkBg.clone() : lightBg.clone();
    scene.fog = new THREE.FogExp2(themeRef.current === 'dark' ? 0x0c0f15 : 0xe6e2d8, 0.036);

    let currentAspect = width / height;
    const getAspectZoom = (aspect: number) =>
      aspect < 1.35 ? Math.min(1.54, 1.36 / Math.max(0.55, aspect)) : 1.0;

    const camera = new THREE.PerspectiveCamera(38, currentAspect, 0.1, 60);
    const initialTarget = new THREE.Vector3(0, 0.92, 0);
    const initialOffset = new THREE.Vector3(0.0, 2.85, 6.2)
      .sub(initialTarget)
      .multiplyScalar(getAspectZoom(currentAspect));
    camera.position.copy(initialTarget).add(initialOffset);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = Math.PI * 0.12;
    controls.target.copy(initialTarget);
    controls.update();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.56;
    pmrem.dispose();

    // Warm/Cool studio 3-point lighting rig
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.95);
    keyLight.position.set(4.8, 7.6, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -4.2;
      keyLight.shadow.camera.right = 4.2;
      keyLight.shadow.camera.top = 4.2;
      keyLight.shadow.camera.bottom = -4.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xc2e2ff, 0x2b241d, 1.15);
    scene.add(hemiLight);

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rimCyan.position.set(-5.5, 3.0, -3.8);
    scene.add(rimCyan);

    const rimAmber = new THREE.DirectionalLight(0xf59e0b, 1.05);
    rimAmber.position.set(5.0, 2.2, -4.0);
    scene.add(rimAmber);

    const aniso = renderer.capabilities.getMaxAnisotropy();
    const fabricTex = createCanvasTexture(aniso);
    const patchTex = createBagPatchTexture(aniso);
    const codeTex = createCodeScreenTexture(aniso);
    const newsTex = createAiNewspaperTexture(aniso);
    const shadowTex = createContactShadowTexture();

    const disposables: Array<{ dispose: () => void }> = [
      fabricTex,
      patchTex,
      codeTex,
      newsTex,
      shadowTex,
    ];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    // Shared PBR materials
    const matCanvasBag = track(
      new THREE.MeshStandardMaterial({
        map: fabricTex,
        color: 0x3b424d,
        metalness: 0.08,
        roughness: 0.88,
      })
    );
    const matBagLiner = track(
      new THREE.MeshStandardMaterial({
        color: 0x0e1116,
        metalness: 0.05,
        roughness: 0.96,
      })
    );
    const matLeather = track(
      new THREE.MeshStandardMaterial({
        color: 0x7c4821,
        metalness: 0.08,
        roughness: 0.68,
      })
    );
    const matAnodized = track(
      new THREE.MeshStandardMaterial({
        color: 0x1c212b,
        metalness: 0.45,
        roughness: 0.54,
      })
    );
    const matSlate = track(
      new THREE.MeshStandardMaterial({
        color: 0x12151c,
        metalness: 0.14,
        roughness: 0.86,
      })
    );
    const matRubber = track(
      new THREE.MeshStandardMaterial({
        color: 0x17181c,
        metalness: 0.04,
        roughness: 0.94,
      })
    );
    const matTitanium = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd9e0ea,
        metalness: 0.88,
        roughness: 0.28,
        anisotropy: 0.6,
      })
    );
    const matCopper = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd98042,
        metalness: 0.85,
        roughness: 0.34,
      })
    );
    const matBikeBlue = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        metalness: 0.62,
        roughness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.14,
      })
    );
    const matAmber = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.05,
        roughness: 0.45,
      })
    );
    const matCyan = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.0,
        roughness: 0.45,
      })
    );
    const matEmerald = track(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.0,
        roughness: 0.45,
      })
    );
    const matPurple = track(
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 1.15,
        transparent: true,
        opacity: 0.82,
        roughness: 0.35,
      })
    );
    const matOrange = track(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        metalness: 0.05,
        roughness: 0.65,
      })
    );
    const matWhiteCloth = track(
      new THREE.MeshStandardMaterial({
        color: 0xf3f4f6,
        metalness: 0.02,
        roughness: 0.82,
      })
    );
    const matSkin = track(
      new THREE.MeshStandardMaterial({
        color: 0xf5d0b5,
        metalness: 0.0,
        roughness: 0.78,
      })
    );
    const matHairDark = track(
      new THREE.MeshStandardMaterial({
        color: 0x16181f,
        metalness: 0.08,
        roughness: 0.72,
      })
    );
    const matCoral = track(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.65,
        roughness: 0.45,
      })
    );
    const matLensGlass = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        metalness: 0.05,
        roughness: 0.14,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? 0.55 : 0.9,
        ior: 1.56,
        thickness: 0.7,
        clearcoat: 1.0,
      })
    );
    const matCodeScreen = track(
      new THREE.MeshStandardMaterial({
        map: codeTex,
        emissiveMap: codeTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.72,
        roughness: 0.4,
      })
    );
    const matNewsPaper = track(
      new THREE.MeshStandardMaterial({
        map: newsTex,
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    );
    const matFlash = track(
      new THREE.MeshStandardMaterial({
        color: 0xfff8dc,
        emissive: 0xfff0b3,
        emissiveIntensity: 0.25,
        roughness: 0.2,
      })
    );
    const matPatch = track(
      new THREE.MeshStandardMaterial({
        map: patchTex,
        roughness: 0.8,
        metalness: 0.05,
      })
    );

    const sceneRoot = new THREE.Group();
    scene.add(sceneRoot);

    // Contact shadow plane on studio floor
    const shadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 3.6)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
      )
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.02;
    sceneRoot.add(shadowPlane);

    // ========================================================
    // OPTION A — TACTILE OPEN-TOP EXPLORER GEAR BAG
    // ========================================================
    const bagGroup = new THREE.Group();
    sceneRoot.add(bagGroup);

    // Bag dimensions: wide enough inside to tuck all 6 items neatly
    const BW = 2.96;
    const BH = 1.48;
    const BD = 1.62;
    const WALL = 0.14;

    // Reinforced leather base slab + 4 brushed titanium bottom feet
    const baseSlabGeo = track(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(BW + 0.08, BD + 0.08, 0.26), {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      })
    );
    baseSlabGeo.center();
    const baseSlab = new THREE.Mesh(baseSlabGeo, matLeather);
    baseSlab.rotation.x = Math.PI / 2;
    baseSlab.position.y = 0.11;
    baseSlab.castShadow = true;
    baseSlab.receiveShadow = true;
    bagGroup.add(baseSlab);

    const footGeo = track(new THREE.CylinderGeometry(0.11, 0.12, 0.07, 14));
    [
      [-1.08, -0.52],
      [1.08, -0.52],
      [-1.08, 0.52],
      [1.08, 0.52],
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(footGeo, matTitanium);
      foot.position.set(fx, 0.025, fz);
      bagGroup.add(foot);
    });

    // Dark hollow interior floor liner
    const innerFloor = new THREE.Mesh(
      track(new THREE.BoxGeometry(BW - WALL * 1.4, 0.08, BD - WALL * 1.4)),
      matBagLiner
    );
    innerFloor.position.y = 0.21;
    bagGroup.add(innerFloor);

    // Four thick sculpted canvas walls framing an open top cavity!
    const frontWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(BW, BH, WALL)),
      matCanvasBag
    );
    frontWall.position.set(0, 0.18 + BH / 2, BD / 2 - WALL / 2);
    frontWall.castShadow = true;
    frontWall.receiveShadow = true;
    bagGroup.add(frontWall);

    const backWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(BW, BH, WALL)),
      matCanvasBag
    );
    backWall.position.set(0, 0.18 + BH / 2, -BD / 2 + WALL / 2);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    bagGroup.add(backWall);

    const leftWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(WALL, BH, BD - WALL * 0.6)),
      matCanvasBag
    );
    leftWall.position.set(-BW / 2 + WALL / 2, 0.18 + BH / 2, 0);
    leftWall.castShadow = true;
    bagGroup.add(leftWall);

    const rightWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(WALL, BH, BD - WALL * 0.6)),
      matCanvasBag
    );
    rightWall.position.set(BW / 2 - WALL / 2, 0.18 + BH / 2, 0);
    rightWall.castShadow = true;
    bagGroup.add(rightWall);

    // Rounded canvas corner bolsters for soft duffel/backpack silhouette
    const cornerGeo = track(new THREE.CylinderGeometry(0.18, 0.2, BH, 16));
    [
      [-BW / 2 + 0.12, BD / 2 - 0.12],
      [BW / 2 - 0.12, BD / 2 - 0.12],
      [-BW / 2 + 0.12, -BD / 2 + 0.12],
      [BW / 2 - 0.12, -BD / 2 + 0.12],
    ].forEach(([cx, cz]) => {
      const bolster = new THREE.Mesh(cornerGeo, matCanvasBag);
      bolster.position.set(cx, 0.18 + BH / 2, cz);
      bolster.castShadow = true;
      bagGroup.add(bolster);
    });

    // Dark soft interior lining strips near the rim so depth reads super cleanly
    const rimY = 0.18 + BH;
    const lipFront = new THREE.Mesh(
      track(new THREE.BoxGeometry(BW + 0.08, 0.09, 0.2)),
      matLeather
    );
    lipFront.position.set(0, rimY, BD / 2 - 0.05);
    bagGroup.add(lipFront);

    const lipBack = new THREE.Mesh(
      track(new THREE.BoxGeometry(BW + 0.08, 0.09, 0.2)),
      matLeather
    );
    lipBack.position.set(0, rimY, -BD / 2 + 0.05);
    bagGroup.add(lipBack);

    const lipLeft = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.2, 0.09, BD + 0.04)),
      matLeather
    );
    lipLeft.position.set(-BW / 2 + 0.05, rimY, 0);
    bagGroup.add(lipLeft);

    const lipRight = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.2, 0.09, BD + 0.04)),
      matLeather
    );
    lipRight.position.set(BW / 2 - 0.05, rimY, 0);
    bagGroup.add(lipRight);

    // Metallic titanium zipper track circling open bag rim
    const zipAmber = new THREE.Mesh(
      track(new THREE.BoxGeometry(BW + 0.1, 0.032, 0.04)),
      matAmber
    );
    zipAmber.position.set(0, rimY + 0.05, BD / 2 - 0.02);
    bagGroup.add(zipAmber);

    // Front zippered utility pocket
    const pocketGeo = track(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(2.12, 0.72, 0.1), {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    );
    pocketGeo.center();
    const frontPocket = new THREE.Mesh(pocketGeo, matCanvasBag);
    frontPocket.position.set(0, 0.68, BD / 2 + 0.09);
    frontPocket.castShadow = true;
    bagGroup.add(frontPocket);

    // Pocket zipper rail + amber pull tab
    const pocketZip = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.94, 0.038, 0.04)),
      matTitanium
    );
    pocketZip.position.set(0, 0.96, BD / 2 + 0.19);
    bagGroup.add(pocketZip);
    const pullTab = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.045, 0.055)),
      matAmber
    );
    pullTab.position.set(0.55, 0.92, BD / 2 + 0.21);
    bagGroup.add(pullTab);

    // Woven stitched badge patch mounted right on the front pocket
    const badgePlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.92, 0.44, 0.03)),
      matPatch
    );
    badgePlate.position.set(0, 0.62, BD / 2 + 0.2);
    bagGroup.add(badgePlate);

    // Twin vertical leather compression straps with brushed-titanium roller buckles
    [-0.86, 0.86].forEach((sx) => {
      const strapF = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.16, BH + 0.06, 0.055)),
        matLeather
      );
      strapF.position.set(sx, 0.18 + BH / 2, BD / 2 + 0.195);
      bagGroup.add(strapF);

      const strapB = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.16, BH + 0.06, 0.055)),
        matLeather
      );
      strapB.position.set(sx, 0.18 + BH / 2, -BD / 2 - 0.025);
      bagGroup.add(strapB);

      const buckle = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22, 0.14, 0.085)),
        matTitanium
      );
      buckle.position.set(sx, 1.18, BD / 2 + 0.22);
      bagGroup.add(buckle);
    });

    // Side D-rings + amber carry handles angled outward so they frame the open mouth
    [-1, 1].forEach((side) => {
      const dRing = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.11, 0.024, 10, 20)),
        matTitanium
      );
      dRing.rotation.y = Math.PI / 2;
      dRing.position.set(side * (BW / 2 + 0.06), rimY - 0.22, 0);
      bagGroup.add(dRing);

      const sideStrap = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.05, 0.34, 0.14)),
        matLeather
      );
      sideStrap.position.set(side * (BW / 2 + 0.03), rimY - 0.38, 0);
      bagGroup.add(sideStrap);
    });

    // Curved front & back grab handles angled slightly outward so popping items never clip them
    const handleCurveF = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, rimY - 0.05, BD / 2 + 0.06),
      new THREE.Vector3(-0.42, rimY + 0.22, BD / 2 + 0.36),
      new THREE.Vector3(0.42, rimY + 0.22, BD / 2 + 0.36),
      new THREE.Vector3(0.62, rimY - 0.05, BD / 2 + 0.06),
    ]);
    const handleF = new THREE.Mesh(
      track(new THREE.TubeGeometry(handleCurveF, 28, 0.048, 10, false)),
      matLeather
    );
    bagGroup.add(handleF);

    const handleCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, rimY - 0.05, -BD / 2 - 0.06),
      new THREE.Vector3(-0.42, rimY + 0.26, -BD / 2 - 0.36),
      new THREE.Vector3(0.42, rimY + 0.26, -BD / 2 - 0.36),
      new THREE.Vector3(0.62, rimY - 0.05, -BD / 2 - 0.06),
    ]);
    const handleB = new THREE.Mesh(
      track(new THREE.TubeGeometry(handleCurveB, 28, 0.048, 10, false)),
      matLeather
    );
    bagGroup.add(handleB);

    // ========================================================
    // 6 CUSTOM 3D ITEMS TUCKED INSIDE THE BAG
    // ========================================================
    interface ItemRig {
      id: HobbyBagItemId;
      group: THREE.Group;
      tuckedPos: THREE.Vector3;
      tuckedRot: THREE.Euler;
      tuckedScale: number;
      heroScale: number;
      bumpPhase: number;
    }

    const items: Record<HobbyBagItemId, ItemRig> = {} as Record<HobbyBagItemId, ItemRig>;
    const proxyMeshes: THREE.Mesh[] = [];
    const proxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));

    const registerItem = (
      id: HobbyBagItemId,
      group: THREE.Group,
      tuckedPos: [number, number, number],
      tuckedRot: [number, number, number],
      tuckedScale: number,
      heroScale: number,
      hitRadius: number,
      bumpPhase: number
    ) => {
      group.position.set(tuckedPos[0], tuckedPos[1], tuckedPos[2]);
      group.rotation.set(tuckedRot[0], tuckedRot[1], tuckedRot[2]);
      group.scale.setScalar(tuckedScale);
      sceneRoot.add(group);

      const hit = new THREE.Mesh(
        track(new THREE.SphereGeometry(hitRadius, 12, 10)),
        proxyMat
      );
      hit.userData.hobbyId = id;
      hit.layers.set(1);
      group.add(hit);
      proxyMeshes.push(hit);

      items[id] = {
        id,
        group,
        tuckedPos: new THREE.Vector3(...tuckedPos),
        tuckedRot: new THREE.Euler(...tuckedRot),
        tuckedScale,
        heroScale,
        bumpPhase,
      };
    };

    // 1. PHOTOGRAPHY — Camera (Rangefinder / DSLR)
    const camGroup = new THREE.Group();
    const camBodyGeo = track(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(1.16, 0.68, 0.08), {
        depth: 0.44,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 2,
      })
    );
    camBodyGeo.center();
    const camBody = new THREE.Mesh(camBodyGeo, matSlate);
    camBody.castShadow = true;
    camGroup.add(camBody);
    const camTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.14, 0.42)), matTitanium);
    camTop.position.set(0, 0.36, 0);
    camGroup.add(camTop);
    const prism = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.2, 0.4)), matAnodized);
    prism.position.set(0, 0.49, 0.01);
    camGroup.add(prism);
    const flashBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.07, 0.04)), matFlash);
    flashBar.position.set(0, 0.5, 0.22);
    camGroup.add(flashBar);
    const modeDial = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 20)),
      matCopper
    );
    modeDial.position.set(-0.34, 0.46, 0);
    camGroup.add(modeDial);
    const shutterBtn = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.06, 0.07, 16)),
      matCoral
    );
    shutterBtn.position.set(0.36, 0.45, 0.08);
    camGroup.add(shutterBtn);
    const lensBarrel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.3, 0.33, 0.46, 32)),
      matAnodized
    );
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, 0.02, 0.41);
    camGroup.add(lensBarrel);
    const focusRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.315, 0.032, 10, 32)),
      matCopper
    );
    focusRing.position.set(0, 0.02, 0.44);
    camGroup.add(focusRing);
    const lensGlass = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.24, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      matLensGlass
    );
    lensGlass.rotation.x = Math.PI / 2;
    lensGlass.position.set(0, 0.02, 0.51);
    camGroup.add(lensGlass);
    const lensRim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.27, 0.018, 10, 32)),
      matAmber
    );
    lensRim.position.set(0, 0.02, 0.62);
    camGroup.add(lensRim);

    registerItem('photography', camGroup, [-0.88, 1.05, 0.25], [0.06, 0.28, -0.05], 0.66, 1.24, 0.85, 0.0);

    // 2. RIDING — Full Miniature Motorcycle (Sport / Cruiser Bike!)
    const bikeGroup = new THREE.Group();
    const makeWheel = (wx: number) => {
      const wg = new THREE.Group();
      wg.position.set(wx, -0.26, 0);
      wg.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.075, 14, 30)), matRubber));
      wg.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.21, 0.026, 10, 26)), matTitanium));
      wg.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.23, 0.012, 8, 26)), matBikeBlue));
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const spoke = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.032, 0.21, 0.032)),
          matTitanium
        );
        spoke.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
        spoke.rotation.z = a - Math.PI / 2;
        wg.add(spoke);
      }
      const rotor = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20)),
        matCopper
      );
      rotor.rotation.x = Math.PI / 2;
      rotor.position.z = 0.04;
      wg.add(rotor);
      return wg;
    };
    const rearWheel = makeWheel(-0.58);
    const frontWheel = makeWheel(0.62);
    bikeGroup.add(rearWheel, frontWheel);

    // Sculpted frame chassis + engine block
    const engineBlock = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 0.36, 0.26)),
      matAnodized
    );
    engineBlock.position.set(-0.04, -0.14, 0);
    bikeGroup.add(engineBlock);

    // Sculpted blue metallic teardrop fuel tank
    const tankGeo = track(new THREE.SphereGeometry(0.28, 18, 14));
    const tank = new THREE.Mesh(tankGeo, matBikeBlue);
    tank.scale.set(1.45, 0.78, 0.82);
    tank.position.set(0.14, 0.2, 0);
    bikeGroup.add(tank);

    // Rider saddle seat
    const seat = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.54, 0.11, 0.28)),
      matLeather
    );
    seat.position.set(-0.34, 0.14, 0);
    seat.rotation.z = -0.08;
    bikeGroup.add(seat);

    // Blue sport tail cowl
    const tail = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.32, 0.12, 0.24)),
      matBikeBlue
    );
    tail.position.set(-0.62, 0.2, 0);
    tail.rotation.z = 0.22;
    bikeGroup.add(tail);

    // Front forks linking front wheel to triple clamp
    [-0.08, 0.08].forEach((fz) => {
      const fork = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 10)),
        matTitanium
      );
      fork.position.set(0.51, 0.04, fz);
      fork.rotation.z = 0.34;
      bikeGroup.add(fork);
    });

    // Swept handlebars + glowing round headlight
    const handlebar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 12)),
      matTitanium
    );
    handlebar.rotation.x = Math.PI / 2;
    handlebar.position.set(0.38, 0.37, 0);
    bikeGroup.add(handlebar);

    const headlightHousing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.09, 0.13, 18)),
      matAnodized
    );
    headlightHousing.rotation.z = Math.PI / 2;
    headlightHousing.position.set(0.54, 0.24, 0);
    bikeGroup.add(headlightHousing);
    const headlightGlow = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16)),
      matFlash
    );
    headlightGlow.rotation.z = Math.PI / 2;
    headlightGlow.position.set(0.61, 0.24, 0);
    bikeGroup.add(headlightGlow);

    // Dual brushed-titanium exhaust pipes
    const exhaust = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.035, 0.68, 12)),
      matTitanium
    );
    exhaust.rotation.z = Math.PI / 2 - 0.16;
    exhaust.position.set(-0.46, -0.18, 0.16);
    bikeGroup.add(exhaust);

    registerItem('riding', bikeGroup, [0.06, 1.02, -0.22], [0.02, -0.35, 0.08], 0.62, 1.28, 0.92, 1.3);

    // 3. GAMING — Compact Mechanical Keyboard + Ergonomic Gaming Mouse
    const gameGroup = new THREE.Group();

    const kbBaseGeo = track(
      new THREE.ExtrudeGeometry(makeRoundedRectShape(1.48, 0.62, 0.07), {
        depth: 0.09,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    kbBaseGeo.center();
    const kbBase = new THREE.Mesh(kbBaseGeo, matAnodized);
    kbBase.rotation.x = Math.PI / 2 - 0.12;
    kbBase.position.set(-0.22, 0, 0);
    gameGroup.add(kbBase);

    // Front glowing RGB underglow bar
    const kbRgb = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.42, 0.025, 0.04)),
      matCyan
    );
    kbRgb.position.set(-0.22, -0.02, 0.31);
    gameGroup.add(kbRgb);

    // Sculpted individual keycap rows (4 rows x 10 cols) with accent WASD & Enter keys
    const keyGeo = track(new THREE.BoxGeometry(0.11, 0.065, 0.11));
    for (let r = 0; r < 4; r += 1) {
      for (let col = 0; col < 10; col += 1) {
        const isWasd = (r === 1 && col === 2) || (r === 2 && col >= 1 && col <= 3);
        const isAccent = (r === 2 && col === 9) || (r === 0 && col === 0);
        const km = isWasd ? matAmber : isAccent ? matCyan : matSlate;
        const key = new THREE.Mesh(keyGeo, km);
        key.position.set(
          -0.22 + -0.58 + col * 0.128,
          0.08 + (1.5 - r) * 0.015,
          -0.19 + r * 0.125
        );
        key.rotation.x = -0.12;
        gameGroup.add(key);
      }
    }

    // Ergonomic sculpted gaming mouse right beside the keyboard
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(0.76, 0.02, 0.06);
    const mouseShell = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.24, 18, 14)),
      matAnodized
    );
    mouseShell.scale.set(0.84, 0.56, 1.32);
    mouseGroup.add(mouseShell);
    const mouseWheel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 14)),
      matAmber
    );
    mouseWheel.rotation.z = Math.PI / 2;
    mouseWheel.position.set(0, 0.115, -0.14);
    mouseGroup.add(mouseWheel);
    const mouseGlow = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 0.018, 0.032)),
      matEmerald
    );
    mouseGlow.position.set(0, 0.015, 0.31);
    mouseGroup.add(mouseGlow);
    gameGroup.add(mouseGroup);

    registerItem('gaming', gameGroup, [0.92, 1.04, 0.24], [0.58, -0.35, 0.14], 0.58, 1.18, 0.88, 2.7);

    // 4. CODING — Machined Developer Laptop (lid opens smoothly when pulled out!)
    const codeGroup = new THREE.Group();
    const lapBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.48, 0.07, 1.0)),
      matTitanium
    );
    codeGroup.add(lapBase);
    const kbDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.26, 0.018, 0.52)),
      matSlate
    );
    kbDeck.position.set(0, 0.042, -0.08);
    codeGroup.add(kbDeck);
    const trackPad = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.012, 0.24)),
      matAnodized
    );
    trackPad.position.set(0, 0.042, 0.32);
    codeGroup.add(trackPad);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.04, -0.48);
    lidPivot.rotation.x = Math.PI * 0.42; // Almost closed while tucked inside bag
    const lidShell = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.48, 0.94, 0.048)),
      matAnodized
    );
    lidShell.position.set(0, 0.47, 0);
    lidPivot.add(lidShell);
    const codeScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.38, 0.84)),
      matCodeScreen
    );
    codeScreen.position.set(0, 0.47, 0.028);
    lidPivot.add(codeScreen);
    codeGroup.add(lidPivot);

    registerItem('coding', codeGroup, [-0.52, 0.98, -0.28], [0.22, 0.32, -0.06], 0.56, 1.16, 0.88, 3.8);

    // 5. AI — Folded "THE AI DAILY" Broadsheet Newspaper
    const aiGroup = new THREE.Group();
    // Gently arched broadsheet front page
    const pageGeo = track(new THREE.PlaneGeometry(0.98, 1.24, 14, 6));
    const pPos = pageGeo.attributes.position;
    for (let i = 0; i < pPos.count; i += 1) {
      const px = pPos.getX(i);
      pPos.setZ(i, Math.cos(px * 2.1) * 0.08 - 0.02);
    }
    pageGeo.computeVertexNormals();
    const frontPage = new THREE.Mesh(pageGeo, matNewsPaper);
    aiGroup.add(frontPage);

    // Stacked secondary folded page slightly offset behind for thick realistic feel
    const backPage = new THREE.Mesh(pageGeo, matWhiteCloth);
    backPage.position.set(0.03, -0.02, -0.045);
    backPage.rotation.z = -0.04;
    aiGroup.add(backPage);

    // Rolled bottom fold spine accent
    const spine = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.045, 0.98, 12)),
      matWhiteCloth
    );
    spine.rotation.z = Math.PI / 2;
    spine.position.set(0, -0.61, 0.01);
    aiGroup.add(spine);

    registerItem('ai', aiGroup, [0.58, 1.12, -0.32], [-0.14, -0.28, -0.14], 0.62, 1.26, 0.78, 4.9);

    // 6. ANIME — Stylized Collectible Figurine: Subaru Natsuki (Re:Zero)
    const animeGroup = new THREE.Group();

    // Small display base disc with subtle glowing violet/purple Re:Zero spirit aura ring
    const figBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 28)),
      matAnodized
    );
    figBase.position.y = -0.62;
    animeGroup.add(figBase);
    const auraRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.46, 0.022, 10, 40)),
      matPurple
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = -0.58;
    animeGroup.add(auraRing);

    // Legs in dark tracksuit pants + white sneakers with orange trim
    [-0.12, 0.12].forEach((lx) => {
      const leg = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.08, 0.07, 0.42, 12)),
        matSlate
      );
      leg.position.set(lx, -0.34, 0);
      animeGroup.add(leg);
      const shoe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.14, 0.09, 0.24)),
        matWhiteCloth
      );
      shoe.position.set(lx, -0.56, 0.04);
      animeGroup.add(shoe);
      const stripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.15, 0.03, 0.16)),
        matOrange
      );
      stripe.position.set(lx, -0.55, 0.04);
      animeGroup.add(stripe);
    });

    // Iconic Subaru black / orange / white tracksuit torso
    const torso = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.48, 0.24)),
      matWhiteCloth
    );
    torso.position.set(0, 0.08, 0);
    animeGroup.add(torso);
    // Black jacket chest panel + bold orange side stripes
    const jacketBlack = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.44, 0.16, 0.255)),
      matSlate
    );
    jacketBlack.position.set(0, 0.22, 0);
    animeGroup.add(jacketBlack);
    [-0.19, 0.19].forEach((sx) => {
      const oStripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.08, 0.48, 0.255)),
        matOrange
      );
      oStripe.position.set(sx, 0.08, 0);
      animeGroup.add(oStripe);
    });
    // High white/orange zipper collar
    const collar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.15, 0.16, 0.09, 16)),
      matOrange
    );
    collar.position.set(0, 0.34, 0);
    animeGroup.add(collar);

    // Left arm resting confidently at hip
    const armL = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.056, 0.36, 10)),
      matSlate
    );
    armL.position.set(-0.28, 0.08, 0);
    armL.rotation.z = 0.26;
    animeGroup.add(armL);
    const handL = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 10, 10)), matSkin);
    handL.position.set(-0.33, -0.09, 0.02);
    animeGroup.add(handL);

    // Right arm raised forward in Subaru's iconic pointing/determined pose
    const armR = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.062, 0.056, 0.38, 10)),
      matOrange
    );
    armR.position.set(0.28, 0.18, 0.14);
    armR.rotation.x = 1.05;
    armR.rotation.z = -0.25;
    animeGroup.add(armR);
    const handR = new THREE.Mesh(track(new THREE.SphereGeometry(0.058, 10, 10)), matSkin);
    handR.position.set(0.32, 0.29, 0.32);
    animeGroup.add(handR);

    // Sculpted anime head + eyes + fierce brows
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 20, 16)), matSkin);
    head.position.set(0, 0.56, 0);
    animeGroup.add(head);

    [-0.085, 0.085].forEach((ex) => {
      const eye = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.065, 0.02)), matHairDark);
      eye.position.set(ex, 0.54, 0.225);
      animeGroup.add(eye);
      const glint = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.018, 0.02, 0.022)),
        matWhiteCloth
      );
      glint.position.set(ex + 0.012, 0.56, 0.228);
      animeGroup.add(glint);
    });

    // Iconic spiky swept-back dark hair crown
    const hairCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.255, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      matHairDark
    );
    hairCap.position.set(0, 0.59, -0.02);
    animeGroup.add(hairCap);
    const spikeGeo = track(new THREE.ConeGeometry(0.075, 0.24, 7));
    const spikeSpecs: Array<[number, number, number, number, number]> = [
      [-0.14, 0.78, -0.04, -0.3, 0.45],
      [0.0, 0.84, -0.02, -0.25, 0.0],
      [0.14, 0.78, -0.04, -0.3, -0.45],
      [-0.18, 0.7, 0.08, 0.2, 0.65],
      [0.18, 0.7, 0.08, 0.2, -0.65],
      [0.0, 0.78, -0.18, -0.85, 0.0],
    ];
    spikeSpecs.forEach(([sx, sy, sz, rx, rz]) => {
      const spike = new THREE.Mesh(spikeGeo, matHairDark);
      spike.position.set(sx, sy, sz);
      spike.rotation.set(rx, 0, rz);
      animeGroup.add(spike);
    });

    registerItem('anime', animeGroup, [0.02, 1.0, 0.28], [0.04, 0.0, 0.0], 0.64, 1.18, 0.78, 5.8);

    // Floating camera transition + spring physics
    let transitionActive = false;
    let userOrbited = false;
    let flashPulse = 0;
    const _camOffset = new THREE.Vector3();

    const triggerFocus = (id: HobbyBagItemId | null) => {
      userOrbited = false;
      const zoom = getAspectZoom(currentAspect);
      if (id === null) {
        _goalCam.set(0.0, 2.85, 6.2);
        _goalTarget.set(0, 0.92, 0);
      } else {
        _goalCam.set(0.35, 2.15, 4.95);
        _goalTarget.set(0, 1.32, 0.35);
        if (id === 'photography') flashPulse = 1.0;
      }
      if (zoom > 1.001) {
        _camOffset.subVectors(_goalCam, _goalTarget).multiplyScalar(zoom);
        _goalCam.copy(_goalTarget).add(_camOffset);
      }
      transitionActive = true;
    };
    triggerFocusRef.current = triggerFocus;

    const onControlStart = () => {
      transitionActive = false;
      userOrbited = true;
    };
    controls.addEventListener('start', onControlStart);

    // Raycast hover/click directly on any peeking item or hero item
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let pointerDownX = 0;
    let pointerDownY = 0;
    let currentHovered: HobbyBagItemId | null = null;

    const updatePointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickItem = (): HobbyBagItemId | null => {
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(proxyMeshes, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.hobbyId as HobbyBagItemId) ?? null;
      }
      return null;
    };

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';

    const onPointerMove = (event: PointerEvent) => {
      updatePointer(event);
      const hit = pickItem();
      if (hit !== currentHovered) {
        currentHovered = hit;
        setHoveredId(hit);
        domEl.style.cursor = hit ? 'pointer' : 'grab';
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
    };

    const onPointerUp = (event: PointerEvent) => {
      const dist = Math.hypot(event.clientX - pointerDownX, event.clientY - pointerDownY);
      if (dist > 6) return;
      updatePointer(event);
      const hit = pickItem();
      if (hit) {
        const next = selectedRef.current === hit ? null : hit;
        onSelectRef.current(next);
      }
    };

    domEl.addEventListener('pointermove', onPointerMove, { passive: true });
    domEl.addEventListener('pointerdown', onPointerDown, { passive: true });
    domEl.addEventListener('pointerup', onPointerUp, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, Math.floor(entry.contentRect.width));
        const h = Math.max(260, Math.floor(entry.contentRect.height));
        const nextAspect = w / h;
        const aspectChanged = Math.abs(nextAspect - currentAspect) > 0.04;
        currentAspect = nextAspect;
        camera.aspect = nextAspect;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (aspectChanged && !userOrbited) {
          triggerFocus(selectedRef.current);
        }
      }
    });
    resizeObserver.observe(container);

    // Animation Loop with software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Sync theme background smoothly
      const targetBg = themeRef.current === 'dark' ? darkBg : lightBg;
      (scene.background as THREE.Color).lerp(targetBg, 1 - Math.exp(-8 * dt));
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }

      if (transitionActive) {
        const dCam = 1 - Math.exp(-5.0 * dt);
        camera.position.lerp(_goalCam, dCam);
        controls.target.lerp(_goalTarget, dCam);
        if (
          camera.position.distanceTo(_goalCam) < 0.03 &&
          controls.target.distanceTo(_goalTarget) < 0.02
        ) {
          transitionActive = false;
        }
      }

      const activeId = selectedRef.current;

      // Charming living bag jiggle in overview; shrink bag small & tuck back when one hobby is selected!
      const lerpAmt = 1 - Math.exp(-6.2 * dt);
      const bagScaleTarget = activeId ? 0.38 : 1.0;
      const bagZTarget = activeId ? -0.95 : 0.0;
      const bagYBase = activeId ? 0.0 : Math.max(0, Math.sin(elapsed * 4.4)) * 0.024;
      const squash = activeId ? 1.0 : 1 + Math.sin(elapsed * 4.4) * 0.016;
      const bagSx = THREE.MathUtils.lerp(
        bagGroup.scale.x,
        bagScaleTarget / Math.sqrt(squash),
        lerpAmt
      );
      const bagSy = THREE.MathUtils.lerp(
        bagGroup.scale.y,
        bagScaleTarget * squash,
        lerpAmt
      );
      const bagSz = THREE.MathUtils.lerp(
        bagGroup.scale.z,
        bagScaleTarget / Math.sqrt(squash),
        lerpAmt
      );
      bagGroup.scale.set(bagSx, bagSy, bagSz);
      bagGroup.position.z = THREE.MathUtils.lerp(bagGroup.position.z, bagZTarget, lerpAmt);
      bagGroup.position.y = THREE.MathUtils.lerp(bagGroup.position.y, bagYBase, lerpAmt);
      bagGroup.rotation.z = activeId
        ? THREE.MathUtils.lerp(bagGroup.rotation.z, 0, lerpAmt)
        : Math.sin(elapsed * 3.1) * 0.018;
      shadowPlane.scale.setScalar(activeId ? 0.45 : 1.0);
      shadowPlane.position.z = bagGroup.position.z;

      // Animate all 6 items: tucked eager-pop vs bursting out hero showcase!
      ITEM_ORDER.forEach((id) => {
        const item = items[id];
        const isSelected = activeId === id;
        const isHovered = currentHovered === id;

        if (isSelected) {
          // Float hero item large & unobstructed right in front of the shrunken bag!
          const floatY = 1.48 + Math.sin(elapsed * 2.2) * 0.08;
          item.group.position.x = THREE.MathUtils.lerp(item.group.position.x, 0.0, lerpAmt);
          item.group.position.y = THREE.MathUtils.lerp(item.group.position.y, floatY, lerpAmt);
          item.group.position.z = THREE.MathUtils.lerp(item.group.position.z, 0.52, lerpAmt);

          const nextScale = THREE.MathUtils.lerp(item.group.scale.x, item.heroScale * 1.12, lerpAmt);
          item.group.scale.setScalar(nextScale);

          // Gentle showcase rotation tailored per object
          const targetRotX = id === 'gaming' ? 0.42 : id === 'coding' ? 0.14 : 0.06;
          const targetRotZ = id === 'ai' ? Math.sin(elapsed * 2.2) * 0.06 : 0;
          item.group.rotation.x = THREE.MathUtils.lerp(item.group.rotation.x, targetRotX, lerpAmt);
          item.group.rotation.z = THREE.MathUtils.lerp(item.group.rotation.z, targetRotZ, lerpAmt);
          item.group.rotation.y += dt * (id === 'ai' ? 0.25 : 0.45);
          if (id === 'ai') {
            item.group.rotation.y = Math.sin(elapsed * 1.1) * 0.28;
          }
        } else {
          // Tucked inside bag (shrink with the bag when another hobby is active!)
          const wave = Math.sin(elapsed * 2.3 + item.bumpPhase);
          const eagerPulse = Math.pow(Math.max(0, wave), 4);
          const shrink = activeId ? 0.36 : 1.0;
          const popHeight = (activeId ? 0.05 : 0.44) * eagerPulse + (isHovered && !activeId ? 0.36 : 0);
          const wiggleZ = activeId ? 0 : eagerPulse * Math.sin(elapsed * 14 + item.bumpPhase) * 0.1;

          item.group.position.x = THREE.MathUtils.lerp(
            item.group.position.x,
            item.tuckedPos.x * shrink,
            lerpAmt
          );
          item.group.position.y = THREE.MathUtils.lerp(
            item.group.position.y,
            item.tuckedPos.y * shrink + popHeight,
            lerpAmt
          );
          item.group.position.z = THREE.MathUtils.lerp(
            item.group.position.z,
            bagZTarget + item.tuckedPos.z * shrink,
            lerpAmt
          );

          const targetScale =
            item.tuckedScale * shrink * (isHovered && !activeId ? 1.12 : 1.0);
          const nextScale = THREE.MathUtils.lerp(item.group.scale.x, targetScale, lerpAmt);
          item.group.scale.setScalar(nextScale);

          item.group.rotation.x = THREE.MathUtils.lerp(
            item.group.rotation.x,
            item.tuckedRot.x,
            lerpAmt
          );
          item.group.rotation.y = THREE.MathUtils.lerp(
            item.group.rotation.y,
            item.tuckedRot.y,
            lerpAmt
          );
          item.group.rotation.z = THREE.MathUtils.lerp(
            item.group.rotation.z,
            item.tuckedRot.z + wiggleZ,
            lerpAmt
          );
        }
      });

      // Signature micro-animations for each object
      flashPulse = THREE.MathUtils.damp(flashPulse, 0, 5.2, dt);
      matFlash.emissiveIntensity = 0.25 + flashPulse * 4.5;

      const wheelSpeed = activeId === 'riding' ? 7.5 : 1.4;
      rearWheel.rotation.z -= dt * wheelSpeed;
      frontWheel.rotation.z -= dt * wheelSpeed;

      // Smoothly swing laptop lid open when Coding is out of the bag!
      const targetLidRot = activeId === 'coding' ? -0.26 : Math.PI * 0.42;
      lidPivot.rotation.x = THREE.MathUtils.damp(lidPivot.rotation.x, targetLidRot, 5.5, dt);
      matCodeScreen.emissiveIntensity = activeId === 'coding' ? 0.92 : 0.35;

      // Subtle glowing pulse on Re:Zero Subaru aura ring
      auraRing.scale.setScalar(
        activeId === 'anime' ? 1.0 + Math.sin(elapsed * 3.8) * 0.08 : 0.92
      );
      matPurple.emissiveIntensity =
        activeId === 'anime' ? 1.25 + Math.sin(elapsed * 4.0) * 0.35 : 0.65;

      // Gentle RGB pulse on keyboard WASD / RGB strip
      matCyan.emissiveIntensity =
        activeId === 'gaming' ? 1.25 + Math.sin(elapsed * 5.0) * 0.35 : 0.85;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointerup', onPointerUp);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="flex h-[340px] items-center justify-center rounded-xl border border-zinc-900/12 bg-zinc-900/5 text-xs text-zinc-600 dark:border-white/12 dark:bg-white/5 dark:text-zinc-400">
        Interactive 3D bag requires WebGL support.
      </div>
    );
  }

  const badgeText = hoveredId
    ? `Click to pull out ${ITEM_LABELS[hoveredId]}`
    : selectedId
    ? ITEM_LABELS[selectedId]
    : 'Explorer Gear Bag · Click any item to pull it out';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-900/15 bg-[#e6e2d8] dark:border-white/12 dark:bg-[#0c0f15]">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="h-[360px] w-full sm:h-[430px] lg:h-[470px]"
        role="img"
        aria-label="Interactive 3D explorer gear bag holding Abhisek's hobbies: camera for photography, motorcycle for riding, mouse and keyboard for gaming, laptop for coding, AI daily newspaper, and Subaru Natsuki figurine for anime"
      />

      {/* Minimal top-left live hint badge */}
      <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-[#f2efe8]/92 px-3 py-1.5 font-mono-tabular text-[11px] font-semibold text-zinc-800 dark:bg-[#12161f]/92 dark:text-zinc-200">
        {badgeText}
      </div>
    </div>
  );
}
