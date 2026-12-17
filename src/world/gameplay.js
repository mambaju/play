/**
 * 临水茶肆手作烹茶（无进度条：看白汽、听水沸“蟹眼泡”提壶）
 * 与水陆四层民俗探秘《烟雨琵琶旧事》状态机
 */
export function createGameplayDirector(town, chars, weather, audio) {
  const state = {
    // Tea stove states: 'idle' | 'fish_eye' (闷响初沸) | 'crab_eye' (清脆蟹眼泡最佳时机) | 'overboiled' (汤老)
    stovePhase: 'idle',
    stoveTimer: 0,
    teaCupsRemaining: 0,
    currentTeaName: '',
    hasMorningLotus: false, // Traded from 林渔翁 in 晨雾微雨
    // Folklore Mystery discoveries
    clues: {
      eavesNightTalk: false,   // 黄昏骤雨茶肆檐下奉茶听老船工/画师/货郎闲聊
      bridgeArchParcel: false, // 摇乌篷船穿桥洞探得桥腹石龛《烟波怨·上阙》
      waterCourtyard: false,   // 摇乌篷船抵北端枕水私家后院水阁获指法谱
      rooftopChest: false,     // 登茶肆二楼经木连廊踏披檐青瓦开老宅木匣获《烟波怨·下阙》
      footprintTracked: false, // 夜雨初霁在东岸古渡发现雨后泥地清晰脚印
      pipaRestored: false,     // 将上下阙交予旧戏台温知意复原《烟波怨》
      lanternReleased: false   // 夜雨初霁亲手放河灯祈福
    },
    journalEntries: [
      {
        title: '听雨茶肆 · 开张手记',
        body: '自家双层茶肆临烟波河而建。泥炉烹茶全凭眼观白汽、耳听水沸：水声由沉闷转为清脆“蟹眼泡”时提壶冲泡最佳。遇上黄昏急雨，不妨给跑进廊檐躲雨的街坊奉上一盏热茶。'
      }
    ]
  };

  let onToastWhisper = null;

  function addJournal(title, body) {
    if (state.journalEntries.some((e) => e.title === title)) return;
    state.journalEntries.unshift({ title, body });
  }

  function whisper(msg) {
    if (onToastWhisper) onToastWhisper(msg);
  }

  /**
   * 靠近泥炉时的交互：添炭候汤 / 提壶冲泡（无枯燥读条，全凭白汽与水沸声！）
   */
  function interactWithTeaStove() {
    if (state.stovePhase === 'idle') {
      state.stovePhase = 'fish_eye';
      state.stoveTimer = 0;
      weather.setTeaSteamIntensity(0.50);
      audio.setKettleBoilStage('fish_eye');
      whisper('已向泥炉添炭扇火——炉水渐发出沉闷低响，静待白汽升腾、水声转为清脆“蟹眼泡”时提壶。');
      return { action: 'started_heating' };
    }

    // Lifting kettle to brew!
    const phase = state.stovePhase;
    state.stovePhase = 'idle';
    state.stoveTimer = 0;
    weather.setTeaSteamIntensity(0.22);
    audio.setKettleBoilStage('idle');
    audio.playPourTeaSound();

    // Warm up player immediately beside the stove
    chars.playerState.bodyWetness = 0;

    if (phase === 'crab_eye') {
      state.currentTeaName = state.hasMorningLotus ? '晨露莲心极品茶' : '蟹眼雨前龙井';
      state.teaCupsRemaining = 3;
      chars.playerState.hasTeaTray = true;
      whisper(`恰在“蟹眼泡”清脆初沸时提壶！冲得三盏【${state.currentTeaName}】，茶香清冽，可奉予檐下宾客。`);
    } else if (phase === 'fish_eye') {
      state.currentTeaName = '微温新茶';
      state.teaCupsRemaining = 2;
      chars.playerState.hasTeaTray = true;
      whisper('水声尚闷、未起蟹眼便提了壶，汤色略淡，得两盏【微温新茶】。');
    } else {
      state.currentTeaName = '熟沸老茶';
      state.teaCupsRemaining = 2;
      chars.playerState.hasTeaTray = true;
      whisper('沸水滚过头成了“老汤”，茶气稍散，得两盏【熟沸老茶】驱寒。');
    }

    return { action: 'brewed', tea: state.currentTeaName, cups: state.teaCupsRemaining };
  }

  /**
   * 给镇民奉上一盏热茶（尤其黄昏骤雨躲在茶肆檐下的老船工、货郎、画师）
   */
  function serveTeaToNpc(npc) {
    if (state.teaCupsRemaining <= 0 || !npc) return null;

    state.teaCupsRemaining -= 1;
    chars.playerState.hasTeaTray = state.teaCupsRemaining > 0;
    npc.servedTea = true;
    audio.playPourTeaSound();

    const shelterStats = chars.countShelteringGuestsInTeahouse();
    if (
      (weather.state.presetId === 'dusk_downpour' || weather.state.rainIntensity > 0.72) &&
      shelterStats.total >= 2 &&
      !state.clues.eavesNightTalk
    ) {
      state.clues.eavesNightTalk = true;
      addJournal(
        '檐下夜话 · 散落的琵琶谱',
        '黄昏骤雨，老船工周伯、货郎阿七与画师沈墨同聚茶肆檐下饮热茶。三人闲谈提及：古戏台失传的《烟波怨》曲谱一分为二——上半卷塞在烟波石桥西侧桥腹石龛里（需摇乌篷船入桥洞），下半卷锁在隔壁二楼老阁楼木匣中（可由茶肆二楼木连廊踏披檐青瓦翻越）。'
      );
    }

    const lines = npc.dialogues.warmedByTea || npc.dialogues.storm || npc.dialogues.default;
    return {
      teaName: state.currentTeaName,
      reply: lines[0]
    };
  }

  /**
   * 解析 NPC 当前情境对话（晴雨双态 + 奉茶后知心话 + 民俗探秘收束）
   */
  function getNpcDialogue(npc) {
    if (!npc) return '';

    if (npc.id === 'lin_yuweng' && !state.hasMorningLotus) {
      state.hasMorningLotus = true;
      addJournal(
        '早市河埠 · 晨露莲心',
        '趁晨雾微雨在东岸河埠遇见太湖归来的林渔翁，获赠带露白莲心。回茶肆泥炉待蟹眼水沸时冲泡，可得极品【晨露莲心茶】。'
      );
    }

    if (npc.id === 'baifa_yinke' && !state.clues.waterCourtyard) {
      state.clues.waterCourtyard = true;
      addJournal(
        '枕水幽居 · 琵琶指法秘要',
        '摇乌篷船驶入北端陆路不通的私家后院水阁，拜会白发旧乐师，获授《烟波怨》古琵琶指法秘要。'
      );
    }

    if (
      npc.id === 'wen_zhiyi' &&
      state.clues.bridgeArchParcel &&
      state.clues.rooftopChest &&
      !state.clues.pipaRestored
    ) {
      state.clues.pipaRestored = true;
      audio.playPipaFlourish();
      addJournal(
        '古戏台重响 · 烟波琵琶圆曲',
        '集齐桥洞石龛与二楼瓦面阁楼的上下两半残谱交予温知意。雨歇月明之夜，斑驳旧戏台再次响起完整的苏州评弹《烟波怨》。'
      );
      return npc.dialogues.complete[0];
    }

    const isStorm = weather.state.presetId === 'dusk_downpour' || weather.state.rainIntensity > 0.72;
    let pool = npc.dialogues.default;
    if (npc.servedTea && npc.dialogues.warmedByTea) {
      pool = npc.dialogues.warmedByTea;
    } else if (isStorm && npc.dialogues.storm) {
      pool = npc.dialogues.storm;
    }

    const text = pool[npc.dialogueIndex % pool.length];
    npc.dialogueIndex = (npc.dialogueIndex + 1) % pool.length;
    return text;
  }

  /**
   * 检测玩家周围无 UI 感叹号的自然情境微交互点（泥炉、木窗、桥洞石龛、二楼秘匣、雨后脚印、放河灯、登船、静坐听雨）
   */
  function getContextualAction() {
    const p = chars.playerState;
    const b = chars.boatState;

    // 1. Inside Boat interactions
    if (b.active) {
      // Under-bridge secret stone niche!
      if (!state.clues.bridgeArchParcel && Math.hypot(b.x - town.secretNichePos.x, b.z - town.secretNichePos.z) < 3.6) {
        return {
          id: 'inspect_bridge_niche',
          label: '探取桥腹石龛油布包',
          key: 'E',
          execute: () => {
            state.clues.bridgeArchParcel = true;
            addJournal(
              '桥洞探秘 · 油布上半谱',
              '摇乌篷船穿烟波石拱桥洞时，在西侧潮湿青苔石龛中摸出一只桐油布包，内藏《烟波怨·上阙》古谱。'
            );
            whisper('从桥腹青苔石龛中取出了桐油布包裹——竟是失传的《烟波怨·上阙》残谱！');
          }
        };
      }

      if (b.inBridgeArch && b.pushCooldown <= 0) {
        return {
          id: 'push_bridge_wall',
          label: '伸手推桥壁借力穿洞',
          key: 'Space',
          execute: () => {
            chars.pushOffBridgeWall();
            whisper('手掌轻推湿润的青石拱壁，乌篷船借水势轻盈滑过窄桥洞。');
          }
        };
      }

      const dock = chars.canDisembarkBoat();
      if (dock) {
        return {
          id: 'disembark_boat',
          label: `停靠${dock.name}登岸`,
          key: 'E',
          execute: () => {
            const res = chars.toggleBoatBoarding();
            if (res.changed) whisper(`已在${res.dockName}系缆登岸。`);
          }
        };
      }

      const waterNpc = chars.getNearestNpc();
      if (waterNpc) {
        return {
          id: 'talk_water_npc',
          label: `隔水与${waterNpc.name}搭话`,
          key: 'E',
          npc: waterNpc
        };
      }
      return null;
    }

    // 2. Sitting in contemplative rain-gazing mode
    if (p.sittingSpot) {
      return {
        id: 'stand_up',
        label: '起身离开座位',
        key: 'E',
        execute: () => {
          chars.toggleSitAtSpot(null);
        }
      };
    }

    // 3. Charcoal Clay Tea Stove inside 听雨茶肆
    if (Math.abs(p.y - 0.28) < 0.7 && Math.hypot(p.x - town.teaStoveWorldPos.x, p.z - town.teaStoveWorldPos.z) < 2.15) {
      const label =
        state.stovePhase === 'idle'
          ? '添炭泥炉烹茶'
          : state.stovePhase === 'crab_eye'
            ? '水沸蟹眼泡 · 提壶冲泡！'
            : '提壶冲泡茶汤';
      return {
        id: 'tea_stove',
        label,
        key: 'E',
        execute: interactWithTeaStove
      };
    }

    // 4. Operable Wooden Lattice Windows inside 听雨茶肆 ("合上木格窗后的高频隔音衰减")
    if (p.isIndoor && Math.hypot(p.x - -8.2, p.z - -9.5) < 4.2) {
      const closed = town.areWindowsClosed();
      // Only show window prompt when standing near the front windows (x > -9.3)
      if (p.x > -9.3) {
        return {
          id: 'toggle_window',
          label: closed ? '推开临河木格窗听雨' : '合上木格窗隔绝风雨声',
          key: 'F',
          execute: () => {
            const nowClosed = town.toggleTeahouseWindows();
            audio.playWindowWoodSound(nowClosed);
            whisper(
              nowClosed
                ? '木格窗轻轻合拢，室外喧嚣雨声顿时化作沉静闷响，唯余室内炭火噼啪与茶香。'
                : '推开雕花支摘木窗，江南清润的雨丝水汽与河道橹声扑面而来。'
            );
          }
        };
      }
    }

    // 5. Layer 4 Rooftop Attic Mystery Chest (二楼连廊披檐跨越后的老宅木匣)
    if (!state.clues.rooftopChest && p.y > 2.8 && Math.hypot(p.x - town.atticChestPos.x, p.z - town.atticChestPos.z) < 2.5) {
      return {
        id: 'open_attic_chest',
        label: '开启二楼露台斑驳木匣',
        key: 'E',
        execute: () => {
          state.clues.rooftopChest = true;
          addJournal(
            '踏瓦寻踪 · 阁楼下半谱',
            '自茶肆二楼穿过木连廊、踩着湿滑的低矮披檐青瓦翻上邻宅露台，在旧杉木匣中寻得《烟波怨·下阙》残谱！'
          );
          whisper('开启老阁楼露台木匣，寻得《烟波怨·下阙》手抄残谱！');
        }
      };
    }

    // 6. Post-Rain Muddy Footprints inspection in 夜雨初霁
    if (
      weather.state.presetId === 'night_clearing' &&
      !state.clues.footprintTracked &&
      p.y < 0.8 &&
      Math.hypot(p.x - 6.6, p.z - 19.6) < 3.4
    ) {
      return {
        id: 'inspect_footprints',
        label: '端详雨后泥地清晰脚印',
        key: 'E',
        execute: () => {
          state.clues.footprintTracked = true;
          addJournal(
            '雨霁留痕 · 戏台泥印',
            '夜雨初霁，东岸湿润的青石泥地上留下一串轻盈的绣鞋脚印，一路通往南端临水斑驳旧戏台。'
          );
          whisper('雨后泥地上的脚印清晰可辨，正一路通往南边的斑驳旧戏台……');
        }
      };
    }

    // 7. Release Blessing River Lantern in 夜雨初霁 near docks or许灯倌!
    if (
      weather.state.presetId === 'night_clearing' &&
      p.y < 0.6 &&
      Math.abs(p.x) < 7.2 &&
      (Math.hypot(p.x - 6.2, p.z - 14.5) < 3.5 || Math.abs(p.x) < 5.6)
    ) {
      return {
        id: 'release_lantern',
        label: '向烟波河放一盏祈福河灯',
        key: 'R',
        execute: () => {
          const lx = p.x < 0 ? -3.2 : 3.2;
          weather.releasePlayerRiverLantern(lx, p.z);
          if (!state.clues.lanternReleased) {
            state.clues.lanternReleased = true;
            addJournal(
              '河灯祈福 · 烛影穿桥',
              '于夜雨初霁之时点亮一盏莲花河灯放入烟波河，暖红烛影随涟漪缓缓漂过石拱桥洞。'
            );
          }
          whisper('莲花河灯轻触水面，漾开一圈微澜，载着烛光顺流飘向远桥。');
        }
      };
    }

    // 8. Board Wupeng Sculling Boat
    if (chars.canBoardBoat()) {
      return {
        id: 'board_boat',
        label: '解缆登乌篷船摇橹',
        key: 'E',
        execute: () => {
          const res = chars.toggleBoatBoarding();
          if (res.changed) whisper('已登乌篷船执橹——W/S 摇橹行进，A/D 转向，过桥洞时可按空格键推桥壁借力。');
        }
      };
    }

    // 9. Serve Hot Tea to Nearby Sheltering NPC (highest social priority when holding tea tray!)
    const nearNpc = chars.getNearestNpc(2.9);
    if (nearNpc && state.teaCupsRemaining > 0 && !nearNpc.servedTea) {
      return {
        id: 'npc_interact',
        label: `给${nearNpc.name}奉上一盏热茶`,
        key: 'E',
        npc: nearNpc
      };
    }

    // 10. Contemplative Rain-Gazing Bench ("听雨发呆点" — takes priority when standing right beside the bench)
    const spot = chars.getNearestGazingSpot(1.85);
    if (spot) {
      return {
        id: 'sit_gaze',
        label: spot.prompt,
        key: 'E',
        execute: () => {
          chars.toggleSitAtSpot(spot);
          whisper(`已在【${spot.name}】落座——界面自动隐去，静听檐头雨落。按任意移动键或 E 即可起身。`);
        }
      };
    }

    // 11. Nearby NPC Conversation
    if (nearNpc) {
      return {
        id: 'npc_interact',
        label: `与${nearNpc.name}闲谈`,
        key: 'E',
        npc: nearNpc
      };
    }

    return null;
  }

  function update(elapsed, dt) {
    // Advance Charcoal Clay Tea Stove Boiling Physics & Kettle Lid Quiver
    if (state.stovePhase !== 'idle') {
      state.stoveTimer += dt;
      if (state.stovePhase === 'fish_eye' && state.stoveTimer >= 3.0) {
        state.stovePhase = 'crab_eye';
        weather.setTeaSteamIntensity(1.0);
        audio.setKettleBoilStage('crab_eye');
        whisper('泥炉壶中闷响忽转清脆，白汽翻涌如蟹眼细泡——正是提壶冲泡的最佳火候！');
      } else if (state.stovePhase === 'crab_eye' && state.stoveTimer >= 12.5) {
        state.stovePhase = 'overboiled';
        weather.setTeaSteamIntensity(0.65);
        audio.setKettleBoilStage('overboiled');
      }

      // Physical kettle micro-vibration on clay stove during crab-eye boil!
      if (town.kettleMesh) {
        const amp = state.stovePhase === 'crab_eye' ? 0.012 : 0.004;
        town.kettleMesh.position.y = 0.76 + Math.abs(Math.sin(elapsed * 28.0)) * amp;
        town.kettleMesh.rotation.z = Math.sin(elapsed * 22.0) * amp * 2.5;
      }
    } else if (town.kettleMesh) {
      town.kettleMesh.position.y = 0.76;
      town.kettleMesh.rotation.z = 0;
    }
  }

  return {
    state,
    interactWithTeaStove,
    serveTeaToNpc,
    getNpcDialogue,
    getContextualAction,
    setOnToastWhisper: (fn) => { onToastWhisper = fn; },
    update
  };
}
