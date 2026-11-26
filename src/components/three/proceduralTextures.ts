import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL rasterizers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly to scale rendering cost (pixel ratio, shadow maps, AA) while keeping scene
 * content, geometry, lighting, and UI identical across all environments.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

export interface ProceduralTextureSet {
  brushedTitaniumBump: THREE.CanvasTexture;
  brushedTitaniumRoughness: THREE.CanvasTexture;
  acousticMeshColor: THREE.CanvasTexture;
  acousticMeshBump: THREE.CanvasTexture;
  stoneDeskRoughness: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates 100% procedural PBR textures via HTML5 2D Canvas.
 * Zero external image/asset file dependencies.
 */
export function createProceduralTextures(maxAnisotropy = 4): ProceduralTextureSet {
  // 1. Brushed Bead-Blasted Titanium micro-grain (linear space for bump & roughness)
  const tiSize = 512;
  const tiBumpCanvas = document.createElement('canvas');
  tiBumpCanvas.width = tiSize;
  tiBumpCanvas.height = tiSize;
  const tiBumpCtx = tiBumpCanvas.getContext('2d')!;
  tiBumpCtx.fillStyle = '#808080';
  tiBumpCtx.fillRect(0, 0, tiSize, tiSize);

  // Subtle horizontal brushed streaks + fine micro bead-blast speckles
  for (let y = 0; y < tiSize; y++) {
    const shade = 122 + Math.floor(Math.sin(y * 0.45) * 6 + (Math.random() - 0.5) * 14);
    tiBumpCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    tiBumpCtx.fillRect(0, y, tiSize, 1);
  }
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * tiSize;
    const y = Math.random() * tiSize;
    const v = 112 + Math.floor(Math.random() * 32);
    tiBumpCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    tiBumpCtx.fillRect(x, y, 2 + Math.random() * 8, 1);
  }

  const brushedTitaniumBump = new THREE.CanvasTexture(tiBumpCanvas);
  brushedTitaniumBump.wrapS = THREE.RepeatWrapping;
  brushedTitaniumBump.wrapT = THREE.RepeatWrapping;
  brushedTitaniumBump.repeat.set(2, 2);
  brushedTitaniumBump.anisotropy = maxAnisotropy;

  const tiRoughCanvas = document.createElement('canvas');
  tiRoughCanvas.width = tiSize;
  tiRoughCanvas.height = tiSize;
  const tiRoughCtx = tiRoughCanvas.getContext('2d')!;
  tiRoughCtx.fillStyle = '#5a5a5a';
  tiRoughCtx.fillRect(0, 0, tiSize, tiSize);
  for (let y = 0; y < tiSize; y += 2) {
    const v = 78 + Math.floor(Math.random() * 24);
    tiRoughCtx.fillStyle = `rgb(${v},${v},${v})`;
    tiRoughCtx.fillRect(0, y, tiSize, 2);
  }
  const brushedTitaniumRoughness = new THREE.CanvasTexture(tiRoughCanvas);
  brushedTitaniumRoughness.wrapS = THREE.RepeatWrapping;
  brushedTitaniumRoughness.wrapT = THREE.RepeatWrapping;
  brushedTitaniumRoughness.repeat.set(2, 2);
  brushedTitaniumRoughness.anisotropy = maxAnisotropy;

  // 2. Micro-perforated Acoustic Mesh (albedo sRGB + bump linear)
  const meshSize = 256;
  const meshColorCanvas = document.createElement('canvas');
  meshColorCanvas.width = meshSize;
  meshColorCanvas.height = meshSize;
  const meshColorCtx = meshColorCanvas.getContext('2d')!;

  const meshBumpCanvas = document.createElement('canvas');
  meshBumpCanvas.width = meshSize;
  meshBumpCanvas.height = meshSize;
  const meshBumpCtx = meshBumpCanvas.getContext('2d')!;

  meshColorCtx.fillStyle = '#383b40';
  meshColorCtx.fillRect(0, 0, meshSize, meshSize);
  meshBumpCtx.fillStyle = '#d8d8d8';
  meshBumpCtx.fillRect(0, 0, meshSize, meshSize);

  const step = 12;
  for (let row = 0; row < meshSize / step + 1; row++) {
    for (let col = 0; col < meshSize / step + 1; col++) {
      const cx = col * step + (row % 2 === 0 ? 0 : step * 0.5);
      const cy = row * step;

      // Dark acoustic recess
      meshColorCtx.beginPath();
      meshColorCtx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      meshColorCtx.fillStyle = '#090a0c';
      meshColorCtx.fill();

      // Subtle metallic rim highlight
      meshColorCtx.beginPath();
      meshColorCtx.arc(cx - 0.6, cy - 0.6, 3.3, Math.PI * 0.9, Math.PI * 1.9);
      meshColorCtx.strokeStyle = 'rgba(180,188,198,0.28)';
      meshColorCtx.lineWidth = 0.8;
      meshColorCtx.stroke();

      meshBumpCtx.beginPath();
      meshBumpCtx.arc(cx, cy, 3.4, 0, Math.PI * 2);
      meshBumpCtx.fillStyle = '#181818';
      meshBumpCtx.fill();
    }
  }

  const acousticMeshColor = new THREE.CanvasTexture(meshColorCanvas);
  acousticMeshColor.colorSpace = THREE.SRGBColorSpace;
  acousticMeshColor.wrapS = THREE.RepeatWrapping;
  acousticMeshColor.wrapT = THREE.RepeatWrapping;
  acousticMeshColor.repeat.set(1.5, 1.5);
  acousticMeshColor.anisotropy = maxAnisotropy;

  const acousticMeshBump = new THREE.CanvasTexture(meshBumpCanvas);
  acousticMeshBump.wrapS = THREE.RepeatWrapping;
  acousticMeshBump.wrapT = THREE.RepeatWrapping;
  acousticMeshBump.repeat.set(1.5, 1.5);
  acousticMeshBump.anisotropy = maxAnisotropy;

  // 3. Architectural Stone Desk Roughness Map
  const deskSize = 512;
  const deskCanvas = document.createElement('canvas');
  deskCanvas.width = deskSize;
  deskCanvas.height = deskSize;
  const deskCtx = deskCanvas.getContext('2d')!;
  deskCtx.fillStyle = '#b8b8b8';
  deskCtx.fillRect(0, 0, deskSize, deskSize);

  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * deskSize;
    const y = Math.random() * deskSize;
    const r = 0.8 + Math.random() * 2.2;
    const v = 150 + Math.floor(Math.random() * 70);
    deskCtx.fillStyle = `rgba(${v},${v},${v},0.22)`;
    deskCtx.fillRect(x, y, r, r);
  }
  const stoneDeskRoughness = new THREE.CanvasTexture(deskCanvas);
  stoneDeskRoughness.wrapS = THREE.RepeatWrapping;
  stoneDeskRoughness.wrapT = THREE.RepeatWrapping;
  stoneDeskRoughness.repeat.set(4, 4);
  stoneDeskRoughness.anisotropy = maxAnisotropy;

  // 4. Soft Radial Contact Shadow Texture (for realistic grounding without heavy shadow cost)
  const shadowSize = 256;
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowSize;
  shadowCanvas.height = shadowSize;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(
    shadowSize / 2,
    shadowSize / 2,
    shadowSize * 0.08,
    shadowSize / 2,
    shadowSize / 2,
    shadowSize * 0.48
  );
  grad.addColorStop(0, 'rgba(11, 12, 14, 0.58)');
  grad.addColorStop(0.45, 'rgba(11, 12, 14, 0.24)');
  grad.addColorStop(0.75, 'rgba(11, 12, 14, 0.06)');
  grad.addColorStop(1, 'rgba(11, 12, 14, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, shadowSize, shadowSize);

  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    brushedTitaniumBump,
    brushedTitaniumRoughness,
    acousticMeshColor,
    acousticMeshBump,
    stoneDeskRoughness,
    contactShadowMap,
    dispose: () => {
      brushedTitaniumBump.dispose();
      brushedTitaniumRoughness.dispose();
      acousticMeshColor.dispose();
      acousticMeshBump.dispose();
      stoneDeskRoughness.dispose();
      contactShadowMap.dispose();
    },
  };
}
