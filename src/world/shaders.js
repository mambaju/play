import * as THREE from 'three';

/**
 * 动态吸水率与车辙积水着色器增强（Porosity & Puddle Wetness PBR）
 * 在保留 Three.js 标准光照、PMREM 环境反射、阴影与雾效的同时：
 * 1. 按材质孔隙率动态加深色泽、降低粗糙度；
 * 2. 在青石板车辙与脚印凹陷处自动生成局部积水镜面，并将水洼区域的微表面法线拉平为水平液面（真实积水物理光学特征！），而凸起石面仍保留凿痕法线与颗粒质感。
 */
export function enhanceWithPorosityShader(material, opts = {}) {
  const {
    porosity = 0.35,      // 吸水变深系数：老木 0.45、青石 0.42、黛瓦 0.36、粉墙 0.25
    hasPuddleMap = false, // 是否根据高度凹陷图生成局部水洼液面
    heightMap = null
  } = opts;

  const uniforms = {
    uWetness: { value: 0.6 },
    uPuddleLevel: { value: 0.45 },
    uPorosity: { value: porosity },
    uHeightTex: { value: heightMap }
  };

  material.userData.wetnessUniforms = uniforms;
  const cacheKey = `porosity_v2_${porosity.toFixed(2)}_${hasPuddleMap ? 'puddle' : 'std'}`;
  material.customProgramCacheKey = () => cacheKey;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = uniforms.uWetness;
    shader.uniforms.uPuddleLevel = uniforms.uPuddleLevel;
    shader.uniforms.uPorosity = uniforms.uPorosity;
    if (hasPuddleMap && heightMap) {
      shader.uniforms.uHeightTex = uniforms.uHeightTex;
    }

    shader.fragmentShader =
      `
      uniform float uWetness;
      uniform float uPuddleLevel;
      uniform float uPorosity;
      ${hasPuddleMap && heightMap ? 'uniform sampler2D uHeightTex;' : ''}
      ` + shader.fragmentShader;

    // 1. Darken albedo proportionally to material porosity & local puddle accumulation
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float localWet = uWetness;
      float puddleMask = 0.0;
      ${
        hasPuddleMap && heightMap
          ? `
          float hSample = texture2D(uHeightTex, vMapUv).r;
          puddleMask = smoothstep(uPuddleLevel + 0.08, uPuddleLevel - 0.12, hSample) * step(0.05, uPuddleLevel);
          localWet = clamp(uWetness + puddleMask * 0.48, 0.0, 1.0);
          `
          : ''
      }
      diffuseColor.rgb *= mix(1.0, 1.0 - uPorosity, localWet);
      // Standing water film darkens stone floor and adds subtle sky reflection tint
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.82, 0.90, 0.96), puddleMask * 0.62);
      `
    );

    // 2. Smoothly lower roughness; standing puddles become crisp liquid mirror (0.035)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
      #include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, max(0.14, roughnessFactor * 0.34), uWetness * 0.88);
      ${
        hasPuddleMap && heightMap
          ? `
          roughnessFactor = mix(roughnessFactor, 0.035, puddleMask * 0.96);
          `
          : ''
      }
      `
    );

    // 3. Flatten stone chisel normals inside standing water puddles so puddles reflect smoothly like real liquid!
    if (hasPuddleMap && heightMap) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, puddleMask * 0.92));
        `
      );
    }
  };

  return uniforms;
}

/**
 * 植物受雨物理反馈轻量级顶点动画（WPO：风场斜摆 + 雨滴击打高频微颤）
 * 适用于岸边垂柳、天井弧形宽叶芭蕉、翠竹、瓦缝杂草、荷叶与郊外芦苇荡。
 */
export function enhanceWithRainFoliageWPO(material, opts = {}) {
  const {
    swayAmp = 0.14,
    tremorAmp = 0.028
  } = opts;

  const uniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.7 },
    uWindSlantX: { value: 0.8 },
    uRainImpact: { value: 0.6 },
    uSwayAmp: { value: swayAmp },
    uTremorAmp: { value: tremorAmp }
  };

  material.userData.wpoUniforms = uniforms;
  const cacheKey = `rain_wpo_v2_${swayAmp.toFixed(3)}_${tremorAmp.toFixed(3)}`;
  material.customProgramCacheKey = () => cacheKey;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uWindStrength;
      uniform float uWindSlantX;
      uniform float uRainImpact;
      uniform float uSwayAmp;
      uniform float uTremorAmp;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wPos4 = modelMatrix * vec4(transformed, 1.0);
      float flex = clamp(uv.y, 0.0, 1.0);
      // 1. Wind-field directional sway & storm lean
      float gust = sin(uTime * 1.65 + wPos4.x * 0.35 + wPos4.z * 0.28) * 0.65
                 + cos(uTime * 2.9 - wPos4.z * 0.52) * 0.35;
      float windDisp = (gust * uSwayAmp + uWindSlantX * uSwayAmp * 0.45 * uWindStrength) * uWindStrength * (0.25 + flex * 0.95);
      transformed.x += windDisp;
      transformed.z += windDisp * 0.45;

      // 2. High-frequency raindrop impact micro-tremor (雨滴击打叶片高频微颤)
      float seed = fract(sin(dot(wPos4.xz, vec2(12.9898, 78.233))) * 43758.5453);
      float pulse = exp(-fract(uTime * (2.4 + seed * 2.2) + seed * 6.1) * 5.2);
      float shiver = sin(uTime * 34.0 + seed * 31.4 + transformed.x * 9.0) * pulse * uTremorAmp * uRainImpact * (0.3 + flex * 0.9);
      transformed.y -= abs(shiver) * 0.85;
      transformed.x += shiver * 0.5;
      `
    );
  };

  return uniforms;
}

/**
 * 远景水墨降级着色器（HLOD Ink-Wash Silhouette Shader）
 * 通过边缘水墨皴染与深度烟岚融合，让远处连绵的江南古镇重重黛瓦粉墙自然隐入烟雨云气。
 */
export function createInkWashHLODMaterial(opts = {}) {
  const {
    wallColor = 0xb9c2bf,
    inkColor = 0x28363b,
    fogColor = 0x4c5863,
    fogDensity = 0.0155
  } = opts;

  return new THREE.ShaderMaterial({
    uniforms: {
      uWallColor: { value: new THREE.Color(wallColor) },
      uInkColor: { value: new THREE.Color(inkColor) },
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogDensity: { value: fogDensity },
      uCamPos: { value: new THREE.Vector3() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNorm;
      varying float vLocalY;
      void main() {
        vLocalY = position.y;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uWallColor;
      uniform vec3 uInkColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uCamPos;

      varying vec3 vWorldPos;
      varying vec3 vWorldNorm;
      varying float vLocalY;

      void main() {
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 N = normalize(vWorldNorm);
        float rim = 1.0 - abs(dot(N, V));
        float inkEdge = smoothstep(0.42, 0.92, rim) * 0.54;
        float roofShade = smoothstep(0.32, 0.85, N.y) * 0.68;
        vec3 base = mix(uWallColor, uInkColor, clamp(inkEdge + roofShade, 0.0, 0.94));
        base = mix(uFogColor, base, smoothstep(-0.2, 2.8, vWorldPos.y));

        float dist = length(uCamPos - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist * 1.12);
        vec3 col = mix(base, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}
