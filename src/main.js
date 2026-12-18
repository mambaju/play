import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

import { buildJianghuTown } from './world/architecture.js';
import { createCharacters } from './world/characters.js';
import { createWeatherSystem } from './world/weather.js';
import { createJianghuAudio } from './world/audio.js';
import { createGameplayDirector } from './world/gameplay.js';
import { createWildlifeEcology } from './world/wildlife.js';

const viewportEl = document.getElementById('viewport-container');
const canvas = document.getElementById('jianghu-canvas');

// ============================================================================
// 1. Renderer, Scene & Camera
// ============================================================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});

// Detect CPU software rasterizers (e.g. headless SwiftShader / llvmpipe) to keep frame rates responsive
const gl = renderer.getContext();
const dbgRenderInfo = gl.getExtension('WEBGL_debug_renderer_info');
const gpuRendererStr = dbgRenderInfo
  ? String(gl.getParameter(dbgRenderInfo.UNMASKED_RENDERER_WEBGL))
  : '';
const isSoftwareGL = /SwiftShader|llvmpipe|Software/i.test(gpuRendererStr);

renderer.setPixelRatio(isSoftwareGL ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = !isSoftwareGL;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  44,
  window.innerWidth / window.innerHeight,
  0.25,
  260
);

const PANORAMA_VIEW = {
  pos: new THREE.Vector3(12.6, 5.9, 18.2),
  target: new THREE.Vector3(-2.0, 2.15, -3.2)
};
camera.position.copy(PANORAMA_VIEW.pos);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI * 0.488;
controls.minDistance = 2.4;
controls.maxDistance = 54;
controls.target.copy(PANORAMA_VIEW.target);

// ============================================================================
// 2. Construct Town, Characters, 4D Weather, Spatial Audio & Gameplay Director
// ============================================================================
const town = buildJianghuTown(scene);
const wildlife = createWildlifeEcology(scene, town);
const chars = createCharacters(scene, town);
const weather = createWeatherSystem(scene, town, renderer);
const audio = createJianghuAudio();
const gameplay = createGameplayDirector(town, chars, weather, audio);

// Additional spatial viewpoints complementing town.landmarks
const EXTRA_SCENIC_VIEWS = {
  skybridge: {
    id: 'skybridge',
    name: '二楼连廊 · 披檐瓦面',
    subtitle: '第四层立体动线 · 过街踏瓦探旧匣',
    lore: '自听雨茶肆室内拾级登临二楼，既可在临河美人靠凭栏静坐听雨，亦可穿过过街木连廊，踩着湿润的低矮披檐青瓦翻入邻宅二楼老阁楼露台。',
    cameraPos: new THREE.Vector3(-4.2, 6.2, 5.2),
    cameraTarget: new THREE.Vector3(-12.6, 3.7, 2.2)
  },
  corridor: {
    id: 'corridor',
    name: '沿河烟雨长廊',
    subtitle: '第三层干湿双动线 · 檐下竹编弈棋声',
    lore: '江南水乡特有的沿河骑楼廊棚。即便不撑油纸伞，贴着廊棚木板行走亦能干爽贯通南北，头顶青瓦雨声清脆，廊下竹编与残棋正酣。',
    cameraPos: new THREE.Vector3(1.8, 2.7, 13.8),
    cameraTarget: new THREE.Vector3(-6.9, 1.4, 11.4)
  }
};

// Safe walkable arrival coordinates for "漫步至此" from each landmark preview
const LANDMARK_WALK_SPAWNS = {
  tavern: { x: -9.82, y: 0.28, z: -9.85, rotY: -2.42 },
  skybridge: { x: -12.5, y: 3.69, z: -2.0, rotY: 0.0 },
  bridge: { x: -5.2, y: 0.0, z: 5.6, rotY: 1.55 },
  corridor: { x: -5.95, y: 0.06, z: 9.8, rotY: 1.2 },
  teahouse: { x: 6.0, y: 0.24, z: -10.6, rotY: 2.7 },
  opera_stage: { x: 6.5, y: 0.0, z: 21.6, rotY: 0.35 },
  dock: { x: -5.2, y: 0.06, z: 29.4, rotY: 1.2 }
};

// ============================================================================
// 3. DOM Elements & Minimalist Diegetic HUD Wiring
// ============================================================================
const umbrellaVignette = document.getElementById('umbrella-eave-vignette');
const poemEl = document.getElementById('atmosphere-poem');
const ecologyHintEl = document.getElementById('ecology-hint');
const diegeticStatusEl = document.getElementById('diegetic-status');

const btnModeOrbit = document.getElementById('btn-mode-orbit');
const btnModeWalk = document.getElementById('btn-mode-walk');
const btnUmbrella = document.getElementById('btn-umbrella');
const btnJournal = document.getElementById('btn-journal');
const journalUnreadDot = document.getElementById('journal-unread-dot');
const btnToggleAudio = document.getElementById('btn-toggle-audio');
const btnToggleHud = document.getElementById('btn-toggle-hud');

const hudDock = document.getElementById('hud-dock');
const walkOverlay = document.getElementById('walk-controls-overlay');
const walkHintText = document.getElementById('walk-hint-text');

const whisperToast = document.getElementById('whisper-toast');
const contextActionBar = document.getElementById('context-action-bar');
const btnContextAction = document.getElementById('btn-context-action');
const contextActionLabel = document.getElementById('context-action-label');
const contextActionKey = document.getElementById('context-action-key');

const storyScroll = document.getElementById('story-scroll');
const scrollTag = document.getElementById('scroll-tag');
const scrollHeading = document.getElementById('scroll-heading');
const scrollSubtitle = document.getElementById('scroll-subtitle');
const scrollBody = document.getElementById('scroll-body');
const btnCloseScroll = document.getElementById('btn-close-scroll');
const btnServeTea = document.getElementById('btn-serve-tea');
const btnNextDialogue = document.getElementById('btn-next-dialogue');
const btnFocusSubject = document.getElementById('btn-focus-subject');

const journalDrawer = document.getElementById('journal-drawer');
const btnCloseJournal = document.getElementById('btn-close-journal');
const journalTeaBox = document.getElementById('journal-tea-box');
const journalCluesGrid = document.getElementById('journal-clues-grid');
const journalEntriesList = document.getElementById('journal-entries-list');

const sliderRain = document.getElementById('slider-rain');
const sliderFog = document.getElementById('slider-fog');

let mode = 'orbit';
let activeScrollSubject = null;
let currentContextAction = null;
let whisperTimer = null;
let lastJournalCount = gameplay.state.journalEntries.length;

function showWhisper(msg) {
  if (!msg) return;
  whisperToast.textContent = msg;
  whisperToast.classList.remove('is-hidden');
  clearTimeout(whisperTimer);
  whisperTimer = setTimeout(() => {
    whisperToast.classList.add('is-hidden');
  }, 4600);
}

// Wire low-level world & Foley callbacks
chars.setOnFootstep((surf, wet, shelt) => audio.playFootstep(surf, wet, shelt));
chars.setOnUmbrellaShake((pos) => {
  weather.spawnUmbrellaShakeDroplets(pos);
  audio.playUmbrellaShake();
  showWhisper('收拢桐油纸伞轻轻一抖，伞檐甩落一圈晶莹水珠。');
});
chars.setOnBoatOar((kind) => audio.playBoatOar(kind));
gameplay.setOnToastWhisper((msg) => showWhisper(msg));

// Initialize default preset & NPC schedule
const initialPreset = weather.applyPreset('afternoon_plum');
chars.applyWeatherSchedule(initialPreset.id, initialPreset.rainIntensity);

// ============================================================================
// 4. Camera Flight & Mode Switching
// ============================================================================
const cameraFlight = {
  active: false,
  progress: 0,
  duration: 1.25,
  startPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  endTarget: new THREE.Vector3()
};

function flyCameraTo(destPos, destTarget, duration = 1.25) {
  cameraFlight.active = true;
  cameraFlight.progress = 0;
  cameraFlight.duration = duration;
  cameraFlight.startPos.copy(camera.position);
  cameraFlight.startTarget.copy(controls.target);
  cameraFlight.endPos.copy(destPos);
  cameraFlight.endTarget.copy(destTarget);
}

function syncUmbrellaButtonUI() {
  const open = chars.playerState.umbrellaOpen;
  btnUmbrella.setAttribute('aria-pressed', String(open));
  btnUmbrella.innerHTML = open ? '收起油纸伞 <kbd>Q</kbd>' : '撑开油纸伞 <kbd>Q</kbd>';
}

function setMode(nextMode, instantSnap = false) {
  mode = nextMode;
  btnModeOrbit.classList.toggle('is-active', mode === 'orbit');
  btnModeWalk.classList.toggle('is-active', mode === 'walk');
  walkOverlay.classList.toggle('is-hidden', mode !== 'walk');

  if (mode === 'walk') {
    const p = chars.playerState;
    const dist = 5.4;
    const behindX = p.x - Math.sin(p.rotY) * dist;
    const behindZ = p.z - Math.cos(p.rotY) * dist;
    const destPos = new THREE.Vector3(behindX, p.y + 2.75, behindZ);
    const destTarget = new THREE.Vector3(p.x, p.y + 1.25, p.z);
    if (instantSnap) {
      cameraFlight.active = false;
      camera.position.copy(destPos);
      controls.target.copy(destTarget);
    } else {
      flyCameraTo(destPos, destTarget, 0.85);
    }
  } else {
    contextActionBar.classList.add('is-hidden');
  }
}

btnModeOrbit.addEventListener('click', () => {
  if (chars.playerState.sittingSpot) chars.toggleSitAtSpot(null);
  setMode('orbit');
});
btnModeWalk.addEventListener('click', () => setMode('walk'));

function handleUmbrellaToggle() {
  if (mode !== 'walk') setMode('walk');
  if (chars.boatState.active) {
    showWhisper('乌篷船席篷已为你遮蔽风雨，无需撑伞。');
    return;
  }
  const nowOpen = chars.toggleUmbrella();
  if (nowOpen) {
    audio.playUmbrellaToggle(true);
    showWhisper('撑开桐油纸伞——伞檐微压天色，低头恰见青石水洼揉碎灯影。');
  }
  syncUmbrellaButtonUI();
}
btnUmbrella.addEventListener('click', handleUmbrellaToggle);

btnToggleAudio.addEventListener('click', () => {
  const on = audio.toggle();
  btnToggleAudio.setAttribute('aria-pressed', String(on));
  btnToggleAudio.textContent = on ? '烟雨声景 · 开' : '烟雨声景 · 关';
  if (on) {
    showWhisper('已开启空间多轨烟雨声景——可走入廊棚、芭蕉树下或茶肆合窗细听声场变化。');
  }
});

btnToggleHud.addEventListener('click', () => {
  const collapsed = hudDock.classList.toggle('is-collapsed');
  viewportEl.classList.toggle('is-pure-canvas', collapsed);
  btnToggleHud.setAttribute('aria-expanded', String(!collapsed));
  btnToggleHud.textContent = collapsed ? '展卷' : '留白';
});

// ============================================================================
// 5. 4D Weather Matrix &Sliders
// ============================================================================
const presetButtons = document.querySelectorAll('[data-preset]');
function selectWeatherPreset(id) {
  const p = weather.applyPreset(id);
  renderer.shadowMap.needsUpdate = true;
  chars.applyWeatherSchedule(p.id, p.rainIntensity);
  poemEl.textContent = p.poem;
  ecologyHintEl.textContent = p.ecologyHint;
  sliderRain.value = String(Math.round(p.rainIntensity * 100));
  audio.setRainVolume(p.rainIntensity);
  presetButtons.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-preset') === p.id));

  if (p.id === 'dusk_downpour') {
    showWhisper('黄昏骤雨突至——河水上涨淹没低矮河埠与桥底步道，街上货郎画师正匆忙跑进茶肆檐下避雨！');
  } else if (p.id === 'night_clearing') {
    showWhisper('夜雨初霁，云裂透出冷月——夜市花灯摊已亮灯，古渡湿泥石板上浮现出一串清晰脚印。');
  } else if (p.id === 'morning_mist') {
    showWhisper('晨雾锁远桥——太湖林渔翁的早市渔船已靠东岸河埠，携来带露白莲心。');
  }
}

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectWeatherPreset(btn.getAttribute('data-preset'));
  });
});

sliderRain.addEventListener('input', () => {
  const level = Number(sliderRain.value) / 100;
  weather.setRainIntensity(level);
  chars.applyWeatherSchedule(weather.state.presetId, level);
  audio.setRainVolume(level);
});

sliderFog.addEventListener('input', () => {
  const scale = Number(sliderFog.value) / 100;
  weather.setFogScale(scale);
});

// ============================================================================
// 6. Dialogue Scroll, Tea Serving & Thread-Bound Folklore Journal
// ============================================================================
const CLUE_LABELS = [
  ['eavesNightTalk', '檐下夜话'],
  ['bridgeArchParcel', '桥腹石龛'],
  ['waterCourtyard', '枕水幽居'],
  ['rooftopChest', '踏瓦秘匣'],
  ['footprintTracked', '雨霁泥印'],
  ['pipaRestored', '戏台圆曲'],
  ['lanternReleased', '河灯祈福']
];

function renderJournal() {
  const gs = gameplay.state;
  const teaDesc =
    gs.teaCupsRemaining > 0
      ? `托盘现备：<strong style="color:var(--amber-gold)">${gs.currentTeaName} ×${gs.teaCupsRemaining}</strong>（可奉予避雨街坊）`
      : gs.stovePhase === 'crab_eye'
        ? '<strong style="color:var(--amber-gold)">泥炉水沸正起清脆“蟹眼泡”，速回炉边提壶！</strong>'
        : gs.stovePhase === 'fish_eye'
          ? '泥炉炭火初温，水声尚闷，静候“蟹眼泡”清脆沸响'
          : '茶肆一层泥炉炭火温热，随时可添炭候汤';
  const lotusDesc = gs.hasMorningLotus
    ? '早市茶料：已获林渔翁【晨露白莲心】'
    : '早市茶料：晨雾微雨时东岸河埠有渔舟早市';
  journalTeaBox.innerHTML = `${teaDesc}<br/>${lotusDesc}`;

  journalCluesGrid.innerHTML = CLUE_LABELS.map(([key, label]) => {
    const found = gs.clues[key];
    return `<span class="clue-seal ${found ? 'is-found' : ''}">${label} · ${found ? '已得' : '待寻'}</span>`;
  }).join('');

  journalEntriesList.innerHTML = gs.journalEntries
    .map(
      (entry) => `
      <article class="journal-entry-item">
        <h3>${entry.title}</h3>
        <p>${entry.body}</p>
      </article>`
    )
    .join('');
}

function toggleJournal(forceOpen = null) {
  const willOpen = forceOpen !== null ? forceOpen : journalDrawer.classList.contains('is-hidden');
  journalDrawer.classList.toggle('is-hidden', !willOpen);
  btnJournal.setAttribute('aria-expanded', String(willOpen));
  if (willOpen) {
    journalUnreadDot.classList.add('is-hidden');
    renderJournal();
  }
}

btnJournal.addEventListener('click', () => toggleJournal());
btnCloseJournal.addEventListener('click', () => toggleJournal(false));

function syncServeTeaButton(npc) {
  const canServe = npc && gameplay.state.teaCupsRemaining > 0 && !npc.servedTea;
  btnServeTea.classList.toggle('is-hidden', !canServe);
  if (canServe) {
    btnServeTea.textContent = `奉上一盏【${gameplay.state.currentTeaName}】`;
  }
}

function openNpcScroll(npc, fly = false) {
  activeScrollSubject = { type: 'npc', data: npc };
  scrollTag.textContent = npc.isShelteringNow ? '茶肆檐下 · 避雨夜话' : '市井烟火 · 街坊闲谈';
  scrollHeading.textContent = npc.name;
  scrollSubtitle.textContent = npc.role;
  scrollBody.textContent = gameplay.getNpcDialogue(npc);
  btnNextDialogue.style.display = 'inline-block';
  btnFocusSubject.textContent = '拉近镜头';
  syncServeTeaButton(npc);
  storyScroll.classList.remove('is-hidden');

  if (fly) {
    setMode('orbit');
    const pos = npc.fig.group.position;
    const camOffset = new THREE.Vector3(
      Math.sin(npc.rotY) * 3.4 + 1.4,
      2.2,
      Math.cos(npc.rotY) * 3.4 + 1.4
    );
    flyCameraTo(
      pos.clone().add(camOffset),
      new THREE.Vector3(pos.x, pos.y + 1.32, pos.z),
      1.05
    );
  }
}

function openLandmarkScroll(lm) {
  activeScrollSubject = { type: 'landmark', data: lm };
  scrollTag.textContent = '立体水陆 · 空间导览';
  scrollHeading.textContent = lm.name;
  scrollSubtitle.textContent = lm.subtitle;
  scrollBody.textContent = lm.lore;
  btnServeTea.classList.add('is-hidden');
  btnNextDialogue.style.display = 'none';
  btnFocusSubject.textContent = '漫步至此';
  storyScroll.classList.remove('is-hidden');
}

btnCloseScroll.addEventListener('click', () => {
  storyScroll.classList.add('is-hidden');
});

btnNextDialogue.addEventListener('click', () => {
  if (activeScrollSubject?.type === 'npc') {
    const npc = activeScrollSubject.data;
    scrollBody.textContent = gameplay.getNpcDialogue(npc);
    syncServeTeaButton(npc);
  }
});

btnServeTea.addEventListener('click', () => {
  if (activeScrollSubject?.type === 'npc') {
    const npc = activeScrollSubject.data;
    const res = gameplay.serveTeaToNpc(npc);
    if (res) {
      scrollTag.textContent = `奉茶暖寒 · ${res.teaName}`;
      scrollBody.textContent = res.reply;
      syncServeTeaButton(npc);
      showWhisper(`已向${npc.name}奉上一盏热腾腾的【${res.teaName}】。`);
    }
  }
});

btnFocusSubject.addEventListener('click', () => {
  if (!activeScrollSubject) return;
  if (activeScrollSubject.type === 'npc') {
    openNpcScroll(activeScrollSubject.data, true);
  } else if (activeScrollSubject.type === 'landmark') {
    const lm = activeScrollSubject.data;
    const spawn = LANDMARK_WALK_SPAWNS[lm.id];
    if (spawn) {
      if (chars.boatState.active) chars.boatState.active = false;
      if (chars.playerState.sittingSpot) chars.toggleSitAtSpot(null);
      chars.playerState.x = spawn.x;
      chars.playerState.y = spawn.y;
      chars.playerState.z = spawn.z;
      chars.playerState.rotY = spawn.rotY;
      chars.playerState.targetPoint = null;
      prevPlayerX = spawn.x;
      prevPlayerY = spawn.y;
      prevPlayerZ = spawn.z;
      storyScroll.classList.add('is-hidden');
      setMode('walk', true);
      showWhisper(`已步入【${lm.name}】——可用 WASD 自由探索周围细节。`);
    } else {
      setMode('orbit');
      flyCameraTo(lm.cameraPos, lm.cameraTarget, 1.15);
    }
  }
});

const viewButtons = document.querySelectorAll('[data-view]');
viewButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const viewId = btn.getAttribute('data-view');
    viewButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
    if (chars.playerState.sittingSpot) chars.toggleSitAtSpot(null);
    setMode('orbit');

    if (viewId === 'panorama') {
      storyScroll.classList.add('is-hidden');
      flyCameraTo(PANORAMA_VIEW.pos, PANORAMA_VIEW.target, 1.25);
      return;
    }

    const lm = town.landmarks.find((item) => item.id === viewId) || EXTRA_SCENIC_VIEWS[viewId];
    if (lm) {
      flyCameraTo(lm.cameraPos, lm.cameraTarget, 1.2);
      openLandmarkScroll(lm);
    }
  });
});

function executeContextualAction(action) {
  if (!action) return;
  if (action.execute) {
    action.execute();
    syncUmbrellaButtonUI();
    return;
  }
  if (action.npc) {
    const npc = action.npc;
    if (gameplay.state.teaCupsRemaining > 0 && !npc.servedTea) {
      const res = gameplay.serveTeaToNpc(npc);
      if (res) {
        activeScrollSubject = { type: 'npc', data: npc };
        scrollTag.textContent = `奉茶暖寒 · ${res.teaName}`;
        scrollHeading.textContent = npc.name;
        scrollSubtitle.textContent = npc.role;
        scrollBody.textContent = res.reply;
        btnNextDialogue.style.display = 'inline-block';
        btnFocusSubject.textContent = '拉近镜头';
        syncServeTeaButton(npc);
        storyScroll.classList.remove('is-hidden');
        showWhisper(`已向${npc.name}奉上一盏热茶【${res.teaName}】。`);
      }
    } else {
      openNpcScroll(npc, false);
    }
  }
}

btnContextAction.addEventListener('click', () => {
  if (currentContextAction) executeContextualAction(currentContextAction);
});

// ============================================================================
// 7. Keyboard, Touch D-Pad & 3D Raycast Interactions
// ============================================================================
const keysDown = new Set();
const dpadState = { up: false, down: false, left: false, right: false };

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  keysDown.add(k);

  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    if (chars.playerState.sittingSpot) {
      chars.toggleSitAtSpot(null);
    }
    if (mode !== 'walk') setMode('walk');
    return;
  }

  // Prevent repeated firing when a toggle key is held down
  if (e.repeat) return;

  if (k === 'q') {
    handleUmbrellaToggle();
  } else if (k === 'e') {
    if (mode !== 'walk') setMode('walk');
    const act = gameplay.getContextualAction();
    if (act) executeContextualAction(act);
  } else if (k === 'f') {
    // Operable wooden lattice window shortcut inside/near 听雨茶肆
    const p = chars.playerState;
    if (Math.hypot(p.x - -10.5, p.z - -9.5) < 7.5) {
      const nowClosed = town.toggleTeahouseWindows();
      audio.playWindowWoodSound(nowClosed);
      showWhisper(
        nowClosed
          ? '木格窗轻轻合拢，室外喧嚣雨声顿时化作沉静闷响，唯余室内炭火噼啪与茶香。'
          : '推开雕花支摘木窗，江南清润的雨丝水汽与河道橹声扑面而来。'
      );
    }
  } else if (k === 'r') {
    const p = chars.playerState;
    if (Math.abs(p.x) < 8.5) {
      const lx = p.x < 0 ? -3.2 : 3.2;
      weather.releasePlayerRiverLantern(lx, p.z);
      if (!gameplay.state.clues.lanternReleased) {
        gameplay.state.clues.lanternReleased = true;
      }
      showWhisper('莲花河灯轻触水面，漾开一圈微澜，载着烛光顺流飘向远桥。');
    }
  } else if (k === ' ') {
    e.preventDefault();
    if (chars.boatState.active && chars.boatState.inBridgeArch) {
      if (chars.pushOffBridgeWall()) {
        showWhisper('手掌轻推湿润的青石拱壁，乌篷船借水势轻盈滑过窄桥洞。');
      }
    } else {
      handleUmbrellaToggle();
    }
  } else if (k === 'j') {
    toggleJournal();
  } else if (k === 'm') {
    btnToggleAudio.click();
  } else if (k === 'h') {
    btnToggleHud.click();
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.key.toLowerCase());
});

for (const [id, dir] of [
  ['dpad-up', 'up'],
  ['dpad-down', 'down'],
  ['dpad-left', 'left'],
  ['dpad-right', 'right']
]) {
  const el = document.getElementById(id);
  const start = (ev) => {
    ev.preventDefault();
    if (chars.playerState.sittingSpot) chars.toggleSitAtSpot(null);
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

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  if (mode === 'orbit') cameraFlight.active = false;
});

canvas.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moved > 6) return;

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const npcHits = raycaster.intersectObjects(chars.npcHitMeshes, false);
  if (npcHits.length > 0 && npcHits[0].object.userData.npc) {
    openNpcScroll(npcHits[0].object.userData.npc, mode === 'orbit');
    return;
  }

  if (mode === 'walk' && !chars.boatState.active && !chars.playerState.sittingSpot) {
    const worldHits = raycaster.intersectObjects(town.root.children, true);
    for (const hit of worldHits) {
      if (hit.point.y < 4.2 && town.isWalkable(hit.point.x, hit.point.z, chars.playerState.y)) {
        chars.setWalkTarget(hit.point.x, hit.point.z);
        break;
      }
    }
  }
});

// ============================================================================
// 8. Main Render & Simulation Loop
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

  if (forward === 0 && strafe === 0) {
    return { x: 0, z: 0, forward: 0, strafe: 0 };
  }

  camera.getWorldDirection(forwardVec);
  forwardVec.y = 0;
  if (forwardVec.lengthSq() < 1e-5) forwardVec.set(0, 0, -1);
  forwardVec.normalize();
  rightVec.crossVectors(forwardVec, THREE.Object3D.DEFAULT_UP).normalize();

  return {
    x: forwardVec.x * forward + rightVec.x * strafe,
    z: forwardVec.z * forward + rightVec.z * strafe,
    forward,
    strafe
  };
}

function updateDiegeticStatusUI() {
  const p = chars.playerState;
  const b = chars.boatState;
  const gs = gameplay.state;

  // Toggle contemplative zero-UI rain-gazing mode
  const isGazing = Boolean(p.sittingSpot);
  viewportEl.classList.toggle('is-rain-gazing', isGazing);

  // Oil-paper umbrella upper canopy vignette (shown whenever umbrella is open in walk mode)
  const showUmbrellaEave =
    mode === 'walk' &&
    p.umbrellaOpen &&
    !b.active &&
    !isGazing;
  umbrellaVignette.classList.toggle('is-visible', showUmbrellaEave);

  // Update walk hint text for boat vs foot
  if (b.active) {
    walkHintText.textContent = 'W/S 摇橹行进 · A/D 转向 · 桥洞内按空格推桥壁借力 · 靠埠按 E 登岸';
  } else {
    walkHintText.textContent = 'WASD 行走 · Q 撑收油纸伞 · E 交互 · F 开关茶肆木窗';
  }

  // Diegetic sensory status badge (zero RPG bars)
  diegeticStatusEl.classList.remove('is-warm', 'is-chilled');
  const winClosedPrefix = p.isIndoor && town.areWindowsClosed() ? '木窗已合 · ' : '';
  if (b.active) {
    diegeticStatusEl.textContent = b.inBridgeArch ? '乌篷穿桥 · 可推壁借力' : '乌篷执橹 · 烟波水路';
  } else if (gs.teaCupsRemaining > 0) {
    diegeticStatusEl.textContent = `${winClosedPrefix}托盘：${gs.currentTeaName} ×${gs.teaCupsRemaining}`;
    diegeticStatusEl.classList.add('is-warm');
  } else if (gs.stovePhase === 'crab_eye') {
    diegeticStatusEl.textContent = `${winClosedPrefix}泥炉沸响 · 蟹眼泡起！`;
    diegeticStatusEl.classList.add('is-warm');
  } else if (p.isIndoor) {
    diegeticStatusEl.textContent = town.areWindowsClosed()
      ? '茶肆室内 · 木窗已合（静听炉火）'
      : '茶肆室内 · 临河木窗敞开';
    diegeticStatusEl.classList.add('is-warm');
  } else if (p.bodyWetness > 0.42) {
    diegeticStatusEl.textContent = '衣衫湿寒 · 宜撑伞或归炉烘火';
    diegeticStatusEl.classList.add('is-chilled');
  } else if (p.isSheltered) {
    diegeticStatusEl.textContent = p.y > 2.4 ? '二楼连廊 · 凭高听雨' : '廊檐庇护 · 步履干爽';
  } else if (p.umbrellaOpen && weather.state.rainIntensity > 0.12) {
    diegeticStatusEl.textContent = '桐油伞下 · 漫步听雨';
  } else {
    diegeticStatusEl.textContent = '青石街巷 · 烟雨微润';
  }

  // Unread dot on journal when new folklore discovery arrives
  if (gs.journalEntries.length > lastJournalCount) {
    lastJournalCount = gs.journalEntries.length;
    if (journalDrawer.classList.contains('is-hidden')) {
      journalUnreadDot.classList.remove('is-hidden');
    } else {
      renderJournal();
    }
  }
}

let prevPlayerX = chars.playerState.x;
let prevPlayerY = chars.playerState.y;
let prevPlayerZ = chars.playerState.z;
let lookHeightOffset = 1.28;
let frameCounter = 0;

function animate() {
  requestAnimationFrame(animate);
  frameCounter++;

  const rawDelta = clock.getDelta();
  const dt = Math.min(rawDelta, 0.08);
  const stoveDt = Math.min(rawDelta, 0.6); // Real wall-clock pacing for charcoal tea-kettle boiling
  const elapsed = clock.elapsedTime;

  const moveVec = mode === 'walk' ? computeMoveVector() : { x: 0, z: 0, forward: 0, strafe: 0 };
  chars.update(elapsed, dt, moveVec, weather.state);
  gameplay.update(elapsed, stoveDt);

  const p = chars.playerState;
  const b = chars.boatState;

  if (p.sittingSpot) {
    // Contemplative rain-gazing seat camera with gentle breathing stillness
    const spot = p.sittingSpot;
    const breathX = Math.sin(elapsed * 0.42) * 0.06;
    const breathY = Math.cos(elapsed * 0.35) * 0.03;
    camera.position.lerp(
      new THREE.Vector3(spot.cameraPos.x + breathX, spot.cameraPos.y + breathY, spot.cameraPos.z),
      Math.min(1, dt * 3.2)
    );
    controls.target.lerp(spot.lookTarget, Math.min(1, dt * 3.2));
  } else if (cameraFlight.active) {
    cameraFlight.progress += Math.min(rawDelta, 0.25) / cameraFlight.duration;
    const t = Math.min(1, cameraFlight.progress);
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    camera.position.lerpVectors(cameraFlight.startPos, cameraFlight.endPos, ease);
    controls.target.lerpVectors(cameraFlight.startTarget, cameraFlight.endTarget, ease);
    if (t >= 1) cameraFlight.active = false;
  } else if (mode === 'walk') {
    const dx = p.x - prevPlayerX;
    const dy = p.y - prevPlayerY;
    const dz = p.z - prevPlayerZ;
    camera.position.x += dx;
    camera.position.y += dy;
    camera.position.z += dz;

    if (b.active) {
      // Gentle trailing alignment behind sculling Wupeng boat while moving
      if (b.speedAbs > 0.25) {
        const idealX = b.x - Math.sin(b.rotY) * 6.8;
        const idealZ = b.z - Math.cos(b.rotY) * 6.8;
        const idealY = town.getWaterLevel() + 2.75;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, idealX, dt * 1.35);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, idealZ, dt * 1.35);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, idealY, dt * 1.8);
      }
      controls.target.lerp(
        new THREE.Vector3(b.x, town.getWaterLevel() + 0.95, b.z),
        Math.min(1, dt * 10)
      );
    } else {
      // Holding umbrella outdoors slightly lowers gaze toward wet bluestone reflections & puddles
      const targetLookH = p.umbrellaOpen && !p.isIndoor && !p.isSheltered ? 0.98 : 1.30;
      lookHeightOffset = THREE.MathUtils.lerp(lookHeightOffset, targetLookH, Math.min(1, dt * 5.0));
      controls.target.set(p.x, p.y + lookHeightOffset, p.z);
    }
  }

  prevPlayerX = p.x;
  prevPlayerY = p.y;
  prevPlayerZ = p.z;

  controls.update();

  // Advance town water, boat wakes, duckweed parting, window hinges, wildlife & foliage WPO
  const activeBoat = b.active ? b : null;
  town.update(elapsed, dt, weather.state.windStrength, weather.state.rainIntensity, activeBoat);
  wildlife.update(elapsed, dt, weather.state, activeBoat);
  weather.update(elapsed, dt, controls.target, camera);

  // Sync Spatial & Occluded Procedural Audio Mixer
  camera.getWorldDirection(forwardVec);
  const cameraYaw = Math.atan2(forwardVec.x, forwardVec.z);
  audio.updateSpatialState({
    presetId: weather.state.presetId,
    rainIntensity: weather.state.rainIntensity,
    windStrength: weather.state.windStrength,
    sheltered: p.isSheltered,
    indoor: p.isIndoor,
    windowsClosed: town.areWindowsClosed(),
    umbrellaOpen: p.umbrellaOpen,
    inBoat: b.active,
    playerPos: b.active ? { x: b.x, y: town.getWaterLevel(), z: b.z } : p,
    cameraYaw,
    plantainLocations: town.plantainLocations,
    stovePos: town.teaStoveWorldPos,
    operaPos: town.operaStagePos
  });

  // Update Diegetic Contextual Interaction Pill
  currentContextAction = mode === 'walk' ? gameplay.getContextualAction() : null;
  if (currentContextAction && !p.sittingSpot) {
    contextActionLabel.textContent = currentContextAction.label;
    contextActionKey.textContent = currentContextAction.key || 'E';
    contextActionBar.classList.remove('is-hidden');
  } else {
    contextActionBar.classList.add('is-hidden');
  }

  updateDiegeticStatusUI();

  if (isSoftwareGL && frameCounter % 8 === 0) {
    renderer.shadowMap.needsUpdate = true;
  }
  if (!isSoftwareGL || frameCounter === 1 || frameCounter % 3 === 0) {
    town.renderWaterReflection(renderer, scene, camera);
  }
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

animate();
