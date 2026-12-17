import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildJianghuTown } from './world/architecture.js';
import { createCharacters } from './world/characters.js';
import { createWeatherSystem, ATMOSPHERE_PRESETS } from './world/weather.js';
import { createJianghuAudio } from './world/audio.js';

const canvas = document.getElementById('jianghu-canvas');

// ============================================================================
// 1. Renderer, Scene & Camera Initialization
// ============================================================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  46,
  window.innerWidth / window.innerHeight,
  0.25,
  240
);
const PANORAMA_VIEW = {
  pos: new THREE.Vector3(16.5, 11.2, 22.5),
  target: new THREE.Vector3(-1.2, 2.2, -3.0)
};
camera.position.copy(PANORAMA_VIEW.pos);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minDistance = 3.2;
controls.maxDistance = 56;
controls.target.copy(PANORAMA_VIEW.target);

// ============================================================================
// 2. Construct Town, Characters, Weather & Procedural Audio
// ============================================================================
const town = buildJianghuTown(scene);
const chars = createCharacters(scene, town);
const weather = createWeatherSystem(scene, town);
const audio = createJianghuAudio();

// ============================================================================
// 3. Camera Flight & Wanderer Third-Person Follow State
// ============================================================================
let mode = 'orbit'; // 'orbit' | 'walk'
const cameraFlight = {
  active: false,
  progress: 0,
  duration: 1.35,
  startPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  endTarget: new THREE.Vector3()
};

function flyCameraTo(destPos, destTarget, duration = 1.35) {
  cameraFlight.active = true;
  cameraFlight.progress = 0;
  cameraFlight.duration = duration;
  cameraFlight.startPos.copy(camera.position);
  cameraFlight.startTarget.copy(controls.target);
  cameraFlight.endPos.copy(destPos);
  cameraFlight.endTarget.copy(destTarget);
}

// ============================================================================
// 4. UI Elements & Interactive Wiring
// ============================================================================
const poemEl = document.getElementById('atmosphere-poem');
const btnModeOrbit = document.getElementById('btn-mode-orbit');
const btnModeWalk = document.getElementById('btn-mode-walk');
const btnSwordFlourish = document.getElementById('btn-sword-flourish');
const btnToggleAudio = document.getElementById('btn-toggle-audio');
const btnToggleHud = document.getElementById('btn-toggle-hud');
const hudDock = document.getElementById('hud-dock');
const walkOverlay = document.getElementById('walk-controls-overlay');

const sliderRain = document.getElementById('slider-rain');
const sliderFog = document.getElementById('slider-fog');

const storyScroll = document.getElementById('story-scroll');
const scrollTag = document.getElementById('scroll-tag');
const scrollHeading = document.getElementById('scroll-heading');
const scrollSubtitle = document.getElementById('scroll-subtitle');
const scrollBody = document.getElementById('scroll-body');
const btnCloseScroll = document.getElementById('btn-close-scroll');
const btnNextDialogue = document.getElementById('btn-next-dialogue');
const btnFocusSubject = document.getElementById('btn-focus-subject');

const nearbyPrompt = document.getElementById('nearby-prompt');
const nearbyNpcName = document.getElementById('nearby-npc-name');
const btnTalkNearby = document.getElementById('btn-talk-nearby');

let activeScrollSubject = null; // { type: 'npc' | 'landmark', data }

function setMode(nextMode) {
  mode = nextMode;
  btnModeOrbit.classList.toggle('is-active', mode === 'orbit');
  btnModeWalk.classList.toggle('is-active', mode === 'walk');
  walkOverlay.classList.toggle('is-hidden', mode !== 'walk');

  if (mode === 'walk') {
    const p = chars.playerState;
    const behindX = p.x - Math.sin(p.rotY) * 6.5;
    const behindZ = p.z - Math.cos(p.rotY) * 6.5;
    flyCameraTo(
      new THREE.Vector3(behindX, p.y + 3.8, behindZ),
      new THREE.Vector3(p.x, p.y + 1.4, p.z),
      0.9
    );
  }
}

btnModeOrbit.addEventListener('click', () => setMode('orbit'));
btnModeWalk.addEventListener('click', () => setMode('walk'));

function doSwordFlourish() {
  chars.triggerSwordFlourish();
  audio.playSwordChime();
}
btnSwordFlourish.addEventListener('click', doSwordFlourish);

btnToggleAudio.addEventListener('click', () => {
  const on = audio.toggle();
  btnToggleAudio.setAttribute('aria-pressed', String(on));
  btnToggleAudio.textContent = on ? '烟雨琴音 · 开' : '烟雨琴音 · 关';
});

btnToggleHud.addEventListener('click', () => {
  const collapsed = hudDock.classList.toggle('is-collapsed');
  btnToggleHud.setAttribute('aria-expanded', String(!collapsed));
  btnToggleHud.textContent = collapsed ? '展开画轴' : '收起画轴';
});

// Time-of-day atmosphere presets
const presetButtons = document.querySelectorAll('[data-preset]');
presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-preset');
    const p = weather.applyPreset(id);
    poemEl.textContent = p.poem;
    sliderRain.value = String(Math.round(p.rainIntensity * 100));
    audio.setRainVolume(p.rainIntensity);

    presetButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});

sliderRain.addEventListener('input', () => {
  const level = Number(sliderRain.value) / 100;
  weather.setRainIntensity(level);
  audio.setRainVolume(level);
});

sliderFog.addEventListener('input', () => {
  const scale = Number(sliderFog.value) / 100;
  weather.setFogScale(scale);
});

// Story scroll display helpers
function openNpcScroll(npc, fly = false) {
  activeScrollSubject = { type: 'npc', data: npc };
  scrollTag.textContent = '江湖奇遇 · 人物对话';
  scrollHeading.textContent = npc.name;
  scrollSubtitle.textContent = npc.role;
  scrollBody.textContent = npc.dialogues[npc.dialogueIndex];
  btnNextDialogue.style.display = 'inline-block';
  storyScroll.classList.remove('is-hidden');

  document.querySelectorAll('[data-npc]').forEach((b) => {
    b.classList.toggle('is-active', b.getAttribute('data-npc') === npc.id);
  });

  if (fly) {
    setMode('orbit');
    const pos = npc.fig.group.position;
    const camOffset = new THREE.Vector3(
      Math.sin(npc.rotY) * 3.8 + 1.6,
      2.4,
      Math.cos(npc.rotY) * 3.8 + 1.6
    );
    flyCameraTo(
      pos.clone().add(camOffset),
      new THREE.Vector3(pos.x, pos.y + 1.35, pos.z),
      1.15
    );
  }
}

function openLandmarkScroll(lm) {
  activeScrollSubject = { type: 'landmark', data: lm };
  scrollTag.textContent = '古镇胜景 · 题跋';
  scrollHeading.textContent = lm.name;
  scrollSubtitle.textContent = lm.subtitle;
  scrollBody.textContent = lm.lore;
  btnNextDialogue.style.display = 'none';
  storyScroll.classList.remove('is-hidden');
  document.querySelectorAll('[data-npc]').forEach((b) => b.classList.remove('is-active'));
}

btnCloseScroll.addEventListener('click', () => {
  storyScroll.classList.add('is-hidden');
  document.querySelectorAll('[data-npc]').forEach((b) => b.classList.remove('is-active'));
});

btnNextDialogue.addEventListener('click', () => {
  if (activeScrollSubject?.type === 'npc') {
    const npc = activeScrollSubject.data;
    npc.dialogueIndex = (npc.dialogueIndex + 1) % npc.dialogues.length;
    scrollBody.textContent = npc.dialogues[npc.dialogueIndex];
  }
});

btnFocusSubject.addEventListener('click', () => {
  if (!activeScrollSubject) return;
  if (activeScrollSubject.type === 'npc') {
    openNpcScroll(activeScrollSubject.data, true);
  } else if (activeScrollSubject.type === 'landmark') {
    const lm = activeScrollSubject.data;
    setMode('orbit');
    flyCameraTo(lm.cameraPos, lm.cameraTarget, 1.2);
  }
});

// Landmark viewpoint chips
const viewButtons = document.querySelectorAll('[data-view]');
viewButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const viewId = btn.getAttribute('data-view');
    viewButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    setMode('orbit');

    if (viewId === 'panorama') {
      storyScroll.classList.add('is-hidden');
      flyCameraTo(PANORAMA_VIEW.pos, PANORAMA_VIEW.target, 1.35);
      return;
    }

    const lm = town.landmarks.find((item) => item.id === viewId);
    if (lm) {
      flyCameraTo(lm.cameraPos, lm.cameraTarget, 1.3);
      openLandmarkScroll(lm);
    }
  });
});

// Quick NPC roster chips
document.querySelectorAll('[data-npc]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const npcId = btn.getAttribute('data-npc');
    const npc = chars.npcs.find((n) => n.id === npcId);
    if (npc) {
      openNpcScroll(npc, true);
    }
  });
});

btnTalkNearby.addEventListener('click', () => {
  const nearest = chars.getNearestNpc(3.8);
  if (nearest) openNpcScroll(nearest, false);
});

// ============================================================================
// 5. Keyboard, Touch D-Pad & 3D Raycast Click Interactions
// ============================================================================
const keysDown = new Set();
const dpadState = { up: false, down: false, left: false, right: false };

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  keysDown.add(k);

  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    if (mode !== 'walk') setMode('walk');
  } else if (k === ' ') {
    e.preventDefault();
    doSwordFlourish();
  } else if (k === 'e') {
    const nearest = chars.getNearestNpc(3.8);
    if (nearest) openNpcScroll(nearest, false);
  } else if (k === 'h') {
    btnToggleHud.click();
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.key.toLowerCase());
});

// Wire on-screen D-Pad buttons for mouse & touch
const dpadMap = [
  ['dpad-up', 'up'],
  ['dpad-down', 'down'],
  ['dpad-left', 'left'],
  ['dpad-right', 'right']
];
for (const [id, dir] of dpadMap) {
  const el = document.getElementById(id);
  const start = (ev) => {
    ev.preventDefault();
    dpadState[dir] = true;
    el.classList.add('is-pressed');
  };
  const end = () => {
    dpadState[dir] = false;
    el.classList.remove('is-pressed');
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointerleave', end);
  el.addEventListener('pointercancel', end);
}

// Raycasting: Click NPC to talk, or Click street in Walk Mode to walk there
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  // Interrupt scripted camera flight if user manually grabs OrbitControls
  if (mode === 'orbit') {
    cameraFlight.active = false;
  }
});

canvas.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moved > 6) return; // was a camera drag, not a click

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  // 1. Check NPC click first
  const npcHits = raycaster.intersectObjects(chars.npcHitMeshes, false);
  if (npcHits.length > 0 && npcHits[0].object.userData.npc) {
    openNpcScroll(npcHits[0].object.userData.npc, mode === 'orbit');
    return;
  }

  // 2. In Walk Mode, click ground/bridge to walk swordsman to destination
  if (mode === 'walk') {
    const worldHits = raycaster.intersectObjects(town.root.children, true);
    for (const hit of worldHits) {
      if (hit.point.y < 2.6 && town.isWalkable(hit.point.x, hit.point.z)) {
        chars.setWalkTarget(hit.point.x, hit.point.z);
        break;
      }
    }
  }
});

// ============================================================================
// 6. Camera-Relative Movement & Main Render Loop
// ============================================================================
const forwardVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const clock = new THREE.Clock();

function computeMoveVector() {
  let forward = 0;
  let strafe = 0;
  if (keysDown.has('w') || keysDown.has('arrowup') || dpadState.up) forward += 1;
  if (keysDown.has('s') || keysDown.has('arrowdown') || dpadState.down) forward -= 1;
  if (keysDown.has('d') || keysDown.has('arrowright') || dpadState.right) strafe += 1;
  if (keysDown.has('a') || keysDown.has('arrowleft') || dpadState.left) strafe -= 1;

  if (forward === 0 && strafe === 0) return { x: 0, z: 0 };

  camera.getWorldDirection(forwardVec);
  forwardVec.y = 0;
  forwardVec.normalize();

  rightVec.crossVectors(forwardVec, THREE.Object3D.DEFAULT_UP).normalize();

  return {
    x: forwardVec.x * forward + rightVec.x * strafe,
    z: forwardVec.z * forward + rightVec.z * strafe
  };
}

let prevPlayerX = chars.playerState.x;
let prevPlayerY = chars.playerState.y;
let prevPlayerZ = chars.playerState.z;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  const moveVec = mode === 'walk' ? computeMoveVector() : { x: 0, z: 0 };
  chars.update(elapsed, dt, moveVec);

  // Camera flight interpolation
  if (cameraFlight.active) {
    cameraFlight.progress += dt / cameraFlight.duration;
    const t = Math.min(1, cameraFlight.progress);
    // Smooth cubic ease-in-out
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    camera.position.lerpVectors(cameraFlight.startPos, cameraFlight.endPos, ease);
    controls.target.lerpVectors(cameraFlight.startTarget, cameraFlight.endTarget, ease);
    if (t >= 1) cameraFlight.active = false;
  } else if (mode === 'walk') {
    // Smoothly translate camera & OrbitControls target along with the walking swordsman
    // while still allowing the user to orbit around their character freely!
    const dx = chars.playerState.x - prevPlayerX;
    const dy = chars.playerState.y - prevPlayerY;
    const dz = chars.playerState.z - prevPlayerZ;
    camera.position.x += dx;
    camera.position.y += dy;
    camera.position.z += dz;
    controls.target.set(
      chars.playerState.x,
      chars.playerState.y + 1.35,
      chars.playerState.z
    );
  }

  prevPlayerX = chars.playerState.x;
  prevPlayerY = chars.playerState.y;
  prevPlayerZ = chars.playerState.z;

  controls.update();

  const windStrength = 0.75 + weather.state.rainIntensity * 0.65;
  town.update(elapsed, dt, windStrength);
  weather.update(elapsed, dt, controls.target, camera);

  // Update nearby NPC interaction prompt in Walk Mode
  if (mode === 'walk') {
    const nearest = chars.getNearestNpc(3.5);
    if (nearest) {
      nearbyNpcName.textContent = nearest.name;
      nearbyPrompt.classList.remove('is-hidden');
    } else {
      nearbyPrompt.classList.add('is-hidden');
    }
  } else {
    nearbyPrompt.classList.add('is-hidden');
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
