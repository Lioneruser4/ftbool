import * as THREE from 'three';
import {
  BALL_RADIUS,
  GOAL_DEPTH,
  GOAL_HEIGHT,
  GOAL_WIDTH,
  PITCH_LENGTH,
  PITCH_WIDTH,
} from './rules';
import {
  createAdBoardTexture,
  createGrassBumpTexture,
  createHumanFaceTexture,
  createJerseyTorsoTexture,
  createPitchTexture,
  createSoccerBallTexture,
} from './textures';
import { CustomTeamConfig, PlayerRole, PlayerSim } from './types';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  contactShadow: THREE.Mesh;
  activeRing: THREE.Mesh;
  dirArrow: THREE.Mesh;
  disposables: Array<{ dispose: () => void }>;
}

const SKIN_TONES = ['#ebb894', '#dba27a', '#c6885b', '#8f5934', '#f0c4a4'];
const HAIR_COLORS = ['#18181b', '#3b2618', '#5c3a21', '#9a7138', '#27272a'];

interface SharedPlayerGeos {
  shadow: THREE.CircleGeometry;
  ring: THREE.RingGeometry;
  arrow: THREE.ShapeGeometry;
  pelvis: THREE.CapsuleGeometry;
  torso: THREE.LatheGeometry;
  collar: THREE.TorusGeometry;
  neck: THREE.CylinderGeometry;
  head: THREE.LatheGeometry;
  hairShort: THREE.SphereGeometry;
  hairSweep: THREE.BoxGeometry;
  nose: THREE.ConeGeometry;
  ear: THREE.SphereGeometry;
  deltoid: THREE.SphereGeometry;
  sleeve: THREE.CylinderGeometry;
  bicep: THREE.LatheGeometry;
  elbowCap: THREE.SphereGeometry;
  forearm: THREE.LatheGeometry;
  hand: THREE.SphereGeometry;
  shortsLeg: THREE.CylinderGeometry;
  quad: THREE.LatheGeometry;
  kneeCap: THREE.SphereGeometry;
  calfUpper: THREE.LatheGeometry;
  sock: THREE.LatheGeometry;
  sockBand: THREE.CylinderGeometry;
  bootUpper: THREE.CapsuleGeometry;
  sole: THREE.BoxGeometry;
}

let sharedPlayerGeos: SharedPlayerGeos | null = null;

function getSharedPlayerGeos(): SharedPlayerGeos {
  if (sharedPlayerGeos) return sharedPlayerGeos;

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0.24, 0);
  arrowShape.lineTo(-0.08, -0.13);
  arrowShape.lineTo(-0.08, 0.13);
  arrowShape.closePath();

  // Athletic V-taper human torso profile
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.132, 0.15),
    new THREE.Vector2(0.165, 0.34),
    new THREE.Vector2(0.184, 0.47),
    new THREE.Vector2(0.115, 0.54),
    new THREE.Vector2(0.062, 0.56),
  ];

  // Anatomical sculpted cranium & tapered jawline (chin -> cheek -> brow -> crown)
  const headProfile = [
    new THREE.Vector2(0.005, 0.085), // chin bottom
    new THREE.Vector2(0.072, 0.108), // jaw line
    new THREE.Vector2(0.108, 0.155), // lower cheek
    new THREE.Vector2(0.122, 0.215), // cheekbones / brow
    new THREE.Vector2(0.118, 0.275), // forehead / temple
    new THREE.Vector2(0.09, 0.325),  // upper skull
    new THREE.Vector2(0.01, 0.345),  // crown
  ];

  // Muscular athletic thigh profile
  const quadProfile = [
    new THREE.Vector2(0.052, -0.43),
    new THREE.Vector2(0.061, -0.35),
    new THREE.Vector2(0.073, -0.25),
    new THREE.Vector2(0.076, -0.18),
  ];

  // Upper calf + shin profile
  const calfUpperProfile = [
    new THREE.Vector2(0.054, -0.10),
    new THREE.Vector2(0.057, -0.05),
    new THREE.Vector2(0.051, 0.0),
  ];

  // Athletic sock calf contour down to ankle
  const sockProfile = [
    new THREE.Vector2(0.034, -0.40),
    new THREE.Vector2(0.041, -0.30),
    new THREE.Vector2(0.058, -0.19),
    new THREE.Vector2(0.055, -0.09),
  ];

  // Sculpted upper arm & forearm taper
  const bicepProfile = [
    new THREE.Vector2(0.037, -0.27),
    new THREE.Vector2(0.044, -0.21),
    new THREE.Vector2(0.046, -0.15),
  ];

  const forearmProfile = [
    new THREE.Vector2(0.027, -0.24),
    new THREE.Vector2(0.033, -0.14),
    new THREE.Vector2(0.04, -0.04),
    new THREE.Vector2(0.036, 0.0),
  ];

  sharedPlayerGeos = {
    shadow: new THREE.CircleGeometry(0.56, 16),
    ring: new THREE.RingGeometry(0.56, 0.7, 24),
    arrow: new THREE.ShapeGeometry(arrowShape),
    pelvis: new THREE.CapsuleGeometry(0.142, 0.14, 4, 10),
    torso: new THREE.LatheGeometry(torsoProfile, 14),
    collar: new THREE.TorusGeometry(0.088, 0.016, 6, 12),
    neck: new THREE.CylinderGeometry(0.054, 0.066, 0.12, 10),
    head: new THREE.LatheGeometry(headProfile, 16),
    hairShort: new THREE.SphereGeometry(0.128, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairSweep: new THREE.BoxGeometry(0.15, 0.055, 0.17),
    nose: new THREE.ConeGeometry(0.016, 0.04, 5),
    ear: new THREE.SphereGeometry(0.022, 6, 6),
    deltoid: new THREE.SphereGeometry(0.056, 8, 8),
    sleeve: new THREE.CylinderGeometry(0.056, 0.047, 0.16, 10),
    bicep: new THREE.LatheGeometry(bicepProfile, 10),
    elbowCap: new THREE.SphereGeometry(0.036, 8, 6),
    forearm: new THREE.LatheGeometry(forearmProfile, 10),
    hand: new THREE.SphereGeometry(0.041, 8, 6),
    shortsLeg: new THREE.CylinderGeometry(0.083, 0.076, 0.23, 10),
    quad: new THREE.LatheGeometry(quadProfile, 10),
    kneeCap: new THREE.SphereGeometry(0.052, 8, 8),
    calfUpper: new THREE.LatheGeometry(calfUpperProfile, 10),
    sock: new THREE.LatheGeometry(sockProfile, 10),
    sockBand: new THREE.CylinderGeometry(0.057, 0.056, 0.042, 10),
    bootUpper: new THREE.CapsuleGeometry(0.044, 0.15, 4, 8),
    sole: new THREE.BoxGeometry(0.22, 0.02, 0.082),
  };

  return sharedPlayerGeos;
}

export function createPlayerRig(
  teamConfig: CustomTeamConfig,
  playerNumber: number,
  role: PlayerRole,
  shadowTexture: THREE.Texture,
  seedIndex: number,
  castShadows = true,
): PlayerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const geos = getSharedPlayerGeos();
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isGk = role === 'gk';
  const jerseyColor = isGk ? teamConfig.gkColor : teamConfig.primaryColor;
  const trimColor = teamConfig.secondaryColor;
  const skinColor = SKIN_TONES[seedIndex % SKIN_TONES.length];
  const hairColor = HAIR_COLORS[(seedIndex * 3) % HAIR_COLORS.length];
  const hasBeard = seedIndex % 2 === 1;
  const hairStyle = seedIndex % 3;

  const jerseyTex = createJerseyTorsoTexture(playerNumber, jerseyColor, trimColor);
  const torsoMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.68,
    metalness: 0.04,
  });
  const jerseyMat = new THREE.MeshStandardMaterial({
    color: jerseyColor,
    roughness: 0.68,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.52,
    metalness: 0.08,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: isGk ? '#18181b' : teamConfig.shortsColor,
    roughness: 0.74,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.54,
    metalness: 0.02,
  });
  const faceTex = createHumanFaceTexture(skinColor, hairColor, hasBeard);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.54,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.84,
    metalness: 0.05,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: seedIndex % 4 === 0 ? '#f8fafc' : '#111827',
    roughness: 0.28,
    metalness: 0.22,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: jerseyColor,
    roughness: 0.72,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: isGk ? '#f8fafc' : skinColor,
    roughness: 0.45,
  });

  disposables.push(
    jerseyTex,
    torsoMat,
    jerseyMat,
    trimMat,
    shortsMat,
    skinMat,
    faceTex,
    faceMat,
    hairMat,
    bootMat,
    sockMat,
    gloveMat,
  );

  // Ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(geos.shadow, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);
  disposables.push(shadowMat);

  // Active controlled player ring + directional arrow
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#facc15',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const activeRing = new THREE.Mesh(geos.ring, ringMat);
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.025;
  activeRing.visible = false;
  root.add(activeRing);

  const arrowMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const dirArrow = new THREE.Mesh(geos.arrow, arrowMat);
  dirArrow.rotation.x = -Math.PI / 2;
  dirArrow.position.set(0.8, 0.028, 0);
  dirArrow.visible = false;
  bodyPivot.add(dirArrow);
  disposables.push(ringMat, arrowMat);

  // Anatomical Hips / Pelvis (centered at realistic hip height 0.96m)
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  bodyPivot.add(hips);

  const pelvisMesh = new THREE.Mesh(geos.pelvis, shortsMat);
  pelvisMesh.rotation.x = Math.PI / 2;
  pelvisMesh.scale.set(0.86, 1.0, 0.85);
  pelvisMesh.castShadow = castShadows;
  hips.add(pelvisMesh);

  // Sculpted Athletic Torso (LatheGeometry chest + waist taper)
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  const torsoMesh = new THREE.Mesh(geos.torso, torsoMat);
  torsoMesh.scale.set(0.76, 1.0, 1.18);
  torsoMesh.rotation.y = Math.PI / 2;
  torsoMesh.castShadow = castShadows;
  torso.add(torsoMesh);

  // Athletic jersey collar ring
  const collarMesh = new THREE.Mesh(geos.collar, trimMat);
  collarMesh.rotation.x = Math.PI / 2;
  collarMesh.position.y = 0.545;
  torso.add(collarMesh);

  // Anatomical Neck + Sculpted Jaw/Cranium + Ears + Textured Face
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.55;
  torso.add(headGroup);

  const neckMesh = new THREE.Mesh(geos.neck, skinMat);
  neckMesh.position.y = 0.05;
  neckMesh.castShadow = castShadows;
  headGroup.add(neckMesh);

  const headMesh = new THREE.Mesh(geos.head, faceMat);
  headMesh.scale.set(1.04, 1.04, 0.9);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = castShadows;
  headGroup.add(headMesh);

  // Sculpted hair volume on crown & back + style variation
  const hairMesh = new THREE.Mesh(geos.hairShort, hairMat);
  hairMesh.position.set(-0.015, 0.23, 0);
  hairMesh.scale.set(1.0, 1.08, 0.92);
  hairMesh.rotation.z = 0.24;
  headGroup.add(hairMesh);

  if (hairStyle === 1) {
    const quiff = new THREE.Mesh(geos.hairSweep, hairMat);
    quiff.position.set(0.025, 0.34, 0);
    quiff.rotation.z = -0.18;
    headGroup.add(quiff);
  } else if (hairStyle === 2) {
    const fadeTop = new THREE.Mesh(geos.hairSweep, hairMat);
    fadeTop.position.set(-0.005, 0.345, 0);
    fadeTop.scale.set(0.9, 0.85, 0.85);
    headGroup.add(fadeTop);
  }

  // Subtle sculpted nose bridge & ears for realistic side profile
  const noseMesh = new THREE.Mesh(geos.nose, skinMat);
  noseMesh.rotation.z = -Math.PI / 2;
  noseMesh.position.set(0.125, 0.2, 0);
  headGroup.add(noseMesh);

  const earL = new THREE.Mesh(geos.ear, skinMat);
  earL.scale.set(0.7, 1.15, 0.45);
  earL.position.set(-0.012, 0.205, -0.11);
  const earR = new THREE.Mesh(geos.ear, skinMat);
  earR.scale.set(0.7, 1.15, 0.45);
  earR.position.set(-0.012, 0.205, 0.11);
  headGroup.add(earL, earR);

  // Helper to build anatomically tapered arm with shared geometries
  const buildArm = (sideZ: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(0, 0.47, sideZ * 0.22);
    torso.add(shoulder);

    const deltoid = new THREE.Mesh(geos.deltoid, jerseyMat);
    deltoid.castShadow = castShadows;
    shoulder.add(deltoid);

    const sleeveMesh = new THREE.Mesh(geos.sleeve, jerseyMat);
    sleeveMesh.position.y = -0.08;
    sleeveMesh.castShadow = castShadows;
    shoulder.add(sleeveMesh);

    const bicep = new THREE.Mesh(geos.bicep, isGk ? jerseyMat : skinMat);
    shoulder.add(bicep);

    const elbow = new THREE.Group();
    elbow.position.y = -0.275;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(geos.elbowCap, isGk ? jerseyMat : skinMat);
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(geos.forearm, isGk ? jerseyMat : skinMat);
    forearm.castShadow = castShadows;
    elbow.add(forearm);

    const hand = new THREE.Mesh(geos.hand, gloveMat);
    hand.scale.set(0.85, 1.35, 0.55);
    hand.position.y = -0.265;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Helper to build anatomically tapered leg with shared geometries
  const buildLeg = (sideZ: number) => {
    const hip = new THREE.Group();
    hip.position.set(0, -0.02, sideZ * 0.105);
    hips.add(hip);

    const shortsLeg = new THREE.Mesh(geos.shortsLeg, shortsMat);
    shortsLeg.position.y = -0.11;
    shortsLeg.castShadow = castShadows;
    hip.add(shortsLeg);

    const quad = new THREE.Mesh(geos.quad, skinMat);
    quad.castShadow = castShadows;
    hip.add(quad);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(geos.kneeCap, skinMat);
    knee.add(kneeCap);

    const upperCalf = new THREE.Mesh(geos.calfUpper, skinMat);
    knee.add(upperCalf);

    const sock = new THREE.Mesh(geos.sock, sockMat);
    sock.castShadow = castShadows;
    knee.add(sock);

    const sockBand = new THREE.Mesh(geos.sockBand, trimMat);
    sockBand.position.y = -0.105;
    knee.add(sockBand);

    const bootUpper = new THREE.Mesh(geos.bootUpper, bootMat);
    bootUpper.rotation.z = Math.PI / 2;
    bootUpper.scale.set(0.85, 1.0, 0.95);
    bootUpper.position.set(0.052, -0.435, 0);
    bootUpper.castShadow = castShadows;
    knee.add(bootUpper);

    const sole = new THREE.Mesh(geos.sole, trimMat);
    sole.position.set(0.05, -0.472, 0);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    bodyPivot,
    hips,
    torso,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    contactShadow,
    activeRing,
    dirArrow,
    disposables,
  };
}

/**
 * Procedural humanoid kinematics:
 * +X is forward, +Z is right, +Y is up.
 * So swinging a leg forward uses rotation.z > 0, backward uses rotation.z < 0.
 * Bending knee backward (natural stride) uses rotation.z < 0.
 */
export function animatePlayerRig(
  rig: PlayerRig,
  sim: PlayerSim,
  elapsed: number,
  dt: number,
) {
  rig.root.position.set(sim.x, 0, sim.z);
  rig.bodyPivot.position.y = sim.y;
  // Convert XZ heading (vx, vz) to Three.js Y rotation for +X forward model:
  // If facing = atan2(vz, vx), then rotating +X around Y by -facing gives (cos(facing), 0, sin(facing))!
  rig.bodyPivot.rotation.y = -sim.facing;

  rig.activeRing.visible = sim.isHumanControlled;
  rig.dirArrow.visible = sim.isHumanControlled;
  if (sim.isHumanControlled) {
    const colorHex = sim.humanSlot === 2 ? '#38bdf8' : '#facc15';
    (rig.activeRing.material as THREE.MeshBasicMaterial).color.set(colorHex);
    (rig.dirArrow.material as THREE.MeshBasicMaterial).color.set(colorHex);
  }

  // Contact shadow shrinks & softens as player jumps higher
  const airScale = Math.max(0.45, 1 - sim.y * 0.25);
  rig.contactShadow.scale.set(airScale, airScale, 1);
  (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity =
    0.52 * Math.max(0.25, 1 - sim.y * 0.35);

  // Squash & stretch on takeoff and landing
  let scaleY = 1;
  let scaleXZ = 1;
  if (sim.y > 0.08 && sim.vy > 1) {
    scaleY = 1.09;
    scaleXZ = 0.94;
  } else if (sim.landingSquash > 0.01) {
    scaleY = 1 - sim.landingSquash * 0.16;
    scaleXZ = 1 + sim.landingSquash * 0.1;
  }
  rig.bodyPivot.scale.set(scaleXZ, scaleY, scaleXZ);

  const speed = Math.hypot(sim.vx, sim.vz);
  const blend = Math.min(1, dt * 14);
  const lerpAngle = (cur: number, target: number) => cur + (target - cur) * blend;

  // Default target pose
  let hipY = 0.96;
  let torsoRotZ = 0; // forward lean is negative Z rotation (tips +Y toward +X)
  let torsoRotX = 0;
  let torsoRotY = 0;
  let lHipZ = 0;
  let rHipZ = 0;
  let lKneeZ = 0;
  let rKneeZ = 0;
  let lShoZ = 0;
  let rShoZ = 0;
  let lShoX = 0;
  let rShoX = 0;
  let lElbZ = 0.2;
  let rElbZ = 0.2;
  let headZ = 0;
  let bodyRollX = 0;

  if (sim.animState === 'celebrate') {
    const hop = Math.abs(Math.sin(elapsed * 7.5)) * 0.35;
    rig.bodyPivot.position.y = sim.y + hop;
    lShoZ = 2.6;
    rShoZ = 2.6;
    lShoX = -0.35;
    rShoX = 0.35;
    lElbZ = 0.25;
    rElbZ = 0.25;
    lHipZ = Math.sin(elapsed * 7.5) * 0.3;
    rHipZ = -Math.sin(elapsed * 7.5) * 0.3;
    lKneeZ = -0.35;
    rKneeZ = -0.35;
    torsoRotZ = 0.1;
  } else if (sim.animState === 'dive') {
    // Goalkeeper lateral dive
    bodyRollX = sim.diveDirZ >= 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
    hipY = 0.72;
    lShoZ = 2.8;
    rShoZ = 2.8;
    lElbZ = 0.05;
    rElbZ = 0.05;
    lHipZ = -0.25;
    rHipZ = 0.18;
    lKneeZ = -0.3;
    rKneeZ = -0.2;
  } else if (sim.animState === 'shoot') {
    // Dramatic windup -> follow-through kick!
    const t = Math.min(1, 1 - sim.animTimer / 0.34);
    if (t < 0.35) {
      // Windup: right leg back, left arm forward
      const w = t / 0.35;
      rHipZ = -0.95 * w;
      rKneeZ = -1.1 * w;
      lHipZ = 0.35 * w;
      lKneeZ = -0.25 * w;
      torsoRotZ = 0.14 * w;
      lShoZ = 0.85 * w;
      rShoZ = -0.65 * w;
    } else {
      // Strike & follow-through: right leg whips forward high
      const f = (t - 0.35) / 0.65;
      const swing = Math.sin(Math.min(1, f * 1.4) * (Math.PI / 2));
      rHipZ = -0.95 + 2.15 * swing;
      rKneeZ = -1.1 + 0.95 * swing;
      lHipZ = 0.2 - 0.5 * swing;
      lKneeZ = -0.3;
      torsoRotZ = 0.16 - 0.32 * swing;
      torsoRotY = 0.25 * swing;
      lShoZ = 0.9 * swing;
      rShoZ = -0.75 * swing;
      lShoX = -0.45;
      rShoX = 0.35;
    }
  } else if (sim.animState === 'throwin') {
    // Authentic two-handed overhead throw-in stance
    lShoZ = 2.65;
    rShoZ = 2.65;
    lShoX = -0.22;
    rShoX = 0.22;
    lElbZ = 0.72;
    rElbZ = 0.72;
    torsoRotZ = 0.14;
    lHipZ = 0.18;
    rHipZ = -0.22;
    lKneeZ = -0.15;
    rKneeZ = -0.2;
  } else if (sim.animState === 'pass') {
    const t = Math.min(1, 1 - sim.animTimer / 0.24);
    const kick = Math.sin(t * Math.PI);
    rHipZ = -0.3 + kick * 1.15;
    rKneeZ = -0.55 + kick * 0.35;
    lHipZ = -0.15 * kick;
    lKneeZ = -0.25;
    torsoRotZ = -0.12 * kick;
    lShoZ = 0.55 * kick;
    rShoZ = -0.45 * kick;
  } else if (sim.y > 0.06 || sim.animState === 'jump') {
    // Midair athletic jump / header
    lHipZ = 0.55;
    rHipZ = 0.35;
    lKneeZ = -0.95;
    rKneeZ = -0.85;
    lShoZ = 1.45;
    rShoZ = 1.45;
    lShoX = -0.5;
    rShoX = 0.5;
    torsoRotZ = -0.18;
    headZ = -0.22;
  } else if (speed > 0.3) {
    // Distance-synced running gait (never skates!)
    const strideIntensity = Math.min(1, speed / 5.6);
    const p = sim.gaitPhase;
    const s = Math.sin(p);
    const c = Math.cos(p);

    if (sim.role === 'gk') {
      // Goalkeeper athletic lateral shuffle / jockey stance
      hipY = 0.9 + Math.abs(c) * 0.03 * strideIntensity;
      torsoRotZ = -0.2;
      lHipZ = 0.22 + s * 0.35 * strideIntensity;
      rHipZ = 0.22 - s * 0.35 * strideIntensity;
      lKneeZ = -0.35 - Math.max(0, -c) * 0.3 * strideIntensity;
      rKneeZ = -0.35 - Math.max(0, c) * 0.3 * strideIntensity;
      lShoZ = 0.65;
      rShoZ = 0.65;
      lShoX = -0.28;
      rShoX = 0.28;
      lElbZ = 0.95;
      rElbZ = 0.95;
    } else {
      hipY = 0.96 + Math.abs(c) * 0.055 * strideIntensity;
      torsoRotZ = -0.14 - 0.14 * strideIntensity;
      torsoRotY = s * 0.08 * strideIntensity;

      lHipZ = s * 0.92 * strideIntensity;
      rHipZ = -s * 0.92 * strideIntensity;

      // Knee bends deeply on swing recovery
      lKneeZ = -Math.max(0.12, -c * 1.1 + 0.35) * strideIntensity;
      rKneeZ = -Math.max(0.12, c * 1.1 + 0.35) * strideIntensity;

      // Opposite arms swing naturally with bent elbows
      lShoZ = -s * 0.88 * strideIntensity;
      rShoZ = s * 0.88 * strideIntensity;
      lElbZ = 0.85 * strideIntensity;
      rElbZ = 0.85 * strideIntensity;
    }
  } else if (sim.role === 'gk') {
    // Goalkeeper ready-stance crouch with gloves up (non-robotic!)
    const sway = Math.sin(elapsed * 3.1 + sim.number);
    hipY = 0.89 + sway * 0.015;
    torsoRotZ = -0.22;
    lHipZ = 0.25;
    rHipZ = 0.25;
    lKneeZ = -0.36;
    rKneeZ = -0.36;
    lShoZ = 0.72;
    rShoZ = 0.72;
    lShoX = -0.3;
    rShoX = 0.3;
    lElbZ = 1.05;
    rElbZ = 1.05;
  } else {
    // Subtle athletic idle breathing stance
    const breathe = Math.sin(elapsed * 2.4 + sim.number);
    hipY = 0.95 + breathe * 0.012;
    torsoRotZ = -0.04;
    lKneeZ = -0.12;
    rKneeZ = -0.12;
    lHipZ = 0.06;
    rHipZ = -0.06;
    lShoX = -0.12;
    rShoX = 0.12;
    lElbZ = 0.25;
    rElbZ = 0.25;
  }

  rig.hips.position.y = rig.hips.position.y + (hipY - rig.hips.position.y) * blend;
  rig.hips.rotation.x = lerpAngle(rig.hips.rotation.x, bodyRollX);
  rig.torso.rotation.z = lerpAngle(rig.torso.rotation.z, torsoRotZ);
  rig.torso.rotation.x = lerpAngle(rig.torso.rotation.x, torsoRotX);
  rig.torso.rotation.y = lerpAngle(rig.torso.rotation.y, torsoRotY);
  rig.headGroup.rotation.z = lerpAngle(rig.headGroup.rotation.z, headZ);

  rig.leftHip.rotation.z = lerpAngle(rig.leftHip.rotation.z, lHipZ);
  rig.rightHip.rotation.z = lerpAngle(rig.rightHip.rotation.z, rHipZ);
  rig.leftKnee.rotation.z = lerpAngle(rig.leftKnee.rotation.z, lKneeZ);
  rig.rightKnee.rotation.z = lerpAngle(rig.rightKnee.rotation.z, rKneeZ);

  rig.leftShoulder.rotation.z = lerpAngle(rig.leftShoulder.rotation.z, lShoZ);
  rig.rightShoulder.rotation.z = lerpAngle(rig.rightShoulder.rotation.z, rShoZ);
  rig.leftShoulder.rotation.x = lerpAngle(rig.leftShoulder.rotation.x, lShoX);
  rig.rightShoulder.rotation.x = lerpAngle(rig.rightShoulder.rotation.x, rShoX);
  rig.leftElbow.rotation.z = lerpAngle(rig.leftElbow.rotation.z, lElbZ);
  rig.rightElbow.rotation.z = lerpAngle(rig.rightElbow.rotation.z, rElbZ);
}

export interface GoalRig {
  group: THREE.Group;
  netMeshes: Array<{ mesh: THREE.Mesh; basePositions: Float32Array }>;
  rippleStrength: number;
}

export function createGoalGroup(side: 'left' | 'right'): GoalRig {
  const group = new THREE.Group();
  const dir = side === 'left' ? -1 : 1;
  const lineX = dir * (PITCH_LENGTH / 2);
  const backX = lineX + dir * GOAL_DEPTH;
  const halfW = GOAL_WIDTH / 2;

  const postMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.25,
    metalness: 0.35,
  });

  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, GOAL_HEIGHT, 14);
  const crossbarGeo = new THREE.CylinderGeometry(0.08, 0.08, GOAL_WIDTH + 0.16, 14);
  const backBarGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_DEPTH, 10);

  // Left & Right front posts
  const postL = new THREE.Mesh(postGeo, postMat);
  postL.position.set(lineX, GOAL_HEIGHT / 2, -halfW);
  postL.castShadow = true;

  const postR = new THREE.Mesh(postGeo, postMat);
  postR.position.set(lineX, GOAL_HEIGHT / 2, halfW);
  postR.castShadow = true;

  // Crossbar
  const crossbar = new THREE.Mesh(crossbarGeo, postMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(lineX, GOAL_HEIGHT, 0);
  crossbar.castShadow = true;

  // Back support posts & ground frame
  const backPostL = new THREE.Mesh(postGeo, postMat);
  backPostL.position.set(backX, GOAL_HEIGHT / 2, -halfW);
  const backPostR = new THREE.Mesh(postGeo, postMat);
  backPostR.position.set(backX, GOAL_HEIGHT / 2, halfW);

  const topSideL = new THREE.Mesh(backBarGeo, postMat);
  topSideL.rotation.z = Math.PI / 2;
  topSideL.position.set(lineX + dir * (GOAL_DEPTH / 2), GOAL_HEIGHT, -halfW);

  const topSideR = new THREE.Mesh(backBarGeo, postMat);
  topSideR.rotation.z = Math.PI / 2;
  topSideR.position.set(lineX + dir * (GOAL_DEPTH / 2), GOAL_HEIGHT, halfW);

  const backCrossbar = new THREE.Mesh(crossbarGeo, postMat);
  backCrossbar.rotation.x = Math.PI / 2;
  backCrossbar.position.set(backX, GOAL_HEIGHT, 0);

  const groundBack = new THREE.Mesh(crossbarGeo, postMat);
  groundBack.rotation.x = Math.PI / 2;
  groundBack.position.set(backX, 0.04, 0);

  group.add(
    postL,
    postR,
    crossbar,
    backPostL,
    backPostR,
    topSideL,
    topSideR,
    backCrossbar,
    groundBack,
  );

  // Deformable Net meshes (Back, Left, Right, Top)
  const netMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    wireframe: true,
    transparent: true,
    opacity: 0.72,
    roughness: 0.8,
  });

  const netMeshes: Array<{ mesh: THREE.Mesh; basePositions: Float32Array }> = [];

  const registerNet = (geo: THREE.BufferGeometry, mesh: THREE.Mesh) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    netMeshes.push({
      mesh,
      basePositions: new Float32Array(pos.array as Float32Array),
    });
    group.add(mesh);
  };

  // Back net
  const backNetGeo = new THREE.PlaneGeometry(GOAL_WIDTH, GOAL_HEIGHT, 16, 8);
  const backNet = new THREE.Mesh(backNetGeo, netMat);
  backNet.position.set(backX, GOAL_HEIGHT / 2, 0);
  backNet.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
  registerNet(backNetGeo, backNet);

  // Side nets
  const sideNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 8, 8);
  const sideNetL = new THREE.Mesh(sideNetGeo, netMat);
  sideNetL.position.set(lineX + dir * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, -halfW);
  registerNet(sideNetGeo, sideNetL);

  const sideNetR = new THREE.Mesh(sideNetGeo.clone(), netMat);
  sideNetR.position.set(lineX + dir * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, halfW);
  registerNet(sideNetR.geometry, sideNetR);

  // Top net
  const topNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_WIDTH, 8, 16);
  const topNet = new THREE.Mesh(topNetGeo, netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(lineX + dir * (GOAL_DEPTH / 2), GOAL_HEIGHT, 0);
  registerNet(topNetGeo, topNet);

  return { group, netMeshes, rippleStrength: 0 };
}

export function updateGoalNetRipple(goal: GoalRig, elapsed: number, dt: number) {
  if (goal.rippleStrength <= 0.002) {
    if (goal.rippleStrength > 0) {
      goal.rippleStrength = 0;
      for (const item of goal.netMeshes) {
        const attr = item.mesh.geometry.attributes.position as THREE.BufferAttribute;
        (attr.array as Float32Array).set(item.basePositions);
        attr.needsUpdate = true;
      }
    }
    return;
  }

  goal.rippleStrength = Math.max(0, goal.rippleStrength - dt * 0.75);
  const amp = goal.rippleStrength * 0.42;

  for (const item of goal.netMeshes) {
    const attr = item.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const base = item.basePositions;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = base[i];
      const by = base[i + 1];
      const wave =
        Math.sin(bx * 2.2 + elapsed * 18) * Math.cos(by * 2.4 + elapsed * 14);
      arr[i + 2] = base[i + 2] + wave * amp;
    }
    attr.needsUpdate = true;
  }
}

export function createBallMesh(
  maxAnisotropy: number,
  shadowTexture: THREE.Texture,
): { group: THREE.Group; sphere: THREE.Mesh; shadow: THREE.Mesh } {
  const group = new THREE.Group();
  const tex = createSoccerBallTexture(maxAnisotropy);
  const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 20);
  const ballMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.34,
    metalness: 0.06,
  });
  const sphere = new THREE.Mesh(ballGeo, ballMat);
  sphere.castShadow = true;
  group.add(sphere);

  const shadowGeo = new THREE.CircleGeometry(BALL_RADIUS * 1.45, 20);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;

  return { group, sphere, shadow };
}

export interface StadiumBundle {
  group: THREE.Group;
  crowdMesh: THREE.InstancedMesh;
  crowdBaseMatrices: THREE.Matrix4[];
  crowdPhases: Float32Array;
  cornerFlags: THREE.Mesh[];
}

export function createStadiumEnvironment(
  maxAnisotropy: number,
): StadiumBundle {
  const group = new THREE.Group();

  // 1. Extended outer stadium ground / lawn apron (prevents floating island void)
  const outerGeo = new THREE.PlaneGeometry(360, 360);
  const outerMat = new THREE.MeshStandardMaterial({
    color: '#173822',
    roughness: 0.94,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(outerGeo, outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.025;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 2. Athletics track / perimeter apron around pitch
  const apronGeo = new THREE.PlaneGeometry(PITCH_LENGTH + 18, PITCH_WIDTH + 14);
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#1b4332',
    roughness: 0.9,
  });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.01;
  apron.receiveShadow = true;
  group.add(apron);

  // 3. Main Football Pitch with crisp markings
  const pitchTex = createPitchTexture(maxAnisotropy);
  const grassBump = createGrassBumpTexture();
  const pitchGeo = new THREE.PlaneGeometry(PITCH_LENGTH + 6.4, PITCH_WIDTH + 5.2);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    bumpMap: grassBump,
    bumpScale: 0.04,
    roughness: 0.85,
    metalness: 0.02,
  });
  const pitch = new THREE.Mesh(pitchGeo, pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0;
  pitch.receiveShadow = true;
  group.add(pitch);

  // 4. Perimeter LED Advertising Boards
  const adTex = createAdBoardTexture();
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    roughness: 0.45,
    emissive: '#0f172a',
    emissiveIntensity: 0.3,
  });
  const longBoardGeo = new THREE.BoxGeometry(PITCH_LENGTH + 6, 1.05, 0.25);
  const shortBoardGeo = new THREE.BoxGeometry(0.25, 1.05, PITCH_WIDTH + 5);

  const boardN = new THREE.Mesh(longBoardGeo, adMat);
  boardN.position.set(0, 0.525, -(PITCH_WIDTH / 2 + 3.2));
  const boardS = new THREE.Mesh(longBoardGeo, adMat);
  boardS.position.set(0, 0.525, PITCH_WIDTH / 2 + 3.2);
  const boardW = new THREE.Mesh(shortBoardGeo, adMat);
  boardW.position.set(-(PITCH_LENGTH / 2 + 3.8), 0.525, 0);
  const boardE = new THREE.Mesh(shortBoardGeo, adMat);
  boardE.position.set(PITCH_LENGTH / 2 + 3.8, 0.525, 0);
  group.add(boardN, boardS, boardW, boardE);

  // 5. Multi-Tier Stadium Grandstands around all 4 sides
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#28313e',
    roughness: 0.88,
    metalness: 0.05,
  });
  const tierAccentMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.72,
    metalness: 0.15,
  });

  const crowdPositions: Array<{ x: number; y: number; z: number; rotY: number }> = [];

  const addStand = (
    cx: number,
    cz: number,
    length: number,
    rotY: number,
  ) => {
    const standGroup = new THREE.Group();
    standGroup.position.set(cx, 0, cz);
    standGroup.rotation.y = rotY;

    // Local +Z faces AWAY from the pitch, local -Z faces TOWARD the pitch
    for (let t = 0; t < 4; t++) {
      const stepGeo = new THREE.BoxGeometry(length, 1.05, 1.9);
      const stepMesh = new THREE.Mesh(
        stepGeo,
        t % 2 === 0 ? concreteMat : tierAccentMat,
      );
      stepMesh.position.set(0, 0.52 + t * 0.95, t * 1.85);
      stepMesh.receiveShadow = true;
      standGroup.add(stepMesh);

      // Sample crowd seats along each tier facing -Z (toward pitch)
      const seatStep = 1.85;
      for (let sx = -length / 2 + 1.5; sx <= length / 2 - 1.5; sx += seatStep) {
        if (Math.random() > 0.14) {
          const local = new THREE.Vector3(sx, 1.08 + t * 0.95, t * 1.85);
          local.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
          crowdPositions.push({
            x: cx + local.x,
            y: local.y,
            z: cz + local.z,
            rotY: rotY + Math.PI,
          });
        }
      }
    }

    // Outer back wall behind the highest tier (+Z outer edge)
    const wallGeo = new THREE.BoxGeometry(length, 5.2, 0.65);
    const wall = new THREE.Mesh(wallGeo, concreteMat);
    wall.position.set(0, 2.6, 6.8);
    standGroup.add(wall);

    // Sleek stadium roof canopy over upper tiers
    const roofGeo = new THREE.BoxGeometry(length + 0.8, 0.32, 6.2);
    const roof = new THREE.Mesh(roofGeo, tierAccentMat);
    roof.position.set(0, 6.2, 4.2);
    roof.rotation.x = -0.1;
    standGroup.add(roof);

    group.add(standGroup);
  };

  // North (-Z), South (+Z), West (-X), East (+X) grandstands all facing inward
  addStand(0, -(PITCH_WIDTH / 2 + 5.8), PITCH_LENGTH + 6, Math.PI);
  addStand(0, PITCH_WIDTH / 2 + 5.8, PITCH_LENGTH + 6, 0);
  addStand(-(PITCH_LENGTH / 2 + 6.8), 0, PITCH_WIDTH + 5, -Math.PI / 2);
  addStand(PITCH_LENGTH / 2 + 6.8, 0, PITCH_WIDTH + 5, Math.PI / 2);

  // 6. Instanced Crowd Spectators (varied jersey tints + celebration bounce)
  const spectatorGeo = new THREE.CapsuleGeometry(0.24, 0.42, 4, 8);
  const spectatorMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.78,
  });
  const crowdMesh = new THREE.InstancedMesh(
    spectatorGeo,
    spectatorMat,
    crowdPositions.length,
  );
  const crowdBaseMatrices: THREE.Matrix4[] = [];
  const crowdPhases = new Float32Array(crowdPositions.length);
  const palette = [
    new THREE.Color('#ef4444'),
    new THREE.Color('#3b82f6'),
    new THREE.Color('#f8fafc'),
    new THREE.Color('#f59e0b'),
    new THREE.Color('#10b981'),
    new THREE.Color('#475569'),
  ];
  const dummy = new THREE.Object3D();

  crowdPositions.forEach((pos, idx) => {
    const scaleJitter = 0.88 + Math.random() * 0.24;
    dummy.position.set(pos.x, pos.y + 0.35, pos.z);
    dummy.rotation.set(0, pos.rotY, 0);
    dummy.scale.set(scaleJitter, scaleJitter, scaleJitter);
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(idx, dummy.matrix);
    crowdMesh.setColorAt(idx, palette[idx % palette.length]);
    crowdBaseMatrices.push(dummy.matrix.clone());
    crowdPhases[idx] = Math.random() * Math.PI * 2;
  });
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  group.add(crowdMesh);

  // 7. 4 Tall Corner Floodlight Towers (prominent stadium landmarks!)
  const towerSteelMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.38,
    metalness: 0.72,
  });
  const floodPanelMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fef3c7',
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const towerOffsets: Array<[number, number]> = [
    [-(PITCH_LENGTH / 2 + 12), -(PITCH_WIDTH / 2 + 11)],
    [PITCH_LENGTH / 2 + 12, -(PITCH_WIDTH / 2 + 11)],
    [-(PITCH_LENGTH / 2 + 12), PITCH_WIDTH / 2 + 11],
    [PITCH_LENGTH / 2 + 12, PITCH_WIDTH / 2 + 11],
  ];

  const mastGeo = new THREE.CylinderGeometry(0.32, 0.55, 22, 10);
  const headFrameGeo = new THREE.BoxGeometry(3.8, 1.9, 0.45);
  const lampFaceGeo = new THREE.PlaneGeometry(3.4, 1.5);

  towerOffsets.forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);

    const mast = new THREE.Mesh(mastGeo, towerSteelMat);
    mast.position.y = 11;
    tower.add(mast);

    const head = new THREE.Group();
    head.position.set(0, 22, 0);
    head.lookAt(0, 0, 0);

    const frame = new THREE.Mesh(headFrameGeo, towerSteelMat);
    const face = new THREE.Mesh(lampFaceGeo, floodPanelMat);
    face.position.z = 0.25;
    head.add(frame, face);
    tower.add(head);

    group.add(tower);
  });

  // 8. Corner Flags
  const flagPoleGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.35, 8);
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
  const flagClothGeo = new THREE.PlaneGeometry(0.45, 0.3, 4, 2);
  const flagClothMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    side: THREE.DoubleSide,
    roughness: 0.7,
  });

  const cornerFlags: THREE.Mesh[] = [];
  const cornerCoords: Array<[number, number]> = [
    [-PITCH_LENGTH / 2, -PITCH_WIDTH / 2],
    [PITCH_LENGTH / 2, -PITCH_WIDTH / 2],
    [-PITCH_LENGTH / 2, PITCH_WIDTH / 2],
    [PITCH_LENGTH / 2, PITCH_WIDTH / 2],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(flagPoleGeo, flagPoleMat);
    pole.position.set(cx, 0.675, cz);
    const cloth = new THREE.Mesh(flagClothGeo, flagClothMat);
    cloth.position.set(cx + 0.22, 1.2, cz);
    group.add(pole, cloth);
    cornerFlags.push(cloth);
  });

  return {
    group,
    crowdMesh,
    crowdBaseMatrices,
    crowdPhases,
    cornerFlags,
  };
}
