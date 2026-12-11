import * as THREE from 'three';
import { glbAssets } from './gltfAssets';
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
import { CustomTeamConfig, PlayerModelStyle, PlayerRole, PlayerSim } from './types';

export interface GltfPlayerSkin {
  style: 'xbot' | 'robot';
  container: THREE.Group;
  modelRoot: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  activeClip: string;
  numberSprite: THREE.Sprite;
  bones: {
    spine?: THREE.Object3D;
    rightUpLeg?: THREE.Object3D;
    rightLeg?: THREE.Object3D;
    leftUpLeg?: THREE.Object3D;
    leftLeg?: THREE.Object3D;
    leftArm?: THREE.Object3D;
    rightArm?: THREE.Object3D;
  };
  disposables: Array<{ dispose: () => void }>;
}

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
  gltfSkin: GltfPlayerSkin | null;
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
    gltfSkin: null,
    disposables,
  };
}

function createNumberBadgeTexture(
  playerNumber: number,
  bgHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 96, 96);
  ctx.beginPath();
  ctx.arc(48, 48, 36, 0, Math.PI * 2);
  ctx.fillStyle = bgHex;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.font = '800 38px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#090d12';
  ctx.strokeText(String(playerNumber), 48, 50);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(playerNumber), 48, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function detachPlayerGltfSkin(rig: PlayerRig) {
  if (!rig.gltfSkin) return;
  rig.gltfSkin.mixer.stopAllAction();
  rig.bodyPivot.remove(rig.gltfSkin.container);
  rig.gltfSkin.disposables.forEach((d) => d.dispose());
  rig.gltfSkin = null;
  rig.hips.visible = true;
}

export function attachPlayerGltfSkin(
  rig: PlayerRig,
  style: PlayerModelStyle,
  teamConfig: CustomTeamConfig,
  playerNumber: number,
  role: PlayerRole,
  castShadows: boolean,
): boolean {
  detachPlayerGltfSkin(rig);
  if (style === 'procedural') return true;

  const cloned = glbAssets.cloneSkinned(style);
  if (!cloned) return false;

  const isGk = role === 'gk';
  const primaryColor = isGk ? teamConfig.gkColor : teamConfig.primaryColor;
  const secondaryColor = isGk ? '#f8fafc' : teamConfig.secondaryColor;
  const shortsColor = isGk ? '#0f172a' : teamConfig.shortsColor;

  const disposables: Array<{ dispose: () => void }> = [];
  const modelRoot = cloned.root;

  modelRoot.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = castShadows;
    mesh.receiveShadow = true;

    const applyTint = (mat: THREE.Material): THREE.Material => {
      const m = mat.clone() as THREE.MeshStandardMaterial;
      disposables.push(m);
      const mName = (m.name || '').toLowerCase();
      if (style === 'xbot') {
        if (mName.includes('highlimbs') || mName.includes('sg2')) {
          m.color.set(primaryColor);
          m.roughness = 0.42;
          m.metalness = 0.24;
        } else if (mName.includes('joints')) {
          m.color.set(shortsColor);
          m.roughness = 0.58;
          m.metalness = 0.16;
        }
      } else if (style === 'robot') {
        if (mName === 'main') {
          m.color.set(primaryColor);
          m.roughness = 0.36;
          m.metalness = 0.32;
        } else if (mName === 'grey') {
          m.color.set(secondaryColor);
          m.roughness = 0.44;
          m.metalness = 0.25;
        } else if (mName === 'black') {
          m.color.set('#111827');
          m.roughness = 0.4;
          m.metalness = 0.2;
        }
      }
      return m;
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(applyTint);
    } else if (mesh.material) {
      mesh.material = applyTint(mesh.material);
    }
  });

  // Orient +Z front of GLB to face +X forward in engine space, normalize height to ~1.82m
  modelRoot.rotation.y = Math.PI / 2;
  if (style === 'robot') {
    modelRoot.scale.setScalar(0.38);
  } else {
    modelRoot.scale.setScalar(1.0);
  }

  const container = new THREE.Group();
  container.add(modelRoot);

  // Subtle floating jersey number disc above player
  const badgeTex = createNumberBadgeTexture(playerNumber, primaryColor, secondaryColor);
  const badgeMat = new THREE.SpriteMaterial({
    map: badgeTex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const numberSprite = new THREE.Sprite(badgeMat);
  numberSprite.position.set(0, 2.08, 0);
  numberSprite.scale.set(0.36, 0.36, 1);
  container.add(numberSprite);
  disposables.push(badgeTex, badgeMat);

  const mixer = new THREE.AnimationMixer(modelRoot);
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const clip of cloned.animations) {
    actions[clip.name] = mixer.clipAction(clip);
  }

  const defaultClip =
    style === 'robot'
      ? actions['Idle']
        ? 'Idle'
        : Object.keys(actions)[0]
      : actions['idle']
        ? 'idle'
        : Object.keys(actions)[0];

  if (defaultClip && actions[defaultClip]) {
    actions[defaultClip].play();
  }

  const findBone = (...names: string[]) => {
    for (const n of names) {
      const b = modelRoot.getObjectByName(n);
      if (b) return b;
    }
    return undefined;
  };

  rig.gltfSkin = {
    style,
    container,
    modelRoot,
    mixer,
    actions,
    activeClip: defaultClip ?? '',
    numberSprite,
    bones: {
      spine: findBone('mixamorigSpine1', 'Torso_1'),
      rightUpLeg: findBone('mixamorigRightUpLeg', 'UpperLegR'),
      rightLeg: findBone('mixamorigRightLeg', 'LowerLegR'),
      leftUpLeg: findBone('mixamorigLeftUpLeg', 'UpperLegL'),
      leftLeg: findBone('mixamorigLeftLeg', 'LowerLegL'),
      leftArm: findBone('mixamorigLeftArm', 'UpperArmL'),
      rightArm: findBone('mixamorigRightArm', 'UpperArmR'),
    },
    disposables,
  };

  rig.hips.visible = false;
  rig.bodyPivot.add(container);
  return true;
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

  if (rig.gltfSkin) {
    const skin = rig.gltfSkin;
    const isRobot = skin.style === 'robot';

    let targetClip = isRobot ? 'Idle' : 'idle';
    let targetTimeScale = 1.0;

    if (sim.animState === 'celebrate') {
      targetClip = isRobot
        ? skin.actions['Dance']
          ? 'Dance'
          : 'Wave'
        : skin.actions['agree']
          ? 'agree'
          : 'idle';
      targetTimeScale = 1.25;
    } else if (sim.y > 0.08 || sim.animState === 'jump') {
      targetClip = isRobot
        ? skin.actions['Jump']
          ? 'Jump'
          : 'Running'
        : skin.actions['run']
          ? 'run'
          : 'idle';
      targetTimeScale = 0.85;
    } else if (speed > 4.2) {
      targetClip = isRobot ? 'Running' : 'run';
      targetTimeScale = Math.max(0.75, Math.min(1.55, speed / 5.4));
    } else if (speed > 0.35) {
      targetClip = isRobot ? 'Walking' : 'walk';
      targetTimeScale = Math.max(0.75, Math.min(1.5, speed / 2.6));
    } else if (sim.role === 'gk') {
      targetClip = isRobot
        ? 'Idle'
        : skin.actions['sneak_pose']
          ? 'sneak_pose'
          : 'idle';
    }

    if (targetClip !== skin.activeClip && skin.actions[targetClip]) {
      const prev = skin.actions[skin.activeClip];
      const next = skin.actions[targetClip];
      next.reset().setEffectiveTimeScale(targetTimeScale).setEffectiveWeight(1).play();
      if (prev) {
        prev.crossFadeTo(next, 0.14, true);
      }
      skin.activeClip = targetClip;
    } else if (skin.actions[skin.activeClip]) {
      skin.actions[skin.activeClip].setEffectiveTimeScale(targetTimeScale);
    }

    skin.mixer.update(Math.min(dt, 0.05));

    // Layer responsive sports kinematics on top of GLB skeletal animations
    let rollX = 0;
    let pitchZ = 0;
    let offsetY = 0;

    if (sim.animState === 'celebrate') {
      offsetY = Math.abs(Math.sin(elapsed * 7.5)) * 0.28;
      if (skin.style === 'xbot' && skin.bones.leftArm && skin.bones.rightArm) {
        skin.bones.leftArm.rotation.z = -2.2;
        skin.bones.rightArm.rotation.z = 2.2;
      }
    } else if (sim.animState === 'dive') {
      rollX = sim.diveDirZ >= 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
      offsetY = 0.28;
      if (skin.bones.leftArm && skin.bones.rightArm) {
        skin.bones.leftArm.rotation.x = -1.3;
        skin.bones.rightArm.rotation.x = -1.3;
      }
    } else if (sim.animState === 'shoot') {
      const t = Math.min(1, 1 - sim.animTimer / 0.34);
      const swing = t < 0.35 ? -(t / 0.35) * 0.65 : Math.sin(((t - 0.35) / 0.65) * Math.PI * 0.75) * 1.15;
      if (skin.style === 'xbot' && skin.bones.rightUpLeg && skin.bones.rightLeg) {
        skin.bones.rightUpLeg.rotation.x -= swing;
        skin.bones.rightLeg.rotation.x += t < 0.35 ? 0.75 : -0.15;
        if (skin.bones.spine) skin.bones.spine.rotation.x += swing * 0.22;
      } else {
        pitchZ = -swing * 0.22;
      }
    } else if (sim.animState === 'pass') {
      const t = Math.min(1, 1 - sim.animTimer / 0.24);
      const swing = Math.sin(t * Math.PI) * 0.78;
      if (skin.style === 'xbot' && skin.bones.rightUpLeg) {
        skin.bones.rightUpLeg.rotation.x -= swing;
      } else {
        pitchZ = -swing * 0.16;
      }
    } else if (sim.animState === 'throwin') {
      if (skin.bones.leftArm && skin.bones.rightArm) {
        skin.bones.leftArm.rotation.x = -2.4;
        skin.bones.rightArm.rotation.x = -2.4;
      }
      pitchZ = 0.12;
    }

    const blend = Math.min(1, dt * 16);
    skin.container.rotation.x += (rollX - skin.container.rotation.x) * blend;
    skin.container.rotation.z += (pitchZ - skin.container.rotation.z) * blend;
    skin.container.position.y += (offsetY - skin.container.position.y) * blend;
    return;
  }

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

export interface BallVisualBundle {
  group: THREE.Group;
  sphere: THREE.Group;
  proceduralMesh: THREE.Mesh;
  shadow: THREE.Mesh;
  hasGltfBall: boolean;
}

export function createBallMesh(
  maxAnisotropy: number,
  shadowTexture: THREE.Texture,
): BallVisualBundle {
  const group = new THREE.Group();
  const sphere = new THREE.Group();

  const tex = createSoccerBallTexture(maxAnisotropy);
  const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 20);
  const ballMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.34,
    metalness: 0.06,
  });
  const proceduralMesh = new THREE.Mesh(ballGeo, ballMat);
  proceduralMesh.castShadow = true;
  sphere.add(proceduralMesh);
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

  return { group, sphere, proceduralMesh, shadow, hasGltfBall: false };
}

export function upgradeBallWithGltf(
  ballVisual: BallVisualBundle,
  castShadows: boolean,
): boolean {
  if (ballVisual.hasGltfBall) return true;
  const cloned = glbAssets.cloneStatic('soccer_ball');
  if (!cloned) return false;

  const { root, asset } = cloned;
  // Center the GLB around (0,0,0) and scale to exact BALL_RADIUS
  const maxExtent = Math.max(asset.size.x, asset.size.y, asset.size.z, 0.001);
  const scale = (BALL_RADIUS * 2) / maxExtent;
  root.scale.setScalar(scale);
  root.position.set(
    -asset.center.x * scale,
    -asset.center.y * scale,
    -asset.center.z * scale,
  );
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = castShadows;
      mesh.receiveShadow = true;
    }
  });

  ballVisual.proceduralMesh.visible = false;
  ballVisual.sphere.add(root);
  ballVisual.hasGltfBall = true;
  return true;
}

export interface StadiumBundle {
  group: THREE.Group;
  crowdMesh: THREE.InstancedMesh;
  crowdBaseMatrices: THREE.Matrix4[];
  crowdPhases: Float32Array;
  cornerFlags: THREE.Mesh[];
  proceduralCornerNodes: THREE.Object3D[];
  proceduralFloodTowers: THREE.Object3D[];
  gltfPropsGroup: THREE.Group;
  gltfMixers: THREE.AnimationMixer[];
  skycamDrone: THREE.Group | null;
  trophyMesh: THREE.Group | null;
  dugouts: { home: THREE.Group | null; away: THREE.Group | null };
  propsAttached: boolean;
}

export function createStadiumEnvironment(
  maxAnisotropy: number,
): StadiumBundle {
  const group = new THREE.Group();

  // 1. Extended outer stadium grounds (eliminates floating void)
  const outerGeo = new THREE.PlaneGeometry(520, 520);
  const outerMat = new THREE.MeshStandardMaterial({
    color: '#112a1c',
    roughness: 0.94,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(outerGeo, outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.025;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 2. Pro Tartan / Technical Track Surround around Pitch
  const apronGeo = new THREE.PlaneGeometry(PITCH_LENGTH + 20, PITCH_WIDTH + 17);
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#102a22',
    roughness: 0.88,
  });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.01;
  apron.receiveShadow = true;
  group.add(apron);

  // 3. Main Football Pitch matched 1:1 to textures.ts margins (playW = 1860/2048, playH = 892/1024)
  const pitchTex = createPitchTexture(maxAnisotropy);
  const grassBump = createGrassBumpTexture();
  const pitchPlaneW = PITCH_LENGTH * (2048 / 1860);
  const pitchPlaneH = PITCH_WIDTH * (1024 / 892);
  const pitchGeo = new THREE.PlaneGeometry(pitchPlaneW, pitchPlaneH);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    bumpMap: grassBump,
    bumpScale: 0.028,
    roughness: 0.86,
    metalness: 0.02,
  });
  const pitch = new THREE.Mesh(pitchGeo, pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0;
  pitch.receiveShadow = true;
  group.add(pitch);

  // 4. Perimeter Illuminated LED Advertising Boards
  const adTex = createAdBoardTexture();
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    roughness: 0.4,
    emissive: '#1e293b',
    emissiveMap: adTex,
    emissiveIntensity: 0.42,
  });
  const longBoardGeo = new THREE.BoxGeometry(PITCH_LENGTH + 8.4, 1.1, 0.28);
  const shortBoardGeo = new THREE.BoxGeometry(0.28, 1.1, PITCH_WIDTH + 7.2);

  const boardZ = PITCH_WIDTH / 2 + 4.15;
  const boardX = PITCH_LENGTH / 2 + 4.75;
  const boardN = new THREE.Mesh(longBoardGeo, adMat);
  boardN.position.set(0, 0.55, -boardZ);
  const boardS = new THREE.Mesh(longBoardGeo, adMat);
  boardS.position.set(0, 0.55, boardZ);
  const boardW = new THREE.Mesh(shortBoardGeo, adMat);
  boardW.position.set(-boardX, 0.55, 0);
  const boardE = new THREE.Mesh(shortBoardGeo, adMat);
  boardE.position.set(boardX, 0.55, 0);
  group.add(boardN, boardS, boardW, boardE);

  // 5. Enclosed 2-Tier Pro Stadium Grandstands + Corner Quadrants
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#293548',
    roughness: 0.86,
    metalness: 0.08,
  });
  const seatRowMat = new THREE.MeshStandardMaterial({
    color: '#172a4a',
    roughness: 0.72,
    metalness: 0.14,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.55,
    metalness: 0.35,
  });
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: '#cbd5e1',
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  const crowdPositions: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  const tierCount = 6;

  const addStand = (
    cx: number,
    cz: number,
    length: number,
    rotY: number,
    seatStep = 2.25,
    includeRoof = true,
  ) => {
    const standGroup = new THREE.Group();
    standGroup.position.set(cx, 0, cz);
    standGroup.rotation.y = rotY;

    // Front pitch-facing concrete wall & white stadium fascia trim
    const frontWall = new THREE.Mesh(
      new THREE.BoxGeometry(length, 1.25, 0.55),
      concreteMat,
    );
    frontWall.position.set(0, 0.625, -0.9);
    standGroup.add(frontWall);

    const frontTrim = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.22, 0.62),
      fasciaMat,
    );
    frontTrim.position.set(0, 1.28, -0.9);
    standGroup.add(frontTrim);

    // Local +Z faces AWAY from the pitch, local -Z faces TOWARD the pitch
    for (let t = 0; t < tierCount; t++) {
      const stepGeo = new THREE.BoxGeometry(length, 1.0, 1.85);
      const stepMesh = new THREE.Mesh(
        stepGeo,
        t % 2 === 0 ? seatRowMat : concreteMat,
      );
      const yPos = 0.85 + t * 0.96;
      const zPos = t * 1.75;
      stepMesh.position.set(0, yPos, zPos);
      stepMesh.receiveShadow = true;
      standGroup.add(stepMesh);

      // Sample crowd seats along each tier facing -Z (toward pitch)
      for (let sx = -length / 2 + 1.8; sx <= length / 2 - 1.8; sx += seatStep) {
        if (Math.random() > 0.12) {
          const local = new THREE.Vector3(sx, yPos + 0.52, zPos);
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

    // Outer back wall behind the highest tier
    const wallGeo = new THREE.BoxGeometry(length, 8.2, 0.75);
    const wall = new THREE.Mesh(wallGeo, concreteMat);
    wall.position.set(0, 4.1, tierCount * 1.75 + 0.6);
    standGroup.add(wall);

    if (includeRoof) {
      // Cantilevered pro stadium roof canopy + bright illuminated fascia strip
      const roofGeo = new THREE.BoxGeometry(length + 1.0, 0.38, 10.6);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(0, 9.6, tierCount * 1.05);
      roof.rotation.x = -0.09;
      standGroup.add(roof);

      const roofRim = new THREE.Mesh(
        new THREE.BoxGeometry(length + 1.0, 0.24, 0.3),
        fasciaMat,
      );
      roofRim.position.set(0, 9.1, tierCount * 1.05 - 5.25);
      standGroup.add(roofRim);
    }

    group.add(standGroup);
  };

  // North (-Z), South (+Z), West (-X), East (+X) main grandstands
  const sideStandZ = PITCH_WIDTH / 2 + 7.4;
  const endStandX = PITCH_LENGTH / 2 + 8.4;
  addStand(0, -sideStandZ, PITCH_LENGTH + 4, Math.PI, 2.2, true);
  addStand(0, sideStandZ, PITCH_LENGTH + 4, 0, 2.2, true);
  addStand(-endStandX, 0, PITCH_WIDTH + 2, -Math.PI / 2, 2.2, true);
  addStand(endStandX, 0, PITCH_WIDTH + 2, Math.PI / 2, 2.2, true);

  // 4 Corner Stadium Bowl Quadrants linking all four sides cleanly
  const cornerStandX = PITCH_LENGTH / 2 + 5.8;
  const cornerStandZ = PITCH_WIDTH / 2 + 5.2;
  addStand(-cornerStandX, -cornerStandZ, 12.5, -Math.PI * 0.75, 2.4, false);
  addStand(cornerStandX, -cornerStandZ, 12.5, Math.PI * 0.75, 2.4, false);
  addStand(-cornerStandX, cornerStandZ, 12.5, -Math.PI * 0.25, 2.4, false);
  addStand(cornerStandX, cornerStandZ, 12.5, Math.PI * 0.25, 2.4, false);

  // 6. Instanced Crowd Spectators
  const spectatorGeo = new THREE.CapsuleGeometry(0.24, 0.42, 4, 8);
  const spectatorMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.76,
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
    new THREE.Color('#facc15'),
    new THREE.Color('#10b981'),
    new THREE.Color('#64748b'),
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

  // 7. 4 Tall Corner Floodlight Towers
  const towerSteelMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.38,
    metalness: 0.72,
  });
  const floodPanelMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fef3c7',
    emissiveIntensity: 1.95,
    roughness: 0.2,
  });

  const towerOffsets: Array<[number, number]> = [
    [-(PITCH_LENGTH / 2 + 16.5), -(PITCH_WIDTH / 2 + 14.5)],
    [PITCH_LENGTH / 2 + 16.5, -(PITCH_WIDTH / 2 + 14.5)],
    [-(PITCH_LENGTH / 2 + 16.5), PITCH_WIDTH / 2 + 14.5],
    [PITCH_LENGTH / 2 + 16.5, PITCH_WIDTH / 2 + 14.5],
  ];

  const mastGeo = new THREE.CylinderGeometry(0.4, 0.68, 29, 10);
  const headFrameGeo = new THREE.BoxGeometry(4.8, 2.3, 0.55);
  const lampFaceGeo = new THREE.PlaneGeometry(4.3, 1.85);

  const proceduralFloodTowers: THREE.Object3D[] = [];
  towerOffsets.forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);

    const mast = new THREE.Mesh(mastGeo, towerSteelMat);
    mast.position.y = 14.5;
    tower.add(mast);

    const head = new THREE.Group();
    head.position.set(0, 29, 0);
    head.lookAt(0, 0, 0);

    const frame = new THREE.Mesh(headFrameGeo, towerSteelMat);
    const face = new THREE.Mesh(lampFaceGeo, floodPanelMat);
    face.position.z = 0.3;
    head.add(frame, face);
    tower.add(head);

    group.add(tower);
    proceduralFloodTowers.push(tower);
  });

  // 8. Corner Flags
  const flagPoleGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.45, 8);
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });
  const flagClothGeo = new THREE.PlaneGeometry(0.5, 0.34, 4, 2);
  const flagClothMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    side: THREE.DoubleSide,
    roughness: 0.7,
  });

  const cornerFlags: THREE.Mesh[] = [];
  const proceduralCornerNodes: THREE.Object3D[] = [];
  const cornerCoords: Array<[number, number]> = [
    [-PITCH_LENGTH / 2, -PITCH_WIDTH / 2],
    [PITCH_LENGTH / 2, -PITCH_WIDTH / 2],
    [-PITCH_LENGTH / 2, PITCH_WIDTH / 2],
    [PITCH_LENGTH / 2, PITCH_WIDTH / 2],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(flagPoleGeo, flagPoleMat);
    pole.position.set(cx, 0.725, cz);
    const cloth = new THREE.Mesh(flagClothGeo, flagClothMat);
    cloth.position.set(cx + 0.24, 1.28, cz);
    group.add(pole, cloth);
    cornerFlags.push(cloth);
    proceduralCornerNodes.push(pole, cloth);
  });

  const gltfPropsGroup = new THREE.Group();
  group.add(gltfPropsGroup);

  return {
    group,
    crowdMesh,
    crowdBaseMatrices,
    crowdPhases,
    cornerFlags,
    proceduralCornerNodes,
    proceduralFloodTowers,
    gltfPropsGroup,
    gltfMixers: [],
    skycamDrone: null,
    trophyMesh: null,
    dugouts: { home: null, away: null },
    propsAttached: false,
  };
}

function setGroupShadows(obj: THREE.Object3D, castShadows: boolean) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = castShadows;
      mesh.receiveShadow = true;
    }
  });
}

function tintGltfMaterial(obj: THREE.Object3D, targetMatName: string, hexColor: string) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const apply = (mat: THREE.Material) => {
      if ((mat.name || '').toLowerCase().includes(targetMatName.toLowerCase())) {
        const cloned = mat.clone() as THREE.MeshStandardMaterial;
        cloned.color.set(hexColor);
        return cloned;
      }
      return mat;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(apply)
      : apply(mesh.material);
  });
}

export function updateStadiumDugoutColors(
  stadium: StadiumBundle,
  homePrimary: string,
  awayPrimary: string,
) {
  if (stadium.dugouts.home) {
    tintGltfMaterial(stadium.dugouts.home, 'blue', homePrimary);
  }
  if (stadium.dugouts.away) {
    tintGltfMaterial(stadium.dugouts.away, 'blue', awayPrimary);
  }
}

export function attachStadiumGltfProps(
  stadium: StadiumBundle,
  homePrimary: string,
  awayPrimary: string,
  castShadows: boolean,
): boolean {
  if (stadium.propsAttached) return true;

  const dugoutCheck = glbAssets.getCached('dugout');
  if (!dugoutCheck) return false;

  stadium.propsAttached = true;

  // 1. Replace corner flags with real 3D GLB corner flags
  if (glbAssets.getCached('corner_flag')) {
    stadium.proceduralCornerNodes.forEach((n) => {
      n.visible = false;
    });
    const corners: Array<[number, number, number]> = [
      [-PITCH_LENGTH / 2, -PITCH_WIDTH / 2, Math.PI * 0.25],
      [PITCH_LENGTH / 2, -PITCH_WIDTH / 2, Math.PI * 0.75],
      [-PITCH_LENGTH / 2, PITCH_WIDTH / 2, -Math.PI * 0.25],
      [PITCH_LENGTH / 2, PITCH_WIDTH / 2, -Math.PI * 0.75],
    ];
    for (const [cx, cz, rot] of corners) {
      const flag = glbAssets.cloneStatic('corner_flag');
      if (flag) {
        flag.root.position.set(cx, 0, cz);
        flag.root.rotation.y = rot;
        setGroupShadows(flag.root, castShadows);
        stadium.gltfPropsGroup.add(flag.root);
      }
    }
  }

  // 2. Replace corner floodlights with real 3D GLB floodlight masts scaled for 92x58m stadium
  if (glbAssets.getCached('floodlight_mast')) {
    stadium.proceduralFloodTowers.forEach((t) => {
      t.visible = false;
    });
    const towers: Array<[number, number]> = [
      [-(PITCH_LENGTH / 2 + 16.5), -(PITCH_WIDTH / 2 + 14.5)],
      [PITCH_LENGTH / 2 + 16.5, -(PITCH_WIDTH / 2 + 14.5)],
      [-(PITCH_LENGTH / 2 + 16.5), PITCH_WIDTH / 2 + 14.5],
      [PITCH_LENGTH / 2 + 16.5, PITCH_WIDTH / 2 + 14.5],
    ];
    for (const [tx, tz] of towers) {
      const mast = glbAssets.cloneStatic('floodlight_mast');
      if (mast) {
        mast.root.position.set(tx, 0, tz);
        mast.root.scale.setScalar(2.35);
        mast.root.lookAt(0, 0, 0);
        mast.root.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if ((std.name || '').toLowerCase() === 'amber') {
              std.emissive = new THREE.Color('#fef3c7');
              std.emissiveIntensity = 1.75;
            }
          });
        });
        stadium.gltfPropsGroup.add(mast.root);
      }
    }
  }

  // 3. Home & Away 6-Seat Team Dugouts aligned with technical areas along north touchline
  const dugoutZ = -(PITCH_WIDTH / 2 + 5.25);
  const homeDugout = glbAssets.cloneStatic('dugout');
  if (homeDugout) {
    homeDugout.root.position.set(-11.0, 0, dugoutZ);
    homeDugout.root.scale.setScalar(1.22);
    tintGltfMaterial(homeDugout.root, 'blue', homePrimary);
    setGroupShadows(homeDugout.root, castShadows);
    stadium.gltfPropsGroup.add(homeDugout.root);
    stadium.dugouts.home = homeDugout.root;
  }

  const awayDugout = glbAssets.cloneStatic('dugout');
  if (awayDugout) {
    awayDugout.root.position.set(11.0, 0, dugoutZ);
    awayDugout.root.scale.setScalar(1.22);
    tintGltfMaterial(awayDugout.root, 'blue', awayPrimary);
    setGroupShadows(awayDugout.root, castShadows);
    stadium.gltfPropsGroup.add(awayDugout.root);
    stadium.dugouts.away = awayDugout.root;
  }

  // 4. Tactics Easel & Wheeled Ball Cart beside the dugouts
  const easelH = glbAssets.cloneStatic('tactics_easel');
  if (easelH) {
    easelH.root.position.set(-5.8, 0, dugoutZ + 0.65);
    easelH.root.rotation.y = -0.35;
    setGroupShadows(easelH.root, castShadows);
    stadium.gltfPropsGroup.add(easelH.root);
  }
  const cart = glbAssets.cloneStatic('ball_cart');
  if (cart) {
    cart.root.position.set(5.6, 0, dugoutZ + 0.65);
    cart.root.rotation.y = 0.25;
    setGroupShadows(cart.root, castShadows);
    stadium.gltfPropsGroup.add(cart.root);
  }

  // 5. Championship Trophy on Plinth at midfield touchline
  const plinth = glbAssets.cloneStatic('trophy_plinth');
  const trophy = glbAssets.cloneStatic('trophy');
  if (plinth && trophy) {
    plinth.root.position.set(0, 0, dugoutZ + 0.65);
    setGroupShadows(plinth.root, castShadows);
    stadium.gltfPropsGroup.add(plinth.root);

    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, 0.87, dugoutZ + 0.65);
    trophy.root.scale.setScalar(1.45);
    trophy.root.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.isMesh && m.material) {
        const mat = (m.material as THREE.MeshStandardMaterial).clone();
        mat.color.set('#facc15');
        mat.metalness = 0.92;
        mat.roughness = 0.16;
        m.material = mat;
        m.castShadow = castShadows;
      }
    });
    trophyGroup.add(trophy.root);
    stadium.gltfPropsGroup.add(trophyGroup);
    stadium.trophyMesh = trophyGroup;
  }

  // 6. Elevated Stadium Scoreboard behind the north stand
  const scoreboard = glbAssets.cloneStatic('scoreboard');
  if (scoreboard) {
    scoreboard.root.position.set(0, 5.2, -(PITCH_WIDTH / 2 + 19.8));
    scoreboard.root.scale.setScalar(3.2);
    setGroupShadows(scoreboard.root, castShadows);
    stadium.gltfPropsGroup.add(scoreboard.root);
  }

  // 7. Animated Broadcast Tripod Cameras behind goals & touchline
  const camSpots: Array<[number, number, number]> = [
    [-(PITCH_LENGTH / 2 + 6.4), 9.2, Math.PI * 0.65],
    [PITCH_LENGTH / 2 + 6.4, -9.2, -Math.PI * 0.35],
    [0, PITCH_WIDTH / 2 + 5.2, Math.PI],
  ];
  for (const [cx, cz, rot] of camSpots) {
    const cam = glbAssets.cloneStatic('camera_tripod');
    if (cam) {
      cam.root.position.set(cx, 0, cz);
      cam.root.rotation.y = rot;
      setGroupShadows(cam.root, castShadows);
      stadium.gltfPropsGroup.add(cam.root);
      if (cam.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(cam.root);
        mixer.clipAction(cam.animations[0]).play();
        stadium.gltfMixers.push(mixer);
      }
    }
  }

  // 8. Animated Flying Skycam Drone above the pitch
  const drone = glbAssets.cloneStatic('skycam_drone');
  if (drone) {
    const droneHolder = new THREE.Group();
    drone.root.scale.setScalar(2.0);
    setGroupShadows(drone.root, castShadows);
    droneHolder.add(drone.root);
    droneHolder.position.set(0, 18.5, -8);
    stadium.gltfPropsGroup.add(droneHolder);
    stadium.skycamDrone = droneHolder;
    if (drone.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(drone.root);
      const act = mixer.clipAction(drone.animations[0]);
      act.setEffectiveTimeScale(2.5);
      act.play();
      stadium.gltfMixers.push(mixer);
    }
  }

  // 9. Broadcast Truck parked outside west grandstand
  const truck = glbAssets.cloneStatic('broadcast_truck');
  if (truck) {
    truck.root.position.set(-(PITCH_LENGTH / 2 + 27.0), 0, 14);
    truck.root.rotation.y = 0.22;
    truck.root.scale.setScalar(1.35);
    setGroupShadows(truck.root, castShadows);
    stadium.gltfPropsGroup.add(truck.root);
  }

  // 10. Park Trees surrounding the outer stadium perimeter (outside stands!)
  if (glbAssets.getCached('park_tree')) {
    const px = PITCH_LENGTH / 2 + 24;
    const pz = PITCH_WIDTH / 2 + 23;
    const treeRing: Array<[number, number, number]> = [
      [-px, -pz, 1.5],
      [-px * 0.45, -pz - 2, 1.35],
      [px * 0.45, -pz - 2, 1.45],
      [px, -pz, 1.55],
      [-px, pz, 1.4],
      [-px * 0.45, pz + 2, 1.6],
      [px * 0.45, pz + 2, 1.35],
      [px, pz, 1.5],
      [-px - 6, -18, 1.55],
      [-px - 6, 18, 1.45],
      [px + 6, -18, 1.5],
      [px + 6, 18, 1.4],
    ];
    treeRing.forEach(([tx, tz, sc], idx) => {
      const tree = glbAssets.cloneStatic('park_tree');
      if (tree) {
        tree.root.position.set(tx, -0.02, tz);
        tree.root.rotation.y = idx * 1.1;
        tree.root.scale.setScalar(sc);
        setGroupShadows(tree.root, false);
        stadium.gltfPropsGroup.add(tree.root);
      }
    });
  }

  return true;
}

export function updateStadiumGltfProps(
  stadium: StadiumBundle,
  elapsed: number,
  dt: number,
  ballX: number,
  ballZ: number,
  isGoalCelebration: boolean,
) {
  for (const mixer of stadium.gltfMixers) {
    mixer.update(Math.min(dt, 0.05));
  }

  if (stadium.trophyMesh) {
    stadium.trophyMesh.rotation.y = elapsed * (isGoalCelebration ? 3.2 : 0.85);
  }

  if (stadium.skycamDrone) {
    const targetX = ballX * 0.55 + Math.sin(elapsed * 0.45) * 6.5;
    const targetZ = ballZ * 0.55 - 7.5 + Math.cos(elapsed * 0.35) * 4.2;
    const targetY = (isGoalCelebration ? 14.2 : 18.8) + Math.sin(elapsed * 1.9) * 0.55;
    const damp = 1 - Math.exp(-2.8 * dt);
    stadium.skycamDrone.position.x += (targetX - stadium.skycamDrone.position.x) * damp;
    stadium.skycamDrone.position.y += (targetY - stadium.skycamDrone.position.y) * damp;
    stadium.skycamDrone.position.z += (targetZ - stadium.skycamDrone.position.z) * damp;
    stadium.skycamDrone.lookAt(ballX, 0.5, ballZ);
  }
}
