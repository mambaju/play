import * as THREE from 'three';
import { createUmbrellaTexture } from './textures.js';
import { createWupengBoat } from './architecture.js';

/**
 * 构建国风广袖水乡人物模型（支持动态开合油纸伞、收伞抖水旋转、奉茶竹托盘、编织斗笠与四肢行走动画）
 */
function buildTownsfolkFigure({
  robeColor = 0x2a4250,
  innerColor = 0xdad4c6,
  trimColor = 0xc9b998,
  cloakColor = null,
  hasBambooHat = false,
  umbrellaPalette = null,
  umbrellaStartOpen = true,
  hasPipa = false
}) {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.76 });
  const innerMat = new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.74 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.68 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xebd0b5, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x211a15, roughness: 0.6 });

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.11, 0.70, 0);
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.68, 8), darkMat);
  leftLeg.position.y = -0.34;
  leftLegPivot.add(leftLeg);
  group.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.11, 0.70, 0);
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.68, 8), darkMat);
  rightLeg.position.y = -0.34;
  rightLegPivot.add(rightLeg);
  group.add(rightLegPivot);

  // Layered Hanfu underskirt & split outer robe
  const underSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.28, 0.72, 12), innerMat);
  underSkirt.position.y = 0.56;
  underSkirt.castShadow = true;
  group.add(underSkirt);

  const outerSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.32, 0.76, 12, 1, true, 0.35, Math.PI * 1.65),
    robeMat
  );
  outerSkirt.material.side = THREE.DoubleSide;
  outerSkirt.position.y = 0.60;
  outerSkirt.castShadow = true;
  group.add(outerSkirt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.175, 0.58, 12), robeMat);
  torso.position.y = 1.20;
  torso.castShadow = true;
  group.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 6, 12, Math.PI * 1.2), innerMat);
  collar.rotation.x = Math.PI * 0.52;
  collar.rotation.z = -0.45;
  collar.position.set(0, 1.46, 0.02);
  group.add(collar);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.192, 0.11, 12), trimMat);
  sash.position.y = 0.96;
  group.add(sash);

  function createWideSleeve() {
    const pivot = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.10, 0.52, 10), robeMat);
    upper.position.y = -0.24;
    upper.castShadow = true;
    pivot.add(upper);

    const cuff = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.32, 10, 1, true), robeMat);
    cuff.position.set(0, -0.36, -0.02);
    pivot.add(cuff);
    return pivot;
  }

  const leftArmPivot = createWideSleeve();
  leftArmPivot.position.set(-0.24, 1.42, 0);
  leftArmPivot.rotation.z = 0.12;
  group.add(leftArmPivot);

  const rightArmPivot = createWideSleeve();
  rightArmPivot.position.set(0.24, 1.42, 0);
  rightArmPivot.rotation.z = -0.12;
  group.add(rightArmPivot);

  // Head & Hairbun
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), skinMat);
  neck.position.y = 1.52;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), skinMat);
  head.scale.set(0.95, 1.04, 0.96);
  head.position.y = 1.67;
  head.castShadow = true;
  group.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.164, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hairCap.position.y = 1.68;
  hairCap.rotation.x = -0.22;
  group.add(hairCap);

  const topknot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.13, 8), hairMat);
  topknot.position.y = 1.87;
  group.add(topknot);

  if (hasBambooHat) {
    const hatGroup = new THREE.Group();
    hatGroup.position.y = 1.84;
    const hatCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.52, 0.22, 18),
      new THREE.MeshStandardMaterial({ color: 0x735d3f, roughness: 0.84, side: THREE.DoubleSide })
    );
    hatCone.castShadow = true;
    hatGroup.add(hatCone);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.015, 6, 18), darkMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = -0.105;
    hatGroup.add(rim);
    group.add(hatGroup);
  }

  let cloak = null;
  if (cloakColor !== null) {
    cloak = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 1.0, 4, 5),
      new THREE.MeshStandardMaterial({ color: cloakColor, roughness: 0.80, side: THREE.DoubleSide })
    );
    cloak.position.set(0, 1.0, -0.21);
    cloak.rotation.x = 0.15;
    group.add(cloak);
  }

  // Optional Suzhou Pingtan Pipa instrument (评弹琵琶)
  if (hasPipa) {
    const pipa = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x6e3f24, roughness: 0.42 })
    );
    body.scale.set(0.85, 1.35, 0.36);
    const neckBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.032, 0.52, 6),
      darkMat
    );
    neckBar.position.y = 0.36;
    pipa.add(body, neckBar);
    pipa.position.set(0.05, 1.18, 0.22);
    pipa.rotation.z = -0.45;
    group.add(pipa);
  }

  // Dynamic Hand-Painted Jiangnan Oil-Paper Umbrella (可撑开、合拢、迎风倾斜与抖水旋转！)
  let umbrella = null;
  if (umbrellaPalette) {
    const umbGroup = new THREE.Group();
    umbGroup.position.set(0.05, 0.24, 0.22);
    umbGroup.rotation.x = 0.48;

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.017, 1.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x5e4226, roughness: 0.55 })
    );
    umbGroup.add(shaft);

    const umbTex = createUmbrellaTexture(umbrellaPalette[0], umbrellaPalette[1]);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.76, 0.24, 22, 1, true),
      new THREE.MeshStandardMaterial({
        map: umbTex,
        roughness: 0.44,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide
      })
    );
    canopy.position.y = 0.54;
    canopy.castShadow = true;
    umbGroup.add(canopy);

    const topTip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 8), darkMat);
    topTip.position.y = 0.69;
    umbGroup.add(topTip);

    rightArmPivot.add(umbGroup);
    if (umbrellaStartOpen) {
      rightArmPivot.rotation.x = -0.64;
    } else {
      canopy.scale.set(0.14, 1.55, 0.14);
      canopy.position.y = 0.36;
      umbGroup.position.set(0.05, -0.25, 0.12);
      umbGroup.rotation.x = 1.35;
    }
    umbrella = { group: umbGroup, canopy };
  }

  // Optional Bamboo Tea Tray held in left hand when serving brewed tea! (奉茶竹托盘)
  const teaTray = new THREE.Group();
  const trayBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.03, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x6e4e32, roughness: 0.55 })
  );
  const cupMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.042, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0xa4c9b7, roughness: 0.22 })
  );
  cupMesh.position.y = 0.055;
  teaTray.add(trayBoard, cupMesh);
  teaTray.position.set(-0.04, -0.38, 0.24);
  teaTray.visible = false;
  leftArmPivot.add(teaTray);

  return {
    group,
    robeMat,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    cloak,
    umbrella,
    teaTray
  };
}

/**
 * 构建玩家角色（油纸伞微交互 + 乌篷船摇橹 + 四层立体行进 + 淋雨失温 + 静坐听雨）与 18 位晴雨双作息镇民生态
 */
export function createCharacters(scene, town) {
  const root = new THREE.Group();
  scene.add(root);

  // =========================================================================
  // 1. 玩家角色：听雨茶肆主人（配手绘桃花油纸伞与奉茶竹盘）
  // =========================================================================
  const playerFig = buildTownsfolkFigure({
    robeColor: 0x27404c,
    innerColor: 0xded9ce,
    trimColor: 0xbda782,
    cloakColor: 0x18252d,
    umbrellaPalette: ['#f3e8d6', '#c95b72'],
    umbrellaStartOpen: true
  });
  playerFig.group.position.set(-6.6, 0.06, -7.2);
  playerFig.group.rotation.y = 1.1;
  root.add(playerFig.group);

  // Subtle translucent ripple ring for click-to-walk destination (no flashy neon UI)
  const destMarkerMat = new THREE.MeshBasicMaterial({
    color: 0xd9cbb0,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const destMarker = new THREE.Mesh(new THREE.RingGeometry(0.20, 0.30, 22), destMarkerMat);
  destMarker.rotation.x = -Math.PI * 0.5;
  root.add(destMarker);

  // =========================================================================
  // 2. 玩家可驾驶乌篷摇橹船（真实转动惯量 + 水阻力 + 过桥洞推壁借力！）
  // =========================================================================
  const playerBoatObj = createWupengBoat(town.mats);
  const boatState = {
    active: false,
    x: -3.45,
    z: 5.6,
    rotY: Math.PI - 0.05,
    vel: 0,        // Forward/backward linear velocity (m/s)
    angVel: 0,     // Yaw angular velocity (rad/s) with rotational inertia!
    oarPhase: 0,
    speedAbs: 0,
    moveSign: 1,
    pushCooldown: 0,
    inBridgeArch: false
  };
  playerBoatObj.boat.position.set(boatState.x, town.getWaterLevel(), boatState.z);
  playerBoatObj.boat.rotation.y = boatState.rotY;
  root.add(playerBoatObj.boat);

  const playerState = {
    x: -6.6,
    y: 0.06,
    z: -7.2,
    rotY: 1.1,
    baseSpeed: 4.9,
    walkCycle: 0,
    lastStepPhase: 0,
    isMoving: false,
    targetPoint: null,
    // Oil-paper umbrella micro-interaction state
    umbrellaOpen: true,
    umbrellaOpenFactor: 1.0, // 0 = folded at hip, 1 = open overhead
    shakeTimer: 0,
    windDragFactor: 1.0,
    // Exposure & warmth ("不撑伞奔跑在露天街巷会被淋湿失温，走廊棚干爽")
    bodyWetness: 0.0, // 0 = 干爽温热, 1 = 衣衫湿透寒意侵体
    isSheltered: true,
    isIndoor: false,
    surfaceType: 'stone',
    // Contemplative Rain-Gazing Sitting state ("听雨发呆位")
    sittingSpot: null,
    hasTeaTray: false
  };

  let onFootstepCallback = null;
  let onUmbrellaShakeCallback = null;
  let onBoatOarCallback = null;

  function toggleUmbrella(forceOpen = null) {
    if (boatState.active || playerState.sittingSpot) return playerState.umbrellaOpen;
    const next = forceOpen !== null ? forceOpen : !playerState.umbrellaOpen;
    if (playerState.umbrellaOpen && !next) {
      // Closing umbrella -> gentle twist-shake flinging off a ring of water droplets!
      playerState.shakeTimer = 0.52;
      if (onUmbrellaShakeCallback) {
        onUmbrellaShakeCallback(new THREE.Vector3(playerState.x, playerState.y, playerState.z));
      }
    }
    playerState.umbrellaOpen = next;
    return next;
  }

  function canBoardBoat() {
    if (boatState.active) return false;
    const dist = Math.hypot(playerState.x - boatState.x, playerState.z - boatState.z);
    return dist < 3.5 && playerState.y < 0.8;
  }

  function canDisembarkBoat() {
    if (!boatState.active) return null;
    const candidates = [
      { name: '西岸茶肆河埠', x: -5.6, z: 5.6, checkX: -3.4, checkZ: 5.6, r: 4.2 },
      { name: '西岸廊棚南埠', x: -5.8, z: 16.2, checkX: -3.4, checkZ: 16.2, r: 4.2 },
      { name: '东岸水市河埠', x: 5.8, z: -3.4, checkX: 3.4, checkZ: -3.4, r: 4.2 },
      { name: '郊外芦苇古渡', x: -5.7, z: 31.5, checkX: -3.5, checkZ: 31.5, r: 4.8 },
      { name: '枕水私家水阁', x: 5.2, z: -32.0, checkX: 3.3, checkZ: -32.0, r: 4.6 }
    ];
    for (const c of candidates) {
      if (Math.hypot(boatState.x - c.checkX, boatState.z - c.checkZ) < c.r) {
        return c;
      }
    }
    return null;
  }

  function toggleBoatBoarding() {
    if (!boatState.active) {
      if (!canBoardBoat()) return { changed: false };
      if (playerState.umbrellaOpen) toggleUmbrella(false);
      boatState.active = true;
      boatState.vel = 0;
      boatState.angVel = 0;
      playerState.targetPoint = null;
      destMarkerMat.opacity = 0;
      return { changed: true, active: true };
    } else {
      const dock = canDisembarkBoat();
      if (!dock) return { changed: false, reason: '需靠近河埠头、芦苇渡或水阁方可登岸' };
      boatState.active = false;
      boatState.vel = 0;
      boatState.angVel = 0;
      playerState.x = dock.x;
      playerState.z = dock.z;
      playerState.y = town.getGroundHeight(dock.x, dock.z, 0.3);
      return { changed: true, active: false, dockName: dock.name };
    }
  }

  /**
   * 穿过狭窄石拱桥洞时伸手推一把桥壁借力！
   */
  function pushOffBridgeWall() {
    if (!boatState.active || !boatState.inBridgeArch || boatState.pushCooldown > 0) {
      return false;
    }
    boatState.pushCooldown = 1.4;
    const dirSign = Math.cos(boatState.rotY) >= 0 ? 1 : -1;
    // Align hull parallel to arch channel & impart smooth stone-wall push glide
    boatState.vel = (Math.abs(boatState.vel) + 2.45) * (boatState.vel < -0.2 ? -1 : 1);
    boatState.angVel += -boatState.x * 0.38;
    // Gently push away from the stone abutment toward safe center channel
    boatState.x *= 0.88;
    if (onBoatOarCallback) onBoatOarCallback('wall_push');
    return dirSign !== 0;
  }

  function toggleSitAtSpot(spot = null) {
    if (playerState.sittingSpot) {
      playerState.sittingSpot = null;
      return null;
    }
    if (!spot || boatState.active) return null;
    if (playerState.umbrellaOpen) toggleUmbrella(false);
    playerState.sittingSpot = spot;
    playerState.x = spot.seatPos.x;
    playerState.y = spot.seatPos.y;
    playerState.z = spot.seatPos.z;
    playerState.rotY = Math.atan2(
      spot.lookTarget.x - spot.seatPos.x,
      spot.lookTarget.z - spot.seatPos.z
    );
    playerState.targetPoint = null;
    return spot;
  }

  function getNearestGazingSpot(maxDist = 2.6) {
    if (boatState.active) return null;
    for (const gs of town.gazingSpots) {
      const dy = Math.abs(gs.seatPos.y - playerState.y);
      const d = Math.hypot(gs.seatPos.x - playerState.x, gs.seatPos.z - playerState.z);
      if (dy < 1.1 && d < maxDist) return gs;
    }
    return null;
  }

  function setWalkTarget(tx, tz, clickY = null) {
    if (boatState.active) return false;
    if (playerState.sittingSpot) playerState.sittingSpot = null;
    const refY = clickY !== null ? clickY : playerState.y;
    if (town.isWalkable(tx, tz, refY)) {
      const gy = town.getGroundHeight(tx, tz, refY);
      playerState.targetPoint = new THREE.Vector3(tx, gy, tz);
      destMarker.position.set(tx, gy + 0.04, tz);
      destMarkerMat.opacity = 0.72;
      return true;
    }
    return false;
  }

  // =========================================================================
  // 3. 18 位拥有独立作息与晴雨双行为树的常驻镇民生态（无任何突兀黄色感叹号！）
  // =========================================================================
  const npcDefinitions = [
    {
      id: 'zhou_bo',
      name: '周伯',
      role: '摇橹老船工',
      fairPos: [-5.8, 6.4, 1.4],
      stormPos: [-6.4, -12.0, 0.8], // 黄昏骤雨匆忙跑进你的听雨茶肆屋檐下避雨！
      robeColor: 0x38434a,
      innerColor: 0x9e9a8e,
      hasBambooHat: true,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“摇了一辈子乌篷船，最认得这烟波桥洞的水性——过窄洞时顺手推一把青苔桥壁，船借水势一滑就过去了。”',
          '“北头尽头那座枕水后院，院墙把陆路封得死死的，只有摇船从河道才能靠上去。”'
        ],
        storm: [
          '“嘶……这黄昏急雨来得真邪乎，河水眼看就漫过低处的河埠石阶了！多亏掌柜的廊檐宽敞，容老汉避一避寒气。”',
          '“若是能喝上一盏刚滚出蟹眼泡的热茶，老汉跟你说说前几日夜里在桥洞底下瞧见的怪事……”'
        ],
        warmedByTea: [
          '“好茶！这一口热汤下肚，骨头缝里的湿寒都散了！掌柜的，我悄悄告诉你——前几夜我收船过烟波桥洞，见西侧桥腹石龛里塞着一只油布包，像是半卷旧曲谱！”',
          '“那放东西的人身手极轻，上了岸便往你们茶肆二楼的过街连廊去了。”'
        ]
      }
    },
    {
      id: 'chen_aqi',
      name: '陈阿七',
      role: '走街挑担货郎',
      fairPos: [-9.2, 13.5, 0.2],
      stormPos: [-6.3, -7.2, 2.2], // 黄昏骤雨跑进茶肆南侧檐下！
      robeColor: 0x5c4632,
      innerColor: 0xd8cbb8,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“针头线脑、苏杭胭脂、桐油纸伞——走街串巷最怕淋湿货担，好在咱们古镇沿河一溜都有烟雨廊棚，不撑伞也能干干爽爽走通南北！”'
        ],
        storm: [
          '“哎哟这瓢泼大雨！紧赶慢赶总算钻进听雨茶肆檐下了，外头青石板车辙里全是积水！”'
        ],
        warmedByTea: [
          '“谢掌柜赏茶！说起来，隔壁铁匠铺二楼那个荒废多年的老阁楼露台，唯有从你家茶肆二楼连廊踩着低矮披檐瓦片才能翻过去，我昨儿瞧见上头有只旧木匣！”'
        ]
      }
    },
    {
      id: 'shen_mo',
      name: '沈墨',
      role: '游方丹青画师',
      fairPos: [-6.8, -1.8, 0.9],
      stormPos: [-6.7, -9.6, 1.5], // 黄昏骤雨跑进茶肆檐下与周伯同聚！
      robeColor: 0x4b5c68,
      innerColor: 0xeae5d9,
      umbrellaPalette: ['#efe6d5', '#526b78'],
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“江南雨天的妙处不在大红大紫，而在白墙檐下的深褐水渍、石阶吃水线的墨绿青苔，还有远处隐进烟岚里的水墨屋脊。”'
        ],
        storm: [
          '“风急雨骤，画纸险些湿透！幸得茶肆一檐庇护。你看周伯与阿七哥也在檐下，这雨夜茶馆倒比晴日更有烟火气。”'
        ],
        warmedByTea: [
          '“饮罢热茶听雨声，真乃人间清欢！刚才我与周伯、阿七哥在檐下闲谈才拼凑出来：当年古戏台名角留下的《烟波琵琶谱》一分为二，一半藏在桥洞水路，一半锁在二楼瓦面阁楼！”'
        ]
      }
    },
    {
      id: 'lin_yuweng',
      name: '林渔翁',
      role: '太湖早市渔家',
      fairPos: [4.2, -3.4, -1.5],
      stormPos: [4.2, -3.4, -1.5],
      onlyInPresets: ['morning_mist'], // 仅在「晨雾微雨」早市靠岸交易稀有食材！
      robeColor: 0x344742,
      innerColor: 0xb5b8ad,
      hasBambooHat: true,
      dialogues: {
        default: [
          '“趁着晨雾锁江刚从太湖芦苇荡收网回来！船舱里带了些沾着晨露的野生白莲心，拿去你家泥炉上烹一壶‘晨露莲心茶’，最能清心明目！（已获赠早市稀有茶料：晨露莲心）”'
        ]
      }
    },
    {
      id: 'ayun',
      name: '阿芸',
      role: '河埠浣衣娘子',
      fairPos: [-4.5, 16.0, 1.5],  // 晴/微雨在低矮河埠头浣衣
      stormPos: [-6.9, 16.0, 1.5], // 黄昏骤雨涨水淹没石阶，退回廊棚下避雨！
      robeColor: 0x4f6b75,
      innerColor: 0xe6e4dc,
      dialogues: {
        default: [
          '“清晨河水清浅，蹲在河埠头最底下两级青苔石阶上捣衣最顺手；可一到黄昏下起急雨，河水涨上来连桥底暗道都会淹没呢。”'
        ],
        storm: [
          '“瞧见没？河水猛涨上来，把底下两级浣衣石阶和东岸桥底步道全淹没了，还好退到了廊棚里头！”'
        ]
      }
    },
    {
      id: 'zhao_miejiang',
      name: '赵篾匠',
      role: '廊棚竹编老匠',
      fairPos: [-7.1, 8.2, 1.4],
      stormPos: [-7.1, 8.2, 1.4],
      robeColor: 0x4a4337,
      innerColor: 0xc8bfa8,
      dialogues: {
        default: [
          '“江南的雨一下就是半个月，老祖宗修这沿河烟雨廊棚真是积了大德——头顶青瓦叮咚响，手底竹篾一寸寸编成乌篷席，半点水星子都沾不着。”'
        ]
      }
    },
    {
      id: 'qin_sulao',
      name: '秦宿老',
      role: '廊下弈棋乡贤',
      fairPos: [-7.1, 11.2, 0.1],
      stormPos: [-12.6, -7.9, 1.5], // 大雨进茶肆室内喝茶！
      robeColor: 0x3b424d,
      innerColor: 0xdcd6c8,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“午后梅雨敲廊瓦，正好与陆兄在廊棚石桌上杀一局残棋。掌柜的若闲来无事，也可在旁边的美人靠上坐下听会儿雨。”'
        ],
        storm: [
          '“外头风大雨急，还是你这茶肆屋里安稳！把临河的木格窗一合上，外头喧嚣的雨声顿时沉静下来，只剩泥炉火响，真叫人安心啊。”'
        ]
      }
    },
    {
      id: 'lu_juren',
      name: '陆举人',
      role: '廊下对弈棋友',
      fairPos: [-7.1, 12.4, 3.1],
      stormPos: [-12.6, -9.1, 0.2],
      robeColor: 0x4d5648,
      innerColor: 0xe2ddd0,
      sheltersInTeahouse: true,
      dialogues: {
        default: [
          '“落子无悔，听雨忘机。掌柜的烹茶时切记莫看沙漏，全凭耳听——泥炉水声由沉闷转为清脆蟹眼细泡时，提壶冲泡方得真味。”'
        ]
      }
    },
    {
      id: 'wen_zhiyi',
      name: '温知意',
      role: '苏州评弹琵琶女',
      fairPos: [7.2, -11.4, -1.6],      // 白日在烟波水榭调弦
      stormPos: [7.2, -11.4, -1.6],
      nightPos: [8.8, 25.5, -1.55],     // 夜雨初霁登临斑驳旧戏台弹奏琵琶！
      robeColor: 0x6e3642,
      innerColor: 0xf2e6e8,
      trimColor: 0xdcb88e,
      hasPipa: true,
      dialogues: {
        default: [
          '“家师当年在古镇旧戏台留下一曲《烟波怨》，可惜曲谱散佚了上下两半，如今只记得寥寥数句残音……”',
          '“听闻待到夜雨初霁、云开月明之时，古渡口通往旧戏台的青石泥地上，常会浮现寻谱人的旧迹。”'
        ],
        complete: [
          '“这……这是桥腹油布包里的上半卷，还有老宅阁楼木匣里的下半卷《烟波怨》！失传二十载的琵琶曲终于重圆了——请听知意在古戏台上为您完整弹奏一曲，再去河畔放一盏祈福河灯吧！”'
        ]
      }
    },
    {
      id: 'xu_dengguan',
      name: '许灯倌',
      role: '夜市花灯手艺人',
      fairPos: [6.2, 14.5, -1.5],
      stormPos: [6.2, 14.5, -1.5],
      onlyInPresets: ['night_clearing'], // 仅在「夜雨初霁」出摊放河灯祈福！
      robeColor: 0x6b3a28,
      innerColor: 0xeadbc8,
      dialogues: {
        default: [
          '“雨住云开见冷月，正是放河灯祈福的好时辰！掌柜的，点一盏莲花河灯放入烟波河，让烛火顺流穿桥而过吧！”'
        ]
      }
    },
    {
      id: 'ye_qingyi',
      name: '叶青衣',
      role: '撑伞巡桥女侠',
      fairPos: [0.2, 0.68, -0.4],
      stormPos: [-5.9, 4.6, 0.3],
      robeColor: 0x2f5957,
      innerColor: 0xe6efec,
      umbrellaPalette: ['#e8efe9', '#d97a93'],
      dialogues: {
        default: [
          '“撑开油纸伞走在桥上，伞檐压低了远处的天色，反倒让人看清了脚下青石水洼里被雨滴揉碎的红灯倒影。”'
        ]
      }
    },
    {
      id: 'su_mubai',
      name: '苏慕白',
      role: '深巷书院先生',
      fairPos: [7.6, -21.2, -1.5],
      stormPos: [8.4, -21.2, -1.5],
      robeColor: 0x435463,
      innerColor: 0xede9df,
      dialogues: {
        default: [
          '“书院天井里种了几株宽叶芭蕉，每逢急雨敲叶，左右回响如鼓点，古人所谓‘雨打芭蕉闲听雨’，诚不我欺。”'
        ]
      }
    },
    {
      id: 'ouyang_tie',
      name: '欧阳铁',
      role: '铁匠铺掌炉',
      fairPos: [-8.8, 10.6, 1.45],
      stormPos: [-9.5, 10.6, 1.45],
      robeColor: 0x3b2f28,
      innerColor: 0x9e9284,
      dialogues: {
        default: [
          '“我家铺子二楼那处老露台楼梯早就拆了，倒是与你家听雨茶肆二楼隔巷相望，年轻时常有顽童顺着过街木连廊踩着披檐青瓦翻过去。”'
        ]
      }
    },
    {
      id: 'liu_sanniang',
      name: '柳三娘',
      role: '听风酒肆掌柜',
      fairPos: [-7.8, -22.8, 0.6],
      stormPos: [-8.9, -22.8, 0.8],
      robeColor: 0x7a2b28,
      innerColor: 0xf0e4d0,
      umbrellaPalette: ['#f2e5d2', '#c73e3a'],
      dialogues: {
        default: [
          '“咱们一南一北两家临水铺子，你烹雨前清茶，我温陈年黄酒。若淋了雨觉得身上发冷，快回你茶肆泥炉边烘一烘。”'
        ]
      }
    },
    {
      id: 'gu_qingnang',
      name: '顾青囊',
      role: '济世药庐郎中',
      fairPos: [8.6, 6.5, -1.55],
      stormPos: [9.3, 6.5, -1.55],
      robeColor: 0x3b4f41,
      innerColor: 0xdfe3d8,
      dialogues: {
        default: [
          '“江南梅雨湿寒重，若不撑油纸伞在露天街巷淋久了，最易受寒失温。抓几片老姜红枣配进茶汤里，驱寒最灵。”'
        ]
      }
    },
    {
      id: 'ya_shu',
      name: '守台秦伯',
      role: '旧戏台看守老人',
      fairPos: [5.9, 22.4, -0.7],
      stormPos: [7.2, 24.5, -1.4],
      robeColor: 0x3d3b38,
      innerColor: 0xbab4a8,
      dialogues: {
        default: [
          '“旧戏台荒了有些年头喽……不过每到夜雨初霁、雨停月出的时候，从南边渡口过来的湿泥石板上总会留下一串清晰的脚印，一路通上戏台。”'
        ]
      }
    },
    {
      id: 'xiaoman',
      name: '小满',
      role: '芦苇渡口渔童',
      fairPos: [-5.8, 29.8, 0.5],
      stormPos: [-6.8, 24.2, 0.2],
      robeColor: 0x4c685e,
      innerColor: 0xe3dfd5,
      hasBambooHat: true,
      dialogues: {
        default: [
          '“芦苇荡里藏着白鹭和水蛙！早上起大雾时水鸟贴着河面飞，等夜里雨一停，满岸芦苇里全是清脆的蛙鸣声！”'
        ]
      }
    },
    {
      id: 'baifa_yinke',
      name: '白发隐客',
      role: '枕水幽居旧乐师',
      fairPos: [5.6, -32.0, -1.55],
      stormPos: [6.2, -32.0, -1.55],
      robeColor: 0x2f3842,
      innerColor: 0xebe8e1,
      dialogues: {
        default: [
          '“老朽这处枕水后院三面高墙无门，唯有摇乌篷船从水路方能寻来。少东家既然乘舟至此，这卷珍藏多年的《烟波怨·下阙》指法秘要，便托付于你转交戏台知音吧！”'
        ]
      }
    }
  ];

  const npcs = [];
  const npcHitMeshes = [];

  for (const def of npcDefinitions) {
    const fig = buildTownsfolkFigure({
      robeColor: def.robeColor,
      innerColor: def.innerColor,
      trimColor: def.trimColor || 0xc4b596,
      umbrellaPalette: def.umbrellaPalette || null,
      hasBambooHat: Boolean(def.hasBambooHat),
      hasPipa: Boolean(def.hasPipa)
    });
    const [fx, fz, frot] = def.fairPos;
    const gy = town.getGroundHeight(fx, fz, 0.4);
    fig.group.position.set(fx, gy, fz);
    fig.group.rotation.y = frot;
    root.add(fig.group);

    // Invisible click hitbox only — ZERO immersion-breaking floating yellow exclamation icons!
    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 2.25, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 1.12;
    fig.group.add(hitbox);

    const npcObj = {
      ...def,
      fig,
      x: fx,
      y: gy,
      z: fz,
      rotY: frot,
      targetX: fx,
      targetZ: fz,
      targetRotY: frot,
      walkCycle: Math.random() * 6.28,
      isShelteringNow: false,
      servedTea: false,
      dialogueIndex: 0
    };
    hitbox.userData.npc = npcObj;
    npcHitMeshes.push(hitbox);
    npcs.push(npcObj);
  }

  function applyWeatherSchedule(presetId, rainIntensity) {
    const isHeavyStorm = presetId === 'dusk_downpour' || rainIntensity > 0.74;
    for (const npc of npcs) {
      if (npc.onlyInPresets) {
        npc.fig.group.visible = npc.onlyInPresets.includes(presetId);
      } else {
        npc.fig.group.visible = true;
      }

      if (presetId === 'night_clearing' && npc.nightPos) {
        [npc.targetX, npc.targetZ, npc.targetRotY] = npc.nightPos;
        npc.isShelteringNow = false;
      } else if (isHeavyStorm && npc.stormPos) {
        [npc.targetX, npc.targetZ, npc.targetRotY] = npc.stormPos;
        npc.isShelteringNow = Boolean(npc.sheltersInTeahouse);
      } else {
        [npc.targetX, npc.targetZ, npc.targetRotY] = npc.fairPos;
        npc.isShelteringNow = false;
      }

      // Fold NPC umbrella when sheltering under roof, open when outdoors in rain
      if (npc.fig.umbrella) {
        const npcZone = town.getZoneInfo(npc.targetX, npc.y, npc.targetZ);
        const needUmb = rainIntensity > 0.15 && !npcZone.sheltered;
        const c = npc.fig.umbrella.canopy;
        c.scale.set(needUmb ? 1 : 0.16, needUmb ? 1 : 1.5, needUmb ? 1 : 0.16);
      }
    }
  }

  function getNearestNpc(maxDist = 3.1) {
    if (boatState.active) {
      // Allow talking from boat to waterside NPCs (like 林渔翁 or 白发隐客!)
      let best = null;
      let bestD = 4.6;
      for (const npc of npcs) {
        if (!npc.fig.group.visible) continue;
        const d = Math.hypot(npc.x - boatState.x, npc.z - boatState.z);
        if (d < bestD) {
          bestD = d;
          best = npc;
        }
      }
      return best;
    }

    let best = null;
    let bestD = maxDist;
    for (const npc of npcs) {
      if (!npc.fig.group.visible) continue;
      if (Math.abs(npc.y - playerState.y) > 1.35) continue;
      const d = Math.hypot(npc.x - playerState.x, npc.z - playerState.z);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  function countShelteringGuestsInTeahouse() {
    let total = 0;
    let served = 0;
    for (const npc of npcs) {
      if (npc.sheltersInTeahouse && npc.isShelteringNow) {
        const d = Math.hypot(npc.x - npc.targetX, npc.z - npc.targetZ);
        if (d < 1.8) {
          total++;
          if (npc.servedTea) served++;
        }
      }
    }
    return { total, served };
  }

  function update(elapsed, dt, moveInput, weatherState) {
    const waterY = town.getWaterLevel();
    const rain = weatherState.rainIntensity;
    const wind = weatherState.windStrength;

    // =======================================================================
    // A. 水路层：乌篷摇橹船物理模拟（转动惯量 + 二次水阻力 + 桥洞检测）
    // =======================================================================
    if (boatState.pushCooldown > 0) boatState.pushCooldown = Math.max(0, boatState.pushCooldown - dt);

    if (boatState.active) {
      const throttle = moveInput.forward; // W / S
      const steer = moveInput.strafe;     // A / D

      // Sculling oar propulsion + subtle rhythmic sculling yaw sway
      if (Math.abs(throttle) > 0.01) {
        boatState.vel += throttle * 3.85 * dt;
        boatState.oarPhase += dt * (4.2 + Math.abs(boatState.vel) * 0.6);
        boatState.angVel += Math.sin(boatState.oarPhase) * 0.12 * dt;
        if (Math.sin(boatState.oarPhase) * Math.sin(boatState.oarPhase - dt * 4.2) <= 0 && onBoatOarCallback) {
          onBoatOarCallback('stroke');
        }
      }

      // Rotational inertia torque & water angular damping
      boatState.angVel -= steer * 1.95 * dt;
      boatState.angVel *= Math.exp(-2.6 * dt);
      boatState.rotY += boatState.angVel * dt;

      // Water linear drag
      boatState.vel *= Math.exp(-1.25 * dt);
      boatState.vel = THREE.MathUtils.clamp(boatState.vel, -2.6, 4.6);

      const vx = Math.sin(boatState.rotY) * boatState.vel;
      const vz = Math.cos(boatState.rotY) * boatState.vel;
      let nextX = boatState.x + vx * dt;
      let nextZ = THREE.MathUtils.clamp(boatState.z + vz * dt, -37.5, 36.5);

      // Narrow stone arch bridge channel constraint (|z| < 2.6 restricts |x| < 3.65!)
      const inArchZ = Math.abs(nextZ) < 2.8;
      const maxHalfChannel = inArchZ ? 3.55 : 4.25;
      if (Math.abs(nextX) > maxHalfChannel) {
        nextX = Math.sign(nextX) * maxHalfChannel;
        boatState.vel *= 0.78;
        boatState.angVel -= Math.sign(nextX) * 0.45 * dt;
      }

      boatState.x = nextX;
      boatState.z = nextZ;
      boatState.speedAbs = Math.abs(boatState.vel);
      boatState.moveSign = boatState.vel >= 0 ? 1 : -1;
      boatState.inBridgeArch = Math.abs(boatState.z) < 3.2 && Math.abs(boatState.x) < 3.8;

      // Place player standing at the stern sculling oar!
      playerState.x = boatState.x - Math.sin(boatState.rotY) * 1.35;
      playerState.z = boatState.z - Math.cos(boatState.rotY) * 1.35;
      playerState.y = waterY + 0.26;
      playerState.rotY = boatState.rotY;
      playerState.isMoving = false;
      playerState.isSheltered = true; // Sheltered by Wupeng canopy
      playerState.isIndoor = false;
    } else {
      boatState.speedAbs = 0;
      boatState.inBridgeArch = false;
    }

    playerBoatObj.boat.position.set(
      boatState.x,
      waterY + Math.sin(elapsed * 1.9) * 0.025,
      boatState.z
    );
    playerBoatObj.boat.rotation.y = boatState.rotY;
    playerBoatObj.boat.rotation.z = Math.sin(elapsed * 1.5) * 0.022 - boatState.angVel * 0.06;
    if (playerBoatObj.oarPivot) {
      playerBoatObj.oarPivot.rotation.y = Math.sin(boatState.oarPhase) * 0.34;
      playerBoatObj.oarPivot.rotation.z = Math.cos(boatState.oarPhase) * 0.12;
    }

    // =======================================================================
    // B. 陆路与立体四层行走、油纸伞迎风阻力与淋雨失温反馈
    // =======================================================================
    if (!boatState.active && !playerState.sittingSpot) {
      let vx = moveInput.x;
      let vz = moveInput.z;

      if (Math.abs(vx) > 0.01 || Math.abs(vz) > 0.01) {
        playerState.targetPoint = null;
        destMarkerMat.opacity = 0;
      } else if (playerState.targetPoint) {
        const dx = playerState.targetPoint.x - playerState.x;
        const dz = playerState.targetPoint.z - playerState.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.22) {
          playerState.targetPoint = null;
          destMarkerMat.opacity = 0;
        } else {
          vx = dx / dist;
          vz = dz / dist;
        }
      }

      const zone = town.getZoneInfo(playerState.x, playerState.y, playerState.z);
      playerState.isSheltered = zone.sheltered;
      playerState.isIndoor = zone.indoor;
      playerState.surfaceType = zone.surfaceType;

      // Rain soaking vs warming drying beside stove/shelter
      if (rain > 0.16 && !zone.sheltered && !playerState.umbrellaOpen) {
        playerState.bodyWetness = Math.min(1, playerState.bodyWetness + dt * (0.06 + rain * 0.14));
      } else {
        const nearStove = Math.hypot(
          playerState.x - town.teaStoveWorldPos.x,
          playerState.z - town.teaStoveWorldPos.z
        ) < 3.2;
        const dryRate = nearStove ? 0.35 : 0.08;
        playerState.bodyWetness = Math.max(0, playerState.bodyWetness - dt * dryRate);
      }

      // Darken robe slightly when soaked by rain
      const dryCol = new THREE.Color(0x27404c);
      const wetCol = new THREE.Color(0x142229);
      playerFig.robeMat.color.copy(dryCol).lerp(wetCol, playerState.bodyWetness * 0.75);

      const len = Math.hypot(vx, vz);
      if (len > 0.01) {
        const nx = vx / Math.max(1, len);
        const nz = vz / Math.max(1, len);

        // Headwind drag when holding open oil-paper umbrella outdoors in wind!
        // Wind blows toward +X/+Z; walking into -X faces headwind resistance.
        let windDrag = 1.0;
        if (playerState.umbrellaOpen && !zone.sheltered && wind > 0.6) {
          const intoWind = -(nx * 0.85 + nz * 0.35); // +1 when walking directly against wind
          windDrag = THREE.MathUtils.clamp(1.0 - intoWind * 0.22 * wind, 0.68, 1.08);
        }
        playerState.windDragFactor = windDrag;
        const chillPenalty = 1.0 - playerState.bodyWetness * 0.18;
        const effSpeed = playerState.baseSpeed * windDrag * chillPenalty;

        const stepX = playerState.x + nx * effSpeed * dt;
        const stepZ = playerState.z + nz * effSpeed * dt;

        if (town.isWalkable(stepX, stepZ, playerState.y)) {
          playerState.x = stepX;
          playerState.z = stepZ;
        } else if (town.isWalkable(stepX, playerState.z, playerState.y)) {
          playerState.x = stepX;
        } else if (town.isWalkable(playerState.x, stepZ, playerState.y)) {
          playerState.z = stepZ;
        }

        const targetAngle = Math.atan2(nx, nz);
        let diff = targetAngle - playerState.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerState.rotY += diff * Math.min(1, dt * 11);

        const prevCycle = playerState.walkCycle;
        playerState.walkCycle += dt * 8.8 * windDrag;
        // Trigger procedural material-aware footstep sound on each stride contact!
        if (Math.floor(playerState.walkCycle / Math.PI) !== Math.floor(prevCycle / Math.PI)) {
          if (onFootstepCallback) {
            onFootstepCallback(playerState.surfaceType, weatherState.wetness, zone.sheltered);
          }
        }
        playerState.isMoving = true;
      } else {
        playerState.isMoving = false;
        playerState.windDragFactor = 1.0;
      }

      playerState.y = THREE.MathUtils.lerp(
        playerState.y,
        town.getGroundHeight(playerState.x, playerState.z, playerState.y),
        Math.min(1, dt * 16)
      );
    }

    playerFig.group.position.set(playerState.x, playerState.y, playerState.z);
    playerFig.group.rotation.y = playerState.rotY;
    playerFig.teaTray.visible = playerState.hasTeaTray && !boatState.active;

    // Animate Oil-Paper Umbrella Open/Fold & Water-Shake Spin
    if (playerFig.umbrella) {
      const targetOpen = playerState.umbrellaOpen && !boatState.active && !playerState.sittingSpot ? 1 : 0;
      playerState.umbrellaOpenFactor = THREE.MathUtils.lerp(
        playerState.umbrellaOpenFactor,
        targetOpen,
        Math.min(1, dt * 8.5)
      );
      const uf = playerState.umbrellaOpenFactor;
      const u = playerFig.umbrella;
      u.canopy.scale.set(
        THREE.MathUtils.lerp(0.14, 1.0, uf),
        THREE.MathUtils.lerp(1.5, 1.0, uf),
        THREE.MathUtils.lerp(0.14, 1.0, uf)
      );
      u.canopy.position.y = THREE.MathUtils.lerp(0.36, 0.54, uf);
      u.group.position.set(0.05, THREE.MathUtils.lerp(-0.24, 0.24, uf), THREE.MathUtils.lerp(0.12, 0.22, uf));
      // Lean umbrella slightly against wind gusts
      const windTilt = uf * (!playerState.isSheltered ? wind * 0.08 : 0);
      u.group.rotation.x = THREE.MathUtils.lerp(1.32, 0.46 + windTilt, uf);

      if (playerState.shakeTimer > 0) {
        playerState.shakeTimer = Math.max(0, playerState.shakeTimer - dt);
        u.group.rotation.y += dt * 26.0;
      } else {
        u.group.rotation.y = 0;
      }
    }

    // Limb posture (Sitting vs Sculling vs Walking vs Idle)
    if (playerState.sittingSpot) {
      playerFig.leftLegPivot.rotation.x = -1.15;
      playerFig.rightLegPivot.rotation.x = -1.15;
      playerFig.leftArmPivot.rotation.x = -0.35;
      playerFig.rightArmPivot.rotation.x = -0.35;
    } else if (boatState.active) {
      playerFig.leftLegPivot.rotation.x = -0.08;
      playerFig.rightLegPivot.rotation.x = 0.08;
      playerFig.rightArmPivot.rotation.x = -0.65 + Math.sin(boatState.oarPhase) * 0.35;
      playerFig.leftArmPivot.rotation.x = -0.45 + Math.sin(boatState.oarPhase) * 0.25;
    } else if (playerState.isMoving) {
      const swing = Math.sin(playerState.walkCycle) * 0.48;
      playerFig.leftLegPivot.rotation.x = swing;
      playerFig.rightLegPivot.rotation.x = -swing;
      playerFig.leftArmPivot.rotation.x = playerState.hasTeaTray ? -0.68 : -swing * 0.55;
      playerFig.rightArmPivot.rotation.x =
        playerState.umbrellaOpenFactor > 0.3 ? -0.64 + swing * 0.08 : swing * 0.55;
    } else {
      playerFig.leftLegPivot.rotation.x *= 0.85;
      playerFig.rightLegPivot.rotation.x *= 0.85;
      playerFig.leftArmPivot.rotation.x = playerState.hasTeaTray ? -0.68 : Math.sin(elapsed * 1.8) * 0.03;
      playerFig.rightArmPivot.rotation.x =
        playerState.umbrellaOpenFactor > 0.3 ? -0.64 : -Math.sin(elapsed * 1.8) * 0.03;
    }

    // =======================================================================
    // C. 18 位常驻镇民动态寻路与避雨行为更新
    // =======================================================================
    for (const npc of npcs) {
      if (!npc.fig.group.visible) continue;
      const dx = npc.targetX - npc.x;
      const dz = npc.targetZ - npc.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.12) {
        // Hurry faster during sudden downpour ("匆忙跑进你的茶馆屋檐下避雨")
        const spd = npc.isShelteringNow ? 3.1 : 1.65;
        const step = Math.min(dist, spd * dt);
        npc.x += (dx / dist) * step;
        npc.z += (dz / dist) * step;
        npc.rotY = Math.atan2(dx, dz);
        npc.walkCycle += dt * (npc.isShelteringNow ? 11.0 : 6.5);

        const sw = Math.sin(npc.walkCycle) * 0.48;
        npc.fig.leftLegPivot.rotation.x = sw;
        npc.fig.rightLegPivot.rotation.x = -sw;
        npc.fig.leftArmPivot.rotation.x = -sw * 0.5;
      } else {
        npc.rotY = npc.targetRotY;
        npc.fig.leftLegPivot.rotation.x *= 0.85;
        npc.fig.rightLegPivot.rotation.x *= 0.85;

        if (npc.id === 'ouyang_tie') {
          npc.fig.rightArmPivot.rotation.x = -0.45 - Math.abs(Math.sin(elapsed * 3.4)) * 0.7;
        } else if (npc.id === 'wen_zhiyi') {
          npc.fig.rightArmPivot.rotation.x = -0.55 + Math.sin(elapsed * 4.5) * 0.14;
        } else if (npc.id === 'ayun' && !npc.isShelteringNow) {
          npc.fig.rightArmPivot.rotation.x = -0.5 + Math.sin(elapsed * 3.2) * 0.25;
        } else {
          npc.fig.leftArmPivot.rotation.x = Math.sin(elapsed * 1.6 + npc.x) * 0.04;
        }
      }

      npc.y = town.getGroundHeight(npc.x, npc.z, npc.y);
      npc.fig.group.position.set(npc.x, npc.y, npc.z);
      npc.fig.group.rotation.y = npc.rotY;
    }
  }

  return {
    playerFig,
    playerState,
    boatState,
    npcs,
    npcHitMeshes,
    toggleUmbrella,
    canBoardBoat,
    canDisembarkBoat,
    toggleBoatBoarding,
    pushOffBridgeWall,
    toggleSitAtSpot,
    getNearestGazingSpot,
    setWalkTarget,
    applyWeatherSchedule,
    getNearestNpc,
    countShelteringGuestsInTeahouse,
    setOnFootstep: (fn) => { onFootstepCallback = fn; },
    setOnUmbrellaShake: (fn) => { onUmbrellaShakeCallback = fn; },
    setOnBoatOar: (fn) => { onBoatOarCallback = fn; },
    update
  };
}
