import * as THREE from './assets/three.module.min.js';

const canvas = document.querySelector('#scene');
const splash = document.querySelector('#splash');
const gameLayer = document.querySelector('#gameLayer');
const topbar = document.querySelector('#topbar');
const startBtn = document.querySelector('#startBtn');
const homeBtn = document.querySelector('#homeBtn');
const soundBtn = document.querySelector('#soundBtn');
const dialogueWrap = document.querySelector('#dialogueWrap');
const dialogue = document.querySelector('#dialogue');
const speakerName = document.querySelector('#speakerName');
const dialogueText = document.querySelector('#dialogueText');
const dialoguePortrait = document.querySelector('#dialoguePortrait');
const dialoguePortraitImage = document.querySelector('#dialoguePortraitImage');
const advanceHint = document.querySelector('#advanceHint');
const choiceList = document.querySelector('#choiceList');
const chapterIndex = document.querySelector('#chapterIndex');
const chapterLabel = document.querySelector('#chapterLabel');
const locationTag = document.querySelector('#locationTag span');
const fameStat = document.querySelector('#fameStat');
const bondStat = document.querySelector('#bondStat');
const trueStat = document.querySelector('#trueStat');
const stageHud = document.querySelector('#stageHud');
const noteCount = document.querySelector('#noteCount');
const timerText = document.querySelector('#timerText');
const comboText = document.querySelector('#comboText');
const beatFill = document.querySelector('#beatFill');
const stageCue = document.querySelector('#stageCue');
const joystick = document.querySelector('#joystick');
const joystickKnob = document.querySelector('#joystickKnob');
const desktopControls = document.querySelector('#desktopControls');
const quickActions = document.querySelector('#quickActions');
const skipStageBtn = document.querySelector('#skipStageBtn');
const endingPanel = document.querySelector('#endingPanel');
const endingTitle = document.querySelector('#endingTitle');
const endingSubtitle = document.querySelector('#endingSubtitle');
const endingStats = document.querySelector('#endingStats');
const endingQuote = document.querySelector('#endingQuote');
const replayBtn = document.querySelector('#replayBtn');
const endingHomeBtn = document.querySelector('#endingHomeBtn');
const toast = document.querySelector('#toast');
const webglFallback = document.querySelector('#webglFallback');

const isCompact = window.matchMedia('(max-width: 760px)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  scene: 'plaza',
  fame: 0,
  bond: 0,
  truth: 0,
  collected: 0,
  combo: 0,
  bestCombo: 0,
  stageScore: 0,
  stageRunning: false,
  chapter: 0,
  started: false,
  typing: false,
  soundMuted: false
};

const clock = new THREE.Clock();
const tempVector = new THREE.Vector3();
const moveVector = new THREE.Vector2();
const joystickVector = new THREE.Vector2();
const keys = new Set();
let renderer;
let scene;
let camera;
let plazaGroup;
let stageGroup;
let rooftopGroup;
let heroMale;
let heroFemale;
let performer;
let moon;
let stageNotes = [];
let noteParticles = [];
let cameraGoal = { position: new THREE.Vector3(0, 5.4, 11.2), target: new THREE.Vector3(0, 1.55, 0) };
let titleTime = 0;
let interactionTick = 0;
let toastTimer = null;
let currentSequence = [];
let sequenceIndex = 0;
let sequenceComplete = null;
let typingTimer = null;
let typingComplete = null;
let currentFullText = '';
let stageCountdown = 0;
let stageClock = 0;
let stageSpawnTimer = 0;
let joystickPointer = null;
let shakeAmount = 0;

const palette = {
  pearl: 0xf3f1e8,
  frost: 0xdfe9eb,
  cyan: 0x6de7df,
  teal: 0x2a9da5,
  gold: 0xf0cb83,
  coral: 0xff7c72,
  ink: 0x071018,
  black: 0x0d151d,
  skin: 0xe1c5b6,
  glass: 0x163142,
  navy: 0x102434
};

const speakerPortraits = {
  '沈砚': 'assets/shenyan-portrait-v2.jpg',
  '霜白': 'assets/shuangbai-portrait-v1.jpg'
};

function makeMaterial(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.55,
    metalness: options.metalness ?? 0.06,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
    depthWrite: options.depthWrite ?? true
  });
}

function addMesh(parent, geometry, material, position, rotation, scale) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  if (scale) mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function taperedLimb(radiusTop, radiusBottom, height, material) {
  return new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 12), material);
}

function makeFaceTexture(female) {
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 640;
  const context = faceCanvas.getContext('2d');
  context.clearRect(0, 0, 512, 640);

  const eyeY = female ? 305 : 312;
  const eyeWidth = female ? 92 : 78;
  const eyeHeight = female ? 42 : 30;
  const eyeCenters = [171, 341];

  eyeCenters.forEach((centerX, index) => {
    const side = index === 0 ? -1 : 1;
    context.save();
    context.strokeStyle = female ? '#89949c' : '#26313a';
    context.lineWidth = female ? 8 : 9;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(centerX - eyeWidth * 0.54, eyeY - (female ? 76 : 70));
    context.quadraticCurveTo(centerX, eyeY - (female ? 92 : 83), centerX + eyeWidth * 0.55, eyeY - (female ? 73 : 67));
    context.stroke();
    context.restore();

    context.save();
    context.beginPath();
    context.moveTo(centerX - eyeWidth / 2, eyeY);
    context.quadraticCurveTo(centerX, eyeY - eyeHeight, centerX + eyeWidth / 2, eyeY - (female ? 4 : 2));
    context.quadraticCurveTo(centerX, eyeY + eyeHeight * (female ? 0.76 : 0.58), centerX - eyeWidth / 2, eyeY);
    context.closePath();
    context.fillStyle = '#f7f5ee';
    context.fill();
    context.strokeStyle = female ? '#253642' : '#1a2630';
    context.lineWidth = female ? 8 : 7;
    context.stroke();
    context.clip();

    const irisGradient = context.createLinearGradient(0, eyeY - eyeHeight, 0, eyeY + eyeHeight);
    irisGradient.addColorStop(0, female ? '#efffff' : '#b9d7db');
    irisGradient.addColorStop(0.52, female ? '#61d7d1' : '#6e9ba4');
    irisGradient.addColorStop(1, female ? '#12636b' : '#1b3a45');
    context.fillStyle = irisGradient;
    context.beginPath();
    context.ellipse(centerX + side * 3, eyeY + 2, female ? 27 : 21, female ? 34 : 27, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = '#07131b';
    context.beginPath();
    context.ellipse(centerX + side * 3, eyeY + 4, female ? 12 : 9, female ? 22 : 17, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = 'rgba(255,255,255,.92)';
    context.beginPath();
    context.ellipse(centerX - 9, eyeY - 10, 7, 10, -0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,.52)';
    context.beginPath();
    context.ellipse(centerX + 12, eyeY + 9, 4, 6, 0.2, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.save();
    context.strokeStyle = female ? '#41515c' : '#2d3942';
    context.lineWidth = female ? 5 : 4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(centerX - eyeWidth * 0.48, eyeY - (female ? 2 : 0));
    context.quadraticCurveTo(centerX, eyeY - (female ? 13 : 8), centerX + eyeWidth * 0.48, eyeY - (female ? 4 : 2));
    context.stroke();
    context.restore();

    if (female) {
      context.save();
      context.strokeStyle = '#26343e';
      context.lineWidth = 5;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(centerX + side * eyeWidth * 0.5, eyeY - 2);
      context.lineTo(centerX + side * eyeWidth * 0.61, eyeY - 13);
      context.stroke();
      context.restore();
    }
  });

  if (female) {
    const blush = context.createRadialGradient(126, 407, 0, 126, 407, 65);
    blush.addColorStop(0, 'rgba(230,130,145,.2)');
    blush.addColorStop(1, 'rgba(230,130,145,0)');
    context.fillStyle = blush;
    context.fillRect(54, 338, 150, 140);
    const blushRight = context.createRadialGradient(386, 407, 0, 386, 407, 65);
    blushRight.addColorStop(0, 'rgba(230,130,145,.2)');
    blushRight.addColorStop(1, 'rgba(230,130,145,0)');
    context.fillStyle = blushRight;
    context.fillRect(308, 338, 150, 140);
  }

  context.save();
  context.strokeStyle = 'rgba(129,82,77,.72)';
  context.lineWidth = female ? 4 : 3;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(255, 386);
  context.quadraticCurveTo(266, 402, 250, 408);
  context.stroke();
  context.restore();

  context.save();
  context.strokeStyle = female ? '#a65d68' : '#9b6664';
  context.fillStyle = female ? 'rgba(194,104,119,.24)' : 'rgba(165,94,92,.16)';
  context.lineWidth = 5;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(224, 477);
  context.quadraticCurveTo(255, female ? 495 : 486, 286, 477);
  context.quadraticCurveTo(255, female ? 511 : 499, 224, 477);
  context.closePath();
  context.fill();
  context.stroke();
  context.restore();

  const texture = new THREE.CanvasTexture(faceCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy?.() ?? 1);
  return texture;
}

function addHairStrand(parent, points, radius, material, segments = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 6, false), material);
  parent.add(strand);
  return strand;
}

function makeCharacter(kind) {
  const female = kind === 'female';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = makeMaterial(palette.skin, { roughness: 0.72 });
  const hair = makeMaterial(female ? 0xe5ecec : 0x111922, { roughness: 0.36, metalness: 0.04 });
  const hairShade = makeMaterial(female ? 0xb8d4d6 : 0x050a0e, { roughness: 0.46, metalness: 0.03 });
  const hairLight = makeMaterial(female ? 0xffffff : 0x263640, { roughness: 0.33, metalness: 0.08 });
  const cloth = makeMaterial(female ? 0xf0f1ea : 0x19232b, { roughness: 0.54 });
  const clothLight = makeMaterial(female ? 0xffffff : 0xe2e7e2, { roughness: 0.6 });
  const clothShade = makeMaterial(female ? 0xaecbd1 : 0x080f15, { roughness: 0.56 });
  const stockings = makeMaterial(female ? 0xdde7e7 : 0x111820, { roughness: 0.72 });
  const dark = makeMaterial(0x070d12, { roughness: 0.55 });
  const glow = makeMaterial(female ? palette.cyan : palette.gold, {
    transparent: true,
    opacity: female ? 0.8 : 0.62,
    emissive: female ? palette.cyan : palette.gold,
    emissiveIntensity: 1.4,
    depthWrite: false
  });

  const hips = addMesh(body, new THREE.SphereGeometry(0.255, 22, 14), female ? clothShade : dark, [0, 1.03, 0], null, [1.04, 0.68, 0.8]);
  hips.rotation.x = 0.02;

  if (female) {
    const skirt = addMesh(body, new THREE.CylinderGeometry(0.25, 0.49, 0.7, 28, 1, true), cloth, [0, 0.76, 0]);
    skirt.scale.z = 0.76;
    const skirtShadow = addMesh(body, new THREE.CylinderGeometry(0.34, 0.5, 0.28, 28, 1, true), clothShade, [0, 0.5, 0]);
    skirtShadow.scale.z = 0.77;
    addMesh(body, new THREE.TorusGeometry(0.47, 0.011, 5, 42), glow, [0, 0.43, 0], [Math.PI / 2, 0, 0], [1, 0.78, 1]);
    addMesh(body, new THREE.BoxGeometry(0.18, 0.76, 0.035), clothLight, [-0.19, 0.74, -0.18], [-0.04, 0, -0.1]);
    addMesh(body, new THREE.BoxGeometry(0.18, 0.8, 0.035), clothLight, [0.19, 0.72, -0.18], [-0.04, 0, 0.1]);
  } else {
    [-0.125, 0.125].forEach((x) => {
      const leg = addMesh(body, new THREE.CapsuleGeometry(0.075, 0.78, 5, 10), dark, [x, 0.61, 0]);
      leg.scale.z = 0.88;
      addMesh(body, new THREE.BoxGeometry(0.17, 0.13, 0.32), clothLight, [x, 0.11, 0.08]);
    });
  }

  const torso = addMesh(body, new THREE.CapsuleGeometry(0.26, 0.48, 6, 18), cloth, [0, 1.48, 0]);
  torso.scale.set(1.05, 1, 0.68);

  if (female) {
    addMesh(body, new THREE.CylinderGeometry(0.245, 0.22, 0.12, 22), clothShade, [0, 1.12, 0], null, [1, 1, 0.7]);
    addMesh(body, new THREE.BoxGeometry(0.08, 0.62, 0.03), clothLight, [0, 1.5, 0.222]);
    addMesh(body, new THREE.BoxGeometry(0.31, 0.09, 0.035), glow, [0, 1.16, 0.212]);
    addMesh(body, new THREE.BoxGeometry(0.24, 0.06, 0.045), clothLight, [-0.18, 1.78, 0.17], [0.1, -0.4, -0.28]);
    addMesh(body, new THREE.BoxGeometry(0.24, 0.06, 0.045), clothLight, [0.18, 1.78, 0.17], [0.1, 0.4, 0.28]);
    const moonCrest = addMesh(body, new THREE.TorusGeometry(0.085, 0.013, 5, 28, Math.PI * 1.45), glow, [0, 1.53, 0.236], [0, 0, 0.32]);
    moonCrest.scale.y = 1.05;
  } else {
    const tee = addMesh(body, new THREE.CapsuleGeometry(0.085, 0.46, 5, 12), clothLight, [0, 1.5, 0.16]);
    tee.scale.set(0.9, 1, 0.38);
    tee.rotation.x = -0.035;
    addMesh(body, new THREE.BoxGeometry(0.23, 0.63, 0.042), cloth, [-0.155, 1.5, 0.195], [0, 0, -0.1]);
    addMesh(body, new THREE.BoxGeometry(0.23, 0.63, 0.042), cloth, [0.155, 1.5, 0.195], [0, 0, 0.1]);
    addMesh(body, new THREE.BoxGeometry(0.11, 0.3, 0.05), dark, [-0.16, 1.73, 0.229], [0.04, 0, -0.52]);
    addMesh(body, new THREE.BoxGeometry(0.11, 0.3, 0.05), dark, [0.16, 1.73, 0.229], [0.04, 0, 0.52]);
    addMesh(body, new THREE.BoxGeometry(0.37, 0.066, 0.05), dark, [0, 1.82, 0.205]);
    addMesh(body, new THREE.BoxGeometry(0.43, 0.07, 0.42), clothShade, [0, 1.14, 0]);
  }

  addMesh(body, new THREE.CylinderGeometry(0.065, 0.076, 0.17, 16), skin, [0, 1.9, 0]);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.13, 0);
  body.add(headGroup);
  addMesh(headGroup, new THREE.SphereGeometry(0.245, 32, 24), skin, [0, 0, 0], null, [0.88, 1.08, 0.9]);
  addMesh(headGroup, new THREE.SphereGeometry(0.047, 14, 10), skin, [-0.219, -0.005, 0], null, [0.55, 1, 0.7]);
  addMesh(headGroup, new THREE.SphereGeometry(0.047, 14, 10), skin, [0.219, -0.005, 0], null, [0.55, 1, 0.7]);

  const faceMaterial = new THREE.MeshBasicMaterial({
    map: makeFaceTexture(female),
    transparent: true,
    alphaTest: 0.015,
    depthWrite: false,
    toneMapped: false
  });
  const face = addMesh(headGroup, new THREE.PlaneGeometry(0.36, 0.45), faceMaterial, [0, -0.005, 0.288]);
  face.renderOrder = 4;

  const hairCap = addMesh(headGroup, new THREE.SphereGeometry(0.267, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.7), hair, [0, 0.075, -0.035], null, [1, 1.02, 1.02]);
  hairCap.rotation.x = -0.06;
  addMesh(headGroup, new THREE.SphereGeometry(0.25, 22, 16), hairShade, [0, 0.06, -0.095], null, [1.02, 1.02, 0.86]);

  if (female) {
    addHairStrand(headGroup, [[-0.22, 0.18, 0.15], [-0.27, 0.05, 0.19], [-0.29, -0.22, 0.13], [-0.31, -0.48, 0.02]], 0.048, hairLight);
    addHairStrand(headGroup, [[0.22, 0.18, 0.15], [0.27, 0.05, 0.19], [0.29, -0.22, 0.13], [0.31, -0.48, 0.02]], 0.048, hairLight);
    addHairStrand(headGroup, [[-0.18, 0.19, 0.2], [-0.11, 0.08, 0.25], [0.01, 0.12, 0.27]], 0.038, hair);
    addHairStrand(headGroup, [[0.18, 0.19, 0.2], [0.11, 0.08, 0.25], [-0.01, 0.12, 0.27]], 0.038, hair);
    addHairStrand(headGroup, [[-0.2, -0.02, -0.16], [-0.29, -0.38, -0.14], [-0.27, -0.83, -0.04]], 0.06, hair);
    addHairStrand(headGroup, [[0.2, -0.02, -0.16], [0.29, -0.38, -0.14], [0.27, -0.83, -0.04]], 0.06, hair);
    addMesh(headGroup, new THREE.TorusGeometry(0.276, 0.011, 5, 39), glow, [0.09, 0.2, 0.12], [0.22, 0.22, -0.24]);
    addMesh(headGroup, new THREE.SphereGeometry(0.023, 10, 8), glow, [0.32, 0.13, 0.06]);
  } else {
    addHairStrand(headGroup, [[-0.24, 0.16, 0.14], [-0.22, 0.06, 0.22], [-0.16, -0.07, 0.24]], 0.052, hairLight);
    addHairStrand(headGroup, [[-0.13, 0.22, 0.16], [-0.08, 0.08, 0.24], [0.02, -0.02, 0.265]], 0.055, hair);
    addHairStrand(headGroup, [[0.03, 0.23, 0.13], [0.11, 0.1, 0.23], [0.2, -0.04, 0.22]], 0.057, hairLight);
    addHairStrand(headGroup, [[0.15, 0.19, 0.13], [0.2, 0.09, 0.2], [0.26, -0.02, 0.15]], 0.045, hair);
    addHairStrand(headGroup, [[-0.17, 0.15, -0.18], [-0.13, 0.23, -0.12], [-0.04, 0.3, -0.1]], 0.05, hairShade);
    addHairStrand(headGroup, [[0.06, 0.16, -0.2], [0.14, 0.24, -0.14], [0.22, 0.24, -0.08]], 0.045, hair);
  }

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  leftArm.position.set(-0.32, 1.73, 0);
  rightArm.position.set(0.32, 1.73, 0);
  body.add(leftArm, rightArm);
  [-1, 1].forEach((side, index) => {
    const armGroup = index === 0 ? leftArm : rightArm;
    const upperSleeve = addMesh(armGroup, new THREE.CapsuleGeometry(0.069, 0.24, 5, 10), cloth, [0, -0.2, 0]);
    upperSleeve.scale.z = 0.9;
    const cuff = addMesh(armGroup, new THREE.CylinderGeometry(0.072, 0.064, 0.09, 12), clothLight, [0, -0.39, 0]);
    cuff.rotation.z = side * 0.04;
    const forearm = addMesh(armGroup, new THREE.CapsuleGeometry(0.057, 0.22, 5, 10), female ? skin : clothLight, [0, -0.52, 0.005]);
    forearm.scale.z = 0.88;
    addMesh(armGroup, new THREE.SphereGeometry(0.062, 14, 10), skin, [side * 0.006, -0.7, 0.012], [0.1, 0, 0], [0.84, 1.2, 0.72]);
    armGroup.rotation.z = side * 0.075;
  });

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  leftLeg.position.set(-0.115, 1.0, 0);
  rightLeg.position.set(0.115, 1.0, 0);
  body.add(leftLeg, rightLeg);
  if (female) {
    [leftLeg, rightLeg].forEach((legGroup) => {
      const leg = addMesh(legGroup, new THREE.CapsuleGeometry(0.055, 0.68, 5, 10), stockings, [0, -0.42, 0]);
      leg.scale.z = 0.86;
      addMesh(legGroup, new THREE.CylinderGeometry(0.071, 0.061, 0.23, 14), dark, [0, -0.8, 0.02]);
      addMesh(legGroup, new THREE.BoxGeometry(0.13, 0.075, 0.25), dark, [0, -0.94, 0.07]);
    });
  }

  root.userData = { leftArm, rightArm, leftLeg, rightLeg, body, head: headGroup, hairCap, female, baseY: 0 };
  body.position.y = 0;
  root.scale.setScalar(female ? 0.99 : 1.01);
  root.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = !isCompact;
      object.receiveShadow = false;
    }
  });
  return root;
}

function makeGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(109,231,223,0)') {
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = 256;
  canvasTexture.height = 256;
  const context = canvasTexture.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 3, 128, 128, 124);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.18, 'rgba(255,255,255,.62)');
  gradient.addColorStop(0.55, 'rgba(109,231,223,.14)');
  gradient.addColorStop(1, outer);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createGlowSprite(color, scale = 4, opacity = 0.6) {
  const texture = makeGlowTexture('rgba(255,255,255,1)', 'rgba(0,0,0,0)');
  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function makeWindowTexture() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 128;
  textureCanvas.height = 256;
  const context = textureCanvas.getContext('2d');
  context.fillStyle = '#06111b';
  context.fillRect(0, 0, 128, 256);
  const colors = ['#d9eee9', '#79d8d3', '#e6c881', '#86a9bd'];
  for (let y = 8; y < 250; y += 16) {
    for (let x = 7; x < 120; x += 16) {
      if ((x * 3 + y * 5) % 7 < 3) {
        context.globalAlpha = 0.16 + ((x + y) % 5) * 0.1;
        context.fillStyle = colors[(x + y) % colors.length];
        context.fillRect(x, y, 7, 4);
      }
    }
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1.3, 2.2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildSky() {
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x02060c) },
      midColor: { value: new THREE.Color(0x0b2233) },
      bottomColor: { value: new THREE.Color(0x162a34) }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float horizon = smoothstep(-0.22, 0.3, h);
        vec3 color = mix(bottomColor, midColor, horizon);
        color = mix(color, topColor, smoothstep(0.2, 0.9, h));
        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(78, 32, 18), skyMaterial);
  scene.add(sky);

  const positions = [];
  for (let index = 0; index < (isCompact ? 360 : 740); index += 1) {
    const radius = 48 + Math.random() * 22;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloat(0.02, 0.96));
    positions.push(
      Math.sin(phi) * Math.cos(theta) * radius,
      Math.cos(phi) * radius * 0.8 + 6,
      Math.sin(phi) * Math.sin(theta) * radius
    );
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const starMaterial = new THREE.PointsMaterial({
    color: 0xb9e2e0,
    size: 0.075,
    transparent: true,
    opacity: 0.7,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  scene.add(new THREE.Points(starGeometry, starMaterial));

  moon = new THREE.Group();
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(5.3, 64),
    new THREE.MeshBasicMaterial({ color: 0xeaf4ef, transparent: true, opacity: 0.9, depthWrite: false })
  );
  moon.add(moonDisc);
  const eclipse = new THREE.Mesh(
    new THREE.CircleGeometry(5.05, 64),
    new THREE.MeshBasicMaterial({ color: 0x09131d, transparent: true, opacity: 0.7, depthWrite: false })
  );
  eclipse.position.set(1.55, 0.7, 0.02);
  moon.add(eclipse);
  const glow = createGlowSprite(0xa8efea, 18, 0.35);
  moon.add(glow);
  moon.position.set(8, 16, -34);
  moon.rotation.y = -0.24;
  scene.add(moon);

  const haloGeometry = new THREE.TorusGeometry(8.8, 0.028, 4, 100);
  const haloMaterial = new THREE.MeshBasicMaterial({ color: 0x7bddd7, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Mesh(haloGeometry, haloMaterial);
  halo.position.copy(moon.position);
  halo.rotation.set(0.32, -0.42, 0.14);
  scene.add(halo);
  moon.userData.halo = halo;
}

function buildCampus() {
  plazaGroup = new THREE.Group();
  scene.add(plazaGroup);

  const ground = addMesh(
    plazaGroup,
    new THREE.CircleGeometry(26, 96),
    makeMaterial(0x091721, { roughness: 0.78, metalness: 0.18 }),
    [0, -0.16, 0],
    [-Math.PI / 2, 0, 0]
  );
  ground.receiveShadow = !isCompact;

  const plaza = addMesh(
    plazaGroup,
    new THREE.CylinderGeometry(9.2, 9.5, 0.35, 72),
    makeMaterial(0x102734, { roughness: 0.47, metalness: 0.28 }),
    [0, 0, 0]
  );
  plaza.receiveShadow = !isCompact;
  addMesh(plazaGroup, new THREE.TorusGeometry(8.8, 0.035, 4, 100), makeMaterial(0x6de7df, { emissive: 0x2aa7a7, emissiveIntensity: 1.4, transparent: true, opacity: 0.58 }), [0, 0.18, 0], [Math.PI / 2, 0, 0]);
  addMesh(plazaGroup, new THREE.TorusGeometry(6.2, 0.025, 4, 90), makeMaterial(0xf0cb83, { emissive: 0x9c6f27, emissiveIntensity: 1.1, transparent: true, opacity: 0.35 }), [0, 0.19, 0], [Math.PI / 2, 0, 0]);

  const windowTexture = makeWindowTexture();
  const buildingMaterial = new THREE.MeshStandardMaterial({
    color: 0x0a1a27,
    roughness: 0.34,
    metalness: 0.52,
    map: windowTexture,
    emissive: 0x173749,
    emissiveIntensity: 0.48,
    emissiveMap: windowTexture
  });
  const buildings = [
    [-15, 7, -14, 8, 14, 6, -0.15],
    [14, 8, -16, 10, 16, 7, 0.17],
    [-22, 5, -4, 6, 10, 7, 0.1],
    [22, 6, -2, 6, 12, 6, -0.12],
    [-10, 4, -24, 8, 8, 5, 0.03],
    [7, 4.5, -26, 7, 9, 5, -0.02]
  ];
  buildings.forEach(([x, y, z, width, height, depth, angle]) => {
    const building = addMesh(plazaGroup, new THREE.BoxGeometry(width, height, depth), buildingMaterial, [x, y, z], [0, angle, 0]);
    building.castShadow = false;
    const edgeMaterial = makeMaterial(0x8bdad6, { emissive: 0x3ca4a6, emissiveIntensity: 1.3, transparent: true, opacity: 0.42 });
    addMesh(plazaGroup, new THREE.BoxGeometry(0.06, height * 0.92, 0.06), edgeMaterial, [x - width * 0.4, y + 0.2, z + depth * 0.5], [0, angle, 0]);
    addMesh(plazaGroup, new THREE.BoxGeometry(0.06, height * 0.92, 0.06), edgeMaterial, [x + width * 0.4, y + 0.2, z + depth * 0.5], [0, angle, 0]);
  });

  for (let index = 0; index < 16; index += 1) {
    const angle = (index / 16) * Math.PI * 2;
    const radius = 12.5 + (index % 3) * 1.3;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    addMesh(plazaGroup, new THREE.CylinderGeometry(0.15, 0.19, 0.55, 7), makeMaterial(0x19262c, { roughness: 0.7 }), [x, 0.18, z]);
    addMesh(plazaGroup, new THREE.SphereGeometry(0.48, 8, 6), makeMaterial(0x173029, { roughness: 0.8 }), [x, 1.03, z], null, [0.8, 1.35, 0.8]);
    if (index % 2 === 0) {
      const lamp = addMesh(plazaGroup, new THREE.BoxGeometry(0.04, 0.8, 0.04), makeMaterial(0x6de7df, { emissive: 0x52c8c7, emissiveIntensity: 1.8 }), [x, 0.68, z]);
      lamp.rotation.z = 0.16;
    }
  }

  const ring = addMesh(
    plazaGroup,
    new THREE.TorusGeometry(3.25, 0.055, 6, 96),
    makeMaterial(0xcef5ef, { emissive: 0x3ebebe, emissiveIntensity: 1.8, transparent: true, opacity: 0.5 }),
    [1.3, 1.45, -2.5],
    [0.18, -0.18, 0.15]
  );
  ring.userData.magicRing = true;
  const innerRing = addMesh(
    plazaGroup,
    new THREE.TorusGeometry(2.45, 0.018, 4, 80),
    makeMaterial(0xf0cb83, { emissive: 0xc18e38, emissiveIntensity: 1.35, transparent: true, opacity: 0.4 }),
    [1.3, 1.45, -2.5],
    [0.18, -0.18, 0.15]
  );
  innerRing.userData.magicRingInner = true;
  plazaGroup.userData.ring = ring;
  plazaGroup.userData.innerRing = innerRing;

  const shardGroup = new THREE.Group();
  plazaGroup.add(shardGroup);
  const shardMaterial = new THREE.MeshBasicMaterial({ color: 0xe8f9f4, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  for (let index = 0; index < 28; index += 1) {
    const shard = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.38), shardMaterial);
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.6 + Math.random() * 5;
    shard.position.set(Math.cos(angle) * radius, 0.5 + Math.random() * 3.4, Math.sin(angle) * radius - 1);
    shard.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    shard.userData = { angle, radius, speed: 0.08 + Math.random() * 0.22, baseY: shard.position.y, phase: Math.random() * Math.PI * 2 };
    shardGroup.add(shard);
  }
  plazaGroup.userData.shards = shardGroup;

  heroMale = makeCharacter('male');
  heroMale.position.set(-0.9, 0.24, 0.25);
  heroMale.rotation.y = 0.08;
  plazaGroup.add(heroMale);
  heroFemale = makeCharacter('female');
  heroFemale.position.set(1.05, 0.24, -0.1);
  heroFemale.rotation.y = -0.12;
  plazaGroup.add(heroFemale);

  const maleGlow = createGlowSprite(palette.gold, 2.1, 0.13);
  maleGlow.position.set(0, 1.2, -0.16);
  heroMale.add(maleGlow);
  const femaleGlow = createGlowSprite(palette.cyan, 2.4, 0.17);
  femaleGlow.position.set(0, 1.2, -0.16);
  heroFemale.add(femaleGlow);

  buildCrowd(plazaGroup, 9.8, 34);
}

function buildCrowd(parent, radius, count) {
  const crowd = new THREE.Group();
  const bodyMaterial = makeMaterial(0x0e1b24, { roughness: 0.7 });
  const phoneMaterial = makeMaterial(0xdffef8, { emissive: 0x89dcd7, emissiveIntensity: 1.7 });
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const distance = radius + (Math.random() - 0.5) * 1.8;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    const person = new THREE.Group();
    person.position.set(x, 0.18, z);
    person.rotation.y = -angle + Math.PI / 2;
    const height = 0.78 + Math.random() * 0.23;
    addMesh(person, new THREE.CapsuleGeometry(0.12, height, 3, 6), bodyMaterial, [0, height * 0.5 + 0.35, 0]);
    addMesh(person, new THREE.SphereGeometry(0.13, 8, 6), makeMaterial(0x090f14), [0, height + 0.42, 0]);
    if (index % 3 === 0) addMesh(person, new THREE.BoxGeometry(0.055, 0.12, 0.02), phoneMaterial, [0.12, height * 0.72, 0.02], [0, 0, -0.2]);
    crowd.add(person);
  }
  parent.add(crowd);
}

function buildStage() {
  stageGroup = new THREE.Group();
  stageGroup.visible = false;
  scene.add(stageGroup);

  const base = addMesh(
    stageGroup,
    new THREE.CylinderGeometry(8.6, 9.4, 0.55, 96),
    makeMaterial(0x081723, { roughness: 0.35, metalness: 0.45 }),
    [0, 0.08, 0]
  );
  base.receiveShadow = !isCompact;
  addMesh(stageGroup, new THREE.CylinderGeometry(8.15, 8.15, 0.18, 96), makeMaterial(0x102f3d, { roughness: 0.3, metalness: 0.55 }), [0, 0.4, 0]);
  addMesh(stageGroup, new THREE.TorusGeometry(8.2, 0.06, 6, 110), makeMaterial(0x6de7df, { emissive: 0x3fd4d1, emissiveIntensity: 1.8, transparent: true, opacity: 0.8 }), [0, 0.52, 0], [Math.PI / 2, 0, 0]);

  const arch = addMesh(stageGroup, new THREE.TorusGeometry(7.1, 0.09, 6, 90, Math.PI), makeMaterial(0x7ce8e1, { emissive: 0x2fb5b4, emissiveIntensity: 1.7, transparent: true, opacity: 0.68 }), [0, 5.25, -3.5], [0, 0, 0]);
  arch.rotation.z = 0;
  const archInner = addMesh(stageGroup, new THREE.TorusGeometry(6.1, 0.025, 4, 80, Math.PI), makeMaterial(0xf0cb83, { emissive: 0xb88434, emissiveIntensity: 1.2, transparent: true, opacity: 0.52 }), [0, 5.25, -3.52]);
  archInner.rotation.z = 0;

  for (let index = 0; index < 18; index += 1) {
    const angle = (index / 18) * Math.PI * 2;
    const radius = 9.4;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const column = addMesh(stageGroup, new THREE.CylinderGeometry(0.045, 0.045, 2.8 + (index % 3) * 0.55, 6), makeMaterial(0x6de7df, { emissive: 0x6de7df, emissiveIntensity: 1.1, transparent: true, opacity: 0.25 }), [x, 1.7, z]);
    column.rotation.z = Math.cos(angle) * 0.04;
  }

  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0x82e9e2, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = [];
  [-5, 5].forEach((x, index) => {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.8, 13, 24, 1, true), beamMaterial.clone());
    beam.position.set(x, 7, -1.2);
    beam.rotation.z = index ? 0.35 : -0.35;
    beam.userData.phase = Math.PI * index;
    stageGroup.add(beam);
    beams.push(beam);
  });
  stageGroup.userData.beams = beams;

  performer = makeCharacter('female');
  performer.scale.setScalar(0.94);
  performer.position.set(0, 0.52, 0);
  stageGroup.add(performer);
  const performerGlow = createGlowSprite(palette.cyan, 3.4, 0.18);
  performerGlow.position.set(0, 1.2, -0.1);
  performer.add(performerGlow);

  const floorMotif = addMesh(stageGroup, new THREE.RingGeometry(1.8, 1.86, 64), new THREE.MeshBasicMaterial({ color: 0x83ece4, transparent: true, opacity: 0.26, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 0.51, 0], [-Math.PI / 2, 0, 0]);
  floorMotif.userData.stageRing = true;

  buildCrowd(stageGroup, 12.5, 52);
}

function buildRooftop() {
  rooftopGroup = new THREE.Group();
  rooftopGroup.visible = false;
  scene.add(rooftopGroup);

  const roof = addMesh(rooftopGroup, new THREE.BoxGeometry(22, 0.45, 14), makeMaterial(0x0b1822, { roughness: 0.58, metalness: 0.22 }), [0, -0.15, 0]);
  roof.receiveShadow = !isCompact;
  addMesh(rooftopGroup, new THREE.BoxGeometry(22, 1.05, 0.35), makeMaterial(0x0f222d), [0, 0.45, -6.8]);
  [-10.8, 10.8].forEach((x) => addMesh(rooftopGroup, new THREE.BoxGeometry(0.35, 1.05, 14), makeMaterial(0x0f222d), [x, 0.45, 0]));
  addMesh(rooftopGroup, new THREE.BoxGeometry(22, 0.05, 0.06), makeMaterial(0x6de7df, { emissive: 0x43b6b3, emissiveIntensity: 1.1 }), [0, 0.94, -6.61]);
  addMesh(rooftopGroup, new THREE.BoxGeometry(22, 0.05, 0.06), makeMaterial(0x6de7df, { emissive: 0x43b6b3, emissiveIntensity: 0.8 }), [0, 0.94, 6.61]);

  const skyline = new THREE.Group();
  for (let index = 0; index < 28; index += 1) {
    const width = 0.7 + Math.random() * 2.5;
    const height = 2 + Math.random() * 10;
    const x = -26 + index * 1.9 + Math.random() * 0.7;
    const z = -18 - Math.random() * 10;
    const material = makeMaterial(index % 4 === 0 ? 0x173849 : 0x0a1a25, { emissive: 0x0f2836, emissiveIntensity: 0.5 });
    addMesh(skyline, new THREE.BoxGeometry(width, height, 3), material, [x, height * 0.5 - 1, z]);
  }
  rooftopGroup.add(skyline);

  const railMaterial = makeMaterial(0x8adfda, { emissive: 0x2a9da5, emissiveIntensity: 0.8, transparent: true, opacity: 0.35 });
  for (let index = -5; index <= 5; index += 1) {
    addMesh(rooftopGroup, new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5), railMaterial, [index * 1.8, 0.62, 6.68]);
  }
  addMesh(rooftopGroup, new THREE.CylinderGeometry(0.04, 0.04, 19, 8), railMaterial, [0, 1.17, 6.68], [0, 0, Math.PI / 2]);

  const roofRing = addMesh(rooftopGroup, new THREE.TorusGeometry(2.55, 0.035, 5, 80), makeMaterial(0x6de7df, { emissive: 0x35b2b0, emissiveIntensity: 1.3, transparent: true, opacity: 0.36 }), [0, 1.48, -1.8], [0.1, 0, 0]);
  roofRing.userData.roofRing = true;
  rooftopGroup.userData.ring = roofRing;
}

function setupScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040b12);
  scene.fog = new THREE.FogExp2(0x061019, 0.014);

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 130);
  camera.position.set(0, 5.4, 11.2);

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isCompact,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompact ? 1.35 : 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = !isCompact;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const hemi = new THREE.HemisphereLight(0x92d8d6, 0x05090c, 1.65);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xd9f1ec, 2.35);
  moonLight.position.set(8, 14, 6);
  moonLight.castShadow = !isCompact;
  if (!isCompact) {
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -13;
    moonLight.shadow.camera.right = 13;
    moonLight.shadow.camera.top = 13;
    moonLight.shadow.camera.bottom = -13;
  }
  scene.add(moonLight);
  const cyanLight = new THREE.PointLight(0x6de7df, 28, 24, 2);
  cyanLight.position.set(-6, 5, 4);
  scene.add(cyanLight);
  const warmLight = new THREE.PointLight(0xffa379, 18, 20, 2);
  warmLight.position.set(7, 3.5, 2);
  scene.add(warmLight);

  buildSky();
  buildCampus();
  buildStage();
  buildRooftop();
}

class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.ambient = null;
    this.stageTimer = null;
    this.step = 0;
  }

  init() {
    if (this.context) {
      this.context.resume().catch(() => {});
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.context.destination);
    this.startAmbient();
  }

  startAmbient() {
    if (!this.context || this.ambient) return;
    const group = this.context.createGain();
    group.gain.value = 0.13;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    filter.Q.value = 0.7;
    group.connect(filter);
    filter.connect(this.master);
    const frequencies = [110, 164.81, 220, 277.18];
    const oscillators = frequencies.map((frequency, index) => {
      const oscillator = this.context.createOscillator();
      oscillator.type = index % 2 ? 'sine' : 'triangle';
      oscillator.frequency.value = frequency;
      const gain = this.context.createGain();
      gain.gain.value = index === 0 ? 0.22 : 0.07;
      oscillator.connect(gain);
      gain.connect(group);
      oscillator.start();
      return oscillator;
    });
    const lfo = this.context.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = this.context.createGain();
    lfoGain.gain.value = 0.045;
    lfo.connect(lfoGain);
    lfoGain.connect(group.gain);
    lfo.start();
    this.ambient = { group, filter, oscillators, lfo };
  }

  setMuted(muted) {
    if (!this.master || !this.context) return;
    this.master.gain.cancelScheduledValues(this.context.currentTime);
    this.master.gain.linearRampToValueAtTime(muted ? 0 : 0.32, this.context.currentTime + 0.12);
  }

  tone(frequency, duration = 0.18, options = {}) {
    if (!this.context || state.soundMuted) return;
    const now = this.context.currentTime + (options.delay || 0);
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = options.type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    if (options.slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, options.slide), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(options.volume || 0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.04);
  }

  click() {
    this.tone(480, 0.08, { type: 'triangle', volume: 0.07, slide: 620 });
  }

  collect(combo = 0) {
    const base = 523.25 * Math.pow(2, Math.min(combo, 7) / 12);
    this.tone(base, 0.18, { type: 'sine', volume: 0.12, slide: base * 1.3 });
    this.tone(base * 1.5, 0.26, { type: 'triangle', volume: 0.055, delay: 0.045 });
  }

  choice() {
    this.tone(290, 0.12, { type: 'triangle', volume: 0.08, slide: 390 });
    this.tone(580, 0.22, { type: 'sine', volume: 0.06, delay: 0.04, slide: 720 });
  }

  startStageMusic() {
    if (!this.context || this.stageTimer) return;
    this.step = 0;
    const notes = [220, 277.18, 329.63, 440, 369.99, 329.63, 277.18, 246.94];
    const tick = () => {
      if (!state.stageRunning || state.soundMuted) return;
      const note = notes[this.step % notes.length];
      this.tone(note, 0.32, { type: 'triangle', volume: 0.035 });
      if (this.step % 4 === 0) this.tone(note / 2, 0.45, { type: 'sine', volume: 0.055 });
      this.step += 1;
    };
    tick();
    this.stageTimer = window.setInterval(tick, 420);
  }

  stopStageMusic() {
    if (this.stageTimer) window.clearInterval(this.stageTimer);
    this.stageTimer = null;
  }
}

const sound = new SoundEngine();

function setCamera(position, target, snap = false) {
  cameraGoal.position.copy(position);
  cameraGoal.target.copy(target);
  if (snap) {
    camera.position.copy(position);
    camera.lookAt(target);
  }
}

function setScene(name, instant = false) {
  state.scene = name;
  plazaGroup.visible = name === 'plaza';
  stageGroup.visible = name === 'stage';
  rooftopGroup.visible = name === 'rooftop';

  if (name === 'plaza') {
    setCamera(new THREE.Vector3(isCompact ? 0.2 : 0.1, 5.1, isCompact ? 13.4 : 11.3), new THREE.Vector3(0, 1.7, -0.4), instant);
    if (heroMale && heroFemale) {
      heroMale.position.set(-0.9, 0.02, 0.25);
      heroFemale.position.set(1.05, 0.02, -0.1);
      heroMale.rotation.y = 0.08;
      heroFemale.rotation.y = -0.12;
    }
  } else if (name === 'stage') {
    setCamera(new THREE.Vector3(isCompact ? 0.1 : 0, isCompact ? 7.2 : 7.6, isCompact ? 14.8 : 15.2), new THREE.Vector3(0, 1.05, 0.2), instant);
  } else if (name === 'rooftop') {
    setCamera(new THREE.Vector3(isCompact ? 0.3 : 0.8, 4.2, 10.4), new THREE.Vector3(0, 1.7, -1.2), instant);
  }
}

function updateCamera(delta) {
  const ease = 1 - Math.exp(-delta * 2.9);
  camera.position.lerp(cameraGoal.position, ease);
  tempVector.copy(cameraGoal.target);
  if (state.scene === 'plaza' && !state.started) {
    titleTime += delta;
    tempVector.x += Math.sin(titleTime * 0.2) * 0.13;
    camera.position.x += Math.sin(titleTime * 0.16) * 0.004;
  }
  if (!reducedMotion && state.scene === 'plaza') {
    camera.position.y += Math.sin(clock.elapsedTime * 0.38) * 0.0018;
  }
  if (shakeAmount > 0.001) {
    camera.position.x += (Math.random() - 0.5) * shakeAmount;
    camera.position.y += (Math.random() - 0.5) * shakeAmount;
    shakeAmount *= 0.9;
  }
  camera.lookAt(tempVector);
}

function animateCharacter(character, time, moving = false) {
  if (!character) return;
  const data = character.userData;
  const speed = moving ? 8.5 : 1.8;
  data.body.position.y = 0;
  if (!reducedMotion) {
    data.body.position.y += Math.sin(time * speed) * (moving ? 0.045 : 0.012);
    data.leftArm.rotation.x = moving ? Math.sin(time * speed) * 0.65 : Math.sin(time * 1.25) * 0.025;
    data.rightArm.rotation.x = moving ? -Math.sin(time * speed) * 0.65 : -Math.sin(time * 1.25) * 0.025;
    data.leftLeg.rotation.x = moving ? -Math.sin(time * speed) * 0.42 : 0;
    data.rightLeg.rotation.x = moving ? Math.sin(time * speed) * 0.42 : 0;
    data.head.rotation.z = Math.sin(time * 0.55) * 0.018;
  }
}

function animateWorld(delta) {
  const time = clock.elapsedTime;
  if (moon) {
    moon.userData.halo.rotation.z += delta * 0.025;
    moon.userData.halo.rotation.y += delta * 0.008;
    moon.position.y = 16 + Math.sin(time * 0.18) * 0.16;
  }
  if (plazaGroup?.visible) {
    const ring = plazaGroup.userData.ring;
    const innerRing = plazaGroup.userData.innerRing;
    ring.rotation.z += delta * 0.08;
    innerRing.rotation.z -= delta * 0.13;
    plazaGroup.userData.shards.children.forEach((shard) => {
      const data = shard.userData;
      data.angle += delta * data.speed;
      shard.position.x = Math.cos(data.angle) * data.radius;
      shard.position.z = Math.sin(data.angle) * data.radius - 1;
      shard.position.y = data.baseY + Math.sin(time * 0.6 + data.phase) * 0.16;
      shard.rotation.y += delta * data.speed;
    });
    animateCharacter(heroMale, time);
    animateCharacter(heroFemale, time + 1.1);
  }
  if (stageGroup?.visible) {
    const beams = stageGroup.userData.beams;
    beams.forEach((beam, index) => {
      beam.rotation.z = (index ? 0.35 : -0.35) + Math.sin(time * 0.35 + beam.userData.phase) * 0.18;
      beam.material.opacity = 0.06 + Math.sin(time * 0.8 + index) * 0.02;
    });
    const ring = stageGroup.children.find((child) => child.userData.stageRing);
    if (ring) ring.rotation.z += delta * 0.12;
    animateCharacter(performer, time + 0.5, state.stageRunning);
    stageNotes.forEach((note) => {
      note.group.rotation.y += delta * 1.8;
      note.group.rotation.x += delta * 0.6;
      note.group.position.y = note.baseY + Math.sin(time * 2.1 + note.phase) * 0.12;
      note.glow.material.opacity = 0.38 + Math.sin(time * 2.2 + note.phase) * 0.12;
    });
  }
  if (rooftopGroup?.visible) {
    rooftopGroup.userData.ring.rotation.z += delta * 0.07;
  }
  noteParticles = noteParticles.filter((particle) => {
    particle.life -= delta;
    particle.mesh.position.addScaledVector(particle.velocity, delta);
    particle.mesh.material.opacity = Math.max(0, particle.life / particle.maxLife);
    particle.mesh.rotation.z += delta * 3;
    if (particle.life <= 0) {
      particle.mesh.parent?.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      particle.mesh.material.dispose();
      return false;
    }
    return true;
  });
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 761 ? 1.35 : 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  setScene(state.scene, true);
}

function render() {
  const delta = Math.min(clock.getDelta(), 0.04);
  interactionTick += delta;
  if (state.stageRunning) updateStageGame(delta);
  updateCamera(delta);
  animateWorld(delta);
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}

function updateStatsUI() {
  fameStat.textContent = Math.min(99, state.fame);
  bondStat.textContent = Math.min(99, state.bond);
  trueStat.textContent = Math.min(99, state.truth);
}

function applyEffects(effects = {}) {
  state.fame = Math.max(0, state.fame + (effects.fame || 0));
  state.bond = Math.max(0, state.bond + (effects.bond || 0));
  state.truth = Math.max(0, state.truth + (effects.truth || 0));
  updateStatsUI();
}

function showToast(message, duration = 1800) {
  toast.textContent = message;
  toast.classList.add('show');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), duration);
}

function setChapter(number, label, location) {
  state.chapter = number;
  chapterIndex.textContent = `${String(number).padStart(2, '0')} / 05`;
  chapterLabel.textContent = label;
  locationTag.textContent = location;
}

function typeText(text) {
  if (typingTimer) window.clearInterval(typingTimer);
  currentFullText = text;
  dialogueText.textContent = '';
  state.typing = true;
  dialogue.classList.add('typing');
  let index = 0;
  const interval = reducedMotion ? 5 : 17;
  typingTimer = window.setInterval(() => {
    index += 1;
    dialogueText.textContent = text.slice(0, index);
    if (index >= text.length) finishTyping();
  }, interval);
}

function finishTyping() {
  if (!state.typing) return;
  window.clearInterval(typingTimer);
  typingTimer = null;
  dialogueText.textContent = currentFullText;
  state.typing = false;
  dialogue.classList.remove('typing');
}

function renderLine(line) {
  speakerName.textContent = line.speaker;
  speakerName.style.color = line.system ? 'var(--cyan)' : line.speaker === '沈砚' ? 'var(--gold)' : 'var(--rose)';
  const portrait = line.system ? null : speakerPortraits[line.speaker];
  if (portrait) {
    if (dialoguePortraitImage.getAttribute('src') !== portrait) dialoguePortraitImage.src = portrait;
    dialoguePortrait.hidden = false;
    dialogue.classList.add('has-portrait');
  } else {
    dialoguePortrait.hidden = true;
    dialoguePortraitImage.removeAttribute('src');
    dialogue.classList.remove('has-portrait');
  }
  advanceHint.hidden = false;
  choiceList.hidden = true;
  dialogue.hidden = false;
  dialogueWrap.hidden = false;
  dialogue.classList.remove('has-choice');
  typeText(line.text);
}

function advanceDialogue() {
  if (state.typing) {
    finishTyping();
    return;
  }
  sequenceIndex += 1;
  if (sequenceIndex < currentSequence.length) {
    renderLine(currentSequence[sequenceIndex]);
    return;
  }
  const complete = sequenceComplete;
  sequenceComplete = null;
  if (complete) complete();
}

function showSequence(lines, complete) {
  currentSequence = lines;
  sequenceIndex = 0;
  sequenceComplete = complete;
  renderLine(lines[0]);
}

function showChoices(choices) {
  choiceList.innerHTML = '';
  choiceList.hidden = false;
  dialogue.classList.add('has-choice');
  advanceHint.hidden = true;
  choices.forEach((choice, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.innerHTML = `<span class="choice-index">0${index + 1}</span><span class="choice-copy"><b>${choice.label}</b><small>${choice.sub}</small></span>`;
    button.addEventListener('click', () => selectChoice(index, choices));
    choiceList.append(button);
  });
}

function selectChoice(index, choices) {
  const choice = choices[index];
  if (!choice) return;
  sound.choice();
  applyEffects(choice.effects);
  choiceList.hidden = true;
  dialogue.classList.remove('has-choice');
  if (choice.response) {
    showSequence([choice.response], () => choice.next && choice.next());
  } else if (choice.next) {
    choice.next();
  }
}

function hideDialogue() {
  dialogueWrap.hidden = true;
  choiceList.hidden = true;
}

function startGame() {
  if (state.started) return;
  sound.init();
  state.started = true;
  splash.classList.add('leaving');
  window.setTimeout(() => { splash.hidden = true; }, 720);
  topbar.hidden = false;
  gameLayer.hidden = false;
  setScene('plaza', true);
  updateStatsUI();
  playPrologue();
}

function playPrologue() {
  setChapter(1, '第一幕 · 迎新夜', '澜川艺术学院 · 月光广场');
  applyEffects({ fame: 0, bond: 1, truth: 0 });
  showSequence([
    { speaker: '旁白', text: '开学前夜，澜川艺术学院的新生群被一段偷拍视频刷屏。' },
    { speaker: '旁白', text: '视频里，一个银白长发的人站在空舞台上唱了一句没人听过的歌。' },
    { speaker: '沈砚', text: '那不是我。' },
    { speaker: '月轨系统', system: true, text: '声纹匹配完成。宿主：沈砚。任务一：在迎新晚会以「霜白」的身份完成一首原创曲。' },
    { speaker: '沈砚', text: '我只是来报到的。' },
    { speaker: '月轨系统', system: true, text: '拒绝将回收你的舞台感知。简单说，你以后听不见节拍。' }
  ], () => {
    showChoices([
      {
        label: '先把规则问清楚，再答应。',
        sub: '系统可以借用，但决定权不能外包。',
        effects: { truth: 2, bond: 1 },
        response: { speaker: '月轨系统', system: true, text: '可以。你完成任务，我保留你的名字。期限：迎新晚会结束。' },
        next: startChapterTwo
      },
      {
        label: '先上台。答案可以留给聚光灯。',
        sub: '赌一次。也许舞台比你更懂你。',
        effects: { fame: 2, bond: 1 },
        response: { speaker: '沈砚', text: '先把那首歌唱完。别让我在全校面前摔下去。' },
        next: startChapterTwo
      },
      {
        label: '不答应。普通人也能处理普通麻烦。',
        sub: '你不想成为任何人的备用答案。',
        effects: { truth: 2, fame: 0, bond: 1 },
        response: { speaker: '月轨系统', system: true, text: '普通麻烦不会在十分钟后把全校灯光切到你脚下。' },
        next: startChapterTwo
      }
    ]);
  });
}

function startChapterTwo() {
  setChapter(2, '第一排月光', '澜川艺术学院 · 迎新舞台');
  applyEffects({ bond: 1 });
  showSequence([
    { speaker: '旁白', text: '迎新晚会开场前，主唱临时失声。体育馆的灯却一盏接一盏亮了起来。' },
    { speaker: '后台老师', text: '那个白发女生呢？她再不上台，今晚就只能放伴奏了。' },
    { speaker: '月轨系统', system: true, text: '霜白，轮到你了。接住八枚月音符，别让节拍断掉。' },
    { speaker: '沈砚', text: '如果我没有接住呢？' },
    { speaker: '月轨系统', system: true, text: '那就用你真实的嗓音，向全场解释为什么你会在这里。' }
  ], beginStageGame);
}

function beginStageGame() {
  hideDialogue();
  setScene('stage', false);
  state.stageRunning = true;
  state.collected = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.stageScore = 0;
  stageCountdown = 38;
  stageSpawnTimer = 0;
  stageClock = 0;
  performer.position.set(0, 0.52, 1.8);
  performer.rotation.y = Math.PI;
  clearStageNotes();
  spawnStageNote();
  stageHud.hidden = false;
  joystick.hidden = !isCompact;
  desktopControls.hidden = isCompact;
  quickActions.hidden = false;
  noteCount.textContent = '0 / 8';
  timerText.textContent = '38.0';
  comboText.textContent = 'x0';
  beatFill.style.transform = 'scaleX(1)';
  stageCue.textContent = '让所有光点落进节拍里';
  sound.startStageMusic();
}

function clearStageNotes() {
  stageNotes.forEach((note) => {
    stageGroup.remove(note.group);
    note.group.traverse((object) => {
      if (object.isMesh) {
        object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
        else object.material.dispose();
      }
    });
  });
  stageNotes = [];
}

function spawnStageNote() {
  if (!state.stageRunning || stageNotes.length >= 8 - state.collected) return;
  const angle = Math.random() * Math.PI * 2;
  const radius = 1.5 + Math.random() * 4.7;
  const group = new THREE.Group();
  const material = makeMaterial(0xb7f8ef, { emissive: 0x3dd8d2, emissiveIntensity: 2.2, transparent: true, opacity: 0.78, depthWrite: false });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), material);
  group.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.015, 4, 28), new THREE.MeshBasicMaterial({ color: 0xf0cb83, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const glow = createGlowSprite(palette.cyan, 1.5, 0.44);
  group.add(glow);
  group.position.set(Math.cos(angle) * radius, 1.05, Math.sin(angle) * radius);
  const baseY = group.position.y;
  const note = { group, glow, baseY, phase: Math.random() * Math.PI * 2, radius: 0.65 };
  stageNotes.push(note);
  stageGroup.add(group);
}

function collectNote(note) {
  const index = stageNotes.indexOf(note);
  if (index >= 0) stageNotes.splice(index, 1);
  stageGroup.remove(note.group);
  state.collected += 1;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.stageScore += 100 * Math.min(8, state.combo);
  noteCount.textContent = `${state.collected} / 8`;
  comboText.textContent = `x${state.bestCombo}`;
  stageCue.textContent = state.collected >= 5 ? '观众的灯海开始跟着你移动' : state.collected >= 3 ? '节拍稳住了' : '第一枚音符很轻，却没有碎';
  sound.collect(state.combo);
  createBurst(note.group.position, palette.cyan, 10);
  shakeAmount = 0.018;
  if (state.collected < 8) spawnStageNote();
  if (state.collected >= 8) finishStageGame(true);
}

function createBurst(position, color, count) {
  for (let index = 0; index < count; index += 1) {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.16), material);
    mesh.position.copy(position);
    const velocity = new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 1.7 + 0.3, (Math.random() - 0.5) * 2.4);
    scene.add(mesh);
    noteParticles.push({ mesh, velocity, life: 0.7 + Math.random() * 0.5, maxLife: 1.2 });
  }
}

function updateStageGame(delta) {
  stageClock += delta;
  stageCountdown -= delta;
  stageSpawnTimer += delta;
  const inputX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const inputZ = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  moveVector.set(inputX + joystickVector.x, inputZ + joystickVector.y);
  if (moveVector.length() > 1) moveVector.normalize();
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.2 : 4.2;
  performer.position.x += moveVector.x * speed * delta;
  performer.position.z += moveVector.y * speed * delta;
  const distanceFromCenter = Math.hypot(performer.position.x, performer.position.z);
  if (distanceFromCenter > 6.8) {
    const angle = Math.atan2(performer.position.z, performer.position.x);
    performer.position.x = Math.cos(angle) * 6.8;
    performer.position.z = Math.sin(angle) * 6.8;
  }
  if (moveVector.lengthSq() > 0.01) performer.rotation.y = Math.atan2(moveVector.x, moveVector.y) + Math.PI;

  stageNotes.slice().forEach((note) => {
    const dx = note.group.position.x - performer.position.x;
    const dz = note.group.position.z - performer.position.z;
    if (Math.hypot(dx, dz) < 0.88) collectNote(note);
  });

  timerText.textContent = Math.max(0, stageCountdown).toFixed(1);
  beatFill.style.transform = `scaleX(${Math.max(0, stageCountdown / 38)})`;
  if (stageCountdown <= 0) finishStageGame(false);
}

function finishStageGame(cleared) {
  if (!state.stageRunning) return;
  state.stageRunning = false;
  sound.stopStageMusic();
  joystick.hidden = true;
  desktopControls.hidden = true;
  quickActions.hidden = true;
  stageHud.hidden = true;
  clearStageNotes();
  if (cleared) {
    applyEffects({ fame: 3, bond: 1, truth: 0 });
    showToast(`舞台结算：${state.stageScore} 点，最高连击 x${state.bestCombo}`);
  } else {
    const partialFame = Math.min(2, Math.floor(state.collected / 3));
    applyEffects({ fame: partialFame, truth: 1 });
    showToast(`你接住了 ${state.collected} 枚月音符。`);
  }
  setScene('plaza', false);
  setChapter(3, '别让镜头认出你', '澜川艺术学院 · 后台连廊');
  playStageAftermath(cleared);
}

function playStageAftermath(cleared) {
  const line = cleared
    ? '最后一枚音符落下，全场安静了半秒。然后，尖叫声把体育馆的顶掀开。'
    : '倒计时归零，灯光却没有熄灭。台上的白发剪影被几千部手机同时放大。';
  showSequence([
    { speaker: '旁白', text: line },
    { speaker: '陆禾', text: '同学，你认识台上那个人吗？她刚才唱歌的时候，手一直在发抖。' },
    { speaker: '沈砚', text: '可能她只是……不太习惯被看见。' },
    { speaker: '旁白', text: '手机弹出热搜提示：#霜白是谁#。与此同时，一个剧组导演堵在了后台门口。' }
  ], () => {
    showChoices([
      {
        label: '摘下耳返，用沈砚的声音补唱最后一句。',
        sub: '让真实的自己留在舞台边缘。',
        effects: { truth: 2, bond: 2 },
        response: { speaker: '陆禾', text: '原来最后那句不是霜白唱的。你叫什么？' },
        next: startChapterThree
      },
      {
        label: '把霜白演到底，接住所有镜头。',
        sub: '既然已经站上来，就让这一晚彻底发光。',
        effects: { fame: 2, bond: 1 },
        response: { speaker: '月轨系统', system: true, text: '热度上升。宿主，你正在成为别人想象中的完美答案。' },
        next: startChapterThree
      },
      {
        label: '转身离场，把谜留给镜头。',
        sub: '不解释，至少今晚不用解释。',
        effects: { truth: 1, fame: 1, bond: 1 },
        response: { speaker: '旁白', text: '你从侧门离开。热搜却比你先一步到了宿舍。' },
        next: startChapterThree
      }
    ]);
  });
}

function startChapterThree() {
  setChapter(4, '双人份的行程表', '澜川艺术学院 · 综合楼');
  applyEffects({ bond: 1 });
  showSequence([
    { speaker: '旁白', text: '第二天，霜白的私信爆了。剧组、品牌、综艺，还有一封来自校运会的通知。' },
    { speaker: '剧组导演', text: '《长夜引》女二号，只要她肯来试一场。不会耽误太久。' },
    { speaker: '月轨系统', system: true, text: '检测到冲突行程：男子 4×100 接力，与霜白的校歌领唱，同一天，同一小时。' },
    { speaker: '沈砚', text: '这就是你说的“普通麻烦”？' },
    { speaker: '陆禾', text: '我可以帮你拖住一边。但你得告诉我，哪一边是你真的想去的。' }
  ], () => {
    showChoices([
      {
        label: '以霜白去试镜，也让沈砚跑完最后一棒。',
        sub: '把一天拆成两半，累一点，但两边都是真的。',
        effects: { fame: 2, bond: 2, truth: 1 },
        response: { speaker: '陆禾', text: '行。后台交给我。你只要记得别在接力的时候踩着裙摆。' },
        next: startChapterFour
      },
      {
        label: '让霜白缺席，只做沈砚。',
        sub: '第一次把自己的名字放在最前面。',
        effects: { truth: 3, bond: 1 },
        response: { speaker: '沈砚', text: '今天有人问起霜白，就说她请假了。沈砚会跑完。' },
        next: startChapterFour
      },
      {
        label: '把系统拔掉，两个都不做。',
        sub: '不再让一个声音替你决定日程。',
        effects: { truth: 2, fame: -1, bond: 1 },
        response: { speaker: '月轨系统', system: true, text: '警告：临时断开将失去今晚的全部舞台数据。' },
        next: startChapterFour
      }
    ]);
  });
}

function startChapterFour() {
  setChapter(5, '热搜第一', '澜川艺术学院 · 天台');
  setScene('rooftop', false);
  applyEffects({ bond: 1 });
  showSequence([
    { speaker: '旁白', text: '运动会结束时，热搜第一变成了：#霜白 沈砚 同一个人？' },
    { speaker: '陆禾', text: '有人逐帧比对了肩线、耳骨和接力时掉下来的发绳。' },
    { speaker: '沈砚', text: '我可以否认。只要把账号停掉，明天就会有新的热点。' },
    { speaker: '陆禾', text: '那你自己呢？你想让哪一个名字留下来？' },
    { speaker: '月轨系统', system: true, text: '最终任务：选择公开方式。无论选择什么，我将解除绑定。' }
  ], () => {
    showChoices([
      {
        label: '两个名字都留下，但先做回沈砚。',
        sub: '舞台可以等我，先让我自己走回去。',
        effects: { truth: 3, fame: 1, bond: 2 },
        response: { speaker: '陆禾', text: '那我帮你守着后台。等你什么时候想唱，再把灯打开。' },
        next: resolveEnding
      },
      {
        label: '让霜白继续发光，沈砚留在幕后。',
        sub: '有些人只需要听见歌，不需要知道唱歌的人。',
        effects: { fame: 3, truth: -1, bond: 1 },
        response: { speaker: '月轨系统', system: true, text: '人气曲线仍在上升。确定将全部权限交给霜白人格吗？' },
        next: resolveEnding
      },
      {
        label: '注销账号，从零开始。',
        sub: '不再让一个系统替我决定我是谁。',
        effects: { truth: 3, fame: -2, bond: 1 },
        response: { speaker: '沈砚', text: '我想试试，没有了月面，我还能不能写出自己的歌。' },
        next: resolveEnding
      }
    ]);
  });
}

function resolveEnding() {
  hideDialogue();
  setScene('plaza', false);
  const best = state.truth >= 6 && state.fame >= 5 && state.bond >= 5;
  const fameRoute = state.fame >= 7 && state.truth < 6;
  let title = '走出聚光灯';
  let subtitle = '这一次，你听见的是自己的心跳。';
  let quote = '所有账号停更。热搜换了三轮，校园的树还留在原地。沈砚在操场跑完最后一棒，第一次没有在镜头前醒来。';
  if (best) {
    title = '月面之下';
    subtitle = '你没有成为任何人的替身。';
    quote = '第二天，沈砚用自己的名字报名了原创音乐赛。大屏上仍有人喊霜白，他回头挥了挥手。两个人都是真的，但路只有一条。';
  } else if (fameRoute) {
    title = '白月当空';
    subtitle = '你让一个人设，替自己活成了光。';
    quote = '霜白成了年度现象。海报上没有沈砚的名字。凌晨的宿舍里，他把系统调到静音，第一次没有在镜头前醒来。';
  }
  setChapter(5, '月轨解除', '澜川艺术学院 · 月光广场');
  endingTitle.textContent = title;
  endingSubtitle.textContent = subtitle;
  endingQuote.textContent = quote;
  endingStats.innerHTML = `
    <div class="ending-stat"><span>人气</span><b>${state.fame}</b></div>
    <div class="ending-stat"><span>默契</span><b>${state.bond}</b></div>
    <div class="ending-stat"><span>真实</span><b>${state.truth}</b></div>
    <div class="ending-stat"><span>高连击</span><b>x${state.bestCombo}</b></div>
  `;
  endingPanel.hidden = false;
  sound.tone(329.63, 0.8, { type: 'sine', volume: 0.1, slide: 493.88 });
  sound.tone(493.88, 1.1, { type: 'triangle', volume: 0.05, delay: 0.2 });
  try {
    const previous = localStorage.getItem('moon-surface-ending');
    if (previous !== '月面之下' || title === '月面之下') localStorage.setItem('moon-surface-ending', title);
  } catch (error) {
    // Storage can be unavailable in private browsing; the game still works.
  }
}

function resetGame() {
  window.location.reload();
}

function setupControls() {
  startBtn.addEventListener('click', startGame);
  dialogue.addEventListener('click', advanceDialogue);
  soundBtn.addEventListener('click', () => {
    sound.init();
    state.soundMuted = !state.soundMuted;
    sound.setMuted(state.soundMuted);
    soundBtn.classList.toggle('muted', state.soundMuted);
    soundBtn.setAttribute('aria-label', state.soundMuted ? '开启声音' : '关闭声音');
    soundBtn.title = state.soundMuted ? '开启声音' : '关闭声音';
  });
  homeBtn.addEventListener('click', resetGame);
  replayBtn.addEventListener('click', resetGame);
  endingHomeBtn.addEventListener('click', resetGame);
  skipStageBtn.addEventListener('click', () => finishStageGame(false));
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Enter' && !choiceList.hidden) return;
    if (event.code === 'Enter' || event.code === 'Space') {
      if (!dialogueWrap.hidden && !choiceList.hidden) return;
      if (!dialogueWrap.hidden) {
        event.preventDefault();
        advanceDialogue();
      }
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
      keys.add(event.code);
      if (state.stageRunning) event.preventDefault();
    }
    if (!choiceList.hidden && /^Digit[1-3]$/.test(event.code)) {
      const index = Number(event.code.slice(-1)) - 1;
      const buttons = choiceList.querySelectorAll('.choice');
      if (buttons[index]) buttons[index].click();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  joystick.addEventListener('pointerdown', handleJoystickPointer);
  joystick.addEventListener('pointermove', handleJoystickPointer);
  joystick.addEventListener('pointerup', releaseJoystick);
  joystick.addEventListener('pointercancel', releaseJoystick);

  const endingObserver = new IntersectionObserver(() => {});
  endingObserver.disconnect();
}

function handleJoystickPointer(event) {
  if (!state.stageRunning) return;
  event.preventDefault();
  joystickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  const rect = joystick.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  const length = Math.hypot(x, y);
  const max = rect.width * 0.3;
  const scale = length > max ? max / length : 1;
  const clampedX = x * scale;
  const clampedY = y * scale;
  joystickKnob.style.transform = `translate(calc(-50% + ${clampedX}px), calc(-50% + ${clampedY}px))`;
  joystickVector.set(clampedX / max, clampedY / max);
}

function releaseJoystick(event) {
  if (joystickPointer !== null && event?.pointerId !== joystickPointer) return;
  joystickPointer = null;
  joystickVector.set(0, 0);
  joystickKnob.style.transform = 'translate(-50%, -50%)';
}

function boot() {
  try {
    if (!window.WebGLRenderingContext) throw new Error('WebGL unavailable');
    setupScene();
    setupControls();
    setScene('plaza', true);
    updateStatsUI();
    render();
  } catch (error) {
    console.error(error);
    webglFallback.hidden = false;
    splash.hidden = true;
  }
}

boot();

window.__moonDebug = {
  state,
  collectAll() {
    let guard = 0;
    while (state.stageRunning && stageNotes.length && guard < 20) {
      collectNote(stageNotes[0]);
      guard += 1;
    }
  },
  resolveEnding,
  finishStageGame
};
