/**
 * 程序化烟雨江湖声景合成器（Web Audio API）
 * 无需外部音频资源，实时合成：雨打青瓦声、潺潺河水声、烟波茶寮古琴五声音阶泛音、拔剑龙吟声
 */
export function createJianghuAudio() {
  let ctx = null;
  let rainGain = null;
  let waterGain = null;
  let masterGain = null;
  let guqinTimer = null;
  let enabled = false;
  let currentRainLevel = 0.72;

  // 古琴五声音阶频率（宫 商 角 徵 羽 — D Pentatonic）
  const PENTATONIC_HZ = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0];

  function buildNoiseBuffer(audioCtx, seconds = 3) {
    const length = audioCtx.sampleRate * seconds;
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Pink noise filter approximation (Paul Kellet)
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function init() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0;
    masterGain.connect(ctx.destination);

    const noiseBuf = buildNoiseBuffer(ctx, 4);

    // 1. Gentle patter of Jiangnan rain on roof tiles (bandpass 1.1 kHz)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.65;

    rainGain = ctx.createGain();
    rainGain.gain.value = currentRainLevel * 0.42;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();

    // 2. Flowing canal water murmur (lowpass 340 Hz)
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = noiseBuf;
    waterSrc.loop = true;

    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.value = 330;

    waterGain = ctx.createGain();
    waterGain.gain.value = 0.24;

    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(masterGain);
    waterSrc.start();
  }

  function pluckGuqinNote() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const freq = PENTATONIC_HZ[Math.floor(Math.random() * PENTATONIC_HZ.length)];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    // Subtle guqin pitch slide (吟猱余韵)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.994, now + 1.8);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 3.2);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.09, now + 0.035);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, now + 3.6);

    osc.connect(filter);
    overtone.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 3.7);
    overtone.stop(now + 3.7);
  }

  function scheduleGuqin() {
    clearTimeout(guqinTimer);
    if (!enabled) return;
    pluckGuqinNote();
    const nextMs = 2800 + Math.random() * 4200;
    guqinTimer = setTimeout(scheduleGuqin, nextMs);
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
    masterGain.gain.linearRampToValueAtTime(enabled ? 0.65 : 0.0, now + 0.45);

    if (enabled) {
      scheduleGuqin();
    } else {
      clearTimeout(guqinTimer);
    }
    return enabled;
  }

  function setRainVolume(level) {
    currentRainLevel = level;
    if (ctx && rainGain) {
      rainGain.gain.setTargetAtTime(level * 0.45, ctx.currentTime, 0.2);
    }
  }

  function playSwordChime() {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1560, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.65);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.7);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  return {
    toggle,
    setRainVolume,
    playSwordChime,
    isEnabled: () => enabled
  };
}
