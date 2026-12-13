import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface PhotoParticleMorphProps {
  imageUrls: string[];
  progressRef: React.MutableRefObject<number>;
  cols?: number;
  rows?: number;
  reducedMotion?: boolean;
}

const PLANE_VERT = /* glsl */ `
  uniform float uProgress;
  uniform sampler2D uTextures[5];

  varying vec2 vUv;

  vec3 sampleCurrent(int idx, vec2 uv) {
    if (idx == 0) return texture2D(uTextures[0], uv).rgb;
    if (idx == 1) return texture2D(uTextures[1], uv).rgb;
    if (idx == 2) return texture2D(uTextures[2], uv).rgb;
    if (idx == 3) return texture2D(uTextures[3], uv).rgb;
    return texture2D(uTextures[4], uv).rgb;
  }

  void main() {
    vUv = uv;
    float p = clamp(uProgress, 0.0, 4.0);
    int idxA = int(floor(p));
    if (idxA >= 4) idxA = 3;
    int idxB = idxA + 1;
    float t = clamp(p - float(idxA), 0.0, 1.0);
    if (p >= 4.0) { idxA = 4; idxB = 4; t = 0.0; }

    vec3 col = mix(sampleCurrent(idxA, uv), sampleCurrent(idxB, uv), smoothstep(0.18, 0.82, t));
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 displaced = position + vec3(0.0, 0.0, luma * 0.20);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const PLANE_FRAG = /* glsl */ `
  uniform float uProgress;
  uniform sampler2D uTextures[5];

  varying vec2 vUv;

  vec4 sampleTex(int idx, vec2 uv) {
    if (idx == 0) return texture2D(uTextures[0], uv);
    if (idx == 1) return texture2D(uTextures[1], uv);
    if (idx == 2) return texture2D(uTextures[2], uv);
    if (idx == 3) return texture2D(uTextures[3], uv);
    return texture2D(uTextures[4], uv);
  }

  void main() {
    float p = clamp(uProgress, 0.0, 4.0);
    int idxA = int(floor(p));
    if (idxA >= 4) idxA = 3;
    int idxB = idxA + 1;
    float rawT = clamp(p - float(idxA), 0.0, 1.0);
    if (p >= 4.0) { idxA = 4; idxB = 4; rawT = 0.0; }

    // Wide plateau holds crisp photo around each stage (±0.24); soft floor prevents image vanishing
    float morphT = smoothstep(0.24, 0.76, rawT);
    float burst = sin(morphT * 3.14159265);
    float solidAlpha = mix(1.0, 0.36, smoothstep(0.18, 0.85, burst));

    vec4 texA = sampleTex(idxA, vUv);
    vec4 texB = sampleTex(idxB, vUv);
    vec4 blended = mix(texA, texB, morphT);

    // Cutout luminance key so pitch-black studio borders vanish cleanly like a transparent PNG
    float peakVal = max(blended.r, max(blended.g, blended.b));
    float cutoutAlpha = smoothstep(0.035, 0.16, peakVal);

    float edgeX = smoothstep(0.50, 0.34, abs(vUv.x - 0.5));
    float edgeY = smoothstep(0.50, 0.34, abs(vUv.y - 0.5));
    float edgeFade = edgeX * edgeY;

    gl_FragColor = vec4(blended.rgb, solidAlpha * cutoutAlpha * edgeFade);
  }
`;

const PARTICLE_VERT = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReduced;
  uniform sampler2D uTextures[5];

  attribute vec2 aUv;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  vec3 sampleTex(int idx, vec2 uv) {
    if (idx == 0) return texture2D(uTextures[0], uv).rgb;
    if (idx == 1) return texture2D(uTextures[1], uv).rgb;
    if (idx == 2) return texture2D(uTextures[2], uv).rgb;
    if (idx == 3) return texture2D(uTextures[3], uv).rgb;
    return texture2D(uTextures[4], uv).rgb;
  }

  float hash12(vec2 p, vec2 k) {
    return fract(sin(dot(p, k)) * 43758.5453123);
  }

  void main() {
    float p = clamp(uProgress, 0.0, 4.0);
    int idxA = int(floor(p));
    if (idxA >= 4) idxA = 3;
    int idxB = idxA + 1;
    float rawT = clamp(p - float(idxA), 0.0, 1.0);
    if (p >= 4.0) { idxA = 4; idxB = 4; rawT = 0.0; }

    vec3 colA = sampleTex(idxA, aUv);
    vec3 colB = sampleTex(idxB, aUv);
    float lumaA = dot(colA, vec3(0.299, 0.587, 0.114));
    float lumaB = dot(colB, vec3(0.299, 0.587, 0.114));

    float morphT = smoothstep(0.24, 0.76, rawT);
    vec3 baseColor = mix(colA, colB, morphT);
    float luma = mix(lumaA, lumaB, morphT);
    float peakVal = max(baseColor.r, max(baseColor.g, baseColor.b));

    float cutout = smoothstep(0.03, 0.15, peakVal);
    float arc = pow(sin(morphT * 3.14159265), 0.75) * (1.0 - uReduced);

    // Tight localized random 3D scatter preserving recognizable subject silhouette
    float rx = hash12(aUv, vec2(12.9898, 78.233)) - 0.5;
    float ry = hash12(aUv, vec2(39.3468, 11.135)) - 0.5;
    float rz = hash12(aUv, vec2(73.156, 52.235)) - 0.5;

    float jitterX = sin(uTime * 3.0 + aSeed * 6.283185) * 0.03;
    float jitterY = cos(uTime * 2.8 + aSeed * 12.56637) * 0.03;

    vec3 dispPos = position;
    dispPos.x += (rx * 0.28 + jitterX) * arc;
    dispPos.y += (ry * 0.28 + jitterY) * arc;
    dispPos.z += luma * 0.22 + rz * 0.58 * arc;

    vec4 mvPos = modelViewMatrix * vec4(dispPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    vColor = mix(baseColor, baseColor * 1.48 + vec3(0.16, 0.08, 0.025) * (0.3 + luma), arc);

    float grainScale = 0.75 + 0.55 * aSeed;
    float basePt = (3.4 + luma * 2.2) * grainScale;
    gl_PointSize = (basePt + arc * 2.6 * grainScale) * uPixelRatio * (4.4 / max(1.5, -mvPos.z));

    float edgeX = smoothstep(0.50, 0.34, abs(aUv.x - 0.5));
    float edgeY = smoothstep(0.50, 0.34, abs(aUv.y - 0.5));
    vAlpha = smoothstep(0.0, 0.16, arc) * cutout * edgeX * edgeY;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float soft = smoothstep(0.5, 0.14, dist);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

/**
 * Full-color 3D photographic stage: background-keyed cutouts blending transparently into
 * #1D110B that dissolve organically in place with localized random 3D grain scatter before
 * tightening pixel-for-pixel onto the next coffee stage.
 */
export function PhotoParticleMorph({
  imageUrls,
  progressRef,
  cols = 176,
  rows = 132,
  reducedMotion = false,
}: PhotoParticleMorphProps) {
  const groupRef = useRef<THREE.Group>(null);
  const planeMatRef = useRef<THREE.ShaderMaterial>(null);
  const particleMatRef = useRef<THREE.ShaderMaterial>(null);
  const { pointer } = useThree();

  const urlsKey = imageUrls.slice(0, 5).join("|");
  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return urlsKey
      .split("|")
      .filter(Boolean)
      .map((url) => {
        const tex = loader.load(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        return tex;
      });
  }, [urlsKey]);

  const particleGeo = useMemo(() => {
    const width = 4.6;
    const height = 3.45;
    const total = cols * rows;
    const positions = new Float32Array(total * 3);
    const uvs = new Float32Array(total * 2);
    const seeds = new Float32Array(total);

    let idx = 0;
    for (let y = 0; y < rows; y++) {
      const v = y / (rows - 1);
      for (let x = 0; x < cols; x++) {
        const u = x / (cols - 1);
        positions[idx * 3] = (u - 0.5) * width;
        positions[idx * 3 + 1] = (v - 0.5) * height;
        positions[idx * 3 + 2] = 0;
        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;
        seeds[idx] = Math.abs(Math.sin(u * 127.1 + v * 311.7) * 43758.5453) % 1;
        idx++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aUv", new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return geo;
  }, [cols, rows]);

  const uniforms = useMemo(
    () => ({
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1 },
      uReduced: { value: reducedMotion ? 1 : 0 },
      uTextures: { value: textures },
    }),
    [textures, reducedMotion],
  );

  useEffect(() => {
    return () => {
      particleGeo.dispose();
      textures.forEach((t) => t.dispose());
    };
  }, [particleGeo, textures]);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    if (planeMatRef.current) {
      planeMatRef.current.uniforms.uProgress.value = p;
      planeMatRef.current.uniforms.uTime.value = t;
    }
    if (particleMatRef.current) {
      particleMatRef.current.uniforms.uProgress.value = p;
      particleMatRef.current.uniforms.uTime.value = t;
    }
    if (groupRef.current && !reducedMotion) {
      const targetRotY = pointer.x * 0.05 + Math.sin(p * 1.1) * 0.02;
      const targetRotX = -pointer.y * 0.035;
      groupRef.current.rotation.y += (targetRotY - groupRef.current.rotation.y) * 0.08;
      groupRef.current.rotation.x += (targetRotX - groupRef.current.rotation.x) * 0.08;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <planeGeometry args={[4.6, 3.45, 48, 36]} />
        <shaderMaterial
          ref={planeMatRef}
          vertexShader={PLANE_VERT}
          fragmentShader={PLANE_FRAG}
          uniforms={uniforms}
          transparent
        />
      </mesh>

      <points geometry={particleGeo} frustumCulled={false}>
        <shaderMaterial
          ref={particleMatRef}
          vertexShader={PARTICLE_VERT}
          fragmentShader={PARTICLE_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>
    </group>
  );
}
