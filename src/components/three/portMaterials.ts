import * as THREE from 'three';

export function detectSoftwareGl(renderer?: THREE.WebGLRenderer): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  try {
    const gl = renderer
      ? renderer.getContext()
      : (document.createElement('canvas').getContext('webgl2') ||
          document.createElement('canvas').getContext('webgl'));
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const unmasked = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/SwiftShader|llvmpipe|Software|ANGLE.*SwiftShader/i.test(unmasked)) {
        return true;
      }
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    if (/SwiftShader|llvmpipe|Software/i.test(baseRenderer)) {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export interface PortMaterialKit {
  isSoftwareGl: boolean;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  groundTerrain: THREE.MeshStandardMaterial;
  harborWater: THREE.MeshStandardMaterial;
  quaysideConcrete: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  woodDeck: THREE.MeshStandardMaterial;
  brickWarm: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  insulatedMetal: THREE.MeshStandardMaterial;
  glassHouse: THREE.MeshStandardMaterial;
  craneYellow: THREE.MeshStandardMaterial;
  vesselHull: THREE.MeshStandardMaterial;
  containerBlue: THREE.MeshStandardMaterial;
  containerRust: THREE.MeshStandardMaterial;
  containerTeal: THREE.MeshStandardMaterial;
  farmSoil: THREE.MeshStandardMaterial;
  farmCropGreen: THREE.MeshStandardMaterial;
  awningBurgundy: THREE.MeshStandardMaterial;
  upgradeGold: THREE.MeshStandardMaterial;
  alertCrimson: THREE.MeshStandardMaterial;
  alertAmber: THREE.MeshStandardMaterial;
  hqObsidian: THREE.MeshStandardMaterial;
  clanMaterial: (hexColor: string) => THREE.MeshStandardMaterial;
  districtMaterial: (hexColor: string) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createPortMaterialKit(
  isSoftwareGl: boolean,
  parchmentTintHex = '#EAE0D2',
  waterTintHex = '#5B849E'
): PortMaterialKit {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];
  const dynamicMatCache = new Map<string, THREE.MeshStandardMaterial>();

  const trackTex = (tex: THREE.CanvasTexture | null): THREE.CanvasTexture | null => {
    if (tex) textures.push(tex);
    return tex;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };

  // Procedural textures
  const terrainTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = parchmentTintHex;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(139, 121, 99, 0.18)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= w; i += 32) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(w, i);
          ctx.stroke();
        }
      },
      10,
      8
    )
  );

  const waterTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = waterTintHex;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2;
        for (let y = 16; y < h; y += 28) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 16) {
            const wy = y + Math.sin((x / w) * Math.PI * 4) * 3;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }
      },
      6,
      4
    )
  );

  const brickTex = trackTex(
    makeCanvasTexture(
      128,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = '#9D5B47';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#E8DCCE';
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 4; col++) {
            ctx.fillRect(8 + col * 30, 8 + row * 30, 16, 18);
          }
        }
        ctx.strokeStyle = 'rgba(60, 35, 25, 0.25)';
        ctx.lineWidth = 1;
        for (let y = 0; y < h; y += 15) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      },
      1,
      1
    )
  );

  const containerRibTex = trackTex(
    makeCanvasTexture(
      128,
      64,
      (ctx, w, h) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let x = 4; x < w; x += 10) {
          ctx.fillRect(x, 0, 4, h);
        }
      },
      1,
      1
    )
  );

  const farmTex = trackTex(
    makeCanvasTexture(
      128,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = '#6D523B';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3B7A47';
        for (let y = 8; y < h; y += 22) {
          ctx.fillRect(6, y, w - 12, 12);
        }
      },
      1,
      1
    )
  );

  const groundTerrain = trackMat(
    new THREE.MeshStandardMaterial({
      color: terrainTex ? '#FFFFFF' : parchmentTintHex,
      map: terrainTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const harborWater = trackMat(
    new THREE.MeshStandardMaterial({
      color: waterTex ? '#FFFFFF' : waterTintHex,
      map: waterTex,
      roughness: isSoftwareGl ? 0.55 : 0.28,
      metalness: isSoftwareGl ? 0.05 : 0.18,
    })
  );

  const quaysideConcrete = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D6CEC2', roughness: 0.86, metalness: 0.04 })
  );
  const roadAsphalt = trackMat(
    new THREE.MeshStandardMaterial({ color: '#6E665F', roughness: 0.9, metalness: 0.02 })
  );
  const woodDeck = trackMat(
    new THREE.MeshStandardMaterial({ color: '#8A6748', roughness: 0.82, metalness: 0.02 })
  );
  const brickWarm = trackMat(
    new THREE.MeshStandardMaterial({
      color: brickTex ? '#FFFFFF' : '#9D5B47',
      map: brickTex,
      roughness: 0.78,
      metalness: 0.04,
    })
  );
  const limestone = trackMat(
    new THREE.MeshStandardMaterial({ color: '#EAE1D5', roughness: 0.72, metalness: 0.05 })
  );
  const insulatedMetal = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D3DEE4', roughness: 0.48, metalness: 0.35 })
  );
  const glassHouse = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#BCE0DF',
      roughness: 0.2,
      metalness: 0.15,
      transparent: !isSoftwareGl,
      opacity: isSoftwareGl ? 1 : 0.78,
    })
  );
  const craneYellow = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D49A2A', roughness: 0.45, metalness: 0.35 })
  );
  const vesselHull = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2F4658', roughness: 0.52, metalness: 0.28 })
  );
  const containerBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2A5C82',
      map: containerRibTex,
      roughness: 0.55,
      metalness: 0.25,
    })
  );
  const containerRust = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#A1462E',
      map: containerRibTex,
      roughness: 0.58,
      metalness: 0.25,
    })
  );
  const containerTeal = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2D6A4F',
      map: containerRibTex,
      roughness: 0.55,
      metalness: 0.25,
    })
  );
  const farmSoil = trackMat(
    new THREE.MeshStandardMaterial({
      color: farmTex ? '#FFFFFF' : '#6D523B',
      map: farmTex,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const farmCropGreen = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3F7D4C', roughness: 0.8, metalness: 0.02 })
  );
  const awningBurgundy = trackMat(
    new THREE.MeshStandardMaterial({ color: '#5C0B1D', roughness: 0.72, metalness: 0.06 })
  );
  const upgradeGold = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D1A23F', roughness: 0.32, metalness: 0.65 })
  );
  const alertCrimson = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#BA1A1A',
      emissive: '#590808',
      emissiveIntensity: 0.35,
      roughness: 0.4,
    })
  );
  const alertAmber = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C77D1A',
      emissive: '#5C3405',
      emissiveIntensity: 0.3,
      roughness: 0.45,
    })
  );
  const hqObsidian = trackMat(
    new THREE.MeshStandardMaterial({ color: '#261914', roughness: 0.58, metalness: 0.22 })
  );

  const getCachedMat = (prefix: string, hexColor: string, roughness: number) => {
    const key = `${prefix}:${hexColor}`;
    const existing = dynamicMatCache.get(key);
    if (existing) return existing;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hexColor,
        roughness,
        metalness: 0.12,
      })
    );
    dynamicMatCache.set(key, mat);
    return mat;
  };

  return {
    isSoftwareGl,
    textures,
    materials,
    groundTerrain,
    harborWater,
    quaysideConcrete,
    roadAsphalt,
    woodDeck,
    brickWarm,
    limestone,
    insulatedMetal,
    glassHouse,
    craneYellow,
    vesselHull,
    containerBlue,
    containerRust,
    containerTeal,
    farmSoil,
    farmCropGreen,
    awningBurgundy,
    upgradeGold,
    alertCrimson,
    alertAmber,
    hqObsidian,
    clanMaterial: (hexColor: string) => getCachedMat('clan', hexColor, 0.55),
    districtMaterial: (hexColor: string) => getCachedMat('dist', hexColor, 0.72),
    dispose: () => {
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
