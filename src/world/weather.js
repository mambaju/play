import * as THREE from 'three';

/**
 * “天时—画面—玩法—声景”四维联动参数矩阵
 */
export const ATMOSPHERE_PRESETS = {
  morning_mist: {
    id: 'morning_mist',
    label: '晨雾微雨',
    poem: '乳雾锁远桥，早市渔舟带露归',
    ecologyHint: '早市渔船已靠东岸河埠 · 水面如镜宜摇橹寻踪',
    skyTop: 0xb9c7c6,
    skyMid: 0xcfd9d7,
    fogColor: 0xdce4e2,
    fogDensity: 0.0215,
    glowDir: [0.55, 0.32, -0.76],
    glowColor: 0xf4f7f2,
    glowStrength: 0.38,
    moonBreak: 0.0,
    ambientColor: 0xd8e3e2,
    ambientIntensity: 1.18,
    sunColor: 0xf0f5f2,
    sunIntensity: 0.92,
    sunPos: [18, 22, -16],
    waterColor: 0x243b3c,
    targetWaterLevel: -0.38,
    rippleStrength: 0.009, // 水面平滑如镜
    rainIntensity: 0.22,
    windStrength: 0.55,
    rainSlantX: 0.55,
    wetness: 0.42,
    puddleLevel: 0.32,
    eaveDripRate: 0.45,
    curtainOpacity: 0.0,
    risingMistOpacity: 0.62,
    lanternGlow: 0.35,
    windowGlow: 0.25,
    riverLanternVisible: false,
    hlodWallColor: 0xc8d2d0,
    hlodInkColor: 0x5c7073,
    mountainTint: [0x7c9192, 0x9ab0b0, 0xb8c8c7]
  },
  afternoon_plum: {
    id: 'afternoon_plum',
    label: '午后梅雨',
    poem: '青灰漫阴云，瓦当滴水廊下闲',
    ecologyHint: '露天行走需撑油纸伞或走廊棚 · 廊下竹编弈棋正酣',
    skyTop: 0x6b8186,
    skyMid: 0x8fa3a5,
    fogColor: 0xaababa,
    fogDensity: 0.0145,
    glowDir: [0.35, 0.52, -0.78],
    glowColor: 0xe2ece9,
    glowStrength: 0.26,
    moonBreak: 0.0,
    ambientColor: 0xc2d2d3,
    ambientIntensity: 1.08,
    sunColor: 0xe3ecea,
    sunIntensity: 1.05,
    sunPos: [16, 28, -14],
    waterColor: 0x1c3234,
    targetWaterLevel: -0.38,
    rippleStrength: 0.022,
    rainIntensity: 0.56,
    windStrength: 0.85,
    rainSlantX: 0.95,
    wetness: 0.60, // 墙面湿润度约 60%
    puddleLevel: 0.52,
    eaveDripRate: 0.78, // 瓦当缓慢断续滴水
    curtainOpacity: 0.0,
    risingMistOpacity: 0.30,
    lanternGlow: 0.95,
    windowGlow: 0.68,
    riverLanternVisible: false,
    hlodWallColor: 0x9aa9a8,
    hlodInkColor: 0x3b4e52,
    mountainTint: [0x4a6063, 0x647a7d, 0x819698]
  },
  dusk_downpour: {
    id: 'dusk_downpour',
    label: '黄昏骤雨',
    poem: '乌云催急雨，涨水没阶客归檐',
    ecologyHint: '河水上涨已淹没低矮河埠与桥底 · 镇民涌入茶肆檐下避雨',
    skyTop: 0x14202c,
    skyMid: 0x293a49,
    fogColor: 0x3b4956,
    fogDensity: 0.0172,
    glowDir: [-0.62, 0.20, -0.75],
    glowColor: 0xd98455,
    glowStrength: 0.52,
    moonBreak: 0.0,
    ambientColor: 0x6b8096,
    ambientIntensity: 0.74,
    sunColor: 0xefa265,
    sunIntensity: 0.78,
    sunPos: [-22, 12, -18],
    waterColor: 0x101f27,
    targetWaterLevel: -0.05, // 河水暴涨淹没低处石阶与桥底步道！
    rippleStrength: 0.042,
    rainIntensity: 0.94,
    windStrength: 1.78, // 强风带动柳枝斜摆
    rainSlantX: 2.35,
    wetness: 0.96,
    puddleLevel: 0.88, // 地面大面积积水
    eaveDripRate: 1.0,
    curtainOpacity: 0.42, // 屋檐连成晶莹水帘！
    risingMistOpacity: 0.38,
    lanternGlow: 2.35,
    windowGlow: 1.55,
    riverLanternVisible: false,
    hlodWallColor: 0x45535e,
    hlodInkColor: 0x1b2733,
    mountainTint: [0x1c2833, 0x263442, 0x31404e]
  },
  night_clearing: {
    id: 'night_clearing',
    label: '夜雨初霁',
    poem: '云裂透冷月，水洼揉碎绯红灯',
    ecologyHint: '残雨滴落水洼 · 河灯夜市开启，古渡泥地浮现清晰脚印',
    skyTop: 0x07101c,
    skyMid: 0x122234,
    fogColor: 0x162636,
    fogDensity: 0.0150,
    glowDir: [0.34, 0.46, -0.82],
    glowColor: 0xd4e8fc,
    glowStrength: 1.08,
    moonBreak: 1.0, // 云层裂开透出冷月光！
    ambientColor: 0x435e7a,
    ambientIntensity: 0.58,
    sunColor: 0x9ec4eb,
    sunIntensity: 0.68,
    sunPos: [14, 24, -24],
    waterColor: 0x08131d,
    targetWaterLevel: -0.38,
    rippleStrength: 0.025,
    rainIntensity: 0.0, // 雨停云散，仅余屋檐零星残水滴落水洼！
    windStrength: 0.45,
    rainSlantX: 0.3,
    wetness: 0.78, // 石板残留湿润与积水倒影
    puddleLevel: 0.74,
    eaveDripRate: 0.26, // 屋檐零星残水滴入水洼
    curtainOpacity: 0.0,
    risingMistOpacity: 0.58, // 薄雾从水面升腾
    lanternGlow: 2.75,
    windowGlow: 1.75,
    riverLanternVisible: true,
    hlodWallColor: 0x223344,
    hlodInkColor: 0x0b1520,
    mountainTint: [0x0b1520, 0x101d2b, 0x152536]
  }
};

function createAtmosphericSkyDome() {
  const geom = new THREE.SphereGeometry(168, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x6b8186) },
      uMidColor: { value: new THREE.Color(0x8fa3a5) },
      uHorizonColor: { value: new THREE.Color(0xaababa) },
      uGlowDir: { value: new THREE.Vector3(0.35, 0.52, -0.78).normalize() },
      uGlowColor: { value: new THREE.Color(0xe2ece9) },
      uGlowStrength: { value: 0.26 },
      uMoonBreak: { value: 0.0 },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGlowDir;
      uniform vec3 uGlowColor;
      uniform float uGlowStrength;
      uniform float uMoonBreak;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

        vec2 cloudUV = d.xz / (d.y + 0.28) * 1.45 + vec2(uTime * 0.014, uTime * 0.007);
        float clouds = fbm(cloudUV);
        float cloudMask = smoothstep(0.05, 0.45, h) * (1.0 - smoothstep(0.58, 0.95, h));
        col = mix(col, mix(uMidColor, uHorizonColor, 0.55), (clouds - 0.45) * 0.36 * cloudMask);

        // Cloud rift parting around cold silver moon during 夜雨初霁 ("云层裂开透出冷月光")
        float sunDot = max(dot(d, normalize(uGlowDir)), 0.0);
        float rift = mix(0.65 + 0.35 * clouds, smoothstep(0.32, 0.78, (1.0 - clouds) + pow(sunDot, 8.0) * 0.6), uMoonBreak);
        float wideHalo = pow(sunDot, 6.0) * 0.36;
        float coreHalo = pow(sunDot, 54.0) * 0.72;
        float moonDisc = smoothstep(0.9983, 0.9994, sunDot) * (0.65 + 0.55 * uMoonBreak);
        col += uGlowColor * (wideHalo + coreHalo + moonDisc) * uGlowStrength * rift;

        col = mix(uHorizonColor, col, smoothstep(-0.02, 0.09, d.y));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  return new THREE.Mesh(geom, mat);
}

/**
 * 构建屋檐瓦当水线与水帘、细雨粒子、水面升腾薄雾、泥炉白汽、收伞甩水珠与祈福河灯系统
 */
export function createWeatherSystem(scene, town, renderer = null) {
  const group = new THREE.Group();
  scene.add(group);

  const skyDome = createAtmosphericSkyDome();
  scene.add(skyDome);

  // =========================================================================
  // 0. 动态物理环境反射贴图烘焙器 (IBL Cubemap for Lifelike Wet PBR Sheen & Wrap!)
  // =========================================================================
  const cachedEnvMaps = {};
  const envScene = new THREE.Scene();
  const envSky = createAtmosphericSkyDome();
  envSky.scale.setScalar(0.18);
  envScene.add(envSky);

  // Dark wet Jiangnan canal/bluestone ground bounce hemisphere
  const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x1a2628, side: THREE.DoubleSide });
  const envGround = new THREE.Mesh(new THREE.CircleGeometry(26, 24), envGroundMat);
  envGround.rotation.x = -Math.PI * 0.5;
  envGround.position.y = -2.2;
  envScene.add(envGround);

  // Warm riverside lantern glow bounce cards around the lower horizon for wet-stone/tile glints
  const envLanternMat = new THREE.MeshBasicMaterial({
    color: 0xff8c38,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), envLanternMat);
    card.position.set(Math.cos(a) * 12, 0.8, Math.sin(a) * 12);
    card.lookAt(0, 0.8, 0);
    envScene.add(card);
  }

  function getOrBakeEnvironmentMap(p) {
    if (!renderer) return null;
    if (cachedEnvMaps[p.id]) return cachedEnvMaps[p.id];

    const eu = envSky.material.uniforms;
    eu.uTopColor.value.setHex(p.skyTop);
    eu.uMidColor.value.setHex(p.skyMid);
    eu.uHorizonColor.value.setHex(p.fogColor);
    eu.uGlowDir.value.set(...p.glowDir).normalize();
    eu.uGlowColor.value.setHex(p.glowColor);
    eu.uGlowStrength.value = p.glowStrength;
    eu.uMoonBreak.value = p.moonBreak;

    envGroundMat.color.setHex(p.waterColor);
    envLanternMat.opacity = THREE.MathUtils.clamp(p.lanternGlow * 0.24, 0.05, 0.72);

    const cubeSize = 64;
    const cubeRT = new THREE.WebGLCubeRenderTarget(cubeSize, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter
    });
    const cubeCam = new THREE.CubeCamera(0.5, 45, cubeRT);
    cubeCam.update(renderer, envScene);

    // Enable Three.js physical roughness-to-mip IBL lookup across all 7 mip levels (64 -> 1)
    cubeRT.texture.isPMREMTexture = true;
    cubeRT.texture.mipmaps = [];
    for (let s = cubeSize; s >= 1; s >>= 1) {
      cubeRT.texture.mipmaps.push({ width: s, height: s });
    }

    cachedEnvMaps[p.id] = cubeRT.texture;
    return cubeRT.texture;
  }

  // =========================================================================
  // 1. 天空雨丝 (1,600 Fine Rain Streaks)
  // =========================================================================
  const MAX_DROPS = 1600;
  const rainPositions = new Float32Array(MAX_DROPS * 6);
  const rainSpeeds = new Float32Array(MAX_DROPS);
  const rainSeeds = new Float32Array(MAX_DROPS * 3);
  const areaSpan = 44;
  const maxH = 22;

  for (let i = 0; i < MAX_DROPS; i++) {
    rainSeeds[i * 3] = (Math.random() - 0.5) * areaSpan;
    rainSeeds[i * 3 + 1] = Math.random() * maxH;
    rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * areaSpan;
    rainSpeeds[i] = 15 + Math.random() * 6;
  }

  const rainGeom = new THREE.BufferGeometry();
  rainGeom.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdce8ea,
    transparent: true,
    opacity: 0.18,
    depthWrite: false
  });
  const rainLines = new THREE.LineSegments(rainGeom, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // =========================================================================
  // 2. 屋檐瓦当“水线”系统（小雨断续滴水 + 大雨连续晶莹水帘 + 砸落石板/水缸细碎水花！）
  // =========================================================================
  const EAVE_DROP_COUNT = 180;
  const eaveDropPos = new Float32Array(EAVE_DROP_COUNT * 6);
  const eaveDrops = [];
  for (let i = 0; i < EAVE_DROP_COUNT; i++) {
    eaveDrops.push({
      x: 0,
      y: -99,
      z: 0,
      vy: 0,
      groundY: 0,
      wait: Math.random() * 1.8
    });
  }
  const eaveDropGeom = new THREE.BufferGeometry();
  eaveDropGeom.setAttribute('position', new THREE.BufferAttribute(eaveDropPos, 3));
  const eaveDropMat = new THREE.LineBasicMaterial({
    color: 0xe6f4f7,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  });
  const eaveDropLines = new THREE.LineSegments(eaveDropGeom, eaveDropMat);
  eaveDropLines.frustumCulled = false;
  group.add(eaveDropLines);

  // Continuous Eave Water Curtains for Downpours ("黄昏骤雨时屋檐连成晶莹水帘")
  const curtainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        if (uOpacity < 0.01) discard;
        // Dense vertical tile-spacing water threads streaming down from eave tips
        float tileCol = sin(vUv.x * 165.0) * 0.5 + 0.5;
        float thread = smoothstep(0.55, 0.96, tileCol);
        float streak = fract(vUv.y * 2.5 + uTime * 3.8 + hash(floor(vUv.x * 52.0)));
        float shimmer = 0.45 + 0.55 * smoothstep(0.15, 0.85, streak);
        // Fade gently toward ground & brighten splash fringe at very bottom
        float vertMask = mix(0.32, 1.0, vUv.y) + smoothstep(0.08, 0.0, vUv.y) * 0.55;
        float alpha = thread * shimmer * vertMask * uOpacity;
        gl_FragColor = vec4(0.84, 0.93, 0.96, alpha);
      }
    `
  });

  const curtainGroup = new THREE.Group();
  group.add(curtainGroup);
  for (const el of town.eaveLines) {
    const dx = el.x1 - el.x0;
    const dz = el.z1 - el.z0;
    const len = Math.hypot(dx, dz);
    const h = el.y - el.groundY;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(len, h), curtainMat);
    plane.position.set((el.x0 + el.x1) * 0.5, el.groundY + h * 0.5, (el.z0 + el.z1) * 0.5);
    plane.rotation.y = -Math.atan2(dz, dx);
    curtainGroup.add(plane);
  }

  // =========================================================================
  // 3. 河面与石板水洼同心圆涟漪（含瓦当滴水与青石水缸落点涟漪！）
  // =========================================================================
  const RIPPLE_COUNT = 76;
  const rippleGeom = new THREE.RingGeometry(0.038, 0.066, 16);
  rippleGeom.rotateX(-Math.PI * 0.5);

  const ripples = [];
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xe2f2f5,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(rippleGeom, mat);
    group.add(mesh);
    ripples.push({
      mesh,
      mat,
      age: Math.random(),
      duration: 0.65 + Math.random() * 0.5
    });
  }

  let rippleCursor = 0;
  function spawnSplashAt(x, y, z) {
    const r = ripples[rippleCursor];
    rippleCursor = (rippleCursor + 1) % RIPPLE_COUNT;
    r.age = 0.01;
    r.mesh.position.set(x, y + 0.018, z);
  }

  // =========================================================================
  // 4. 水面升腾薄雾 (Rising River Mist — 晨雾微雨与夜雨初霁尤盛)
  // =========================================================================
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 128;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mg = mctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  mg.addColorStop(0, 'rgba(228, 240, 240, 0.22)');
  mg.addColorStop(0.55, 'rgba(212, 228, 229, 0.08)');
  mg.addColorStop(1, 'rgba(212, 228, 229, 0)');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const mistPuffs = [];
  for (let i = 0; i < 18; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 3.8), mistMat);
    plane.position.set((Math.random() - 0.5) * 9.5, 0.1 + Math.random() * 1.6, -34 + i * 4.0);
    group.add(plane);
    mistPuffs.push({
      mesh: plane,
      baseX: plane.position.x,
      riseSpeed: 0.16 + Math.random() * 0.14,
      driftSpeed: 0.35 + Math.random() * 0.25,
      phase: i * 0.9
    });
  }

  // =========================================================================
  // 5. 炭火泥炉袅袅白汽 + 收伞抖落水珠粒子系统！
  // =========================================================================
  const steamGroup = new THREE.Group();
  group.add(steamGroup);
  const steamPuffs = [];
  for (let i = 0; i < 12; i++) {
    const sm = new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), sm);
    steamGroup.add(sp);
    steamPuffs.push({
      mesh: sp,
      mat: sm,
      age: i / 12
    });
  }
  let teaSteamIntensity = 0.25; // 0.25 = gentle warm stove, 1.0 = brisk "蟹眼泡" boiling!

  // Umbrella shake water-droplet burst ("收伞进屋轻轻一抖，甩落一圈水珠粒子")
  const SHAKE_DROP_COUNT = 36;
  const shakeDrops = [];
  const shakeGeom = new THREE.SphereGeometry(0.022, 5, 5);
  const shakeMat = new THREE.MeshBasicMaterial({
    color: 0xe6f6fa,
    transparent: true,
    opacity: 0.85
  });
  for (let i = 0; i < SHAKE_DROP_COUNT; i++) {
    const m = new THREE.Mesh(shakeGeom, shakeMat);
    m.visible = false;
    group.add(m);
    shakeDrops.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
  }

  function spawnUmbrellaShakeDroplets(origin) {
    for (let i = 0; i < SHAKE_DROP_COUNT; i++) {
      const ang = (i / SHAKE_DROP_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 1.6 + Math.random() * 1.8;
      const d = shakeDrops[i];
      d.mesh.position.set(
        origin.x + Math.cos(ang) * 0.45,
        origin.y + 1.55 + (Math.random() - 0.5) * 0.2,
        origin.z + Math.sin(ang) * 0.45
      );
      d.vx = Math.cos(ang) * spd;
      d.vy = 0.8 + Math.random() * 1.1;
      d.vz = Math.sin(ang) * spd;
      d.life = 0.55 + Math.random() * 0.25;
      d.mesh.visible = true;
    }
  }

  // =========================================================================
  // 6. 漂流荷花河灯 & 玩家亲手放河灯祈福！
  // =========================================================================
  const riverLanternGroup = new THREE.Group();
  group.add(riverLanternGroup);
  const riverLanterns = [];
  const lotusFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffca7a,
    emissive: new THREE.Color(0xff8424),
    emissiveIntensity: 2.5,
    roughness: 0.25
  });
  const lotusBaseMat = new THREE.MeshStandardMaterial({
    color: 0xeb7a8e,
    emissive: new THREE.Color(0xb03048),
    emissiveIntensity: 1.0,
    roughness: 0.45
  });

  function createLotusLampMesh(scale = 1) {
    const rl = new THREE.Group();
    rl.scale.setScalar(scale);
    const petals = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.11, 0.09, 7), lotusBaseMat);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), lotusFlameMat);
    flame.position.y = 0.08;
    const halo = new THREE.Sprite(town.mats.lanternHalo);
    halo.position.y = 0.14;
    halo.scale.set(1.05, 1.05, 1);
    rl.add(petals, flame, halo);
    return rl;
  }

  for (let i = 0; i < 16; i++) {
    const rl = createLotusLampMesh(1);
    const startZ = -34 + i * 4.4;
    const startX = Math.sin(i * 3.7) * 1.9;
    rl.position.set(startX, -0.35, startZ);
    riverLanternGroup.add(rl);
    riverLanterns.push({
      group: rl,
      x: startX,
      z: startZ,
      speed: 0.65 + (i % 3) * 0.14,
      phase: i * 1.3
    });
  }

  function releasePlayerRiverLantern(x, z) {
    riverLanternGroup.visible = true;
    const rl = createLotusLampMesh(1.25);
    const clampedX = THREE.MathUtils.clamp(x, -3.6, 3.6);
    rl.position.set(clampedX, town.getWaterLevel() + 0.03, z);
    riverLanternGroup.add(rl);
    riverLanterns.push({
      group: rl,
      x: clampedX,
      z,
      speed: 0.72,
      phase: Math.random() * 6.28
    });
    spawnSplashAt(clampedX, town.getWaterLevel(), z);
  }

  //Scene Lights
  const ambientLight = new THREE.AmbientLight(0xc2d2d3, 1.08);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0xdce8e8, 0x2c3834, 0.6);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xe3ecea, 1.05);
  sunLight.position.set(16, 28, -14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 96;
  const d = 30;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  scene.fog = new THREE.FogExp2(0xaababa, 0.0145);

  const state = {
    presetId: 'afternoon_plum',
    rainIntensity: 0.56,
    windStrength: 0.85,
    rainSlantX: 0.95,
    wetness: 0.60,
    puddleLevel: 0.52,
    eaveDripRate: 0.78,
    curtainOpacity: 0.0,
    risingMistOpacity: 0.30,
    fogScale: 1.0,
    baseFogDensity: 0.0145
  };

  function applyPreset(presetId) {
    const p = ATMOSPHERE_PRESETS[presetId] || ATMOSPHERE_PRESETS.afternoon_plum;
    state.presetId = p.id;
    state.rainIntensity = p.rainIntensity;
    state.windStrength = p.windStrength;
    state.rainSlantX = p.rainSlantX;
    state.wetness = p.wetness;
    state.puddleLevel = p.puddleLevel;
    state.eaveDripRate = p.eaveDripRate;
    state.curtainOpacity = p.curtainOpacity;
    state.risingMistOpacity = p.risingMistOpacity;
    state.baseFogDensity = p.fogDensity;

    const u = skyDome.material.uniforms;
    u.uTopColor.value.setHex(p.skyTop);
    u.uMidColor.value.setHex(p.skyMid);
    u.uHorizonColor.value.setHex(p.fogColor);
    u.uGlowDir.value.set(...p.glowDir).normalize();
    u.uGlowColor.value.setHex(p.glowColor);
    u.uGlowStrength.value = p.glowStrength;
    u.uMoonBreak.value = p.moonBreak;

    scene.fog.color.setHex(p.fogColor);
    scene.fog.density = p.fogDensity * state.fogScale;

    ambientLight.color.setHex(p.ambientColor);
    ambientLight.intensity = p.ambientIntensity * 0.86;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);

    const envTex = getOrBakeEnvironmentMap(p);
    if (envTex) {
      scene.environment = envTex;
      scene.environmentIntensity = p.id === 'night_clearing' ? 0.62 : p.id === 'dusk_downpour' ? 0.72 : 0.68;
    }

    curtainMat.uniforms.uOpacity.value = p.curtainOpacity;
    mistMat.opacity = p.risingMistOpacity * state.fogScale;
    riverLanternGroup.visible = p.riverLanternVisible;

    town.applyAtmosphere({
      presetId: p.id,
      lanternGlow: p.lanternGlow,
      windowGlow: p.windowGlow,
      wetness: p.wetness,
      puddleLevel: p.puddleLevel,
      targetWaterLevel: p.targetWaterLevel,
      rippleStrength: p.rippleStrength,
      mountainTint: p.mountainTint,
      hlodWallColor: p.hlodWallColor,
      hlodInkColor: p.hlodInkColor,
      waterColor: p.waterColor,
      sunColor: p.sunColor,
      sunDir: new THREE.Vector3(...p.sunPos)
    });

    return p;
  }

  function setRainIntensity(val) {
    state.rainIntensity = THREE.MathUtils.clamp(val, 0, 1);
    state.wetness = THREE.MathUtils.clamp(Math.max(state.wetness * 0.7, state.rainIntensity), 0.18, 0.98);
    state.puddleLevel = THREE.MathUtils.clamp(state.rainIntensity * 0.92, 0.15, 0.92);
    state.eaveDripRate = THREE.MathUtils.clamp(0.18 + state.rainIntensity * 0.85, 0.1, 1.0);
    state.curtainOpacity = state.rainIntensity > 0.72 ? (state.rainIntensity - 0.72) * 1.55 : 0.0;
    curtainMat.uniforms.uOpacity.value = state.curtainOpacity;

    const p = ATMOSPHERE_PRESETS[state.presetId];
    town.applyAtmosphere({
      presetId: p.id,
      lanternGlow: p.lanternGlow,
      windowGlow: p.windowGlow,
      wetness: state.wetness,
      puddleLevel: state.puddleLevel,
      targetWaterLevel: state.rainIntensity > 0.82 ? -0.05 : p.targetWaterLevel,
      rippleStrength: 0.01 + state.rainIntensity * 0.034
    });
  }

  function setFogScale(scale) {
    state.fogScale = THREE.MathUtils.clamp(scale, 0.35, 1.85);
    scene.fog.density = state.baseFogDensity * state.fogScale;
    mistMat.opacity = THREE.MathUtils.clamp(state.risingMistOpacity * state.fogScale, 0.08, 0.85);
  }

  function update(elapsed, dt, focusTarget, camera) {
    skyDome.position.copy(camera.position);
    skyDome.material.uniforms.uTime.value = elapsed;
    curtainMat.uniforms.uTime.value = elapsed;

    const waterY = town.getWaterLevel();

    // 1. Sky Rain Streaks
    const activeDrops = Math.floor(MAX_DROPS * state.rainIntensity);
    rainLines.visible = activeDrops > 8;
    rainMat.opacity = 0.10 + state.rainIntensity * 0.17;

    if (rainLines.visible) {
      const cx = focusTarget.x;
      const cz = focusTarget.z;
      const slantX = state.rainSlantX;
      const slantZ = 0.45 * state.windStrength;
      const streakLen = 0.46 + state.rainIntensity * 0.28;

      for (let i = 0; i < MAX_DROPS; i++) {
        const idx = i * 6;
        if (i >= activeDrops) {
          rainPositions[idx + 1] = -999;
          rainPositions[idx + 4] = -999;
          continue;
        }
        let rx = rainSeeds[i * 3];
        let ry = rainSeeds[i * 3 + 1];
        let rz = rainSeeds[i * 3 + 2];

        ry -= rainSpeeds[i] * dt * (0.72 + state.rainIntensity * 0.45);
        rx += slantX * dt * 2.2;
        rz += slantZ * dt * 2.2;

        if (ry < -0.4) {
          ry = maxH;
          rx = (Math.random() - 0.5) * areaSpan;
          rz = (Math.random() - 0.5) * areaSpan;
        }
        rainSeeds[i * 3] = rx;
        rainSeeds[i * 3 + 1] = ry;
        rainSeeds[i * 3 + 2] = rz;

        const wx = cx + rx;
        const wz = cz + rz;
        rainPositions[idx] = wx;
        rainPositions[idx + 1] = ry;
        rainPositions[idx + 2] = wz;
        rainPositions[idx + 3] = wx - slantX * 0.11;
        rainPositions[idx + 4] = ry + streakLen;
        rainPositions[idx + 5] = wz - slantZ * 0.11;
      }
      rainGeom.attributes.position.needsUpdate = true;
    }

    // 2. Eave Tile Droplets (瓦当断续滴水 -> 砸落石板与水缸溅花！)
    const activeEaveDrops = Math.floor(EAVE_DROP_COUNT * state.eaveDripRate);
    const eaves = town.eaveLines;
    for (let i = 0; i < EAVE_DROP_COUNT; i++) {
      const idx = i * 6;
      const ed = eaveDrops[i];
      if (i >= activeEaveDrops || eaves.length === 0) {
        eaveDropPos[idx + 1] = -999;
        eaveDropPos[idx + 4] = -999;
        continue;
      }
      if (ed.wait > 0) {
        ed.wait -= dt * (0.6 + state.eaveDripRate * 1.4);
        if (ed.wait <= 0) {
          // 15% of droplets drip directly into the stone rainwater vat!
          if (town.waterVats.length > 0 && i % 7 === 0) {
            const v = town.waterVats[0];
            ed.x = v.x + (Math.random() - 0.5) * 0.35;
            ed.z = v.z + (Math.random() - 0.5) * 0.35;
            ed.y = 3.42;
            ed.groundY = v.y;
          } else {
            const seg = eaves[i % eaves.length];
            const u = Math.random();
            ed.x = THREE.MathUtils.lerp(seg.x0, seg.x1, u);
            ed.z = THREE.MathUtils.lerp(seg.z0, seg.z1, u);
            ed.y = seg.y;
            ed.groundY = seg.groundY;
          }
          ed.vy = 1.2;
        }
        eaveDropPos[idx + 1] = -999;
        eaveDropPos[idx + 4] = -999;
        continue;
      }

      ed.vy += 14.5 * dt;
      ed.y -= ed.vy * dt;
      if (ed.y <= ed.groundY) {
        spawnSplashAt(ed.x, ed.groundY, ed.z);
        ed.wait = (1.15 - state.eaveDripRate * 0.85) * (0.4 + Math.random() * 1.4);
        eaveDropPos[idx + 1] = -999;
        eaveDropPos[idx + 4] = -999;
        continue;
      }

      const dLen = Math.min(0.28, 0.08 + ed.vy * 0.022);
      eaveDropPos[idx] = ed.x;
      eaveDropPos[idx + 1] = ed.y;
      eaveDropPos[idx + 2] = ed.z;
      eaveDropPos[idx + 3] = ed.x;
      eaveDropPos[idx + 4] = ed.y + dLen;
      eaveDropPos[idx + 5] = ed.z;
    }
    eaveDropGeom.attributes.position.needsUpdate = true;

    // 3. Ambient Canal & Street Puddle Ripples
    if (state.rainIntensity > 0.08 && Math.random() < state.rainIntensity * 0.85) {
      if (Math.random() < 0.62) {
        spawnSplashAt((Math.random() - 0.5) * 9.0, waterY, focusTarget.z + (Math.random() - 0.5) * 38);
      } else {
        const side = Math.random() < 0.5 ? -1 : 1;
        const sx = side * (8.4 + Math.random() * 5.0);
        const sz = focusTarget.z + (Math.random() - 0.5) * 32;
        spawnSplashAt(sx, 0.0, sz);
      }
    }

    for (let i = 0; i < RIPPLE_COUNT; i++) {
      const r = ripples[i];
      if (r.age <= 0 || r.age >= 1) {
        r.mat.opacity = 0;
        continue;
      }
      r.age += dt / r.duration;
      r.mesh.scale.setScalar(0.55 + r.age * 3.5);
      r.mat.opacity = Math.max(0, (1 - r.age) * 0.34);
    }

    // 4. Rising River Surface Mist ("薄雾从水面升腾")
    for (const m of mistPuffs) {
      m.mesh.position.z += m.driftSpeed * dt;
      m.mesh.position.y += m.riseSpeed * dt;
      if (m.mesh.position.z > 36) m.mesh.position.z = -36;
      if (m.mesh.position.y > 2.15) m.mesh.position.y = waterY + 0.15;
      m.mesh.position.x = m.baseX + Math.sin(elapsed * 0.35 + m.phase) * 1.4;
      m.mesh.lookAt(camera.position.x, m.mesh.position.y, camera.position.z);
    }

    // 5. Charcoal Clay Tea-Stove Rising White Steam ("看着炭火泥炉冒起白汽")
    const spOrigin = town.teaStoveWorldPos;
    for (const sp of steamPuffs) {
      sp.age += dt * (0.45 + teaSteamIntensity * 0.55);
      if (sp.age >= 1) sp.age -= 1;
      const h = sp.age * (0.85 + teaSteamIntensity * 0.65);
      sp.mesh.position.set(
        spOrigin.x + Math.sin(elapsed * 2.2 + sp.age * 5.0) * 0.09,
        spOrigin.y + 0.12 + h,
        spOrigin.z + Math.cos(elapsed * 1.9 + sp.age * 4.0) * 0.09
      );
      sp.mesh.scale.setScalar(0.45 + sp.age * (0.9 + teaSteamIntensity * 0.6));
      sp.mesh.lookAt(camera.position);
      sp.mat.opacity = Math.sin(sp.age * Math.PI) * (0.14 + teaSteamIntensity * 0.38);
    }

    // 6. Umbrella Shake Droplet Burst Physics
    for (const d of shakeDrops) {
      if (!d.mesh.visible) continue;
      d.life -= dt;
      if (d.life <= 0 || d.mesh.position.y < 0.02) {
        if (d.mesh.position.y <= 0.08) {
          spawnSplashAt(d.mesh.position.x, 0.0, d.mesh.position.z);
        }
        d.mesh.visible = false;
        continue;
      }
      d.vy -= 9.8 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
    }

    // 7. Floating River Lotus Lanterns
    if (riverLanternGroup.visible) {
      for (const rl of riverLanterns) {
        rl.z += rl.speed * dt;
        if (rl.z > 38) rl.z = -38;
        rl.group.position.z = rl.z;
        rl.group.position.x = rl.x + Math.sin(elapsed * 0.7 + rl.phase) * 0.24;
        rl.group.position.y = waterY + 0.03 + Math.sin(elapsed * 2.2 + rl.phase) * 0.02;
      }
    }
  }

  // Start in atmospheric 黄昏骤雨 or 夜雨初霁? Let's start in 午后梅雨 or 黄昏骤雨 — wait:
  // Starting in 黄昏骤雨 or 夜雨初霁 showcases dramatic warm-vs-cool contrast, or 午后梅雨!
  // Let's default to 黄昏骤雨 / 夜雨初霁? Actually 夜雨初霁 or 午后梅雨: let's check!
  // Let's initialize afternoon_plum or dusk_downpour cleanly via applyPreset('dusk_downpour') or let main.js pick!
  applyPreset('afternoon_plum');

  return {
    state,
    applyPreset,
    setRainIntensity,
    setFogScale,
    setTeaSteamIntensity: (v) => { teaSteamIntensity = v; },
    spawnUmbrellaShakeDroplets,
    spawnSplashAt,
    releasePlayerRiverLantern,
    update
  };
}
