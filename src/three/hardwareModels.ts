import * as THREE from 'three';
import type { ChapterId } from '../utils/scrollChoreography';
import type { ProceduralTextureSet } from './proceduralTextures';

export interface ExplodablePart {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface SpinnerPart {
  object: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

export interface HardwareRig {
  id: ChapterId;
  root: THREE.Group;
  explodable: ExplodablePart[];
  spinners: SpinnerPart[];
  /** Optional custom per-frame animation coupled to time & scrollOffset (-1..+1 relative to viewport center) */
  animate?: (elapsed: number, scrollDelta: number) => void;
}

const _dmPos = new THREE.Vector3();
const _dmTan = new THREE.Vector3();
const _dmUp = new THREE.Vector3(0, 1, 0);

function registerExplode(
  list: ExplodablePart[],
  object: THREE.Object3D,
  dx: number,
  dy: number,
  dz: number
) {
  list.push({
    object,
    basePos: object.position.clone(),
    explodeOffset: new THREE.Vector3(dx, dy, dz),
  });
}

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function makeStarShape(outerR: number, innerR: number, points = 4): THREE.Shape {
  const s = new THREE.Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function makeHexRingGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) outer.moveTo(x, y);
    else outer.lineTo(x, y);
  }
  outer.closePath();
  const hole = new THREE.Path();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  outer.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function makeFilament(a: THREE.Vector3, b: THREE.Vector3, radius: number, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, dir.length());
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), mat);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

export function createSharedMaterials(tex: ProceduralTextureSet, isSoftwareGl: boolean) {
  const titanium = new THREE.MeshPhysicalMaterial({
    color: 0xd9dee6,
    map: tex.brushedMetalMap,
    bumpMap: tex.brushedMetalBump,
    bumpScale: 0.015,
    metalness: 0.85,
    roughness: 0.42,
    envMapIntensity: 0.55,
  });

  const anodizedDark = new THREE.MeshStandardMaterial({
    color: 0x1c2029,
    bumpMap: tex.anodizedBump,
    bumpScale: 0.012,
    metalness: 0.42,
    roughness: 0.62,
    envMapIntensity: 0.3,
  });

  const slateMatte = new THREE.MeshStandardMaterial({
    color: 0x11141a,
    bumpMap: tex.anodizedBump,
    bumpScale: 0.016,
    metalness: 0.14,
    roughness: 0.88,
    envMapIntensity: 0.12,
  });

  const copper = new THREE.MeshPhysicalMaterial({
    color: 0xd98042,
    bumpMap: tex.brushedMetalBump,
    bumpScale: 0.012,
    metalness: 0.86,
    roughness: 0.38,
    envMapIntensity: 0.55,
  });

  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xf4c44e,
    metalness: 0.85,
    roughness: 0.34,
    envMapIntensity: 0.6,
    emissive: 0x3b2400,
    emissiveIntensity: 0.22,
  });

  const sapphireGlass = new THREE.MeshPhysicalMaterial({
    color: 0x99d6ff,
    metalness: 0.02,
    roughness: 0.26,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.86,
    ior: 1.52,
    thickness: 0.6,
    envMapIntensity: 0.22,
    depthWrite: false,
  });

  const amberGlow = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    metalness: 0.05,
    roughness: 0.5,
    envMapIntensity: 0.15,
  });

  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.05,
    metalness: 0.05,
    roughness: 0.5,
    envMapIntensity: 0.15,
  });

  const emeraldGlow = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.0,
    metalness: 0.05,
    roughness: 0.5,
    envMapIntensity: 0.15,
  });

  const parchment = new THREE.MeshStandardMaterial({
    color: 0xf1ede4,
    metalness: 0.0,
    roughness: 0.94,
    envMapIntensity: 0.05,
  });

  const neuralRingMat = new THREE.MeshStandardMaterial({
    map: tex.neuralRingMap,
    metalness: 0.15,
    roughness: 0.72,
    envMapIntensity: 0.15,
    side: THREE.DoubleSide,
  });

  const folderShellMat = new THREE.MeshStandardMaterial({
    color: 0xe69c24,
    bumpMap: tex.brushedMetalBump,
    bumpScale: 0.008,
    metalness: 0.18,
    roughness: 0.68,
    envMapIntensity: 0.15,
  });

  const folderFrontMat = new THREE.MeshStandardMaterial({
    map: tex.folderFrontMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x2a1802,
    emissiveIntensity: 0.08,
  });

  const dataFileSheetMat = new THREE.MeshStandardMaterial({
    map: tex.dataFileSheetMap,
    metalness: 0.0,
    roughness: 0.94,
    envMapIntensity: 0.04,
  });

  const websiteScreenMat = new THREE.MeshStandardMaterial({
    map: tex.websiteScreenMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x0b1f38,
    emissiveIntensity: 0.35,
  });

  const dashboardScreenMat = new THREE.MeshStandardMaterial({
    map: tex.dashboardScreenMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x0a221d,
    emissiveIntensity: 0.35,
  });

  const legalDocMat = new THREE.MeshStandardMaterial({
    map: tex.legalDocMap,
    metalness: 0.0,
    roughness: 0.94,
    envMapIntensity: 0.04,
  });

  const clauseCardMat = new THREE.MeshStandardMaterial({
    map: tex.clauseCardMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x141b2d,
    emissiveIntensity: 0.28,
  });

  const tealGlow = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.95,
    metalness: 0.05,
    roughness: 0.5,
    envMapIntensity: 0.15,
  });

  const stageIngestMat = new THREE.MeshStandardMaterial({
    map: tex.stageIngestMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x261505,
    emissiveIntensity: 0.25,
  });

  const stageCleanMat = new THREE.MeshStandardMaterial({
    map: tex.stageCleanMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x071d2c,
    emissiveIntensity: 0.25,
  });

  const stageAnalyzeMat = new THREE.MeshStandardMaterial({
    map: tex.stageAnalyzeMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x06201d,
    emissiveIntensity: 0.25,
  });

  const stageModelMat = new THREE.MeshStandardMaterial({
    map: tex.stageModelMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x241905,
    emissiveIntensity: 0.25,
  });

  const stageDeployMat = new THREE.MeshStandardMaterial({
    map: tex.stageDeployMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x072116,
    emissiveIntensity: 0.28,
  });

  const edaMiniScreenMat = new THREE.MeshStandardMaterial({
    map: tex.edaMiniScreenMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x082221,
    emissiveIntensity: 0.4,
  });

  const deployMiniScreenMat = new THREE.MeshStandardMaterial({
    map: tex.deployMiniScreenMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x072318,
    emissiveIntensity: 0.4,
  });

  const feedbackLoopMat = new THREE.MeshStandardMaterial({
    map: tex.feedbackLoopMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
    emissive: 0x072116,
    emissiveIntensity: 0.35,
  });

  const stepInternMat = new THREE.MeshStandardMaterial({
    map: tex.stepInternMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const stepAssociateMat = new THREE.MeshStandardMaterial({
    map: tex.stepAssociateMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const stepScientistMat = new THREE.MeshStandardMaterial({
    map: tex.stepScientistMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const senderScreenMat = new THREE.MeshStandardMaterial({
    map: tex.senderPhoneScreenMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const receiverScreenMat = new THREE.MeshStandardMaterial({
    map: tex.receiverPhoneScreenMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const contactTagYouMat = new THREE.MeshStandardMaterial({
    map: tex.contactTagYouMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const contactTagAbhisekMat = new THREE.MeshStandardMaterial({
    map: tex.contactTagAbhisekMap,
    metalness: 0.0,
    roughness: 0.92,
    envMapIntensity: 0.04,
  });

  const robotCeramic = new THREE.MeshStandardMaterial({
    color: 0xe2e7ee,
    map: tex.robotArmorMap,
    bumpMap: tex.anodizedBump,
    bumpScale: 0.006,
    metalness: 0.08,
    roughness: 0.68,
    envMapIntensity: 0.22,
  });

  const robotArmorPlain = new THREE.MeshStandardMaterial({
    color: 0xdfe4ec,
    bumpMap: tex.anodizedBump,
    bumpScale: 0.006,
    metalness: 0.1,
    roughness: 0.68,
    envMapIntensity: 0.22,
  });

  const robotGunmetal = new THREE.MeshStandardMaterial({
    color: 0x262e3c,
    bumpMap: tex.brushedMetalBump,
    bumpScale: 0.01,
    metalness: 0.56,
    roughness: 0.56,
    envMapIntensity: 0.35,
  });

  const visorGlass = new THREE.MeshStandardMaterial({
    color: 0x060b14,
    metalness: 0.12,
    roughness: 0.42,
    envMapIntensity: 0.16,
  });

  const eyeCoreWhite = new THREE.MeshStandardMaterial({
    color: 0xe0f8ff,
    emissive: 0x99f0ff,
    emissiveIntensity: 1.65,
    metalness: 0.1,
    roughness: 0.15,
  });

  const list = [
    titanium,
    anodizedDark,
    slateMatte,
    copper,
    gold,
    sapphireGlass,
    amberGlow,
    cyanGlow,
    emeraldGlow,
    tealGlow,
    parchment,
    neuralRingMat,
    folderShellMat,
    folderFrontMat,
    dataFileSheetMat,
    websiteScreenMat,
    dashboardScreenMat,
    legalDocMat,
    clauseCardMat,
    stageIngestMat,
    stageCleanMat,
    stageAnalyzeMat,
    stageModelMat,
    stageDeployMat,
    edaMiniScreenMat,
    deployMiniScreenMat,
    feedbackLoopMat,
    stepInternMat,
    stepAssociateMat,
    stepScientistMat,
    senderScreenMat,
    receiverScreenMat,
    contactTagYouMat,
    contactTagAbhisekMat,
    robotCeramic,
    robotArmorPlain,
    robotGunmetal,
    visorGlass,
    eyeCoreWhite,
  ];

  return {
    titanium,
    anodizedDark,
    slateMatte,
    copper,
    gold,
    sapphireGlass,
    amberGlow,
    cyanGlow,
    emeraldGlow,
    tealGlow,
    parchment,
    neuralRingMat,
    folderShellMat,
    folderFrontMat,
    dataFileSheetMat,
    websiteScreenMat,
    dashboardScreenMat,
    legalDocMat,
    clauseCardMat,
    stageIngestMat,
    stageCleanMat,
    stageAnalyzeMat,
    stageModelMat,
    stageDeployMat,
    edaMiniScreenMat,
    deployMiniScreenMat,
    feedbackLoopMat,
    stepInternMat,
    stepAssociateMat,
    stepScientistMat,
    senderScreenMat,
    receiverScreenMat,
    contactTagYouMat,
    contactTagAbhisekMat,
    robotCeramic,
    robotArmorPlain,
    robotGunmetal,
    visorGlass,
    eyeCoreWhite,
    dispose: () => list.forEach((m) => m.dispose()),
  };
}

export type MaterialLib = ReturnType<typeof createSharedMaterials>;

/**
 * Helper: positions and aligns a cylinder/capsule limb or hydraulic piston seamlessly
 * from joint A to joint B along local -Y.
 */
function alignSegmentFromTo(obj: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = Math.max(0.001, dir.length());
  obj.position.copy(from);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
  return len;
}

/**
 * Helper: builds a beveled trapezoidal mech hull shape (for chest armor, pelvis, chin guard, backpack).
 */
function makeBeveledTrapezoidShape(
  topW: number,
  botW: number,
  height: number,
  radius: number
): THREE.Shape {
  const ht = topW * 0.5;
  const hb = botW * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, ht * 0.4, hb * 0.4, hh * 0.4);
  const s = new THREE.Shape();
  s.moveTo(-hb + r, -hh);
  s.lineTo(hb - r, -hh);
  s.quadraticCurveTo(hb, -hh, hb, -hh + r);
  s.lineTo(ht, hh - r);
  s.quadraticCurveTo(ht, hh, ht - r, hh);
  s.lineTo(-ht + r, hh);
  s.quadraticCurveTo(-ht, hh, -ht, hh - r);
  s.lineTo(-hb, -hh + r);
  s.quadraticCurveTo(-hb, -hh, -hb + r, -hh);
  return s;
}

/**
 * Helper: builds a swept futuristic head antenna fin.
 */
function makeAntennaFinGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.025, 0);
  s.lineTo(0.028, 0);
  s.lineTo(0.008, 0.25);
  s.lineTo(-0.024, 0.28);
  s.lineTo(-0.044, 0.14);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
}

/**
 * Helper: builds a layered mechanical shoulder pauldron armor assembly.
 */
function makeShoulderPauldronGroup(side: -1 | 1, mats: MaterialLib): THREE.Group {
  const group = new THREE.Group();

  // Heavy dark inner joint socket sphere
  const socket = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 22, 18),
    mats.anodizedDark
  );
  group.add(socket);

  // Solid beveled outer ceramic pauldron armor plate (clean thickness from every angle)
  const plateGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.28, 0.30, 0.07), {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  plateGeo.center();
  const plate = new THREE.Mesh(plateGeo, mats.robotArmorPlain);
  plate.position.set(side * 0.092, 0.075, 0);
  plate.rotation.set(0, Math.PI / 2, side * 0.44);
  group.add(plate);

  // Upper beveled gunmetal collar cap layer for crisp silhouette layering
  const capGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.22, 0.18, 0.05), {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  capGeo.center();
  const cap = new THREE.Mesh(capGeo, mats.robotGunmetal);
  cap.position.set(side * 0.045, 0.165, 0);
  cap.rotation.set(0, Math.PI / 2, side * 0.92);
  group.add(cap);

  // Brushed copper servo trim strip + glowing amber shoulder indicator
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.21), mats.copper);
  trim.position.set(side * 0.152, 0.042, 0);
  trim.rotation.z = side * 0.44;
  group.add(trim);

  const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.11), mats.amberGlow);
  led.position.set(side * 0.158, 0.098, 0.018);
  led.rotation.z = side * 0.44;
  group.add(led);

  // Brushed titanium rotary servo cap on outer shoulder flank
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.056, 20), mats.titanium);
  bolt.rotation.z = Math.PI / 2;
  bolt.position.set(side * 0.14, -0.02, 0);
  group.add(bolt);

  return group;
}

/**
 * Helper: builds an articulated robotic hand (armored palm + thumb + 4 segmented mechanical fingers).
 */
function makeRobotHandGroup(side: -1 | 1, mats: MaterialLib): THREE.Group {
  const hand = new THREE.Group();

  const palmGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.12, 0.128, 0.026), {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  palmGeo.center();
  const palm = new THREE.Mesh(palmGeo, mats.robotGunmetal);
  hand.add(palm);

  const backGuard = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.092, 0.02), mats.robotArmorPlain);
  backGuard.position.set(0, 0.01, -0.032);
  hand.add(backGuard);

  const palmNode = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 16), mats.cyanGlow);
  palmNode.rotation.x = Math.PI / 2;
  palmNode.position.set(0, -0.004, 0.032);
  hand.add(palmNode);

  // Articulated thumb
  const thumbGroup = new THREE.Group();
  thumbGroup.position.set(-side * 0.07, -0.016, 0.018);
  thumbGroup.rotation.set(0.32, 0, -side * 0.58);
  const thumbJoint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), mats.titanium);
  const thumbSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0145, 0.054, 6, 10), mats.robotArmorPlain);
  thumbSeg.position.y = -0.038;
  thumbGroup.add(thumbJoint, thumbSeg);
  hand.add(thumbGroup);

  // 4 segmented mechanical fingers
  const fingerX = [-0.041, -0.014, 0.014, 0.041];
  const fingerLen = [0.068, 0.08, 0.073, 0.058];
  fingerX.forEach((fx, idx) => {
    const fGroup = new THREE.Group();
    fGroup.position.set(fx * side, -0.07, 0.004);
    fGroup.rotation.x = 0.28 + idx * 0.05;

    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 10, 10), mats.titanium);
    const seg1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0125, fingerLen[idx] * 0.55, 6, 10),
      mats.robotArmorPlain
    );
    seg1.position.y = -fingerLen[idx] * 0.32;

    const midPin = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), mats.copper);
    midPin.position.y = -fingerLen[idx] * 0.65;

    const seg2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, fingerLen[idx] * 0.35, 6, 10),
      mats.anodizedDark
    );
    seg2.position.y = -fingerLen[idx] * 0.92;
    seg2.rotation.x = 0.42;

    fGroup.add(knuckle, seg1, midPin, seg2);
    hand.add(fGroup);
  });

  return hand;
}

/**
 * 1. HERO — High-Craft Studio-PBR Companion Mech / AI Robot Bust
 * - Static minimal beveled base pedestal cleanly grounded (NO rotating disk!)
 * - Armored pelvis chassis, ribbed waist bellows, and dual angled titanium/copper hydraulic pistons
 * - Broad chamfered pearl-ceramic chest hull with hexagonal arc reactor core & spinning cyan ring
 * - Twin-thruster rear compute backpack for detailed 3/4 and rear angles
 * - Glossy curved dark visor head with expressive blinking cyan optical eyes, smile pulse bar,
 *   ear audio pods, and swept-back antennae with amber micro-beacons
 * - Heavy layered shoulder pauldrons, dual-rod biceps, drum elbows, forearm gauntlets,
 *   and articulated multi-finger mechanical hands in a confident asymmetric heroic pose
 * - 8 expandable orbital skill & hobby nodes hidden inside chest until expanded
 */
function buildHeroRobotModel(mats: MaterialLib): HardwareRig {
  const root = new THREE.Group();
  const explodable: ExplodablePart[] = [];
  const spinners: SpinnerPart[] = [];

  // 1. Sleek Minimal Low Static Pedestal Disc (NO rotating disk!)
  const baseGroup = new THREE.Group();
  baseGroup.position.y = -1.24;

  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.78, 0.048, 48),
    mats.slateMatte
  );
  const baseStep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.62, 0.036, 48),
    mats.anodizedDark
  );
  baseStep.position.y = 0.036;

  const baseRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.012, 10, 48),
    mats.titanium
  );
  baseRim.rotation.x = Math.PI / 2;
  baseRim.position.y = 0.024;

  const baseAccentArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.0085, 8, 48, Math.PI * 0.68),
    mats.copper
  );
  baseAccentArc.rotation.set(Math.PI / 2, 0, Math.PI * 0.16);
  baseAccentArc.position.y = 0.056;

  baseGroup.add(baseDisc, baseStep, baseRim, baseAccentArc);
  root.add(baseGroup);
  registerExplode(explodable, baseGroup, 0, -0.1, 0);

  // Solid mounting column connecting static base cleanly into pelvis
  const mountColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.24, 0.28, 28),
    mats.robotGunmetal
  );
  mountColumn.position.y = -1.08;
  const mountCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.215, 0.018, 10, 28),
    mats.titanium
  );
  mountCollar.rotation.x = Math.PI / 2;
  mountCollar.position.y = -1.16;
  root.add(mountColumn, mountCollar);

  // Animated robot upper chassis group (subtle floating hover/breath above pedestal)
  const robotBody = new THREE.Group();
  root.add(robotBody);

  // 2. Armored Pelvis Chassis & Hip Servo Drums
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = -0.88;

  const pelvisGeo = new THREE.ExtrudeGeometry(
    makeBeveledTrapezoidShape(0.68, 0.50, 0.28, 0.06),
    {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.028,
      bevelSegments: 3,
    }
  );
  pelvisGeo.center();
  const pelvisHull = new THREE.Mesh(pelvisGeo, mats.robotGunmetal);
  pelvisGroup.add(pelvisHull);

  const frontPelvisPlate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeBeveledTrapezoidShape(0.32, 0.22, 0.20, 0.03), {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    }),
    mats.robotArmorPlain
  );
  frontPelvisPlate.geometry.center();
  frontPelvisPlate.position.set(0, 0, 0.195);
  pelvisGroup.add(frontPelvisPlate);

  [-1, 1].forEach((side) => {
    const hipDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.14, 24),
      mats.titanium
    );
    hipDrum.rotation.z = Math.PI / 2;
    hipDrum.position.set(side * 0.34, -0.02, 0);
    const hipRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.014, 8, 22),
      mats.copper
    );
    hipRing.rotation.y = Math.PI / 2;
    hipRing.position.set(side * 0.41, -0.02, 0);
    pelvisGroup.add(hipDrum, hipRing);
  });

  robotBody.add(pelvisGroup);

  // 3. Articulated Ribbed Waist Core & Dual Angled Hydraulic Pistons
  const waistGroup = new THREE.Group();
  waistGroup.position.y = -0.60;

  const waistCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.21, 0.34, 24),
    mats.anodizedDark
  );
  waistGroup.add(waistCore);

  for (let i = 0; i < 4; i++) {
    const ry = -0.11 + i * 0.072;
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.22 + i * 0.01, 0.022, 10, 28),
      i % 2 === 0 ? mats.slateMatte : mats.robotGunmetal
    );
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    waistGroup.add(rib);
  }

  [-1, 1].forEach((side) => {
    const pFrom = new THREE.Vector3(side * 0.28, -0.18, 0.02);
    const pTo = new THREE.Vector3(side * 0.34, 0.24, 0.03);
    const pistonPivot = new THREE.Group();
    const len = alignSegmentFromTo(pistonPivot, pFrom, pTo);

    const outerTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.038, len * 0.56, 14),
      mats.robotGunmetal
    );
    outerTube.position.y = -len * 0.28;
    const pistonCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.038, 0.008, 8, 16),
      mats.copper
    );
    pistonCollar.rotation.x = Math.PI / 2;
    pistonCollar.position.y = -len * 0.56;
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, len * 0.52, 12),
      mats.titanium
    );
    rod.position.y = -len * 0.72;

    pistonPivot.add(outerTube, pistonCollar, rod);
    waistGroup.add(pistonPivot);
  });

  robotBody.add(waistGroup);

  // 4. Heroic Beveled Armored Chest Hull, Hex Arc Reactor Core & Rear Compute Backpack
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = -0.12;

  const innerChestGeo = new THREE.ExtrudeGeometry(
    makeBeveledTrapezoidShape(0.84, 0.58, 0.70, 0.10),
    {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 3,
    }
  );
  innerChestGeo.center();
  const innerChest = new THREE.Mesh(innerChestGeo, mats.robotGunmetal);
  torsoGroup.add(innerChest);

  const outerChestGeo = new THREE.ExtrudeGeometry(
    makeBeveledTrapezoidShape(0.92, 0.60, 0.62, 0.11),
    {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.048,
      bevelSize: 0.042,
      bevelSegments: 4,
    }
  );
  outerChestGeo.center();
  const outerChest = new THREE.Mesh(outerChestGeo, mats.robotCeramic);
  outerChest.position.set(0, 0.07, 0.13);
  torsoGroup.add(outerChest);

  const collarCowlGeo = new THREE.ExtrudeGeometry(
    makeBeveledTrapezoidShape(0.68, 0.80, 0.16, 0.045),
    {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
    }
  );
  collarCowlGeo.center();
  const collarCowl = new THREE.Mesh(collarCowlGeo, mats.robotGunmetal);
  collarCowl.position.set(0, 0.37, 0.04);
  torsoGroup.add(collarCowl);

  const sternumGeo = new THREE.ExtrudeGeometry(
    makeBeveledTrapezoidShape(0.46, 0.34, 0.40, 0.05),
    {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    }
  );
  sternumGeo.center();
  const sternum = new THREE.Mesh(sternumGeo, mats.anodizedDark);
  sternum.position.set(0, 0.08, 0.28);
  torsoGroup.add(sternum);

  // Glowing Hexagonal Arc Reactor Core Assembly
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0, 0.10, 0.328);

  const hexBezel = new THREE.Mesh(
    makeHexRingGeometry(0.155, 0.112, 0.036),
    mats.titanium
  );
  const innerCopperRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.102, 0.01, 10, 32),
    mats.copper
  );
  innerCopperRing.position.z = 0.012;

  const coreBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.10, 0.02, 24),
    mats.slateMatte
  );
  coreBack.rotation.x = Math.PI / 2;

  const coreAmber = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 22, 18),
    mats.amberGlow
  );
  coreAmber.scale.set(1, 1, 0.55);
  coreAmber.position.z = 0.015;

  const coreSpinRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.084, 0.0085, 8, 24, Math.PI * 1.45),
    mats.cyanGlow
  );
  coreSpinRing.position.z = 0.022;

  coreGroup.add(hexBezel, innerCopperRing, coreBack, coreAmber, coreSpinRing);
  torsoGroup.add(coreGroup);

  // Side pectoral angled cooling louver vents with glowing cyan light slits
  [-1, 1].forEach((side) => {
    for (let v = 0; v < 2; v++) {
      const ventFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.026, 0.026),
        mats.slateMatte
      );
      ventFrame.position.set(side * 0.30, 0.21 - v * 0.068, 0.275);
      ventFrame.rotation.set(0, side * 0.22, side * -0.14);

      const ventLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.115, 0.01, 0.03),
        mats.cyanGlow
      );
      ventLight.position.copy(ventFrame.position);
      ventLight.rotation.copy(ventFrame.rotation);
      torsoGroup.add(ventFrame, ventLight);
    }

    const shoulderPip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.016, 14),
      mats.amberGlow
    );
    shoulderPip.position.set(side * 0.26, 0.46, 0.08);
    torsoGroup.add(shoulderPip);
  });

  // Rear Compute / Thruster Backpack
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 0.08, -0.32);

  const packGeo = new THREE.ExtrudeGeometry(
    makeBeveledTrapezoidShape(0.60, 0.48, 0.50, 0.07),
    {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.024,
      bevelSegments: 3,
    }
  );
  packGeo.center();
  const packBody = new THREE.Mesh(packGeo, mats.robotCeramic);
  backpackGroup.add(packBody);

  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.095, 0.28, 18),
      mats.robotGunmetal
    );
    pod.position.set(side * 0.17, -0.18, -0.04);
    const nozzleGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.048, 0.024, 16),
      mats.cyanGlow
    );
    nozzleGlow.position.set(side * 0.17, -0.32, -0.04);
    backpackGroup.add(pod, nozzleGlow);
  });
  torsoGroup.add(backpackGroup);

  // 5. Articulated Multi-Joint Neck & Expressive Visor Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.03);

  const neckCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.135, 0.26, 22),
    mats.anodizedDark
  );
  neckCore.position.y = -0.22;
  const neckRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.016, 10, 26),
    mats.copper
  );
  neckRing.rotation.x = Math.PI / 2;
  neckRing.position.y = -0.24;
  headGroup.add(neckCore, neckRing);

  [-1, 1].forEach((side) => {
    const strutPivot = new THREE.Group();
    const len = alignSegmentFromTo(
      strutPivot,
      new THREE.Vector3(side * 0.15, -0.31, 0.02),
      new THREE.Vector3(side * 0.11, -0.13, 0.0)
    );
    const strut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.022, len, 12),
      mats.titanium
    );
    strut.position.y = -len * 0.5;
    strutPivot.add(strut);
    headGroup.add(strutPivot);
  });

  // Sculpted Ceramic Helmet Shell
  const helmetShape = makeRoundedRectShape(0.64, 0.48, 0.15);
  const helmetGeo = new THREE.ExtrudeGeometry(helmetShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.068,
    bevelSize: 0.056,
    bevelSegments: 5,
  });
  helmetGeo.center();
  const helmetMesh = new THREE.Mesh(helmetGeo, mats.robotArmorPlain);
  headGroup.add(helmetMesh);

  // Sleek central crown crest ridge
  const crestGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.15, 0.09, 0.03), {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  crestGeo.center();
  const crest = new THREE.Mesh(crestGeo, mats.robotGunmetal);
  crest.position.set(0, 0.295, -0.02);
  headGroup.add(crest);

  const crestBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.016, 0.14), mats.amberGlow);
  crestBeacon.position.set(0, 0.352, 0.09);
  headGroup.add(crestBeacon);

  // Brushed titanium visor frame bezel surrounding glossy black visor glass
  const visorFrameGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.56, 0.31, 0.095), {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 3,
  });
  visorFrameGeo.center();
  const visorFrame = new THREE.Mesh(visorFrameGeo, mats.titanium);
  visorFrame.position.set(0, 0.01, 0.252);
  headGroup.add(visorFrame);

  const visorShieldGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.51, 0.265, 0.082), {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  visorShieldGeo.center();
  const visorShield = new THREE.Mesh(visorShieldGeo, mats.visorGlass);
  visorShield.position.set(0, 0.01, 0.278);
  headGroup.add(visorShield);

  // Expressive Glowing Cyan Optical Eyes (animated smooth blink & glance!)
  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 0.035, 0.314);
  const eyeMeshes: THREE.Group[] = [];
  [-1, 1].forEach((side) => {
    const singleEye = new THREE.Group();
    singleEye.position.set(side * 0.125, 0, 0);

    const outerGlow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.044, 0.046, 10, 18),
      mats.cyanGlow
    );
    outerGlow.rotation.z = Math.PI / 2;
    outerGlow.scale.set(0.86, 1.0, 0.32);

    const brightPupil = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, 0.026, 8, 14),
      mats.eyeCoreWhite
    );
    brightPupil.rotation.z = Math.PI / 2;
    brightPupil.scale.set(0.82, 1.0, 0.36);
    brightPupil.position.set(0, 0.004, 0.008);

    singleEye.add(outerGlow, brightPupil);
    eyeGroup.add(singleEye);
    eyeMeshes.push(singleEye);
  });

  // Subtle curved glowing status/smile bar below eyes
  const voiceBar = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.009, 8, 20, Math.PI * 0.56),
    mats.cyanGlow
  );
  voiceBar.rotation.z = Math.PI * 1.22;
  voiceBar.position.set(0, -0.025, 0.006);
  eyeGroup.add(voiceBar);
  headGroup.add(eyeGroup);

  // Sleek dark metallic lower chin / jaw plate
  const chinGeo = new THREE.ExtrudeGeometry(makeBeveledTrapezoidShape(0.38, 0.24, 0.11, 0.032), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  chinGeo.center();
  const chinGuard = new THREE.Mesh(chinGeo, mats.robotGunmetal);
  chinGuard.position.set(0, -0.22, 0.20);
  headGroup.add(chinGuard);

  // Twin Layered Ear Audio Pods + Swept-Back Articulated Antennae with Amber Beacons
  const antennaGeo = makeAntennaFinGeometry();
  [-1, 1].forEach((side) => {
    const earPod = new THREE.Group();
    earPod.position.set(side * 0.39, 0.01, -0.01);

    const earDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.125, 0.075, 24),
      mats.robotGunmetal
    );
    earDrum.rotation.z = Math.PI / 2;

    const earCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.088, 0.095, 20),
      mats.titanium
    );
    earCap.rotation.z = Math.PI / 2;
    earCap.position.x = side * 0.018;

    const earGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.009, 8, 24),
      mats.cyanGlow
    );
    earGlowRing.rotation.y = Math.PI / 2;
    earGlowRing.position.x = side * 0.056;

    const fin = new THREE.Mesh(antennaGeo, mats.robotArmorPlain);
    fin.position.set(side * 0.02, 0.08, -0.03);
    fin.rotation.set(-0.34, side * 0.08, side * -0.14);

    const tipBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), mats.amberGlow);
    tipBeacon.position.set(side * 0.075, 0.345, -0.118);

    earPod.add(earDrum, earCap, earGlowRing, fin, tipBeacon);
    headGroup.add(earPod);
  });

  // 6. Layered Shoulder Pauldrons & Articulated Mechanical Arms
  const buildRobotArm = (
    shoulderPos: THREE.Vector3,
    elbowPos: THREE.Vector3,
    wristPos: THREE.Vector3,
    side: -1 | 1,
    handRot: [number, number, number]
  ) => {
    const armPivot = new THREE.Group();
    armPivot.position.copy(shoulderPos);

    armPivot.add(makeShoulderPauldronGroup(side, mats));

    const upperHolder = new THREE.Group();
    const upperLen = alignSegmentFromTo(
      upperHolder,
      new THREE.Vector3(0, 0, 0),
      elbowPos.clone().sub(shoulderPos)
    );

    const humerus = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.062, upperLen, 16),
      mats.anodizedDark
    );
    humerus.position.y = -upperLen * 0.5;
    upperHolder.add(humerus);

    [-1, 1].forEach((rodSide) => {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, upperLen * 0.84, 10),
        mats.titanium
      );
      rod.position.set(0, -upperLen * 0.5, rodSide * 0.068);
      upperHolder.add(rod);
    });

    const bicepPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.088, upperLen * 0.54, 16),
      mats.robotCeramic
    );
    bicepPlate.position.set(side * 0.018, -upperLen * 0.46, 0);
    upperHolder.add(bicepPlate);

    armPivot.add(upperHolder);

    const localElbow = elbowPos.clone().sub(shoulderPos);
    const localWrist = wristPos.clone().sub(shoulderPos);

    const elbowJoint = new THREE.Group();
    elbowJoint.position.copy(localElbow);
    const elbowDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.14, 20),
      mats.robotGunmetal
    );
    elbowDrum.rotation.z = Math.PI / 2;
    const elbowCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.165, 16),
      mats.copper
    );
    elbowCap.rotation.z = Math.PI / 2;
    elbowJoint.add(elbowDrum, elbowCap);
    armPivot.add(elbowJoint);

    const forearmHolder = new THREE.Group();
    const foreLen = alignSegmentFromTo(forearmHolder, localElbow, localWrist);

    const gauntlet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.082, foreLen * 0.86, 18),
      mats.robotCeramic
    );
    gauntlet.position.y = -foreLen * 0.48;
    forearmHolder.add(gauntlet);

    const wristRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.012, 10, 22),
      mats.titanium
    );
    wristRing.rotation.x = Math.PI / 2;
    wristRing.position.y = -foreLen + 0.032;
    forearmHolder.add(wristRing);

    const wristGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.086, 0.006, 8, 22),
      mats.cyanGlow
    );
    wristGlow.rotation.x = Math.PI / 2;
    wristGlow.position.y = -foreLen + 0.068;
    forearmHolder.add(wristGlow);

    const hand = makeRobotHandGroup(side, mats);
    hand.position.set(0, -foreLen - 0.045, 0.005);
    hand.rotation.set(handRot[0], handRot[1], handRot[2]);
    forearmHolder.add(hand);

    armPivot.add(forearmHolder);
    torsoGroup.add(armPivot);
    return armPivot;
  };

  // Left arm (+X): confident heroic slightly-bent stance clear of hip
  const leftArmPivot = buildRobotArm(
    new THREE.Vector3(0.56, 0.28, 0.0),
    new THREE.Vector3(0.71, -0.16, -0.02),
    new THREE.Vector3(0.62, -0.60, 0.14),
    1,
    [0.14, -Math.PI * 0.36, -0.16]
  );

  // Right arm (-X): dynamic bent pose angled forward & slightly inward toward hip
  const rightArmPivot = buildRobotArm(
    new THREE.Vector3(-0.56, 0.28, 0.0),
    new THREE.Vector3(-0.78, -0.14, -0.02),
    new THREE.Vector3(-0.52, -0.54, 0.19),
    -1,
    [0.2, 0.42, -0.45]
  );

  robotBody.add(torsoGroup);
  robotBody.add(headGroup);
  registerExplode(explodable, torsoGroup, 0, 0.02, 0);
  registerExplode(explodable, headGroup, 0, 0.06, 0);
  registerExplode(explodable, backpackGroup, 0, 0.06, -0.18);

  // 7. 8 Holographic Skill & Hobby Nodes — hidden completely INSIDE chest until expanded!
  const bubbleHalo = new THREE.Group();
  bubbleHalo.position.set(0, -0.08, -0.02);
  root.add(bubbleHalo);

  const orbColors = [
    mats.amberGlow,
    mats.cyanGlow,
    mats.emeraldGlow,
    mats.gold,
    mats.amberGlow,
    mats.cyanGlow,
    mats.emeraldGlow,
    mats.gold,
  ];
  const outerPositions: Array<[number, number, number]> = [
    [-1.78, 1.12, -0.45],
    [1.78, 1.12, -0.45],
    [-1.98, 0.48, -0.5],
    [1.98, 0.48, -0.5],
    [-1.95, -0.24, -0.5],
    [1.95, -0.24, -0.5],
    [-1.68, -0.88, -0.45],
    [1.68, -0.88, -0.45],
  ];
  const bubbleNodes: THREE.Group[] = [];
  outerPositions.forEach(([tx, ty, tz], i) => {
    const orbGroup = new THREE.Group();
    orbGroup.position.set(0, 0, 0);
    const orbCore = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), orbColors[i]);
    const orbCollar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 8, 20), mats.titanium);
    orbCollar.rotation.x = Math.PI / 3;
    orbGroup.add(orbCore, orbCollar);
    bubbleHalo.add(orbGroup);
    bubbleNodes.push(orbGroup);
    registerExplode(explodable, orbGroup, tx, ty, tz);
  });

  return {
    id: 'core',
    root,
    explodable,
    spinners,
    animate: (elapsed) => {
      robotBody.position.y = Math.sin(elapsed * 1.55) * 0.018;

      headGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.10;
      headGroup.rotation.x = Math.sin(elapsed * 0.48) * 0.035;
      headGroup.rotation.z = Math.sin(elapsed * 0.55) * 0.025;

      // Periodic natural eye blink every ~3.8 seconds
      const blinkCycle = elapsed % 3.8;
      const blinkScale =
        blinkCycle > 3.62 && blinkCycle < 3.76
          ? Math.max(0.12, Math.abs(Math.cos(((blinkCycle - 3.62) / 0.14) * Math.PI)))
          : 1.0;
      eyeMeshes.forEach((eye) => {
        eye.scale.y = blinkScale;
      });

      coreSpinRing.rotation.z = elapsed * 1.35;

      leftArmPivot.rotation.z = Math.sin(elapsed * 1.35) * 0.022;
      rightArmPivot.rotation.z = -Math.sin(elapsed * 1.35) * 0.016;

      bubbleNodes.forEach((node, idx) => {
        node.rotation.y = elapsed * 0.9 + idx;
        node.children[0].position.y = Math.sin(elapsed * 2.0 + idx) * 0.035;
      });
    },
  };
}

/**
 * Helper: builds a classic tabbed folder back-panel shape with rounded corners.
 */
function makeFolderBackShape(width: number, height: number, tabW: number, tabH: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = 0.06;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  // Step up cleanly into the classic top-left folder tab
  s.lineTo(-hw + tabW + 0.08, hh);
  s.quadraticCurveTo(-hw + tabW + 0.02, hh, -hw + tabW - 0.02, hh + tabH * 0.5);
  s.quadraticCurveTo(-hw + tabW - 0.06, hh + tabH, -hw + tabW - 0.14, hh + tabH);
  s.lineTo(-hw + r, hh + tabH);
  s.quadraticCurveTo(-hw, hh + tabH, -hw, hh + tabH - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * 2. DATAMIND AI — 3-Stage Animated Pipeline: Data Folder -> Website Browser -> Live Analytics Dashboard
 * - Stage 1 (Left-Front): Warm brushed amber Data Folder with open flap & fanned CSV/JSON/XLSX file sheets
 * - Stage 2 (Center-Elevated): Sleek titanium Website Browser ingest screen with SQLite WASM read-only guard
 * - Stage 3 (Right-Front): Live Analytics Dashboard with animated 3D glowing bar chart & rotating KPI donut ring
 * - Two arched fiber-optic conduits carry animated traveling data packets from Folder -> Website -> Dashboard
 * - Grounded on a minimal stepped studio plinth with glowing amber, cyan, and emerald base pad rings
 */
function buildDataPipelineModel(mats: MaterialLib): HardwareRig {
  const root = new THREE.Group();
  const explodable: ExplodablePart[] = [];
  const spinners: SpinnerPart[] = [];

  // 0. Grounded Minimal Stepped Studio Plinth Base
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, -1.12, 0.04);

  const plinthGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.42, 1.34, 0.24), {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  plinthGeo.center();
  const plinthSlab = new THREE.Mesh(plinthGeo, mats.slateMatte);
  plinthSlab.rotation.x = Math.PI / 2;
  plinthGroup.add(plinthSlab);

  const plinthTrim = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(3.46, 1.38, 0.25), {
      depth: 0.022,
      bevelEnabled: false,
    }),
    mats.titanium
  );
  plinthTrim.geometry.center();
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.y = -0.02;
  plinthGroup.add(plinthTrim);

  // Stage contact pad rings on top of plinth (amber -> cyan -> emerald)
  const padSpecs: Array<[number, number, THREE.Material]> = [
    [-1.12, 0.2, mats.amberGlow],
    [0.0, -0.22, mats.cyanGlow],
    [1.12, 0.2, mats.emeraldGlow],
  ];
  padSpecs.forEach(([px, pz, ringMat]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.032, 28), mats.anodizedDark);
    pad.position.set(px, 0.08, pz);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 32), ringMat);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(px, 0.098, pz);
    plinthGroup.add(pad, padRing);
  });

  // Recessed metallic floor trace lines connecting the 3 pads
  const floorTrace1 = makeFilament(
    new THREE.Vector3(-0.88, 0.086, 0.09),
    new THREE.Vector3(-0.24, 0.086, -0.14),
    0.014,
    mats.copper
  );
  const floorTrace2 = makeFilament(
    new THREE.Vector3(0.24, 0.086, -0.14),
    new THREE.Vector3(0.88, 0.086, 0.09),
    0.014,
    mats.titanium
  );
  plinthGroup.add(floorTrace1, floorTrace2);
  root.add(plinthGroup);
  registerExplode(explodable, plinthGroup, 0, -0.22, 0);

  // Grounding Support Pillars rising cleanly from plinth top (y = -1.03) into each module
  const folderPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.32, 20), mats.robotGunmetal);
  folderPillar.position.set(-1.12, -0.88, 0.24);
  const dashPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.32, 20), mats.robotGunmetal);
  dashPillar.position.set(1.12, -0.88, 0.24);
  const webStemLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 1.18, 16), mats.robotGunmetal);
  webStemLeft.position.set(-0.22, -0.44, -0.18);
  const webStemRight = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 1.18, 16), mats.robotGunmetal);
  webStemRight.position.set(0.22, -0.44, -0.18);
  const webCrossBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.085), mats.titanium);
  webCrossBar.position.set(0.0, 0.12, -0.18);
  root.add(folderPillar, dashPillar, webStemLeft, webStemRight, webCrossBar);

  // ------------------------------------------------------------------
  // STAGE 1 (LEFT-FRONT): Animated Warm-Amber Data Folder with Fanned Sheets
  // ------------------------------------------------------------------
  const folderGroup = new THREE.Group();
  folderGroup.position.set(-1.12, -0.36, 0.24);
  folderGroup.rotation.y = 0.24;

  // Classic tabbed back shell
  const backGeo = new THREE.ExtrudeGeometry(makeFolderBackShape(0.98, 0.72, 0.44, 0.14), {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  backGeo.center();
  const folderBack = new THREE.Mesh(backGeo, mats.folderShellMat);
  folderBack.position.set(0, 0.05, -0.09);
  folderGroup.add(folderBack);

  // 3 fanned crisp data file sheets peeking out inside the folder mouth
  const fileSheets: THREE.Mesh[] = [];
  const sheetSpecs: Array<{ x: number; y: number; z: number; rz: number }> = [
    { x: -0.14, y: 0.14, z: -0.035, rz: 0.16 },
    { x: 0.02, y: 0.21, z: -0.005, rz: -0.03 },
    { x: 0.16, y: 0.15, z: 0.026, rz: -0.18 },
  ];
  sheetSpecs.forEach((sp, i) => {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.018), mats.dataFileSheetMat);
    sheet.position.set(sp.x, sp.y, sp.z);
    sheet.rotation.z = sp.rz;
    folderGroup.add(sheet);
    fileSheets.push(sheet);
    registerExplode(explodable, sheet, (i - 1) * 0.14, 0.3 + (i === 1 ? 0.14 : 0), (i - 1) * 0.08);
  });

  // Solid bottom spine bar holding front and back together cleanly
  const folderSpine = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 0.24), mats.copper);
  folderSpine.position.set(0, -0.34, 0.0);
  folderGroup.add(folderSpine);

  // Slightly opened front flap hinged from bottom edge
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, -0.33, 0.09);
  flapPivot.rotation.x = 0.22;

  const frontGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.98, 0.66, 0.058), {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  frontGeo.center();
  const frontFlap = new THREE.Mesh(frontGeo, mats.folderShellMat);
  frontFlap.position.set(0, 0.33, 0.0);
  flapPivot.add(frontFlap);

  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.58), mats.folderFrontMat);
  frontFace.position.set(0, 0.33, 0.039);
  flapPivot.add(frontFace);

  // Small glowing amber upload port ring on top-right flank of folder
  const folderPort = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.046, 20), mats.titanium);
  folderPort.rotation.x = Math.PI / 2;
  folderPort.position.set(0.32, 0.56, 0.0);
  const folderPortGlow = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 8, 20), mats.amberGlow);
  folderPortGlow.position.set(0.32, 0.56, 0.025);
  flapPivot.add(folderPort, folderPortGlow);

  folderGroup.add(flapPivot);
  root.add(folderGroup);
  registerExplode(explodable, folderGroup, -0.02, 0.02, 0.24);
  registerExplode(explodable, flapPivot, 0, -0.04, 0.26);

  // ------------------------------------------------------------------
  // STAGE 2 (CENTER-ELEVATED): Sleek Titanium Website Browser Window
  // ------------------------------------------------------------------
  const websiteGroup = new THREE.Group();
  websiteGroup.position.set(0.0, 0.62, -0.18);

  const webChassisGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.56, 1.04, 0.095), {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  webChassisGeo.center();
  const webChassis = new THREE.Mesh(webChassisGeo, mats.robotGunmetal);
  websiteGroup.add(webChassis);

  const webBezelGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.52, 1.0, 0.082), {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  webBezelGeo.center();
  const webBezel = new THREE.Mesh(webBezelGeo, mats.titanium);
  webBezel.position.z = 0.048;
  websiteGroup.add(webBezel);

  const webScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.92), mats.websiteScreenMat);
  webScreen.position.z = 0.076;
  websiteGroup.add(webScreen);

  // Crisp subtle top-edge screen glare accent bar (keeps dark browser UI razor-sharp with zero milky haze)
  const webAccentStrip = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.014, 0.014), mats.cyanGlow);
  webAccentStrip.position.set(0, 0.468, 0.082);
  websiteGroup.add(webAccentStrip);

  // Animated glowing ingestion progress bar right beneath the screen bezel
  const progressTrack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.032, 0.036), mats.slateMatte);
  progressTrack.position.set(0, -0.495, 0.068);
  const progressBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.022, 0.042), mats.cyanGlow);
  progressBar.position.set(0, -0.495, 0.07);
  websiteGroup.add(progressTrack, progressBar);

  // Left & Right fiber conduit port sockets on website frame
  [-1, 1].forEach((side) => {
    const portCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.07, 20), mats.titanium);
    portCollar.rotation.z = Math.PI / 2;
    portCollar.position.set(side * 0.81, -0.02, 0.0);
    const portRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.012, 8, 20),
      side < 0 ? mats.amberGlow : mats.emeraldGlow
    );
    portRing.rotation.y = Math.PI / 2;
    portRing.position.set(side * 0.84, -0.02, 0.0);
    websiteGroup.add(portCollar, portRing);
  });

  // Subtle rear server cooling blade for 3D depth
  const serverBack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.09), mats.anodizedDark);
  serverBack.position.set(0, -0.02, -0.095);
  websiteGroup.add(serverBack);

  root.add(websiteGroup);
  registerExplode(explodable, websiteGroup, 0, 0.24, -0.14);
  registerExplode(explodable, webScreen, 0, 0.04, 0.22);
  registerExplode(explodable, serverBack, 0, -0.06, -0.26);

  // ------------------------------------------------------------------
  // STAGE 3 (RIGHT-FRONT): Live Analytics Dashboard with Animated 3D Bars & Donut Chart
  // ------------------------------------------------------------------
  const dashGroup = new THREE.Group();
  dashGroup.position.set(1.12, -0.34, 0.24);
  dashGroup.rotation.y = -0.22;

  const dashChassisGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.26, 0.94, 0.085), {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  dashChassisGeo.center();
  const dashChassis = new THREE.Mesh(dashChassisGeo, mats.robotGunmetal);
  dashGroup.add(dashChassis);

  const dashRimGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(1.22, 0.9, 0.075), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  dashRimGeo.center();
  const dashRim = new THREE.Mesh(dashRimGeo, mats.titanium);
  dashRim.position.z = 0.044;
  dashGroup.add(dashRim);

  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.84), mats.dashboardScreenMat);
  dashScreen.position.z = 0.07;
  dashGroup.add(dashScreen);

  // Real 3D Animated Bar Chart Columns floating cleanly inside left chart panel
  const chartWidgetGroup = new THREE.Group();
  chartWidgetGroup.position.set(0, 0, 0.094);
  const barMats = [mats.cyanGlow, mats.amberGlow, mats.emeraldGlow, mats.gold];
  const barBaseHeights = [0.16, 0.23, 0.13, 0.2];
  const barXs = [-0.39, -0.26, -0.13, 0.0];
  const bars: THREE.Mesh[] = [];
  barXs.forEach((bx, idx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.078, 1.0, 0.05), barMats[idx]);
    bar.position.set(bx, -0.31 + barBaseHeights[idx] * 0.5, 0);
    bar.scale.y = barBaseHeights[idx];
    chartWidgetGroup.add(bar);
    bars.push(bar);
  });

  // Real 3D Segmented Rotating Donut Chart centered inside right chart panel above legend
  const donutGroup = new THREE.Group();
  donutGroup.position.set(0.34, -0.125, 0.01);
  const arcSpecs: Array<{ start: number; len: number; mat: THREE.Material }> = [
    { start: 0, len: Math.PI * 0.86, mat: mats.cyanGlow },
    { start: Math.PI * 0.94, len: Math.PI * 0.58, mat: mats.amberGlow },
    { start: Math.PI * 1.6, len: Math.PI * 0.36, mat: mats.emeraldGlow },
  ];
  arcSpecs.forEach(({ start, len, mat }) => {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.024, 10, 24, len), mat);
    arc.rotation.z = start;
    donutGroup.add(arc);
  });
  const donutHub = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 8, 22), mats.titanium);
  donutGroup.add(donutHub);
  chartWidgetGroup.add(donutGroup);

  dashGroup.add(chartWidgetGroup);
  registerExplode(explodable, chartWidgetGroup, 0.04, 0.06, 0.34);

  // Emerald input port socket along top edge of dashboard where Website conduit arrives
  const dashPort = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.054, 18), mats.titanium);
  dashPort.position.set(-0.24, 0.49, 0.0);
  const dashPortRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 8, 18), mats.emeraldGlow);
  dashPortRing.rotation.x = Math.PI / 2;
  dashPortRing.position.set(-0.24, 0.51, 0.0);
  dashGroup.add(dashPort, dashPortRing);

  root.add(dashGroup);
  registerExplode(explodable, dashGroup, 0.08, 0.02, 0.22);

  // ------------------------------------------------------------------
  // DATA FLOW CONDUITS & ANIMATED TRAVELING PACKETS
  // ------------------------------------------------------------------
  // Conduit 1: Folder mouth -> Website left input port
  const curve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 0.08, 0.22),
    new THREE.Vector3(-1.0, 0.42, 0.12),
    new THREE.Vector3(-0.94, 0.62, -0.05),
    new THREE.Vector3(-0.82, 0.6, -0.18),
  ]);
  const tube1Core = new THREE.Mesh(
    new THREE.TubeGeometry(curve1, 32, 0.022, 10, false),
    mats.amberGlow
  );
  const tube1Sleeve = new THREE.Mesh(
    new THREE.TubeGeometry(curve1, 32, 0.032, 12, false),
    mats.sapphireGlass
  );
  tube1Sleeve.renderOrder = 2;

  // Directional arrowhead cone near Website entry port
  const arrow1 = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.11, 12), mats.amberGlow);
  arrow1.position.set(-0.84, 0.6, -0.17);
  arrow1.rotation.z = -Math.PI / 2;

  // Conduit 2: Website right output port -> Dashboard top-left input port
  const curve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.82, 0.6, -0.18),
    new THREE.Vector3(0.94, 0.62, -0.04),
    new THREE.Vector3(0.98, 0.4, 0.12),
    new THREE.Vector3(0.88, 0.15, 0.22),
  ]);
  const tube2Core = new THREE.Mesh(
    new THREE.TubeGeometry(curve2, 32, 0.022, 10, false),
    mats.emeraldGlow
  );
  const tube2Sleeve = new THREE.Mesh(
    new THREE.TubeGeometry(curve2, 32, 0.032, 12, false),
    mats.sapphireGlass
  );
  tube2Sleeve.renderOrder = 2;

  // Directional arrowhead cone pointing down into Dashboard port
  const arrow2 = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.11, 12), mats.emeraldGlow);
  arrow2.position.set(0.88, 0.17, 0.22);
  arrow2.rotation.z = Math.PI;

  root.add(tube1Core, tube1Sleeve, arrow1, tube2Core, tube2Sleeve, arrow2);

  // Traveling glowing file packets (Folder -> Website)
  const packets1: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const pGroup = new THREE.Group();
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.135, 0.024), mats.parchment);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.03, 0.03), i % 2 === 0 ? mats.amberGlow : mats.cyanGlow);
    band.position.y = 0.04;
    pGroup.add(chip, band);
    root.add(pGroup);
    packets1.push(pGroup);
  }

  // Traveling glowing insight metric cubes (Website -> Dashboard)
  const packets2: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const pGroup = new THREE.Group();
    const cube = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.068, 0),
      i % 2 === 0 ? mats.cyanGlow : mats.emeraldGlow
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.01, 6, 16), mats.titanium);
    ring.rotation.x = Math.PI / 2;
    pGroup.add(cube, ring);
    root.add(pGroup);
    packets2.push(pGroup);
  }

  return {
    id: 'datamind',
    root,
    explodable,
    spinners,
    animate: (elapsed, scrollDelta) => {
      // Gentle alive hover breathing on folder sheets & donut ring
      fileSheets.forEach((sheet, idx) => {
        const baseY = sheetSpecs[idx].y;
        sheet.position.y = baseY + Math.sin(elapsed * 2.1 + idx * 1.1) * 0.018;
      });
      flapPivot.rotation.x = 0.22 + Math.sin(elapsed * 1.6) * 0.025;

      // Animate progress bar pulsing inside website window
      const progScale = 0.28 + ((elapsed * 0.42) % 1) * 0.72;
      progressBar.scale.x = progScale;
      progressBar.position.x = -0.56 * (1 - progScale);

      // Move file packets smoothly from Folder -> Website along curve1
      packets1.forEach((pkt, idx) => {
        const t = (elapsed * 0.36 + idx / packets1.length) % 1;
        curve1.getPointAt(t, _dmPos);
        curve1.getTangentAt(t, _dmTan);
        pkt.position.copy(_dmPos);
        pkt.quaternion.setFromUnitVectors(_dmUp, _dmTan.normalize());
        const fadeScale = Math.sin(t * Math.PI);
        pkt.scale.setScalar(0.45 + fadeScale * 0.65);
      });

      // Move insight packets smoothly from Website -> Dashboard along curve2
      packets2.forEach((pkt, idx) => {
        const t = (elapsed * 0.38 + idx / packets2.length + 0.14) % 1;
        curve2.getPointAt(t, _dmPos);
        curve2.getTangentAt(t, _dmTan);
        pkt.position.copy(_dmPos);
        pkt.quaternion.setFromUnitVectors(_dmUp, _dmTan.normalize());
        const fadeScale = Math.sin(t * Math.PI);
        pkt.scale.setScalar(0.45 + fadeScale * 0.68);
        pkt.children[0].rotation.y = elapsed * 2.4 + idx;
      });

      // Animate live 3D bar chart heights reacting as insights stream into dashboard
      bars.forEach((bar, idx) => {
        const wave = Math.sin(elapsed * 2.8 - idx * 0.85 + scrollDelta * 2.0) * 0.04;
        const h = Math.max(0.07, barBaseHeights[idx] + wave);
        bar.scale.y = h;
        bar.position.y = -0.31 + h * 0.5;
      });

      // Smoothly spin the 3D KPI donut ring on dashboard
      donutGroup.rotation.z = elapsed * 0.55;
    },
  };
}

/**
 * 3. AI-ATTORNEY — Legal Document Stack, Titanium OCR Scanner Bridge & Extracted NLP JSON Cards
 */
function buildLegalOcrModel(mats: MaterialLib): HardwareRig {
  const root = new THREE.Group();
  const explodable: ExplodablePart[] = [];
  const spinners: SpinnerPart[] = [];

  // Flatbed anodized scanner cradle base
  const baseSlab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeRoundedRectShape(2.55, 2.95, 0.18), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
    mats.anodizedDark
  );
  baseSlab.geometry.center();
  baseSlab.rotation.x = -Math.PI / 2 + 0.58;
  baseSlab.position.set(0, -0.62, -0.18);
  root.add(baseSlab);
  registerExplode(explodable, baseSlab, 0, -0.24, -0.28);

  // Stacked legal document container angled cleanly toward the camera
  const docStack = new THREE.Group();
  docStack.rotation.x = -0.36;
  docStack.position.set(0, -0.05, 0.08);

  // Underlying raw paper pages
  for (let i = 0; i < 3; i++) {
    const page = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.38, 0.032), mats.parchment);
    page.position.set((i - 1) * 0.09, (i - 1) * -0.03, i * 0.05);
    page.rotation.z = (i - 1) * 0.04;
    docStack.add(page);
    registerExplode(explodable, page, (i - 1) * 0.36, (i - 1) * -0.12, (i - 1) * 0.25);
  }

  // Top primary legal document mapped with PaddleOCR bounding boxes & VERIFIED seal
  const heroPage = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 2.38), mats.legalDocMat);
  heroPage.position.set(0.09, -0.03, 0.13);
  heroPage.rotation.z = 0.04;
  docStack.add(heroPage);
  registerExplode(explodable, heroPage, 0.36, -0.12, 0.35);

  // Machined titanium OCR scanner bar bridge sweeping vertically across the legal page
  const scanBridge = new THREE.Group();
  scanBridge.position.set(0.05, 0.2, 0.26);
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.14, 0.18), mats.titanium);
  scanBridge.add(railBar);
  const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.24), mats.copper);
  leftCap.position.x = -1.2;
  scanBridge.add(leftCap);
  const rightCap = leftCap.clone();
  rightCap.position.x = 1.2;
  scanBridge.add(rightCap);

  const laserBeam = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.038, 0.06), mats.amberGlow);
  laserBeam.position.set(0, -0.08, -0.08);
  scanBridge.add(laserBeam);
  docStack.add(scanBridge);
  registerExplode(explodable, scanBridge, 0, 0.25, 0.72);

  // Two extracted structured NLP/JSON cards floating cleanly in front of the scanned document
  const cardTop = new THREE.Group();
  cardTop.position.set(0.76, 1.08, 0.72);
  cardTop.rotation.y = -0.18;
  const cardTopBack = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.66, 0.05), mats.slateMatte);
  cardTop.add(cardTopBack);
  const cardTopFace = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.6), mats.clauseCardMat);
  cardTopFace.position.z = 0.03;
  cardTop.add(cardTopFace);
  docStack.add(cardTop);
  registerExplode(explodable, cardTop, -0.18, 0.42, 0.62);

  const cardSub = new THREE.Group();
  cardSub.position.set(-0.62, -1.04, 0.78);
  cardSub.rotation.z = -0.04;
  const cardSubBack = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.48, 0.05), mats.slateMatte);
  cardSub.add(cardSubBack);
  const cardSubFace = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.42), mats.clauseCardMat);
  cardSubFace.position.z = 0.03;
  cardSub.add(cardSubFace);
  const cardSubTrim = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.035, 0.06), mats.cyanGlow);
  cardSubTrim.position.y = 0.24;
  cardSub.add(cardSubTrim);
  docStack.add(cardSub);
  registerExplode(explodable, cardSub, -0.34, -0.18, 0.58);

  root.add(docStack);

  return {
    id: 'attorney',
    root,
    explodable,
    spinners,
    animate: (elapsed, scrollDelta) => {
      // Sweeps continuously with both time and scroll travel across the legal page
      scanBridge.position.y = Math.sin(elapsed * 1.45 + scrollDelta * 2.5) * 0.88;
      cardTop.position.y = 1.08 + Math.sin(elapsed * 1.1) * 0.07;
    },
  };
}

/**
 * 4. EXPERIENCE — Orbital Career Ascent Monument
 *    (3 beveled monolith towers: Intern AI -> Associate DS -> Data Scientist Peak
 *     with kinetic crown sculptures, dual braided ascent rails, gyroscopic rings & Gold V4Star Beacon)
 */
function buildCareerStepsModel(mats: MaterialLib): HardwareRig {
  const root = new THREE.Group();
  const explodable: ExplodablePart[] = [];
  const spinners: SpinnerPart[] = [];

  // 1. Multi-tier chamfered architectural pedestal
  const outerPlinthGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.68, 1.56, 0.24), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  outerPlinthGeo.center();
  const outerPlinth = new THREE.Mesh(outerPlinthGeo, mats.anodizedDark);
  outerPlinth.rotation.x = Math.PI / 2;
  outerPlinth.position.set(0, -1.24, 0);
  root.add(outerPlinth);
  registerExplode(explodable, outerPlinth, 0, -0.34, 0);

  const deckPlinthGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.38, 1.28, 0.18), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  deckPlinthGeo.center();
  const deckPlinth = new THREE.Mesh(deckPlinthGeo, mats.slateMatte);
  deckPlinth.rotation.x = Math.PI / 2;
  deckPlinth.position.set(0, -1.12, 0);
  root.add(deckPlinth);
  registerExplode(explodable, deckPlinth, 0, -0.18, 0);

  // Subtle recessed luminous floor trim strip across front & back of plinth
  const trimStripFront = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.025, 0.03), mats.amberGlow);
  trimStripFront.position.set(0, -1.17, 0.72);
  root.add(trimStripFront);
  registerExplode(explodable, trimStripFront, 0, -0.24, 0.28);

  const trimStripBack = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.025, 0.03), mats.cyanGlow);
  trimStripBack.position.set(0, -1.17, -0.72);
  root.add(trimStripBack);
  registerExplode(explodable, trimStripBack, 0, -0.24, -0.28);

  // 4 corner machined copper hex anchor bolts on plinth deck
  const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.06, 6);
  const boltCoords: Array<[number, number]> = [
    [-1.62, 0.56],
    [1.62, 0.56],
    [-1.62, -0.56],
    [1.62, -0.56],
  ];
  boltCoords.forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(boltGeo, mats.copper);
    bolt.position.set(bx, -1.12, bz);
    root.add(bolt);
    registerExplode(explodable, bolt, bx * 0.16, -0.26, bz * 0.35);
  });

  // Rotating engraved orbital compass ring encircling the base deck
  const compassRing = new THREE.Group();
  compassRing.position.set(0, -1.26, 0);
  const compassBand = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.014, 10, 84), mats.titanium);
  compassBand.rotation.x = Math.PI / 2;
  compassRing.add(compassBand);
  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 2 === 0 ? 0.14 : 0.07, 0.018, 0.026),
      i % 2 === 0 ? mats.gold : mats.cyanGlow
    );
    tick.position.set(Math.cos(ang) * 2.05, 0, Math.sin(ang) * 2.05);
    tick.rotation.y = -ang;
    compassRing.add(tick);
  }
  root.add(compassRing);
  spinners.push({ object: compassRing, axis: 'y', speed: 0.14 });
  registerExplode(explodable, compassRing, 0, -0.42, 0);

  // 2. Three Sculpted Monolith Towers (Intern -> Associate DS -> Data Scientist Peak)
  const stepSpecs: Array<{
    x: number;
    h: number;
    w: number;
    mat: THREE.Material;
    glow: THREE.Material;
    bodyMat: THREE.Material;
  }> = [
    { x: -1.12, h: 0.88, w: 0.92, mat: mats.stepInternMat, glow: mats.cyanGlow, bodyMat: mats.slateMatte },
    { x: 0.0, h: 1.48, w: 0.92, mat: mats.stepAssociateMat, glow: mats.amberGlow, bodyMat: mats.slateMatte },
    { x: 1.12, h: 2.12, w: 0.98, mat: mats.stepScientistMat, glow: mats.gold, bodyMat: mats.anodizedDark },
  ];

  stepSpecs.forEach((spec, idx) => {
    const colGroup = new THREE.Group();
    const bottomY = -1.07;
    colGroup.position.set(spec.x, bottomY + spec.h / 2, 0);

    // Chamfered vertical monolith core
    const towerShape = makeRoundedRectShape(spec.w, 0.78, 0.11);
    const towerGeo = new THREE.ExtrudeGeometry(towerShape, {
      depth: spec.h,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    towerGeo.center();
    const core = new THREE.Mesh(towerGeo, spec.bodyMat);
    core.rotation.x = Math.PI / 2;
    colGroup.add(core);

    // Side structural brushed-titanium armor rails
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, spec.h - 0.1, 0.12),
        mats.titanium
      );
      rail.position.set(side * (spec.w * 0.5 + 0.02), 0, 0.16);
      colGroup.add(rail);

      const railBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, spec.h - 0.1, 0.12),
        mats.titanium
      );
      railBack.position.set(side * (spec.w * 0.5 + 0.02), 0, -0.16);
      colGroup.add(railBack);

      // Vertical recessed glowing energy strip between rails
      const conduit = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, spec.h - 0.22, 0.036),
        spec.glow
      );
      conduit.position.set(side * (spec.w * 0.5 + 0.01), 0, 0);
      colGroup.add(conduit);
    });

    // Horizontal architectural rib bands on tall towers
    const ribCount = idx + 1;
    for (let r = 0; r < ribCount; r += 1) {
      const ry = -spec.h * 0.32 + (r / Math.max(1, ribCount)) * (spec.h * 0.42);
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w + 0.09, 0.038, 0.84),
        idx === 2 ? mats.copper : mats.titanium
      );
      rib.position.y = ry;
      colGroup.add(rib);
    }

    // Cantilevered stepped crown platform cap
    const capBase = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.12, 0.06, 0.9),
      mats.titanium
    );
    capBase.position.y = spec.h * 0.5 + 0.025;
    colGroup.add(capBase);

    const capGlow = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.04, 0.028, 0.82),
      spec.glow
    );
    capGlow.position.y = spec.h * 0.5 + 0.068;
    colGroup.add(capGlow);

    // Tilted backlit executive bezel role plate mounted on front face
    const plateAssembly = new THREE.Group();
    plateAssembly.position.set(0, spec.h * 0.5 - 0.32, 0.475);
    plateAssembly.rotation.x = -0.11;

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w - 0.02, 0.44, 0.042),
      mats.anodizedDark
    );
    plateAssembly.add(bezel);

    const bezelTrim = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w - 0.04, 0.42, 0.014),
      spec.glow
    );
    bezelTrim.position.z = 0.018;
    plateAssembly.add(bezelTrim);

    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.w - 0.08, 0.37),
      spec.mat
    );
    plate.position.z = 0.028;
    plateAssembly.add(plate);

    colGroup.add(plateAssembly);
    root.add(colGroup);
    registerExplode(explodable, colGroup, (idx - 1) * 0.38, idx * 0.16, (idx === 1 ? 0.18 : 0));
  });

  // 3. Unique Kinetic Crown Sculptures on Top of Each Milestone
  // 3a. Tower 1 Crown — SkyQuest AI Intern: Neural Octahedron in Titanium Gimbal
  const internCrown = new THREE.Group();
  internCrown.position.set(-1.12, 0.24, 0);
  const internRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.016, 10, 40), mats.titanium);
  internRing.rotation.x = Math.PI * 0.38;
  internCrown.add(internRing);
  const internCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.cyanGlow);
  internCrown.add(internCore);
  const internHalo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.008, 8, 32), mats.sapphireGlass);
  internHalo.rotation.y = Math.PI * 0.5;
  internCrown.add(internHalo);
  root.add(internCrown);
  spinners.push({ object: internCore, axis: 'y', speed: 1.4 });
  spinners.push({ object: internRing, axis: 'z', speed: -0.65 });
  registerExplode(explodable, internCrown, -0.46, 0.52, 0.22);

  // 3b. Tower 2 Crown — v4c.ai Associate DS: Twin Interlocking Machined Gears
  const assocCrown = new THREE.Group();
  assocCrown.position.set(0.0, 0.84, 0);
  const gearA = makeMiniGear(0.22, 0.075, 10, mats.copper, mats.amberGlow);
  gearA.position.set(-0.14, 0.02, 0);
  assocCrown.add(gearA);
  const gearB = makeMiniGear(0.15, 0.075, 8, mats.titanium, mats.gold);
  gearB.position.set(0.2, -0.04, 0);
  gearB.rotation.z = Math.PI / 8;
  assocCrown.add(gearB);
  const assocStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.048, 0.28, 12), mats.anodizedDark);
  assocStem.position.set(0, -0.22, 0);
  assocCrown.add(assocStem);
  root.add(assocCrown);
  spinners.push({ object: gearA, axis: 'z', speed: 0.9 });
  spinners.push({ object: gearB, axis: 'z', speed: -1.125 });
  registerExplode(explodable, assocCrown, 0.0, 0.68, 0.28);

  // 3c. Tower 3 Peak — v4c.ai Data Scientist: V4Star Beacon + Gyroscopic Orbital Rings + Sapphire Dome
  const peakGroup = new THREE.Group();
  peakGroup.position.set(1.12, 1.66, 0);

  // Subtle recessed sapphire pedestal ring under the floating beacon
  const peakBaseRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.022, 10, 48),
    mats.gold
  );
  peakBaseRing.rotation.x = Math.PI / 2;
  peakBaseRing.position.y = -0.44;
  peakGroup.add(peakBaseRing);

  // Translucent sapphire containment dome framing the star
  const peakDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 28, 18),
    mats.sapphireGlass
  );
  peakDome.renderOrder = 3;
  peakGroup.add(peakDome);

  // Dual counter-rotating gyroscopic orbital rings
  const gyroOuter = new THREE.Group();
  const outerRingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.018, 10, 64), mats.gold);
  gyroOuter.add(outerRingMesh);
  gyroOuter.rotation.x = Math.PI * 0.36;
  gyroOuter.rotation.y = 0.25;
  peakGroup.add(gyroOuter);

  const gyroInner = new THREE.Group();
  const innerRingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.014, 10, 56), mats.titanium);
  gyroInner.add(innerRingMesh);
  gyroInner.rotation.x = -Math.PI * 0.3;
  gyroInner.rotation.z = 0.45;
  peakGroup.add(gyroInner);

  // 3 orbiting telemetry diamond nodes around the outer gyro ring
  const satGeo = new THREE.OctahedronGeometry(0.048, 0);
  for (let s = 0; s < 3; s += 1) {
    const a = (s / 3) * Math.PI * 2;
    const sat = new THREE.Mesh(satGeo, s === 0 ? mats.amberGlow : s === 1 ? mats.cyanGlow : mats.emeraldGlow);
    sat.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0);
    gyroOuter.add(sat);
  }

  // Crowned metallic beveled 4-point Gold V4Star Emblem at the center
  const starGeo = new THREE.ExtrudeGeometry(makeStarShape(0.4, 0.145, 4), {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  starGeo.center();
  const v4Star = new THREE.Mesh(starGeo, mats.gold);
  peakGroup.add(v4Star);

  root.add(peakGroup);
  spinners.push({ object: v4Star, axis: 'y', speed: 1.05 });
  spinners.push({ object: gyroOuter, axis: 'z', speed: 0.62 });
  spinners.push({ object: gyroInner, axis: 'y', speed: -0.78 });
  registerExplode(explodable, peakGroup, 0.42, 0.88, 0.32);

  // 4. Dual Braided Promotion Ascent Energy Rails + Traveling Pulse Orbs
  const arcPrimary = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, -0.22, 0.56),
    new THREE.Vector3(-0.56, 0.44, 0.78),
    new THREE.Vector3(0.0, 0.42, 0.56),
    new THREE.Vector3(0.56, 1.12, 0.82),
    new THREE.Vector3(1.12, 1.24, 0.56),
  ]);
  const arcPrimaryTube = new THREE.Mesh(
    new THREE.TubeGeometry(arcPrimary, 52, 0.024, 10, false),
    mats.amberGlow
  );
  root.add(arcPrimaryTube);
  registerExplode(explodable, arcPrimaryTube, 0, 0.12, 0.46);

  const arcSecondary = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, -0.26, -0.44),
    new THREE.Vector3(-0.56, 0.36, -0.64),
    new THREE.Vector3(0.0, 0.34, -0.44),
    new THREE.Vector3(0.56, 1.0, -0.64),
    new THREE.Vector3(1.12, 1.18, -0.44),
  ]);
  const arcSecondaryTube = new THREE.Mesh(
    new THREE.TubeGeometry(arcSecondary, 48, 0.018, 8, false),
    mats.cyanGlow
  );
  root.add(arcSecondaryTube);
  registerExplode(explodable, arcSecondaryTube, 0, 0.12, -0.46);

  // Copper anchor rings where the ascent rails link into each tower
  const anchorPts: Array<[number, number, number]> = [
    [-1.12, -0.22, 0.56],
    [0.0, 0.42, 0.56],
    [1.12, 1.24, 0.56],
  ];
  const anchorGeo = new THREE.TorusGeometry(0.06, 0.016, 8, 20);
  anchorPts.forEach(([ax, ay, az]) => {
    const ring = new THREE.Mesh(anchorGeo, mats.copper);
    ring.position.set(ax, ay, az);
    root.add(ring);
    registerExplode(explodable, ring, 0, 0.12, 0.46);
  });

  // Staggered luminous traveling pulse orbs along both ascent rails
  const pulseGeo = new THREE.SphereGeometry(0.062, 14, 14);
  const pulseOrbs = [
    new THREE.Mesh(pulseGeo, mats.gold),
    new THREE.Mesh(pulseGeo, mats.amberGlow),
    new THREE.Mesh(pulseGeo, mats.cyanGlow),
  ];
  pulseOrbs.forEach((orb) => root.add(orb));

  return {
    id: 'experience',
    root,
    explodable,
    spinners,
    animate: (elapsed) => {
      // Smooth traveling beads along primary amber & secondary cyan rails (zero GC)
      for (let i = 0; i < 2; i += 1) {
        const t = (elapsed * 0.34 + i * 0.5) % 1;
        arcPrimary.getPointAt(t, _dmPos);
        pulseOrbs[i].position.copy(_dmPos);
        pulseOrbs[i].scale.setScalar(0.82 + Math.sin(t * Math.PI) * 0.45);
      }
      const tb = (elapsed * 0.28 + 0.25) % 1;
      arcSecondary.getPointAt(tb, _dmPos);
      pulseOrbs[2].position.copy(_dmPos);
      pulseOrbs[2].scale.setScalar(0.76 + Math.sin(tb * Math.PI) * 0.42);

      // Gentle levitation for kinetic crowns
      internCrown.position.y = 0.24 + Math.sin(elapsed * 2.2) * 0.045;
      assocCrown.position.y = 0.84 + Math.sin(elapsed * 1.9 + 1.0) * 0.032;
      peakGroup.position.y = 1.66 + Math.sin(elapsed * 2.0 + 2.0) * 0.06;
    },
  };
}

/**
 * Helper: builds a compact machined gear with teeth for the ETL Transform stage.
 */
function makeMiniGear(
  radius: number,
  thickness: number,
  teeth: number,
  bodyMat: THREE.Material,
  hubMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 20), bodyMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const toothGeo = new THREE.BoxGeometry(radius * 0.34, radius * 0.28, thickness * 0.92);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, bodyMat);
    t.position.set(Math.cos(a) * (radius + radius * 0.1), Math.sin(a) * (radius + radius * 0.1), 0);
    t.rotation.z = a;
    g.add(t);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, thickness * 1.4, 16), hubMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

/**
 * 5. SKILLS — End-to-End Data Professional Lifecycle Tower
 *    (01 Raw Data -> 02 Clean & ETL -> 03 EDA & Features -> 04 ML & GenAI -> 05 Ship & Monitor + Retrain Loop)
 */
function buildDataLifecycleModel(mats: MaterialLib): HardwareRig {
  const root = new THREE.Group();
  const explodable: ExplodablePart[] = [];
  const spinners: SpinnerPart[] = [];

  // Grounded precision stepped pedestal base
  const plinthShape = makeRoundedRectShape(2.42, 1.48, 0.22);
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  plinthGeo.center();
  const plinth = new THREE.Mesh(plinthGeo, mats.robotGunmetal);
  plinth.rotation.x = Math.PI / 2;
  plinth.position.set(0, -1.64, -0.02);
  root.add(plinth);
  registerExplode(explodable, plinth, 0, -0.18, 0);

  const plinthTrimGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(2.26, 1.32, 0.18), {
    depth: 0.03,
    bevelEnabled: false,
  });
  plinthTrimGeo.center();
  const plinthTrim = new THREE.Mesh(plinthTrimGeo, mats.copper);
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.set(0, -1.55, -0.02);
  root.add(plinthTrim);
  registerExplode(explodable, plinthTrim, 0, -0.14, 0);

  // Rear structural titanium guide spine pillars anchoring the 5 stages
  const pillarCoords: Array<[number, number]> = [
    [-0.78, -0.44],
    [0.78, -0.44],
  ];
  pillarCoords.forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 3.04, 14), mats.titanium);
    pillar.position.set(px, -0.06, pz);
    root.add(pillar);
  });

  // Shared 5-stage architectural deck specs (bottom -> top, compact balanced spacing)
  const stageSpecs: Array<{
    y: number;
    w: number;
    d: number;
    plateMat: THREE.Material;
    trimMat: THREE.Material;
    explodeY: number;
    explodeZ: number;
  }> = [
    { y: -1.36, w: 2.16, d: 1.24, plateMat: mats.stageIngestMat, trimMat: mats.amberGlow, explodeY: -0.26, explodeZ: 0.08 },
    { y: -0.62, w: 2.04, d: 1.18, plateMat: mats.stageCleanMat, trimMat: mats.cyanGlow, explodeY: -0.12, explodeZ: -0.05 },
    { y: 0.12, w: 1.92, d: 1.12, plateMat: mats.stageAnalyzeMat, trimMat: mats.tealGlow, explodeY: 0.02, explodeZ: 0.1 },
    { y: 0.86, w: 1.80, d: 1.06, plateMat: mats.stageModelMat, trimMat: mats.gold, explodeY: 0.16, explodeZ: -0.05 },
    { y: 1.60, w: 1.68, d: 1.00, plateMat: mats.stageDeployMat, trimMat: mats.emeraldGlow, explodeY: 0.30, explodeZ: 0.1 },
  ];

  const deckGroups: THREE.Group[] = [];
  const propGroups: THREE.Group[] = [];

  stageSpecs.forEach((spec) => {
    const deck = new THREE.Group();
    deck.position.set(0, spec.y, 0);

    // Chamfered anodized platform slab
    const slabGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(spec.w, spec.d, 0.12), {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2,
    });
    slabGeo.center();
    const slab = new THREE.Mesh(slabGeo, mats.anodizedDark);
    slab.rotation.x = Math.PI / 2;
    deck.add(slab);

    // Subtle colored top rim highlight strip along front & side edges
    const rimStrip = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.02, 0.02, spec.d + 0.02), spec.trimMat);
    rimStrip.position.y = 0.046;
    deck.add(rimStrip);

    // Matte dark deck inlay so props sit on non-emissive contrast surface
    const deckTop = new THREE.Mesh(new THREE.BoxGeometry(spec.w - 0.1, 0.016, spec.d - 0.1), mats.slateMatte);
    deckTop.position.y = 0.054;
    deck.add(deckTop);

    // Crisp angled front-facing stage label nameplate mounted low on front lip so props stand clear above it
    const plateW = spec.w * 0.84;
    const plateH = plateW * (124 / 640);
    const holder = new THREE.Group();
    holder.position.set(0, -0.105, spec.d * 0.5 + 0.075);
    holder.rotation.x = -0.16;

    const plateBack = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.036, plateH + 0.028, 0.026), mats.robotGunmetal);
    holder.add(plateBack);
    const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(plateW, plateH), spec.plateMat);
    plateFace.position.z = 0.016;
    holder.add(plateFace);
    deck.add(holder);

    // Container for this stage's distinctive miniature 3D hardware props
    const prop = new THREE.Group();
    prop.position.set(0, 0.075, -0.09);
    deck.add(prop);
    propGroups.push(prop);
    registerExplode(explodable, prop, 0, 0.14, 0.06);

    root.add(deck);
    deckGroups.push(deck);
    registerExplode(explodable, deck, 0, spec.explodeY, spec.explodeZ);
  });

  // ------------------------------------------------------------------
  // STAGE 01 PROP: RAW DATA (DB cylinder stack + CSV sheet + API funnel)
  // ------------------------------------------------------------------
  const p1 = propGroups[0];
  // Database cylinder stack (left)
  for (let i = 0; i < 3; i++) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.085, 22), mats.copper);
    disc.position.set(-0.56, 0.05 + i * 0.115, 0.02);
    p1.add(disc);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.226, 0.018, 22), mats.amberGlow);
    band.position.set(-0.56, 0.075 + i * 0.115, 0.02);
    p1.add(band);
  }
  // Mini raw spreadsheet files (center)
  for (let i = 0; i < 2; i++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.018), i === 0 ? mats.dataFileSheetMat : mats.parchment);
    sheet.position.set(-0.04 + i * 0.06, 0.19 + i * 0.02, -0.02 - i * 0.06);
    sheet.rotation.z = (i === 0 ? -0.1 : 0.12);
    sheet.rotation.x = -0.18;
    p1.add(sheet);
  }
  // API ingest funnel cone (right)
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.07, 0.24, 18), mats.titanium);
  funnel.position.set(0.56, 0.18, 0.02);
  const funnelRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 8, 24), mats.amberGlow);
  funnelRing.rotation.x = Math.PI / 2;
  funnelRing.position.set(0.56, 0.30, 0.02);
  const funnelPad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 16), mats.amberGlow);
  funnelPad.position.set(0.56, 0.03, 0.02);
  p1.add(funnel, funnelRing, funnelPad);

  // ------------------------------------------------------------------
  // STAGE 02 PROP: CLEAN & ETL (Twin spinning gears + purifier sieve bars)
  // ------------------------------------------------------------------
  const p2 = propGroups[1];
  const gearLeft = makeMiniGear(0.19, 0.065, 8, mats.titanium, mats.cyanGlow);
  gearLeft.position.set(-0.46, 0.21, -0.02);
  const gearRight = makeMiniGear(0.14, 0.065, 6, mats.copper, mats.cyanGlow);
  gearRight.position.set(-0.14, 0.26, 0.01);
  p2.add(gearLeft, gearRight);
  spinners.push({ object: gearLeft, axis: 'z', speed: 1.05 });
  spinners.push({ object: gearRight, axis: 'z', speed: -1.4 });

  // Mini filter sieve frame & purified glowing cubes exiting right
  const sieveFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.30, 0.05), mats.robotGunmetal);
  sieveFrame.position.set(0.36, 0.18, -0.08);
  p2.add(sieveFrame);
  for (let b = 0; b < 3; b++) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.026, 0.07), mats.cyanGlow);
    rail.position.set(0.36, 0.10 + b * 0.08, -0.08);
    p2.add(rail);
  }
  const cleanTokens: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.085), k === 1 ? mats.tealGlow : mats.cyanGlow);
    cube.position.set(0.24 + k * 0.14, 0.09, 0.14);
    p2.add(cube);
    cleanTokens.push(cube);
  }

  // ------------------------------------------------------------------
  // STAGE 03 PROP: EDA & FEATURES (Mini scatter console + 3D bars + lens)
  // ------------------------------------------------------------------
  const p3 = propGroups[2];
  const edaFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.50, 0.05), mats.robotGunmetal);
  edaFrame.position.set(0.04, 0.27, -0.14);
  const edaScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.44), mats.edaMiniScreenMat);
  edaScreen.position.set(0.04, 0.27, -0.11);
  p3.add(edaFrame, edaScreen);

  // Ascending miniature feature bars (left-front)
  const edaBars: THREE.Mesh[] = [];
  const edaBarBase = [0.14, 0.24, 0.18, 0.30];
  edaBarBase.forEach((h, i) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 1.0, 0.068),
      i === 3 ? mats.amberGlow : i % 2 === 0 ? mats.tealGlow : mats.cyanGlow
    );
    bar.position.set(-0.66 + i * 0.095, h * 0.5, 0.10);
    bar.scale.y = h;
    p3.add(bar);
    edaBars.push(bar);
  });

  // Mini magnifying lens ring (right-front)
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.64, 0.21, 0.08);
  lensGroup.rotation.z = -0.35;
  const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 10, 24), mats.titanium);
  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), mats.sapphireGlass);
  const lensHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.18, 10), mats.copper);
  lensHandle.position.y = -0.20;
  lensGroup.add(lensRim, lensGlass, lensHandle);
  p3.add(lensGroup);

  // ------------------------------------------------------------------
  // STAGE 04 PROP: ML & GENAI (3-layer Neural Lattice + Orbital Rings + Diamond Core)
  // ------------------------------------------------------------------
  const p4 = propGroups[3];
  const nnGroup = new THREE.Group();
  nnGroup.position.set(-0.08, 0.26, -0.02);
  const layerXs = [-0.46, 0.0, 0.46];
  const layerYs = [
    [-0.12, 0.0, 0.12],
    [-0.16, -0.055, 0.055, 0.16],
    [-0.08, 0.08],
  ];
  const layerMats = [mats.cyanGlow, mats.gold, mats.emeraldGlow];
  const nodeGeo = new THREE.SphereGeometry(0.048, 14, 12);
  const layerPts: THREE.Vector3[][] = [];

  layerXs.forEach((lx, li) => {
    const pts: THREE.Vector3[] = [];
    layerYs[li].forEach((ly) => {
      const pos = new THREE.Vector3(lx, ly, (li === 1 ? 0.04 : -0.02));
      const n = new THREE.Mesh(nodeGeo, layerMats[li]);
      n.position.copy(pos);
      nnGroup.add(n);
      pts.push(pos);
    });
    layerPts.push(pts);
  });
  for (let l = 0; l < layerPts.length - 1; l++) {
    layerPts[l].forEach((a) => {
      layerPts[l + 1].forEach((b) => {
        nnGroup.add(makeFilament(a, b, 0.009, mats.titanium));
      });
    });
  }
  p4.add(nnGroup);

  // Spinning golden AI core ring + faceted crystal diamond kept cleanly inside Stage 04 bounds
  const aiCore = new THREE.Group();
  aiCore.position.set(0.54, 0.25, -0.02);
  const coreDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), mats.gold);
  coreDiamond.scale.set(0.95, 1.25, 0.95);
  const coreOrbitA = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 28), mats.amberGlow);
  coreOrbitA.rotation.x = Math.PI * 0.36;
  const coreOrbitB = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.011, 8, 28), mats.cyanGlow);
  coreOrbitB.rotation.y = Math.PI * 0.4;
  aiCore.add(coreDiamond, coreOrbitA, coreOrbitB);
  p4.add(aiCore);
  spinners.push({ object: aiCore, axis: 'y', speed: 0.95 });

  // ------------------------------------------------------------------
  // STAGE 05 PROP: SHIP & MONITOR (Live Prod Monitor + Signal Spire + Radar)
  // ------------------------------------------------------------------
  const p5 = propGroups[4];
  const monFrame = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.49, 0.055), mats.robotGunmetal);
  monFrame.position.set(-0.08, 0.27, -0.10);
  const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.43), mats.deployMiniScreenMat);
  monScreen.position.set(-0.08, 0.27, -0.07);
  p5.add(monFrame, monScreen);

  // Upward broadcast signal beacon (right)
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.08, 16), mats.titanium);
  spireBase.position.set(0.56, 0.04, 0.02);
  const spireMast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.42, 12), mats.titanium);
  spireMast.position.set(0.56, 0.28, 0.02);
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mats.emeraldGlow);
  beaconOrb.position.set(0.56, 0.51, 0.02);
  const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 8, 28), mats.emeraldGlow);
  beaconRing.rotation.x = Math.PI / 2;
  beaconRing.position.set(0.56, 0.51, 0.02);
  p5.add(spireBase, spireMast, beaconOrb, beaconRing);

  // Mini drift-monitor gauge pod (left-front)
  const gaugePod = new THREE.Group();
  gaugePod.position.set(-0.62, 0.18, 0.12);
  const gaugeHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 18), mats.copper);
  gaugeHousing.rotation.x = Math.PI / 2;
  const gaugeRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 8, 22), mats.emeraldGlow);
  gaugeRing.position.z = 0.03;
  gaugePod.add(gaugeHousing, gaugeRing);
  p5.add(gaugePod);

  // ------------------------------------------------------------------
  // RIGHT-SIDE UPWARD DATA PIPELINE BUS (01 -> 02 -> 03 -> 04 -> 05)
  // ------------------------------------------------------------------
  const upCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.20, -1.30, 0.12),
    new THREE.Vector3(1.24, -0.60, 0.04),
    new THREE.Vector3(1.18, 0.14, 0.08),
    new THREE.Vector3(1.10, 0.88, 0.04),
    new THREE.Vector3(1.00, 1.60, 0.08),
  ]);
  const upCore = new THREE.Mesh(new THREE.TubeGeometry(upCurve, 44, 0.024, 10, false), mats.cyanGlow);
  const upSleeve = new THREE.Mesh(new THREE.TubeGeometry(upCurve, 44, 0.03, 12, false), mats.sapphireGlass);
  upSleeve.renderOrder = 2;
  root.add(upCore, upSleeve);

  // Side entry/exit connector stubs linking bus cleanly to every stage rim
  stageSpecs.forEach((spec, idx) => {
    const t = idx / (stageSpecs.length - 1);
    const pt = upCurve.getPoint(t);
    const stub = makeFilament(
      new THREE.Vector3(spec.w * 0.5, spec.y, 0.06),
      new THREE.Vector3(pt.x, spec.y, pt.z),
      0.018,
      mats.titanium
    );
    root.add(stub);
  });

  // Upward chevron arrow at top entry of Stage 05
  const upArrow = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.12, 12), mats.emeraldGlow);
  upArrow.position.set(1.00, 1.66, 0.08);
  upArrow.rotation.z = 0.25;
  root.add(upArrow);

  // Traveling glowing upward data packets (raw amber -> clean cyan -> insight emerald)
  const upPackets: THREE.Mesh[] = [];
  const upPacketMats = [mats.amberGlow, mats.cyanGlow, mats.tealGlow, mats.gold, mats.emeraldGlow, mats.cyanGlow];
  for (let i = 0; i < 6; i++) {
    const pkt = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.10, 0.085), upPacketMats[i]);
    root.add(pkt);
    upPackets.push(pkt);
  }

  // ------------------------------------------------------------------
  // LEFT-SIDE CLOSED-LOOP FEEDBACK / RETRAIN CONDUIT (05 -> 01)
  // ------------------------------------------------------------------
  const fbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 1.60, 0.08),
    new THREE.Vector3(-1.26, 1.18, 0.08),
    new THREE.Vector3(-1.36, 0.12, 0.12),
    new THREE.Vector3(-1.28, -0.96, 0.12),
    new THREE.Vector3(-1.08, -1.32, 0.12),
  ]);
  const fbCore = new THREE.Mesh(new THREE.TubeGeometry(fbCurve, 44, 0.022, 10, false), mats.emeraldGlow);
  const fbSleeve = new THREE.Mesh(new THREE.TubeGeometry(fbCurve, 44, 0.028, 12, false), mats.sapphireGlass);
  fbSleeve.renderOrder = 2;
  const fbArrow = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.12, 12), mats.amberGlow);
  fbArrow.position.set(-1.10, -1.31, 0.12);
  fbArrow.rotation.z = -Math.PI * 0.62;
  root.add(fbCore, fbSleeve, fbArrow);

  // Crisp angled "FEEDBACK / ↻ RETRAIN" badge right beside the left loop midpoint
  const fbBadge = new THREE.Group();
  fbBadge.position.set(-1.36, 0.12, 0.24);
  fbBadge.rotation.y = 0.24;
  const fbBack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.03), mats.robotGunmetal);
  const fbFace = new THREE.Mesh(new THREE.PlaneGeometry(0.70, 0.25), mats.feedbackLoopMat);
  fbFace.position.z = 0.018;
  fbBadge.add(fbBack, fbFace);
  root.add(fbBadge);
  registerExplode(explodable, fbBadge, -0.04, 0.0, 0.14);

  // Traveling emerald feedback / drift-check orbs looping back down to Raw Data
  const fbOrbs: THREE.Mesh[] = [];
  const fbOrbGeo = new THREE.OctahedronGeometry(0.058, 0);
  for (let i = 0; i < 4; i++) {
    const orb = new THREE.Mesh(fbOrbGeo, i % 2 === 0 ? mats.emeraldGlow : mats.gold);
    root.add(orb);
    fbOrbs.push(orb);
  }

  return {
    id: 'skills',
    root,
    explodable,
    spinners,
    animate: (elapsed) => {
      // Animate upward data stream packets (01 -> 05)
      for (let i = 0; i < upPackets.length; i++) {
        const t = (elapsed * 0.24 + i / upPackets.length) % 1;
        upCurve.getPoint(t, _dmPos);
        upCurve.getTangent(t, _dmTan);
        upPackets[i].position.copy(_dmPos);
        upPackets[i].quaternion.setFromUnitVectors(_dmUp, _dmTan);
        upPackets[i].rotateY(elapsed * 1.4 + i);
      }

      // Animate downward feedback / retrain loop orbs (05 -> 01)
      for (let i = 0; i < fbOrbs.length; i++) {
        const t = (elapsed * 0.2 + i / fbOrbs.length) % 1;
        fbCurve.getPoint(t, _dmPos);
        fbOrbs[i].position.copy(_dmPos);
        fbOrbs[i].rotation.y = elapsed * 2.1 + i;
      }

      // Gentle breathing on Stage 03 EDA bars
      for (let i = 0; i < edaBars.length; i++) {
        const h = edaBarBase[i] + Math.sin(elapsed * 2.1 + i * 0.9) * 0.032;
        edaBars[i].scale.y = h;
        edaBars[i].position.y = h * 0.5;
      }

      // Gentle hover bounce on Stage 02 purified tokens
      for (let i = 0; i < cleanTokens.length; i++) {
        cleanTokens[i].position.y = 0.09 + Math.sin(elapsed * 2.4 + i * 1.1) * 0.018;
      }

      // Pulsing beacon halo ring on Stage 05 Deploy Spire
      const pulse = 1 + ((elapsed * 0.85) % 1) * 0.55;
      beaconRing.scale.set(pulse, pulse, 1);
      beaconRing.position.y = 0.49 + ((elapsed * 0.85) % 1) * 0.08;
    },
  };
}

/**
 * Helper: builds a sculpted 3D origami paper plane oriented along local +Z
 * so lookAt(pos + tangent) flies nose-first cleanly along a message arc.
 */
function makePaperPlaneMesh(
  bodyMat: THREE.Material,
  foldMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Left & right swept wings slightly dihedral-angled upward
  const wingShapeL = new THREE.Shape();
  wingShapeL.moveTo(0, 0);
  wingShapeL.lineTo(-0.18, -0.05);
  wingShapeL.lineTo(-0.04, -0.24);
  wingShapeL.closePath();

  const wingGeoL = new THREE.ExtrudeGeometry(wingShapeL, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  // Lay flat on XZ with nose pointing +Z
  wingGeoL.rotateX(Math.PI / 2);
  wingGeoL.rotateZ(0.26);
  const wingL = new THREE.Mesh(wingGeoL, bodyMat);
  wingL.position.set(0, 0.005, 0.13);
  g.add(wingL);

  const wingShapeR = new THREE.Shape();
  wingShapeR.moveTo(0, 0);
  wingShapeR.lineTo(0.18, -0.05);
  wingShapeR.lineTo(0.04, -0.24);
  wingShapeR.closePath();

  const wingGeoR = new THREE.ExtrudeGeometry(wingShapeR, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  wingGeoR.rotateX(Math.PI / 2);
  wingGeoR.rotateZ(-0.26);
  const wingR = new THREE.Mesh(wingGeoR, bodyMat);
  wingR.position.set(0, 0.005, 0.13);
  g.add(wingR);

  // Center fuselage keel dropped down slightly for crisp origami silhouette
  const keelShape = new THREE.Shape();
  keelShape.moveTo(0, 0);
  keelShape.lineTo(0.072, -0.23);
  keelShape.lineTo(0, -0.2);
  keelShape.closePath();

  const keelGeo = new THREE.ExtrudeGeometry(keelShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  keelGeo.center();
  keelGeo.rotateY(Math.PI / 2);
  const keel = new THREE.Mesh(keelGeo, foldMat);
  keel.position.set(0, -0.025, 0.015);
  g.add(keel);

  // Glowing accent strip along tail spine
  const tailBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.016, 0.09), trimMat);
  tailBeacon.position.set(0, 0.012, -0.06);
  g.add(tailBeacon);

  return g;
}

/**
 * Helper: creates a crisp 3D beveled chat-bubble chip with a tiny lower corner tail.
 */
function makeSpeechBubbleShape(w: number, h: number, r: number, tailSide: 'left' | 'right'): THREE.Shape {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);

  if (tailSide === 'left') {
    s.lineTo(-hw + w * 0.24, -hh);
    s.lineTo(-hw + w * 0.12, -hh - h * 0.28);
    s.lineTo(-hw + w * 0.36, -hh);
  } else {
    s.lineTo(hw - w * 0.36, -hh);
    s.lineTo(hw - w * 0.12, -hh - h * 0.28);
    s.lineTo(hw - w * 0.24, -hh);
  }

  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/**
 * 6. CONTACT — Twin-Phone Live Message Relay Diorama
 * Two beveled smartphones (YOU ↔ ABHISEK · IN) exchanging 3D origami paper planes,
 * glowing reply chat bubbles, and a floating animated typing speech bubble.
 */
function buildMessageRelayModel(mats: MaterialLib): HardwareRig {
  const root = new THREE.Group();
  const explodable: ExplodablePart[] = [];
  const spinners: SpinnerPart[] = [];

  // Weighted chamfered base plinth anchoring both phones
  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, -1.04, 0.04);

  const plinthGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.16, 1.18, 0.18), {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  plinthGeo.center();
  plinthGeo.rotateX(Math.PI / 2);
  const plinthSlab = new THREE.Mesh(plinthGeo, mats.robotGunmetal);
  plinthGroup.add(plinthSlab);

  const trimGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.04, 1.06, 0.15), {
    depth: 0.022,
    bevelEnabled: false,
  });
  trimGeo.center();
  trimGeo.rotateX(Math.PI / 2);
  const plinthTrim = new THREE.Mesh(trimGeo, mats.copper);
  plinthTrim.position.y = 0.072;
  plinthGroup.add(plinthTrim);

  // Inner matte surface deck so the plinth looks layered and glare-free
  const deckGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(2.96, 0.98, 0.13), {
    depth: 0.02,
    bevelEnabled: false,
  });
  deckGeo.center();
  deckGeo.rotateX(Math.PI / 2);
  const plinthDeck = new THREE.Mesh(deckGeo, mats.slateMatte);
  plinthDeck.position.y = 0.084;
  plinthGroup.add(plinthDeck);

  // Subtle floor link trace between left and right contact pads
  const linkRail = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.018, 0.055), mats.titanium);
  linkRail.position.set(0, 0.098, 0.02);
  plinthGroup.add(linkRail);

  const linkCore = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.022, 0.02), mats.cyanGlow);
  linkCore.position.set(0, 0.104, 0.02);
  plinthGroup.add(linkCore);

  const centerNode = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.032, 6), mats.titanium);
  centerNode.position.set(0, 0.106, 0.02);
  plinthGroup.add(centerNode);

  // Left amber & right emerald contact pad rings on the plinth
  const leftPad = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 10, 32), mats.amberGlow);
  leftPad.rotation.x = Math.PI / 2;
  leftPad.position.set(-0.98, 0.098, 0.02);
  plinthGroup.add(leftPad);

  const rightPad = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 10, 32), mats.emeraldGlow);
  rightPad.rotation.x = Math.PI / 2;
  rightPad.position.set(0.98, 0.098, 0.02);
  plinthGroup.add(rightPad);

  root.add(plinthGroup);
  registerExplode(explodable, plinthGroup, 0, -0.22, 0);

  // Helper to construct each beveled smartphone with explodable screen & stand cradle
  const buildPhoneUnit = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    screenMat: THREE.Material,
    accentMat: THREE.Material,
    sideSign: -1 | 1,
    explodeX: number,
    explodeY: number
  ) => {
    const unit = new THREE.Group();
    unit.position.set(x, y, z);
    unit.rotation.y = rotY;
    unit.rotation.x = -0.04;

    // Outer metallic titanium frame
    const chassisGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.88, 1.42, 0.105), {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
    chassisGeo.center();
    const chassis = new THREE.Mesh(chassisGeo, mats.titanium);
    unit.add(chassis);

    // Dark recessed front bezel surrounding the screen
    const bezelGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(0.82, 1.35, 0.085), {
      depth: 0.024,
      bevelEnabled: false,
    });
    bezelGeo.center();
    const bezel = new THREE.Mesh(bezelGeo, mats.robotGunmetal);
    bezel.position.z = 0.046;
    unit.add(bezel);

    // Rear accent stripe along the back face so side rotations read cleanly
    const backGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.018), accentMat);
    backGlow.position.set(sideSign * 0.24, 0, -0.056);
    unit.add(backGlow);

    // Side hardware buttons
    const volBtn = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.22, 0.036), mats.anodizedDark);
    volBtn.position.set(sideSign * 0.458, 0.22, 0);
    unit.add(volBtn);

    const pwrBtn = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.12, 0.036), accentMat);
    pwrBtn.position.set(-sideSign * 0.458, 0.14, 0);
    unit.add(pwrBtn);

    // Dynamic island / speaker pill above screen
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.018), mats.anodizedDark);
    notch.position.set(0, 0.615, 0.068);
    unit.add(notch);

    // Matte glare-free front screen (384×640 => exact 0.6 aspect ratio: 0.76 × 1.267)
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.267), screenMat);
    screen.position.z = 0.061;
    unit.add(screen);
    registerExplode(explodable, screen, 0, 0.02, 0.34);

    // Subtle colored hairline trim frame around screen edge
    const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 1.27, 0.014), accentMat);
    edgeL.position.set(-0.388, 0, 0.06);
    unit.add(edgeL);
    const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.014, 1.27, 0.014), accentMat);
    edgeR.position.set(0.388, 0, 0.06);
    unit.add(edgeR);

    // Stand cradle connecting phone bottom down into the plinth top
    const bottomY = y - 0.725;
    const plinthTopY = -0.94;
    const stemLen = Math.max(0.08, bottomY - plinthTopY);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.105, stemLen + 0.06, 20),
      mats.anodizedDark
    );
    stem.position.set(0, -0.71 - stemLen / 2, -0.02);
    unit.add(stem);

    root.add(unit);
    registerExplode(explodable, unit, explodeX, explodeY, -0.06);
    return unit;
  };

  // Left Phone: YOU (Sender)
  buildPhoneUnit(-0.98, -0.05, 0.06, 0.26, mats.senderScreenMat, mats.amberGlow, -1, -0.08, 0.04);

  // Right Phone: ABHISEK · IN (Recipient)
  const rightPhone = buildPhoneUnit(
    0.98,
    0.06,
    0.04,
    -0.26,
    mats.receiverScreenMat,
    mats.emeraldGlow,
    1,
    0.08,
    0.08
  );

  // Pulsing emerald notification badge halo perched at top-right shoulder of Abhisek's phone
  const notifGroup = new THREE.Group();
  notifGroup.position.set(0.42, 0.70, 0.08);
  const notifDot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 14), mats.emeraldGlow);
  notifGroup.add(notifDot);
  const notifHalo = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 10, 28), mats.emeraldGlow);
  notifGroup.add(notifHalo);
  rightPhone.add(notifGroup);

  // Front pedestal nameplates aligned flush along the plinth front lip (256×76 => ~3.368 ratio)
  const youTagGeo = new THREE.BoxGeometry(0.84, 0.249, 0.032);
  const youTagBody = new THREE.Mesh(youTagGeo, mats.robotGunmetal);
  youTagBody.position.set(-0.98, -0.84, 0.42);
  youTagBody.rotation.x = -0.32;
  youTagBody.rotation.y = 0.14;
  const youTagFace = new THREE.Mesh(new THREE.PlaneGeometry(0.81, 0.236), mats.contactTagYouMat);
  youTagFace.position.z = 0.018;
  youTagBody.add(youTagFace);
  root.add(youTagBody);
  registerExplode(explodable, youTagBody, -0.04, -0.08, 0.26);

  const abhisekTagBody = new THREE.Mesh(youTagGeo.clone(), mats.robotGunmetal);
  abhisekTagBody.position.set(0.98, -0.84, 0.42);
  abhisekTagBody.rotation.x = -0.32;
  abhisekTagBody.rotation.y = -0.14;
  const abhisekTagFace = new THREE.Mesh(new THREE.PlaneGeometry(0.81, 0.236), mats.contactTagAbhisekMat);
  abhisekTagFace.position.z = 0.018;
  abhisekTagBody.add(abhisekTagFace);
  root.add(abhisekTagBody);
  registerExplode(explodable, abhisekTagBody, 0.04, -0.08, 0.26);

  // Centerpiece floating 3D Typing Speech Bubble with 3 sequential bobbing dots
  const bubbleGroup = new THREE.Group();
  bubbleGroup.position.set(0, 0.28, 0.06);
  const bubbleFloat = new THREE.Group();
  bubbleGroup.add(bubbleFloat);

  const bubbleOuterGeo = new THREE.ExtrudeGeometry(makeSpeechBubbleShape(0.74, 0.36, 0.10, 'left'), {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  bubbleOuterGeo.center();
  const bubbleRim = new THREE.Mesh(bubbleOuterGeo, mats.titanium);
  bubbleFloat.add(bubbleRim);

  const bubbleFaceGeo = new THREE.ExtrudeGeometry(makeSpeechBubbleShape(0.67, 0.295, 0.085, 'left'), {
    depth: 0.024,
    bevelEnabled: false,
  });
  bubbleFaceGeo.center();
  const bubbleFace = new THREE.Mesh(bubbleFaceGeo, mats.slateMatte);
  bubbleFace.position.z = 0.056;
  bubbleFloat.add(bubbleFace);

  const typingDotGeo = new THREE.SphereGeometry(0.042, 16, 12);
  const typingDots: THREE.Mesh[] = [
    new THREE.Mesh(typingDotGeo, mats.amberGlow),
    new THREE.Mesh(typingDotGeo, mats.cyanGlow),
    new THREE.Mesh(typingDotGeo, mats.emeraldGlow),
  ];
  typingDots.forEach((dot, i) => {
    dot.position.set((i - 1) * 0.165, 0.02, 0.095);
    bubbleFloat.add(dot);
  });

  root.add(bubbleGroup);
  registerExplode(explodable, bubbleGroup, 0, 0.06, 0.28);

  // Upper Outbound Message Arc (Amber: YOU -> ABHISEK) carrying 3D paper planes + chat chip
  const outboundCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.42, 0.14),
    new THREE.Vector3(-0.24, 1.06, 0.22),
    new THREE.Vector3(0.24, 1.12, 0.18),
    new THREE.Vector3(0.56, 0.54, 0.12),
  ]);
  const outboundGroup = new THREE.Group();
  const outboundCore = new THREE.Mesh(
    new THREE.TubeGeometry(outboundCurve, 44, 0.019, 10, false),
    mats.amberGlow
  );
  outboundGroup.add(outboundCore);
  const outboundSleeve = new THREE.Mesh(
    new THREE.TubeGeometry(outboundCurve, 44, 0.03, 10, false),
    mats.sapphireGlass
  );
  outboundGroup.add(outboundSleeve);

  const paperPlanes = [
    makePaperPlaneMesh(mats.parchment, mats.titanium, mats.amberGlow),
    makePaperPlaneMesh(mats.parchment, mats.titanium, mats.cyanGlow),
  ];
  paperPlanes.forEach((p) => outboundGroup.add(p));

  const outChipGeo = new THREE.ExtrudeGeometry(makeSpeechBubbleShape(0.22, 0.14, 0.04, 'left'), {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  outChipGeo.center();
  const outChip = new THREE.Mesh(outChipGeo, mats.amberGlow);
  outboundGroup.add(outChip);

  root.add(outboundGroup);
  registerExplode(explodable, outboundGroup, 0, 0.30, 0.18);

  // Lower Reply Arc (Emerald: ABHISEK -> YOU) carrying glowing emerald chat bubbles
  const replyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, -0.26, 0.16),
    new THREE.Vector3(0.20, -0.58, 0.26),
    new THREE.Vector3(-0.20, -0.60, 0.26),
    new THREE.Vector3(-0.56, -0.32, 0.16),
  ]);
  const replyGroup = new THREE.Group();
  const replyCore = new THREE.Mesh(
    new THREE.TubeGeometry(replyCurve, 40, 0.019, 10, false),
    mats.emeraldGlow
  );
  replyGroup.add(replyCore);
  const replySleeve = new THREE.Mesh(
    new THREE.TubeGeometry(replyCurve, 40, 0.03, 10, false),
    mats.sapphireGlass
  );
  replyGroup.add(replySleeve);

  const replyChipGeo = new THREE.ExtrudeGeometry(makeSpeechBubbleShape(0.24, 0.15, 0.045, 'right'), {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  replyChipGeo.center();
  const replyChips = [
    new THREE.Mesh(replyChipGeo, mats.emeraldGlow),
    new THREE.Mesh(replyChipGeo, mats.cyanGlow),
  ];
  replyChips.forEach((chip) => replyGroup.add(chip));

  root.add(replyGroup);
  registerExplode(explodable, replyGroup, 0, -0.14, 0.22);

  return {
    id: 'contact',
    root,
    explodable,
    spinners,
    animate: (elapsed) => {
      // Gentle bob on floating typing speech bubble + sequential "···" dot wave
      bubbleFloat.position.y = Math.sin(elapsed * 2.1) * 0.038;
      for (let i = 0; i < typingDots.length; i++) {
        const wave = Math.sin(elapsed * 4.2 - i * 0.95);
        typingDots[i].position.y = 0.02 + Math.max(0, wave) * 0.046;
        const s = 0.88 + Math.max(0, wave) * 0.34;
        typingDots[i].scale.setScalar(s);
      }

      // Pulsing emerald notification ring on Abhisek's phone
      const pulse = (elapsed * 0.85) % 1;
      notifHalo.scale.setScalar(0.76 + pulse * 0.58);
      notifDot.scale.setScalar(0.92 + Math.sin(elapsed * 4.0) * 0.12);

      // Fly sculpted 3D paper planes left -> right along outbound arc (zero GC)
      for (let i = 0; i < paperPlanes.length; i++) {
        const t = (elapsed * 0.30 + i * 0.5) % 1;
        outboundCurve.getPointAt(t, _dmPos);
        outboundCurve.getTangentAt(t, _dmTan);
        const plane = paperPlanes[i];
        plane.position.copy(_dmPos);
        plane.up.copy(_dmUp);
        _dmTan.add(_dmPos);
        plane.lookAt(_dmTan);
        const fade = Math.sin(t * Math.PI);
        plane.scale.setScalar(0.84 + fade * 0.46);
      }

      // Outbound amber message chip offset between the planes
      const tc = (elapsed * 0.30 + 0.25) % 1;
      outboundCurve.getPointAt(tc, _dmPos);
      outChip.position.copy(_dmPos);
      outChip.scale.setScalar(0.78 + Math.sin(tc * Math.PI) * 0.32);

      // Reply chat bubbles riding right -> left along lower emerald arc
      for (let i = 0; i < replyChips.length; i++) {
        const tr = (elapsed * 0.38 + i * 0.5) % 1;
        replyCurve.getPointAt(tr, _dmPos);
        const chip = replyChips[i];
        chip.position.copy(_dmPos);
        chip.position.z += 0.025;
        chip.scale.setScalar(0.70 + Math.sin(tr * Math.PI) * 0.34);
        chip.rotation.z = Math.sin(elapsed * 3.0 + i) * 0.09;
      }
    },
  };
}

export function buildAllHardwareModels(mats: MaterialLib): Record<ChapterId, HardwareRig> {
  return {
    core: buildHeroRobotModel(mats),
    datamind: buildDataPipelineModel(mats),
    attorney: buildLegalOcrModel(mats),
    experience: buildCareerStepsModel(mats),
    skills: buildDataLifecycleModel(mats),
    contact: buildMessageRelayModel(mats),
  };
}
