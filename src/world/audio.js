/**
 * 材质与空间遮挡感知的程序化烟雨声景引擎（Web Audio API）
 * 无需外部 MP3 循环白噪音，实时多轨合成并随空间状态混合：
 * 1. 室外雨幕与穿堂风 -> 经实时低通滤波器 (BiquadFilterNode Low-pass) 实现进屋与“合上木格窗”瞬间高频隔音衰减
 * 2. 廊棚与檐下青瓦叮咚脆响层（头顶有木瓦遮蔽时浮现）
 * 3. 油纸伞桐油伞面温润鼓点层（露天撑伞时立刻叠加）
 * 4. 雨打芭蕉左右耳立体声源（StereoPannerNode 随摄像机朝向与芭蕉树相对方位实时偏转）
 * 5. 听雨茶肆室内炭火噼啪与泥炉水沸三阶段（沉闷鱼目泡 -> 清脆“蟹眼泡”提壶提示音 -> 熟沸老汤）
 * 6. 四时生态声景（晨雾摇橹咿呀与水鸟掠水、夜雨初霁残水滴入水洼回响、芦苇蛙鸣、评弹琵琶五声轮指）
 * 7. 四种材质脚步声（薄水青石板清脆踩水、廊棚干木板、室内楼板、披檐青瓦）及收伞抖水、开合木窗、烹茶注水音效
 */
export function createJianghuAudio() {
  let ctx = null;
  let masterGain = null;
  let enabled = false;

  // Continuous bed nodes
  let outdoorOcclusionLPF = null;
  let outdoorRainGain = null;
  let windGain = null;
  let windFilter = null;
  let waterGain = null;
  let tileRoofGain = null;
  let umbrellaBedGain = null;
  let stoveFireGain = null;
  let kettleFilter = null;
  let kettleGain = null;
  let plantainPanner = null;

  let ambientLoopTimer = null;

  // Live spatial & gameplay state
  const spatial = {
    presetId: 'afternoon_plum',
    rainIntensity: 0.56,
    windStrength: 0.85,
    sheltered: false,
    indoor: false,
    windowsClosed: false,
    umbrellaOpen: true,
    inBoat: false,
    kettleStage: 'idle', // 'idle' | 'fish_eye' | 'crab_eye' | 'overboiled'
    pipaRestored: false,
    plantainGain: 0,
    plantainPan: 0,
    stoveProximity: 0.3,
    operaProximity: 0.2
  };

  // 苏州评弹琵琶五声音阶（D 宫调：宫 商 角 徵 羽）
  const PIPA_PENTATONIC_HZ = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25];

  function buildPinkNoiseBuffer(audioCtx, seconds = 4) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.058;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function createLoopingNoiseTrack(noiseBuf, filterType, freq, qVal, initialGain, targetBus) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    if (qVal !== undefined) filter.Q.value = qVal;

    const gain = ctx.createGain();
    gain.gain.value = initialGain;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(targetBus);
    src.start();
    return { src, filter, gain };
  }

  function init() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(ctx.destination);

    // Real-time spatial occlusion low-pass bus for all outdoor weather soundtracks!
    outdoorOcclusionLPF = ctx.createBiquadFilter();
    outdoorOcclusionLPF.type = 'lowpass';
    outdoorOcclusionLPF.frequency.value = 13500;
    outdoorOcclusionLPF.Q.value = 0.65;
    outdoorOcclusionLPF.connect(masterGain);

    const noiseBuf = buildPinkNoiseBuffer(ctx, 4.5);

    // 1. Outdoor open rain wash (bandpass 1250 Hz -> outdoorOcclusionLPF)
    const rainTrack = createLoopingNoiseTrack(noiseBuf, 'bandpass', 1250, 0.62, 0.22, outdoorOcclusionLPF);
    outdoorRainGain = rainTrack.gain;

    // 2. Wind gusts sweeping across willows & eaves (bandpass 420 Hz -> outdoorOcclusionLPF)
    const windTrack = createLoopingNoiseTrack(noiseBuf, 'bandpass', 390, 1.35, 0.08, outdoorOcclusionLPF);
    windGain = windTrack.gain;
    windFilter = windTrack.filter;

    // 3. Canal water gentle current (lowpass 310 Hz -> outdoorOcclusionLPF)
    const waterTrack = createLoopingNoiseTrack(noiseBuf, 'lowpass', 310, 0.7, 0.16, outdoorOcclusionLPF);
    waterGain = waterTrack.gain;

    // 4. Overhead Corridor / Eave Clay-Tile Patter (青瓦屋檐雨响 -> masterGain)
    const tileTrack = createLoopingNoiseTrack(noiseBuf, 'bandpass', 2150, 1.45, 0.0, masterGain);
    tileRoofGain = tileTrack.gain;

    // 5. Oil-Paper Umbrella Tung-Oil Resonant Membrane Bed (桐油伞面温润闷响 -> masterGain)
    const umbTrack = createLoopingNoiseTrack(noiseBuf, 'bandpass', 340, 1.85, 0.0, masterGain);
    umbrellaBedGain = umbTrack.gain;

    // 6. Indoor Charcoal Clay Stove Hearth Warmth (炭火泥炉底噪 -> masterGain)
    const stoveTrack = createLoopingNoiseTrack(noiseBuf, 'lowpass', 240, 0.9, 0.02, masterGain);
    stoveFireGain = stoveTrack.gain;

    // 7. Clay Kettle Boiling Bed (shifts from 180 Hz muffled "鱼目闷响" to 1180 Hz crisp "蟹眼泡"!)
    const kettleTrack = createLoopingNoiseTrack(noiseBuf, 'bandpass', 185, 2.4, 0.0, masterGain);
    kettleFilter = kettleTrack.filter;
    kettleGain = kettleTrack.gain;

    // Stereo panner for nearest broad-leaf plantain/banana cluster ("雨打芭蕉左右耳声场")
    if (ctx.createStereoPanner) {
      plantainPanner = ctx.createStereoPanner();
      plantainPanner.connect(outdoorOcclusionLPF);
    }
  }

  // =========================================================================
  // Discrete Procedural Micro-Sound Synthesizers
  // =========================================================================

  /** 撑伞时头顶油纸伞面的温润桐油雨滴鼓点 */
  function triggerUmbrellaDrumDrop() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 250 + Math.random() * 170;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055 + spatial.rainIntensity * 0.05, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** 雨打芭蕉宽叶拍打声（带左右耳 StereoPanner 方位！） */
  function triggerPlantainLeafSlap() {
    if (!ctx || !enabled || spatial.plantainGain < 0.03) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const f0 = 185 + Math.random() * 135;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.42, now + 0.085);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360 + Math.random() * 220, now);
    filter.Q.value = 1.6;

    const amp = Math.min(0.11, spatial.plantainGain * (0.06 + spatial.rainIntensity * 0.07));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.095);

    osc.connect(filter);
    filter.connect(gain);
    if (plantainPanner) {
      plantainPanner.pan.setTargetAtTime(spatial.plantainPan, now, 0.05);
      gain.connect(plantainPanner);
    } else {
      gain.connect(outdoorOcclusionLPF);
    }

    osc.start(now);
    osc.stop(now + 0.10);
  }

  /** 廊棚青瓦断续叮咚声 / 夜雨初霁残水滴入青石水洼的清越回响 */
  function triggerWaterDropletPlink(resonantEcho = false) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const startHz = resonantEcho ? 920 + Math.random() * 520 : 1350 + Math.random() * 750;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    // Rising bubble-cavity pitch sweep characteristic of a water drop hitting a puddle!
    osc.frequency.exponentialRampToValueAtTime(startHz * 1.48, now + 0.055);

    const dur = resonantEcho ? 0.22 : 0.09;
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(resonantEcho ? 0.065 : 0.04, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + dur);

    osc.connect(gain);
    gain.connect(resonantEcho ? outdoorOcclusionLPF : masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** 室内炭火泥炉偶发的清脆炭火噼啪声 & 蟹眼泡沸水细泡声 */
  function triggerStoveEmberOrBubble() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;

    // 1. Crisp charcoal crackle when near stove or indoors
    if (spatial.stoveProximity > 0.15 && Math.random() < 0.45) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1600 + Math.random() * 1400, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.022);
      const vol = 0.028 * spatial.stoveProximity * (spatial.windowsClosed ? 1.45 : 1.0);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.026);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.03);
    }

    // 2. Crisp "蟹眼泡" sparkling kettle bubbles!
    if (spatial.kettleStage === 'crab_eye' && spatial.stoveProximity > 0.08) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const f = 1050 + Math.random() * 880;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.038);
      const vol = 0.055 * Math.max(0.35, spatial.stoveProximity);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  /** 晨雾微雨：远处沉闷摇橹咿呀声与水鸟掠水声 */
  function triggerMorningEcologySound() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    if (Math.random() < 0.55) {
      // Distant wooden oar creak ("咿—呀—")
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(235, now + 0.28);
      osc.frequency.linearRampToValueAtTime(148, now + 0.62);

      filter.type = 'bandpass';
      filter.frequency.value = 460;
      filter.Q.value = 3.2;

      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.68);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(outdoorOcclusionLPF);
      osc.start(now);
      osc.stop(now + 0.72);
    } else {
      // Waterbird call skimming over misty river
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(1920, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.26);

      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.026, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + 0.28);

      osc.connect(gain);
      gain.connect(outdoorOcclusionLPF);
      osc.start(now);
      osc.stop(now + 0.30);
    }
  }

  /** 夜雨初霁：芦苇荡清脆蛙鸣 */
  function triggerNightFrogCroak() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    for (let k = 0; k < 2; k++) {
      const t0 = now + k * 0.13;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240 + (k * 28), t0);
      osc.frequency.linearRampToValueAtTime(310, t0 + 0.07);

      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 4.0;

      gain.gain.setValueAtTime(0.0005, t0);
      gain.gain.linearRampToValueAtTime(0.025, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.095);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(outdoorOcclusionLPF);
      osc.start(t0);
      osc.stop(t0 + 0.11);
    }
  }

  /** 苏州评弹琵琶五声拨弦音（旧戏台方向或雨歇月明之夜） */
  function pluckPipaNote(freqOverride = null, volumeScale = 1.0) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const freq =
      freqOverride || PIPA_PENTATONIC_HZ[Math.floor(Math.random() * PIPA_PENTATONIC_HZ.length)];

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.frequency.exponentialRampToValueAtTime(freq * 0.996, now + 1.4);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 1.6);

    const peak = 0.068 * volumeScale;
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012); // Crisp Pipa plectrum attack
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 1.85);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(outdoorOcclusionLPF);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.9);
    osc2.stop(now + 1.9);
  }

  function runAmbientScheduler() {
    clearTimeout(ambientLoopTimer);
    if (!enabled || !ctx) return;

    const r = spatial.rainIntensity;

    // 1. Oil-paper umbrella tung-oil droplet drumbeats when open outdoors in rain!
    if (spatial.umbrellaOpen && !spatial.sheltered && !spatial.inBoat && r > 0.12) {
      if (Math.random() < 0.35 + r * 0.62) triggerUmbrellaDrumDrop();
    }

    // 2. Stereo-panned broad plantain leaf thumps when walking near banana trees in rain!
    if (r > 0.14 && spatial.plantainGain > 0.04) {
      if (Math.random() < (0.25 + r * 0.65) * spatial.plantainGain) {
        triggerPlantainLeafSlap();
      }
    }

    // 3. Corridor clay-tile crisp drips when under eaves
    if (spatial.sheltered && !spatial.indoor && r > 0.12 && Math.random() < 0.42) {
      triggerWaterDropletPlink(false);
    }

    // 4. Charcoal stove crackle & crab-eye boiling bubbles
    triggerStoveEmberOrBubble();

    // 5. Time-of-day 4D soundscape triggers
    if (spatial.presetId === 'morning_mist' && Math.random() < 0.09) {
      triggerMorningEcologySound();
    } else if (spatial.presetId === 'night_clearing') {
      if (Math.random() < 0.22) triggerWaterDropletPlink(true); // 残水滴入水洼清越回响
      if (Math.random() < 0.08) triggerNightFrogCroak();        // 蛙鸣渐起
      if (Math.random() < (spatial.pipaRestored ? 0.26 : 0.11)) {
        pluckPipaNote(null, 0.55 + spatial.operaProximity * 0.65);
      }
    } else if (Math.random() < 0.05) {
      pluckPipaNote(null, 0.45);
    }

    ambientLoopTimer = setTimeout(runAmbientScheduler, 190 + Math.random() * 140);
  }

  // =========================================================================
  // Real-Time Spatial & Occlusion Mixer Update (Called each frame from main.js)
  // =========================================================================
  function updateSpatialState({
    presetId,
    rainIntensity,
    windStrength = 0.85,
    sheltered = false,
    indoor = false,
    windowsClosed = false,
    umbrellaOpen = false,
    inBoat = false,
    playerPos = null,
    cameraYaw = 0,
    plantainLocations = null,
    stovePos = null,
    operaPos = null
  }) {
    spatial.presetId = presetId;
    spatial.rainIntensity = rainIntensity;
    spatial.windStrength = windStrength;
    spatial.sheltered = sheltered;
    spatial.indoor = indoor;
    spatial.windowsClosed = windowsClosed;
    spatial.umbrellaOpen = umbrellaOpen;
    spatial.inBoat = inBoat;

    if (playerPos && plantainLocations && plantainLocations.length > 0) {
      let minDist = 999;
      let nearest = null;
      for (const loc of plantainLocations) {
        const d = Math.hypot(loc.x - playerPos.x, loc.z - playerPos.z);
        if (d < minDist) {
          minDist = d;
          nearest = loc;
        }
      }
      if (nearest && minDist < 9.5) {
        spatial.plantainGain = Math.pow(1 - minDist / 9.5, 1.5);
        // World bearing from player to plantain tree vs camera forward direction
        const angleToTree = Math.atan2(nearest.x - playerPos.x, nearest.z - playerPos.z);
        const relAngle = angleToTree - cameraYaw;
        spatial.plantainPan = Math.max(-0.95, Math.min(0.95, -Math.sin(relAngle)));
      } else {
        spatial.plantainGain = 0;
      }
    }

    if (playerPos && stovePos) {
      const sd = Math.hypot(playerPos.x - stovePos.x, playerPos.z - stovePos.z);
      spatial.stoveProximity = Math.max(0, 1 - sd / 9.0);
    }
    if (playerPos && operaPos) {
      const od = Math.hypot(playerPos.x - operaPos.x, playerPos.z - operaPos.z);
      spatial.operaProximity = Math.max(0.15, 1 - od / 26.0);
    }

    if (!ctx || !enabled) return;
    const now = ctx.currentTime;

    // Real-time Low-Pass Filter Occlusion!
    // Outdoors: 13.5 kHz -> Under open corridor eave: 6.2 kHz -> Indoor open window: 1.85 kHz -> Indoor CLOSED WOODEN WINDOW: 410 Hz!
    let targetCutoff = 13500;
    if (indoor && windowsClosed) {
      targetCutoff = 410;
    } else if (indoor) {
      targetCutoff = 1850;
    } else if (sheltered) {
      targetCutoff = 6200;
    }
    outdoorOcclusionLPF.frequency.setTargetAtTime(targetCutoff, now, 0.14);

    // Outdoor rain & wind levels
    const outdoorAtten = indoor && windowsClosed ? 0.34 : indoor ? 0.62 : 1.0;
    outdoorRainGain.gain.setTargetAtTime(rainIntensity * 0.42 * outdoorAtten, now, 0.18);
    windGain.gain.setTargetAtTime((0.03 + windStrength * 0.085) * outdoorAtten, now, 0.22);
    windFilter.frequency.setTargetAtTime(300 + windStrength * 190, now, 0.25);
    waterGain.gain.setTargetAtTime((inBoat ? 0.26 : 0.14) * outdoorAtten, now, 0.25);

    // Overhead clay-tile rain resonance swells under corridor/veranda roofs!
    const tileTarget = sheltered && !indoor ? rainIntensity * 0.32 : indoor && !windowsClosed ? rainIntensity * 0.12 : 0.0;
    tileRoofGain.gain.setTargetAtTime(tileTarget, now, 0.18);

    // Oil-paper umbrella warm tung-oil canopy resonance swells immediately when opened in rain!
    const umbTarget = umbrellaOpen && !sheltered && !inBoat ? rainIntensity * 0.26 : 0.0;
    umbrellaBedGain.gain.setTargetAtTime(umbTarget, now, 0.12);

    // Indoor charcoal hearth & boiling tea kettle emerge prominently inside teahouse (especially when windows close!)
    const indoorBoost = indoor ? (windowsClosed ? 1.55 : 1.15) : 0.45;
    stoveFireGain.gain.setTargetAtTime(0.015 + spatial.stoveProximity * 0.09 * indoorBoost, now, 0.2);

    let kGain = 0.0;
    let kFreq = 190;
    if (spatial.kettleStage === 'fish_eye') {
      kGain = 0.085 * Math.max(0.25, spatial.stoveProximity) * indoorBoost;
      kFreq = 195; // 沉闷低响
    } else if (spatial.kettleStage === 'crab_eye') {
      kGain = 0.135 * Math.max(0.32, spatial.stoveProximity) * indoorBoost;
      kFreq = 1180; // 清脆“蟹眼泡”高频沸响！
    } else if (spatial.kettleStage === 'overboiled') {
      kGain = 0.095 * Math.max(0.25, spatial.stoveProximity) * indoorBoost;
      kFreq = 440;
    }
    kettleFilter.frequency.setTargetAtTime(kFreq, now, 0.22);
    kettleGain.gain.setTargetAtTime(kGain, now, 0.22);
  }

  // =========================================================================
  // Tactile One-Shot Gameplay Foley Effects
  // =========================================================================

  /** 材质感知脚步声：薄水青石板清脆踩水 vs 廊棚干木板 vs 茶肆室内楼板 vs 二楼披檐青瓦 */
  function playFootstep(surfaceType = 'stone', wetness = 0.5, isSheltered = false) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;

    if (surfaceType === 'stone' && !isSheltered && wetness > 0.35) {
      // 布鞋/木屐踩过青石板薄水的清脆水花声
      const osc = ctx.createOscillator();
      const splashFilter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + Math.random() * 180, now);
      osc.frequency.exponentialRampToValueAtTime(1450 + Math.random() * 350, now + 0.045);

      splashFilter.type = 'bandpass';
      splashFilter.frequency.value = 1650;
      splashFilter.Q.value = 1.2;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.048, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.075);

      osc.connect(splashFilter);
      splashFilter.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (surfaceType === 'corridor_wood' || surfaceType === 'indoor_wood') {
      // 廊棚与茶肆木楼板温厚踏步声
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const f = surfaceType === 'indoor_wood' ? 145 : 185;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.055);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } else if (surfaceType === 'roof_tile') {
      // 二楼披檐青瓦轻巧踏瓦声
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680 + Math.random() * 140, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.045);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      // 干爽青石路面踏步声
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(310 + Math.random() * 50, now);
      osc.frequency.exponentialRampToValueAtTime(115, now + 0.04);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  /** 撑开 / 收拢油纸伞竹骨声 */
  function playUmbrellaToggle(isOpen) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOpen ? 210 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(isOpen ? 410 : 185, now + 0.13);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.15);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** 收伞进屋轻轻一抖，甩落一圈水珠的清脆洒落声 */
  function playUmbrellaShake() {
    if (!ctx || !enabled) return;
    playUmbrellaToggle(false);
    for (let i = 0; i < 6; i++) {
      setTimeout(() => triggerWaterDropletPlink(false), 25 + i * 32);
    }
  }

  /** 合上 / 推开茶肆临河雕花木格窗的木榫声 */
  function playWindowWoodSound(isClosing) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isClosing ? 240 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(isClosing ? 112 : 265, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /** 提壶冲泡 / 奉茶入盏的清润注水声 */
  function playPourTeaSound() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const t0 = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const f = 560 + i * 115;
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 1.28, t0 + 0.055);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.05, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.06);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.065);
    }
  }

  /** 乌篷船摇橹划水咿呀声 / 穿桥洞伸手推桥壁借力声 */
  function playBoatOar(kind = 'stroke') {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'wall_push') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.linearRampToValueAtTime(248, now + 0.15);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.34);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.048, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);
    }

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  /** 复原《烟波怨》古谱时在旧戏台奏响的苏州评弹琵琶五声轮指琶音 */
  function playPipaFlourish() {
    spatial.pipaRestored = true;
    if (!ctx || !enabled) return;
    const phrase = [293.66, 329.63, 392.0, 440.0, 587.33, 659.25, 587.33, 440.0];
    phrase.forEach((hz, idx) => {
      setTimeout(() => pluckPipaNote(hz, 1.15), idx * 145);
    });
  }

  function toggle() {
    init();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    enabled = !enabled;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.linearRampToValueAtTime(enabled ? 0.72 : 0.0, now + 0.35);

    if (enabled) {
      runAmbientScheduler();
    } else {
      clearTimeout(ambientLoopTimer);
    }
    return enabled;
  }

  function setRainVolume(level) {
    spatial.rainIntensity = level;
    if (ctx && outdoorRainGain) {
      outdoorRainGain.gain.setTargetAtTime(level * 0.42, ctx.currentTime, 0.18);
    }
  }

  function setKettleBoilStage(stage) {
    spatial.kettleStage = stage;
  }

  return {
    toggle,
    setRainVolume,
    setKettleBoilStage,
    updateSpatialState,
    playFootstep,
    playUmbrellaToggle,
    playUmbrellaShake,
    playWindowWoodSound,
    playPourTeaSound,
    playBoatOar,
    playPipaFlourish,
    isEnabled: () => enabled
  };
}
