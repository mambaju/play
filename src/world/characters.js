import * as THREE from 'three';
import { createUmbrellaTexture } from './textures.js';

/**
 * 构建国风广袖武侠人物模型（交领汉服、广袖、玉佩、发冠发带、编织斗笠、手绘油纸伞、青锋长剑）
 */
function buildWuxiaFigure({
  robeColor = 0x2a4250,
  innerColor = 0xdad4c6,
  trimColor = 0xc9b998,
  cloakColor = null,
  hasBambooHat = false,
  umbrellaPalette = null, // [paperHex, flowerHex]
  hasSword = false
}) {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.76 });
  const innerMat = new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.74 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.68 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xebd0b5, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x211a15, roughness: 0.6 });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x82c4b2,
    emissive: new THREE.Color(0x235246),
    emissiveIntensity: 0.35,
    roughness: 0.25
  });

  // Boots & legs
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

  // Inner pleated Hanfu underskirt + outer split robe coat (内衬下裳 + 外袍)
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

  // Upper torso + crossed Wuxia lapel (交领右衽)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.175, 0.58, 12), robeMat);
  torso.position.y = 1.20;
  torso.castShadow = true;
  group.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 6, 12, Math.PI * 1.2), innerMat);
  collar.rotation.x = Math.PI * 0.52;
  collar.rotation.z = -0.45;
  collar.position.set(0, 1.46, 0.02);
  group.add(collar);

  // Waist sash & celadon jade pendant (束腰革带与青玉佩)
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.192, 0.11, 12), trimMat);
  sash.position.y = 0.96;
  group.add(sash);

  const jade = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), jadeMat);
  jade.position.set(0.15, 0.84, 0.13);
  jade.rotation.y = 0.6;
  group.add(jade);

  // Wide Flowing Hanfu Sleeves (广袖长衫)
  function createWideSleeve() {
    const pivot = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.10, 0.52, 10), robeMat);
    upper.position.y = -0.24;
    upper.castShadow = true;
    pivot.add(upper);

    // Draped wide cuff
    const cuff = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10, 1, true), robeMat);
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

  // Neck, Head, Hair Crown & Ribbons (发髻玉冠与发带)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), skinMat);
  neck.position.y = 1.52;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), skinMat);
  head.scale.set(0.95, 1.04, 0.96);
  head.position.y = 1.67;
  head.castShadow = true;
  group.add(head);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.164, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hairCap.position.y = 1.68;
  hairCap.rotation.x = -0.22;
  group.add(hairCap);

  const topknot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.14, 10), hairMat);
  topknot.position.y = 1.87;
  group.add(topknot);

  const hairCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.058, 0.05, 10), trimMat);
  hairCrown.position.y = 1.85;
  group.add(hairCrown);

  // Woven Conical Bamboo Hat (精细斗笠)
  if (hasBambooHat) {
    const hatGroup = new THREE.Group();
    hatGroup.position.y = 1.84;
    const hatCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.54, 0.23, 20),
      new THREE.MeshStandardMaterial({ color: 0x735d3f, roughness: 0.84, side: THREE.DoubleSide })
    );
    hatCone.castShadow = true;
    hatGroup.add(hatCone);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.016, 6, 20), darkMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = -0.11;
    hatGroup.add(rim);
    group.add(hatGroup);
  }

  // Flowing Martial Cloak (侠客披风)
  let cloak = null;
  if (cloakColor !== null) {
    const cloakMat = new THREE.MeshStandardMaterial({
      color: cloakColor,
      roughness: 0.80,
      side: THREE.DoubleSide
    });
    cloak = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.02, 5, 6), cloakMat);
    cloak.position.set(0, 1.0, -0.21);
    cloak.rotation.x = 0.15;
    cloak.castShadow = true;
    group.add(cloak);
  }

  // Wuxia Jian Sword & Scabbard (青锋长剑)
  let drawnSword = null;
  if (hasSword) {
    const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.08, 0.032), darkMat);
    scabbard.position.set(-0.04, 1.18, -0.22);
    scabbard.rotation.z = -0.44;
    group.add(scabbard);

    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.038, 0.048),
      new THREE.MeshStandardMaterial({ color: 0xc29b59, metalness: 0.72, roughness: 0.28 })
    );
    guard.position.set(0.18, 1.62, -0.22);
    guard.rotation.z = -0.44;
    group.add(guard);

    const bladeGroup = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.98, 0.068),
      new THREE.MeshStandardMaterial({
        color: 0xeaf6f8,
        emissive: new THREE.Color(0x6bd4e0),
        emissiveIntensity: 1.4,
        metalness: 0.92,
        roughness: 0.12
      })
    );
    blade.position.y = -0.49;
    bladeGroup.add(blade);
    bladeGroup.position.set(0, -0.48, 0.08);
    bladeGroup.rotation.x = -Math.PI * 0.45;
    bladeGroup.visible = false;
    rightArmPivot.add(bladeGroup);
    drawnSword = bladeGroup;
  }

  // Hand-Painted Jiangnan Floral Oil-Paper Umbrella (手绘桃花油纸伞)
  if (umbrellaPalette) {
    rightArmPivot.rotation.x = -0.62;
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
      new THREE.ConeGeometry(0.76, 0.23, 24, 1, true),
      new THREE.MeshStandardMaterial({
        map: umbTex,
        roughness: 0.46,
        transparent: true,
        opacity: 0.94,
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
 * 创建主角剑客与五位古镇江湖人物
 */
export function createCharacters(scene, town) {
  const root = new THREE.Group();
  scene.add(root);

  const playerFig = buildWuxiaFigure({
    robeColor: 0x243b47,
    innerColor: 0xd8d3c8,
    trimColor: 0xb8a37e,
    cloakColor: 0x162229,
    hasBambooHat: true,
    hasSword: true
  });
  playerFig.group.position.set(-7.4, 0, 1.8);
  playerFig.group.rotation.y = 0.85;
  root.add(playerFig.group);

  // High-emissive Sword Qi Aura Ring (配合 UnrealBloom 绽放剑气辉光)
  const qiRingMat = new THREE.MeshBasicMaterial({
    color: 0x9ef0eb,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const qiRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.28, 36), qiRingMat);
  qiRing.rotation.x = -Math.PI * 0.5;
  qiRing.position.y = 0.95;
  playerFig.group.add(qiRing);

  const destMarkerMat = new THREE.MeshBasicMaterial({
    color: 0xf0c97d,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide
  });
  const destMarker = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 24), destMarkerMat);
  destMarker.rotation.x = -Math.PI * 0.5;
  root.add(destMarker);

  const playerState = {
    x: -7.4,
    y: 0,
    z: 1.8,
    rotY: 0.85,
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
      destMarkerMat.opacity = 0.88;
      return true;
    }
    return false;
  }

  const npcDefinitions = [
    {
      id: 'liu_sanniang',
      name: '柳三娘',
      role: '听雨酒楼掌柜',
      x: -6.2,
      z: -9.2,
      rotY: 0.6,
      robeColor: 0x7a2b28,
      innerColor: 0xf0e4d0,
      trimColor: 0xd9b87c,
      umbrellaPalette: ['#f2e5d2', '#c73e3a'],
      dialogues: [
        '“客官来得正好，外头烟雨正浓，刚温好的十年女儿红，可要满上一碗？”',
        '“昨夜有位背匣剑客在二楼挑台听了一宿的雨，天未亮便乘乌篷船往太湖去了。”',
        '“这烟雨古镇看似平静，酒桌旁坐着的，说不定便是隐退多年的武林名宿。”'
      ]
    },
    {
      id: 'ye_qingyi',
      name: '叶青衣',
      role: '巡桥听雨女侠',
      x: 0.25,
      z: 0.65,
      rotY: -0.4,
      robeColor: 0x2f5957,
      innerColor: 0xe6efec,
      trimColor: 0xb8d1cc,
      umbrellaPalette: ['#e8efe9', '#d97a93'],
      hasSword: true,
      dialogues: [
        '“站在烟波桥顶看雨落河心，桥洞与水影相合成圆——剑法中的圆融无碍，亦是此理。”',
        '“少侠背上这柄剑寒气内敛，若想寻人试招，不妨去东南角的翠竹剑坪会一会独孤前辈。”',
        '“江南的桃花细雨，最能洗去刀剑上的戾气。”'
      ]
    },
    {
      id: 'su_mubai',
      name: '苏慕白',
      role: '烟波茶寮琴客',
      x: 7.8,
      z: -11.3,
      rotY: -1.65,
      robeColor: 0x465969,
      innerColor: 0xede9df,
      trimColor: 0xc2c9cf,
      dialogues: [
        '“竹炉汤沸火初红，雨打荷叶声作拍。少侠且坐，听苏某一曲《烟波钓徒》。”',
        '“待到暮色四合、满河莲灯顺流穿桥而过，才是咱们烟雨古镇最绝的画卷。”',
        '“江湖路远，偶得半日浮生闲，何必急于赶路？”'
      ]
    },
    {
      id: 'ouyang_tie',
      name: '欧阳铁',
      role: '寒铁铸剑宗师',
      x: -8.6,
      z: 10.6,
      rotY: 1.45,
      robeColor: 0x3b2f28,
      innerColor: 0x9e9284,
      trimColor: 0x8f6e45,
      dialogues: [
        '“好剑需借天时！江南烟雨的水汽最是阴柔，拿来淬火，剑锋刚柔并济，吹毛断发！”',
        '“老夫炉里这块玄铁已煅烧了七七四十九日，只待一场夜雨惊雷便可开锋。”',
        '“兵刃有灵，择主而事。少侠可按空格键或点‘拔剑试招’演练一番剑意！”'
      ]
    },
    {
      id: 'dugu_qing',
      name: '独孤青',
      role: '翠竹剑坪剑痴',
      x: 13.8,
      z: 20.5,
      rotY: -2.2,
      robeColor: 0x223328,
      innerColor: 0xcfd6c7,
      trimColor: 0x9eb098,
      hasBambooHat: true,
      hasSword: true,
      isPracticing: true,
      dialogues: [
        '“雨滴落地之前共有三变，竹叶承雨一颤，便是出剑破敌的刹那！”',
        '“三十年前我在华山论剑输了半招，如今在这江南竹雨之中，方悟出‘无招胜有招’。”',
        '“来得好！在这剑坪之上拔剑一试，看你的剑快，还是这漫天飞花细雨更快！”'
      ]
    }
  ];

  const npcs = [];
  const npcHitMeshes = [];

  for (const def of npcDefinitions) {
    const fig = buildWuxiaFigure({
      robeColor: def.robeColor,
      innerColor: def.innerColor,
      trimColor: def.trimColor,
      umbrellaPalette: def.umbrellaPalette || null,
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

    const indicator = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      new THREE.MeshBasicMaterial({ color: 0xf5cf87, transparent: true, opacity: 0.88 })
    );
    indicator.position.y = 2.38;
    fig.group.add(indicator);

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

  function getNearestNpc(maxDist = 3.5) {
    let best = null;
    let bestD = maxDist;
    for (const npc of npcs) {
      const d = Math.hypot(
        npc.fig.group.position.x - playerState.x,
        npc.fig.group.position.z - playerState.z
      );
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  function update(elapsed, dt, moveInput) {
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

    if (playerState.flourishTimer > 0) {
      playerState.flourishTimer = Math.max(0, playerState.flourishTimer - dt);
      const p = 1 - playerState.flourishTimer / 0.95;
      playerFig.group.rotation.y = playerState.rotY + p * Math.PI * 2;
      playerFig.rightArmPivot.rotation.x = -1.35;
      playerFig.rightArmPivot.rotation.z = -0.85;
      playerFig.leftArmPivot.rotation.x = -0.6;
      qiRing.scale.setScalar(0.6 + p * 3.0);
      qiRingMat.opacity = (1 - p) * 0.82;
      if (playerState.flourishTimer === 0 && playerFig.drawnSword) {
        playerFig.drawnSword.visible = false;
        playerFig.rightArmPivot.rotation.z = -0.12;
      }
    } else if (playerState.isMoving) {
      const swing = Math.sin(playerState.walkCycle) * 0.52;
      playerFig.leftLegPivot.rotation.x = swing;
      playerFig.rightLegPivot.rotation.x = -swing;
      playerFig.leftArmPivot.rotation.x = -swing * 0.65;
      playerFig.rightArmPivot.rotation.x = swing * 0.65;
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
        playerFig.cloak.rotation.x = 0.15 + Math.sin(elapsed * 2.1) * 0.04;
      }
      qiRingMat.opacity = 0;
    }

    if (destMarkerMat.opacity > 0) {
      destMarker.scale.setScalar(0.85 + Math.sin(elapsed * 5) * 0.15);
    }

    for (const npc of npcs) {
      npc.indicator.position.y = 2.35 + Math.sin(elapsed * 2.6 + npc.x) * 0.07;
      npc.indicator.rotation.y = elapsed * 1.4;

      if (npc.isPracticing) {
        npc.fig.group.rotation.y = npc.rotY + Math.sin(elapsed * 1.3) * 0.85;
        npc.fig.rightArmPivot.rotation.x = -1.0 + Math.sin(elapsed * 2.6) * 0.45;
        npc.fig.leftArmPivot.rotation.x = -0.4 + Math.cos(elapsed * 2.6) * 0.25;
      } else if (npc.id === 'ouyang_tie') {
        npc.fig.rightArmPivot.rotation.x = -0.45 - Math.abs(Math.sin(elapsed * 3.4)) * 0.72;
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
