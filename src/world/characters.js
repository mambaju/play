import * as THREE from 'three';

/**
 * 构建古风武侠人物模型（支持斗笠、油纸伞、背剑、披风与四肢行走摆臂）
 */
function buildWuxiaFigure({
  robeColor = 0x2f4858,
  trimColor = 0xd8d2c5,
  cloakColor = null,
  hasBambooHat = false,
  umbrellaColor = null,
  hasSword = false
}) {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6c6a8, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1d, roughness: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.6 });

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.12, 0.72, 0);
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.7, 8), darkMat);
  leftLeg.position.y = -0.35;
  leftLeg.castShadow = true;
  leftLegPivot.add(leftLeg);
  group.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.12, 0.72, 0);
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.7, 8), darkMat);
  rightLeg.position.y = -0.35;
  rightLeg.castShadow = true;
  rightLegPivot.add(rightLeg);
  group.add(rightLegPivot);

  // Lower martial robe skirt (下摆衣袍)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.31, 0.68, 10), robeMat);
  skirt.position.y = 0.62;
  skirt.castShadow = true;
  group.add(skirt);

  // Torso + crossed Wuxia collar (交领右衽)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.62, 10), robeMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  group.add(torso);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.11, 10), trimMat);
  sash.position.y = 0.94;
  group.add(sash);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.27, 1.42, 0);
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.56, 8), robeMat);
  leftArm.position.y = -0.26;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  group.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.27, 1.42, 0);
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.56, 8), robeMat);
  rightArm.position.y = -0.26;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  group.add(rightArmPivot);

  // Head & topknot (发髻)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  group.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 1.67;
  hairCap.rotation.x = -0.18;
  group.add(hairCap);

  const topknot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.13, 8), hairMat);
  topknot.position.y = 1.86;
  group.add(topknot);

  // Optional Conical Woven Bamboo Hat (斗笠)
  if (hasBambooHat) {
    const hatMat = new THREE.MeshStandardMaterial({
      color: 0x6e5a3e,
      roughness: 0.85,
      side: THREE.DoubleSide
    });
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.24, 16), hatMat);
    hat.position.y = 1.84;
    hat.castShadow = true;
    group.add(hat);
  }

  // Optional Flowing Cloak (侠客披风)
  let cloak = null;
  if (cloakColor !== null) {
    const cloakMat = new THREE.MeshStandardMaterial({
      color: cloakColor,
      roughness: 0.82,
      side: THREE.DoubleSide
    });
    cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.96, 4, 6), cloakMat);
    cloak.position.set(0, 1.02, -0.23);
    cloak.rotation.x = 0.14;
    cloak.castShadow = true;
    group.add(cloak);
  }

  // Optional Wuxia Sword on Back or in Hand (青锋长剑)
  let drawnSword = null;
  if (hasSword) {
    const scabbard = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.06, 0.035),
      darkMat
    );
    scabbard.position.set(-0.04, 1.18, -0.22);
    scabbard.rotation.z = -0.45;
    group.add(scabbard);

    const hilt = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.04, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xb08d4f, metalness: 0.65, roughness: 0.3 })
    );
    hilt.position.set(0.18, 1.62, -0.22);
    hilt.rotation.z = -0.45;
    group.add(hilt);

    // Drawn gleaming blade attached to right hand for sword flourish!
    const bladeGroup = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.95, 0.07),
      new THREE.MeshStandardMaterial({
        color: 0xe6f2f5,
        emissive: new THREE.Color(0x5da8b5),
        emissiveIntensity: 0.45,
        metalness: 0.9,
        roughness: 0.15
      })
    );
    blade.position.y = -0.48;
    bladeGroup.add(blade);
    bladeGroup.position.set(0, -0.52, 0.08);
    bladeGroup.rotation.x = -Math.PI * 0.45;
    bladeGroup.visible = false;
    rightArmPivot.add(bladeGroup);
    drawnSword = bladeGroup;
  }

  // Optional Jiangnan Oil-Paper Umbrella (江南油纸伞)
  if (umbrellaColor !== null) {
    rightArmPivot.rotation.x = -0.58;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1.15, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c4328, roughness: 0.6 })
    );
    shaft.position.set(0.06, 0.22, 0.22);
    shaft.rotation.x = 0.48;
    rightArmPivot.add(shaft);

    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.72, 0.24, 16, 1, true),
      new THREE.MeshStandardMaterial({
        color: umbrellaColor,
        roughness: 0.48,
        transparent: true,
        opacity: 0.93,
        side: THREE.DoubleSide
      })
    );
    canopy.position.set(0.06, 0.74, 0.48);
    canopy.rotation.x = 0.45;
    canopy.castShadow = true;
    rightArmPivot.add(canopy);
  }

  return {
    group,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    cloak,
    drawnSword
  };
}

/**
 * 创建可操控主角剑客与五位古镇江湖人物 NPC
 */
export function createCharacters(scene, town) {
  const root = new THREE.Group();
  scene.add(root);

  // =========================================================================
  // 1. 主角：斗笠青衫剑客 (Playable Jianghu Wanderer)
  // =========================================================================
  const playerFig = buildWuxiaFigure({
    robeColor: 0x263d47,
    trimColor: 0xc9c2b2,
    cloakColor: 0x19242b,
    hasBambooHat: true,
    hasSword: true
  });
  playerFig.group.position.set(-7.6, 0, 2.2);
  playerFig.group.rotation.y = 0.7;
  root.add(playerFig.group);

  // Sword Qi Aura Ring (施展剑招时的剑气涟漪特效)
  const qiRingMat = new THREE.MeshBasicMaterial({
    color: 0xa8e6e2,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const qiRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.25, 32), qiRingMat);
  qiRing.rotation.x = -Math.PI * 0.5;
  qiRing.position.y = 0.95;
  playerFig.group.add(qiRing);

  // Destination ripple marker for Click-to-Walk
  const destMarkerMat = new THREE.MeshBasicMaterial({
    color: 0xd9b978,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const destMarker = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.36, 24), destMarkerMat);
  destMarker.rotation.x = -Math.PI * 0.5;
  root.add(destMarker);

  const playerState = {
    x: -7.6,
    y: 0,
    z: 2.2,
    rotY: 0.7,
    speed: 5.2,
    walkCycle: 0,
    isMoving: false,
    targetPoint: null,
    flourishTimer: 0
  };

  function triggerSwordFlourish() {
    playerState.flourishTimer = 0.95;
    if (playerFig.drawnSword) playerFig.drawnSword.visible = true;
  }

  function setWalkTarget(tx, tz) {
    if (town.isWalkable(tx, tz)) {
      playerState.targetPoint = new THREE.Vector3(tx, town.getGroundHeight(tx, tz), tz);
      destMarker.position.set(tx, playerState.targetPoint.y + 0.05, tz);
      destMarkerMat.opacity = 0.85;
      return true;
    }
    return false;
  }

  // =========================================================================
  // 2. 五位江湖古镇人物 NPC
  // =========================================================================
  const npcDefinitions = [
    {
      id: 'liu_sanniang',
      name: '柳三娘',
      role: '听雨酒楼掌柜',
      x: -7.4,
      z: -8.6,
      rotY: 0.55,
      robeColor: 0x732c29,
      trimColor: 0xe6d3b3,
      umbrellaColor: 0xb83b2e,
      dialogues: [
        '“客官来得正好，外头烟雨正浓，刚温好的十年女儿红，可要满上一碗？”',
        '“昨夜有位背匣剑客在二楼凭栏听了一宿的雨，天未亮便乘乌篷船往太湖去了。”',
        '“这烟雨古镇看似平静，酒桌旁坐着的，说不定便是隐退多年的武林名宿。”'
      ]
    },
    {
      id: 'ye_qingyi',
      name: '叶青衣',
      role: '巡桥听雨女侠',
      x: 0.2,
      z: 0.7,
      rotY: -0.35,
      robeColor: 0x355c5a,
      trimColor: 0xdfe8e4,
      umbrellaColor: 0x89aba8,
      hasSword: true,
      dialogues: [
        '“站在烟波桥顶看雨落河心，一圈涟漪未散，另一圈又起——剑法中的绵绵不绝，亦是此理。”',
        '“少侠背上这柄剑寒气内敛，若想寻人试招，不妨去东南角的翠竹剑坪会一会独孤前辈。”',
        '“江南的雨最能洗去刀剑上的戾气。”'
      ]
    },
    {
      id: 'su_mubai',
      name: '苏慕白',
      role: '烟波茶寮琴客',
      x: 8.2,
      z: -11.3,
      rotY: -1.65,
      robeColor: 0x4b5c6b,
      trimColor: 0xe8e4d8,
      dialogues: [
        '“竹炉汤沸火初红，雨打荷叶声作拍。少侠且坐，听苏某一曲《烟波钓徒》。”',
        '“待到入夜放河灯时，满河烛火顺流穿桥而过，才是咱们古镇最绝的景致。”',
        '“江湖路远，偶得半日浮生闲，何必急于赶路？”'
      ]
    },
    {
      id: 'ouyang_tie',
      name: '欧阳铁',
      role: '寒铁铸剑宗师',
      x: -9.1,
      z: 10.6,
      rotY: 1.45,
      robeColor: 0x3b302a,
      trimColor: 0x8c6d46,
      dialogues: [
        '“好剑需借天时！江南梅雨季的水汽最是阴柔，拿来淬火，剑锋刚柔并济，吹毛断发！”',
        '“老夫炉里这块玄铁已煅烧了七七四十九日，只待一场夜雨惊雷便可开锋。”',
        '“兵刃有灵，择主而事。少侠可按空格键或点‘拔剑试招’演练一番剑意！”'
      ]
    },
    {
      id: 'dugu_qing',
      name: '独孤青',
      role: '翠竹剑坪剑痴',
      x: 14.5,
      z: 20.5,
      rotY: -2.2,
      robeColor: 0x233329,
      trimColor: 0xc2ccb8,
      hasBambooHat: true,
      hasSword: true,
      isPracticing: true,
      dialogues: [
        '“雨滴落地之前共有三变，竹叶承雨一颤，便是出剑破敌的刹那！”',
        '“三十年前我在华山论剑输了半招，如今在这江南竹雨之中，方悟出‘无招胜有招’。”',
        '“来得好！在这剑坪之上拔剑一试，看你的剑快，还是这漫天烟雨更快！”'
      ]
    }
  ];

  const npcs = [];
  const npcHitMeshes = [];

  for (const def of npcDefinitions) {
    const fig = buildWuxiaFigure({
      robeColor: def.robeColor,
      trimColor: def.trimColor,
      umbrellaColor: def.umbrellaColor ?? null,
      hasBambooHat: Boolean(def.hasBambooHat),
      hasSword: Boolean(def.hasSword)
    });
    const gy = town.getGroundHeight(def.x, def.z);
    fig.group.position.set(def.x, gy, def.z);
    fig.group.rotation.y = def.rotY;
    root.add(fig.group);

    if (def.isPracticing && fig.drawnSword) {
      fig.drawnSword.visible = true;
    }

    // Subtle floating jade diamond indicator above NPC head
    const indicator = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xd9b978, transparent: true, opacity: 0.85 })
    );
    indicator.position.y = 2.35;
    fig.group.add(indicator);

    // Invisible click hitbox cylinder for easy raycasting
    const hitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 2.3, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.y = 1.15;
    fig.group.add(hitbox);

    const npcObj = {
      ...def,
      fig,
      indicator,
      dialogueIndex: 0,
      position: new THREE.Vector3(def.x, gy + 1.2, def.z)
    };
    hitbox.userData.npc = npcObj;
    npcHitMeshes.push(hitbox);
    npcs.push(npcObj);
  }

  /**
   * 查找主角身边最近的可对话江湖人物
   */
  function getNearestNpc(maxDist = 3.4) {
    let best = null;
    let bestD = maxDist;
    for (const npc of npcs) {
      const dx = npc.fig.group.position.x - playerState.x;
      const dz = npc.fig.group.position.z - playerState.z;
      const d = Math.hypot(dx, dz);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  function update(elapsed, dt, moveInput) {
    // 1. Player movement (keyboard / virtual stick overrides click target)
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

    const len = Math.hypot(vx, vz);
    if (len > 0.01) {
      const nx = vx / Math.max(1, len);
      const nz = vz / Math.max(1, len);
      const stepX = playerState.x + nx * playerState.speed * dt;
      const stepZ = playerState.z + nz * playerState.speed * dt;

      if (town.isWalkable(stepX, stepZ)) {
        playerState.x = stepX;
        playerState.z = stepZ;
      } else if (town.isWalkable(stepX, playerState.z)) {
        playerState.x = stepX;
      } else if (town.isWalkable(playerState.x, stepZ)) {
        playerState.z = stepZ;
      }

      const targetAngle = Math.atan2(nx, nz);
      // Shortest angular interpolation
      let diff = targetAngle - playerState.rotY;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      playerState.rotY += diff * Math.min(1, dt * 11);

      playerState.walkCycle += dt * 9.5;
      playerState.isMoving = true;
    } else {
      playerState.isMoving = false;
    }

    playerState.y = THREE.MathUtils.lerp(
      playerState.y,
      town.getGroundHeight(playerState.x, playerState.z),
      Math.min(1, dt * 16)
    );

    playerFig.group.position.set(playerState.x, playerState.y, playerState.z);
    playerFig.group.rotation.y = playerState.rotY;

    // Limb animation
    if (playerState.flourishTimer > 0) {
      playerState.flourishTimer = Math.max(0, playerState.flourishTimer - dt);
      const p = 1 - playerState.flourishTimer / 0.95;
      playerFig.group.rotation.y = playerState.rotY + p * Math.PI * 2;
      playerFig.rightArmPivot.rotation.x = -1.35;
      playerFig.rightArmPivot.rotation.z = -0.85;
      playerFig.leftArmPivot.rotation.x = -0.6;
      qiRing.scale.setScalar(0.6 + p * 2.8);
      qiRingMat.opacity = (1 - p) * 0.72;
      if (playerState.flourishTimer === 0 && playerFig.drawnSword) {
        playerFig.drawnSword.visible = false;
        playerFig.rightArmPivot.rotation.z = 0;
      }
    } else if (playerState.isMoving) {
      const swing = Math.sin(playerState.walkCycle) * 0.55;
      playerFig.leftLegPivot.rotation.x = swing;
      playerFig.rightLegPivot.rotation.x = -swing;
      playerFig.leftArmPivot.rotation.x = -swing * 0.7;
      playerFig.rightArmPivot.rotation.x = swing * 0.7;
      if (playerFig.cloak) {
        playerFig.cloak.rotation.x = 0.28 + Math.sin(playerState.walkCycle * 2) * 0.08;
      }
      qiRingMat.opacity = 0;
    } else {
      playerFig.leftLegPivot.rotation.x *= 0.85;
      playerFig.rightLegPivot.rotation.x *= 0.85;
      playerFig.leftArmPivot.rotation.x = Math.sin(elapsed * 1.8) * 0.04;
      playerFig.rightArmPivot.rotation.x = -Math.sin(elapsed * 1.8) * 0.04;
      if (playerFig.cloak) {
        playerFig.cloak.rotation.x = 0.14 + Math.sin(elapsed * 2.1) * 0.04;
      }
      qiRingMat.opacity = 0;
    }

    if (destMarkerMat.opacity > 0) {
      destMarker.scale.setScalar(0.85 + Math.sin(elapsed * 5) * 0.15);
    }

    // 2. NPC idle & sword practice animations
    for (const npc of npcs) {
      npc.indicator.position.y = 2.32 + Math.sin(elapsed * 2.6 + npc.x) * 0.08;
      npc.indicator.rotation.y = elapsed * 1.4;

      if (npc.isPracticing) {
        npc.fig.group.rotation.y = npc.rotY + Math.sin(elapsed * 1.3) * 0.85;
        npc.fig.rightArmPivot.rotation.x = -1.0 + Math.sin(elapsed * 2.6) * 0.45;
        npc.fig.leftArmPivot.rotation.x = -0.4 + Math.cos(elapsed * 2.6) * 0.25;
      } else if (npc.id === 'ouyang_tie') {
        // Hammering rhythm at anvil
        npc.fig.rightArmPivot.rotation.x = -0.45 - Math.abs(Math.sin(elapsed * 3.4)) * 0.75;
      }
    }
  }

  return {
    playerFig,
    playerState,
    npcs,
    npcHitMeshes,
    triggerSwordFlourish,
    setWalkTarget,
    getNearestNpc,
    update
  };
}
