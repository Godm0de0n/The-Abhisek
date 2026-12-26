import { Box } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface Skill3DIconProps {
  skill: string;
}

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

function disposeGroup(group: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

function buildSkillEmblem(skill: string): THREE.Group {
  const group = new THREE.Group();

  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.55,
    roughness: 0.28,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.5,
    roughness: 0.26,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x3f4756,
    metalness: 0.72,
    roughness: 0.3,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    metalness: 0.45,
    roughness: 0.3,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    metalness: 0.48,
    roughness: 0.28,
  });

  switch (skill) {
    case 'Databricks': {
      // Stacked lakehouse prism tiers
      for (let i = 0; i < 3; i++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.95), i === 1 ? amberMat : coralMat);
        slab.position.y = (i - 1) * 0.34;
        slab.rotation.y = Math.PI / 4;
        group.add(slab);
      }
      break;
    }

    case 'Dataiku DSS': {
      // Modular bird/flow prism + data node
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), cyanMat);
      core.scale.set(1.15, 0.85, 0.75);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.35), darkMetalMat);
      wingL.position.set(-0.46, 0.18, 0);
      wingL.rotation.z = 0.42;
      const wingR = wingL.clone();
      wingR.position.set(0.46, 0.18, 0);
      wingR.rotation.z = -0.42;
      group.add(core, wingL, wingR);
      break;
    }

    case 'Apache Spark':
    case 'Apache Spark ML': {
      // Kinetic 3-blade spark star + pipeline core
      for (let i = 0; i < 3; i++) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.2), amberMat);
        arm.rotation.z = (i * Math.PI) / 3;
        group.add(arm);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), cyanMat);
      group.add(center);
      if (skill === 'Apache Spark ML') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 10, 28), cyanMat);
        ring.rotation.x = Math.PI / 2.4;
        group.add(ring);
      }
      break;
    }

    case 'MLflow': {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.12, 14, 32), cyanMat);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), amberMat);
      orb.position.set(0.46, 0.26, 0);
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), darkMetalMat);
      group.add(torus, orb, core);
      break;
    }

    case 'Delta Lake': {
      const pyramid = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.98, 3), cyanMat);
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.14, 6), darkMetalMat);
      baseRing.position.y = -0.48;
      group.add(pyramid, baseRing);
      break;
    }

    case 'Unity Catalog': {
      // Governance lock-shield + three unified catalog vaults
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 0.68, 6), cyanMat);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 10, 24), amberMat);
      crown.position.y = 0.46;
      crown.rotation.x = Math.PI / 2;
      group.add(shield, crown);
      break;
    }

    case 'Delta Live Tables (DLT)': {
      // Streaming dual-tier delta flow + live ring
      const d1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.62, 3), cyanMat);
      d1.position.set(-0.28, 0.08, 0);
      const d2 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.62, 3), emeraldMat);
      d2.position.set(0.28, -0.08, 0);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), amberMat);
      pipe.rotation.z = Math.PI / 2;
      group.add(d1, d2, pipe);
      break;
    }

    case 'Databricks Workflows': {
      // Connected 3-stage DAG task nodes
      const n1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), coralMat);
      n1.position.set(-0.48, 0.16, 0);
      const n2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), amberMat);
      n2.position.set(0, -0.16, 0.1);
      const n3 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), emeraldMat);
      n3.position.set(0.48, 0.16, -0.08);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 8), cyanMat);
      rail.rotation.z = Math.PI / 2;
      group.add(n1, n2, n3, rail);
      break;
    }

    case 'Feature Store': {
      // Layered feature vault drawer stack
      for (let i = 0; i < 3; i++) {
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 0.2, 0.66),
          i === 1 ? amberMat : darkMetalMat
        );
        tier.position.y = (i - 1) * 0.3;
        const knob = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.08), cyanMat);
        knob.position.set(0, (i - 1) * 0.3, 0.36);
        group.add(tier, knob);
      }
      break;
    }

    case 'Model Serving': {
      // Endpoint pedestal + broadcast radar ring
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.42, 18), darkMetalMat);
      pod.position.y = -0.26;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), emeraldMat);
      core.position.y = 0.22;
      const wave = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 26), cyanMat);
      wave.position.y = 0.22;
      wave.rotation.x = Math.PI / 2.2;
      group.add(pod, core, wave);
      break;
    }

    case 'AutoML & Visual Recipes': {
      // Modular cog + pipeline prism
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.12, 8, 12), cyanMat);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), amberMat);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.44), darkMetalMat);
      plate.position.y = -0.45;
      group.add(gear, gem, plate);
      break;
    }

    case 'Hyperopt': {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), amberMat);
      const gimbal1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 28), cyanMat);
      const gimbal2 = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.04, 10, 28), darkMetalMat);
      gimbal1.rotation.x = Math.PI / 3;
      gimbal2.rotation.y = Math.PI / 2.5;
      group.add(crystal, gimbal1, gimbal2);
      break;
    }

    case 'Feature Engineering': {
      // Sculpted stepped transformation blocks
      const heights = [0.42, 0.72, 1.05];
      heights.forEach((h, i) => {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, h, 0.26),
          i === 2 ? amberMat : i === 1 ? cyanMat : darkMetalMat
        );
        bar.position.set((i - 1) * 0.36, h * 0.5 - 0.52, 0);
        group.add(bar);
      });
      break;
    }

    case 'Vector Search':
    case 'Semantic Embeddings': {
      // Directional vector arrow + coordinate nodes
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 10), cyanMat);
      shaft.rotation.z = -Math.PI / 4;
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.34, 12),
        skill === 'Semantic Embeddings' ? amberMat : emeraldMat
      );
      tip.position.set(0.36, 0.36, 0);
      tip.rotation.z = -Math.PI / 4;
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), amberMat);
      node.position.set(-0.38, -0.36, 0.14);
      const node2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), darkMetalMat);
      node2.position.set(0.34, -0.34, -0.2);
      group.add(shaft, tip, node, node2);
      break;
    }

    case 'Scikit-learn': {
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), coralMat);
      box1.position.set(-0.22, -0.1, 0.12);
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), cyanMat);
      box2.position.set(0.26, 0.24, -0.12);
      group.add(box1, box2);
      break;
    }

    case 'XGBoost': {
      // Boosted decision-tree hierarchy pyramid (root -> 2 branches -> 3 leaves)
      const root = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), amberMat);
      root.position.y = 0.42;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), cyanMat);
      l.position.set(-0.34, -0.02, 0);
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), emeraldMat);
      r.position.set(0.34, -0.02, 0);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), coralMat);
      leaf.position.set(0, -0.44, 0.14);
      group.add(root, l, r, leaf);
      break;
    }

    case 'Model Validation & Metrics': {
      // Precision target rings + accuracy needle
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 10, 28), cyanMat);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 10, 24), emeraldMat);
      const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), amberMat);
      group.add(outer, inner, pin);
      break;
    }

    case 'Fine-Tuning (LoRA / PEFT)': {
      // Base frozen monolith + sleek glowing adapter plate
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.42), darkMetalMat);
      base.position.x = -0.14;
      const adapter = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.48), amberMat);
      adapter.position.x = 0.4;
      group.add(base, adapter);
      break;
    }

    case 'Hybrid Search': {
      // Intersecting dual vector + keyword rings
      const vRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 10, 24), cyanMat);
      vRing.position.x = -0.2;
      const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 10, 24), amberMat);
      kRing.position.x = 0.2;
      kRing.rotation.y = Math.PI / 3;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), emeraldMat);
      group.add(vRing, kRing, core);
      break;
    }

    case 'Guardrails & Grounding': {
      // Protective outer frame guarding grounded emerald core
      const shieldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.18), darkMetalMat);
      shieldFrame.rotation.z = Math.PI / 4;
      const checkCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), emeraldMat);
      checkCore.position.z = 0.18;
      group.add(shieldFrame, checkCore);
      break;
    }

    case 'TensorFlow':
    case 'Keras': {
      // Layered tensor architecture
      for (let i = 0; i < 3; i++) {
        const layer = new THREE.Mesh(
          new THREE.BoxGeometry(0.92 - i * 0.14, 0.18, 0.72),
          i === 1 ? amberMat : coralMat
        );
        layer.position.y = (i - 1) * 0.34;
        group.add(layer);
      }
      break;
    }

    case 'Large Language Models (LLMs)': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.44, 0), amberMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 10, 28), cyanMat);
      ring.rotation.x = Math.PI / 2.6;
      group.add(core, ring);
      break;
    }

    case 'RAG': {
      const doc = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.14), darkMetalMat);
      doc.position.set(-0.34, 0, 0.12);
      doc.rotation.y = 0.28;
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), emeraldMat);
      prism.position.set(0.32, 0.06, -0.05);
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), amberMat);
      bridge.rotation.z = Math.PI / 2;
      group.add(doc, prism, bridge);
      break;
    }

    case 'AI Agents': {
      const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), amberMat);
      const offsets: Array<[number, number, number]> = [
        [0.56, 0.28, 0],
        [-0.52, -0.24, 0.24],
        [0.05, -0.5, -0.34],
      ];
      offsets.forEach(([x, y, z], i) => {
        const sat = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), i === 0 ? cyanMat : emeraldMat);
        sat.position.set(x, y, z);
        group.add(sat);
      });
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 28), darkMetalMat);
      orbit.rotation.x = Math.PI / 3;
      group.add(hub, orbit);
      break;
    }

    case 'LangChain': {
      for (let i = 0; i < 3; i++) {
        const link = new THREE.Mesh(
          new THREE.TorusGeometry(0.28, 0.075, 10, 20),
          i === 1 ? emeraldMat : cyanMat
        );
        link.position.x = (i - 1) * 0.34;
        link.rotation.x = i % 2 === 0 ? 0 : Math.PI / 2;
        group.add(link);
      }
      break;
    }

    case 'Hugging Face':
    case 'Prompt Engineering': {
      const sphere = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), amberMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 10, 26), darkMetalMat);
      ring.rotation.y = Math.PI / 4;
      group.add(sphere, ring);
      break;
    }

    case 'NLP':
    case 'Data Cleaning': {
      for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(i === 2 ? 0.62 : 0.94, 0.12, 0.24),
          i === 0 ? amberMat : cyanMat
        );
        bar.position.y = (i - 1.5) * 0.24;
        group.add(bar);
      }
      break;
    }

    case 'OpenCV': {
      const c1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 20), coralMat);
      c1.position.set(0, 0.24, 0);
      const c2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 20), emeraldMat);
      c2.position.set(-0.24, -0.18, 0);
      const c3 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 10, 20), cyanMat);
      c3.position.set(0.24, -0.18, 0);
      group.add(c1, c2, c3);
      break;
    }

    case 'LLM Evaluation': {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 10, 26, Math.PI * 1.4), emeraldMat);
      arc.rotation.z = -Math.PI * 0.2;
      const needle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), amberMat);
      needle.position.set(0.14, 0.16, 0.08);
      needle.rotation.z = -0.45;
      group.add(arc, needle);
      break;
    }

    case 'Python': {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.34), cyanMat);
      b1.position.set(-0.18, 0.2, 0.1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.34), amberMat);
      b2.position.set(0.18, -0.2, -0.1);
      group.add(b1, b2);
      break;
    }

    case 'SQL': {
      for (let i = 0; i < 3; i++) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.54, 0.54, 0.22, 24),
          i === 1 ? cyanMat : darkMetalMat
        );
        disc.position.y = (i - 1) * 0.32;
        group.add(disc);
      }
      break;
    }

    case 'Pandas':
    case 'NumPy': {
      // 2x2x2 matrix cube grid
      for (let x = -1; x <= 1; x += 2) {
        for (let y = -1; y <= 1; y += 2) {
          for (let z = -1; z <= 1; z += 2) {
            const cell = new THREE.Mesh(
              new THREE.BoxGeometry(0.28, 0.28, 0.28),
              x + y > 0 ? cyanMat : amberMat
            );
            cell.position.set(x * 0.22, y * 0.22, z * 0.22);
            group.add(cell);
          }
        }
      }
      break;
    }

    case 'Statistical Analysis':
    case 'Matplotlib': {
      // 5-bar distribution / bell curve
      const cols = [0.28, 0.62, 0.98, 0.62, 0.28];
      cols.forEach((h, i) => {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, h, 0.22),
          i === 2 ? amberMat : cyanMat
        );
        col.position.set((i - 2) * 0.22, h * 0.5 - 0.5, 0);
        group.add(col);
      });
      break;
    }

    case 'EDA & Data Profiling': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 12, 26), cyanMat);
      ring.position.set(-0.1, 0.14, 0.1);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 10), amberMat);
      handle.position.set(0.28, -0.24, 0.1);
      handle.rotation.z = Math.PI / 4;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.08), darkMetalMat);
      slab.position.set(-0.12, 0.12, -0.2);
      group.add(ring, handle, slab);
      break;
    }

    case 'Outlier Detection (IQR)': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.36), cyanMat);
      box.position.y = -0.22;
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), darkMetalMat);
      whisker.position.y = -0.15;
      const outlier = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), coralMat);
      outlier.position.y = 0.54;
      group.add(box, whisker, outlier);
      break;
    }

    default: {
      // C++ & any fallback: precision faceted hex prism
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 6), cyanMat);
      hex.rotation.x = Math.PI / 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), amberMat);
      gem.position.z = 0.3;
      group.add(hex, gem);
      break;
    }
  }

  return group;
}

export function Skill3DIcon({ skill }: Skill3DIconProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const emblemRef = useRef<THREE.Group | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const size = 76;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.width = '76px';
    canvas.style.height = '76px';
    canvas.style.display = 'block';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    camera.position.set(0, 0.12, 3.15);
    camera.lookAt(0, 0, 0);

    const key = new THREE.DirectionalLight(0xfff5e0, 1.75);
    key.position.set(3.2, 4.4, 2.2);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rim.position.set(-3.0, 1.8, -2.0);
    scene.add(rim);

    const amb = new THREE.HemisphereLight(0xdceeff, 0x3b2f24, 1.15);
    scene.add(amb);

    const initialEmblem = buildSkillEmblem(skill);
    emblemRef.current = initialEmblem;
    scene.add(initialEmblem);

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frameId = 0;
    let disposed = false;
    const startTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 120);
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
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 120);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed) return;
      const elapsed = (performance.now() - startTime) / 1000;
      const current = emblemRef.current;
      if (current) {
        current.rotation.y = prefersReduced ? 0.55 : elapsed * 0.95;
        current.rotation.x = prefersReduced ? 0.28 : 0.26 + Math.sin(elapsed * 1.4) * 0.1;
      }
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (emblemRef.current) {
        scene.remove(emblemRef.current);
        disposeGroup(emblemRef.current);
        emblemRef.current = null;
      }
      sceneRef.current = null;
      renderer.dispose();
      if (canvas.parentNode === host) {
        host.removeChild(canvas);
      }
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (emblemRef.current) {
      scene.remove(emblemRef.current);
      disposeGroup(emblemRef.current);
    }
    const nextEmblem = buildSkillEmblem(skill);
    emblemRef.current = nextEmblem;
    scene.add(nextEmblem);
  }, [skill]);

  return (
    <div
      data-testid="skill-3d-icon"
      data-skill={skill}
      className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-xl border border-zinc-900/12 bg-[#e8e4dc]/90 dark:border-white/12 dark:bg-[#13161e]/95"
    >
      {webglFailed ? (
        <Box className="h-7 w-7 text-amber-500" aria-hidden="true" />
      ) : (
        <div ref={hostRef} className="h-[76px] w-[76px]" />
      )}
    </div>
  );
}
