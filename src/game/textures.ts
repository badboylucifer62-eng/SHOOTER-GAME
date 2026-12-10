import * as THREE from 'three';

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  if (isColor) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export interface ProceduralTextureSet {
  grassGround: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  desertSand: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  woodCrate: THREE.CanvasTexture;
  containerMetal: THREE.CanvasTexture;
  sandbag: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const created: THREE.CanvasTexture[] = [];

  // 1. Military Training Ground Terrain (grass + compacted earth patches)
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.fillStyle = '#3f5432';
  gCtx.fillRect(0, 0, 512, 512);
  const rand1 = createSeededRandom(101);
  for (let i = 0; i < 4200; i++) {
    const x = rand1() * 512;
    const y = rand1() * 512;
    const r = 1 + rand1() * 4;
    const v = rand1();
    gCtx.fillStyle = v > 0.65 ? '#4c653b' : v > 0.3 ? '#36492b' : '#534d39';
    gCtx.fillRect(x, y, r, r * 1.4);
  }
  const grassGround = finalizeTexture(grassCanvas, 28, 28, maxAnisotropy);
  created.push(grassGround);

  // 2. Urban Asphalt Road
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#2c3036';
  rCtx.fillRect(0, 0, 512, 512);
  const rand2 = createSeededRandom(202);
  for (let i = 0; i < 6000; i++) {
    const x = rand2() * 512;
    const y = rand2() * 512;
    const shade = Math.floor(35 + rand2() * 26);
    rCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    rCtx.fillRect(x, y, 2, 2);
  }
  rCtx.fillStyle = 'rgba(218, 178, 72, 0.72)';
  for (let y = 16; y < 512; y += 64) {
    rCtx.fillRect(251, y, 10, 34);
  }
  const asphaltRoad = finalizeTexture(roadCanvas, 8, 8, maxAnisotropy);
  created.push(asphaltRoad);

  // 3. Desert Sand Terrain
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 512;
  sandCanvas.height = 512;
  const sCtx = sandCanvas.getContext('2d')!;
  sCtx.fillStyle = '#bfa06e';
  sCtx.fillRect(0, 0, 512, 512);
  const rand3 = createSeededRandom(303);
  for (let y = 0; y < 512; y += 4) {
    const wave = Math.sin(y * 0.06) * 8;
    sCtx.fillStyle = `rgba(165, 130, 82, ${0.14 + rand3() * 0.08})`;
    sCtx.fillRect(0, y + wave * 0.2, 512, 2);
  }
  for (let i = 0; i < 3600; i++) {
    const x = rand3() * 512;
    const y = rand3() * 512;
    sCtx.fillStyle = rand3() > 0.5 ? 'rgba(224,196,145,0.35)' : 'rgba(138,108,68,0.28)';
    sCtx.fillRect(x, y, 2, 2);
  }
  const desertSand = finalizeTexture(sandCanvas, 26, 26, maxAnisotropy);
  created.push(desertSand);

  // 4. Tactical Concrete
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 256;
  concCanvas.height = 256;
  const cCtx = concCanvas.getContext('2d')!;
  cCtx.fillStyle = '#73787d';
  cCtx.fillRect(0, 0, 256, 256);
  const rand4 = createSeededRandom(404);
  for (let i = 0; i < 2400; i++) {
    const shade = Math.floor(95 + rand4() * 36);
    cCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`;
    cCtx.fillRect(rand4() * 256, rand4() * 256, 2, 2);
  }
  cCtx.strokeStyle = 'rgba(40,44,48,0.35)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(1, 1, 254, 254);
  cCtx.beginPath();
  cCtx.moveTo(0, 128);
  cCtx.lineTo(256, 128);
  cCtx.stroke();
  const concrete = finalizeTexture(concCanvas, 4, 4, maxAnisotropy);
  created.push(concrete);

  // 5. Urban Weathered Brick / Stucco
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 256;
  brickCanvas.height = 256;
  const bCtx = brickCanvas.getContext('2d')!;
  bCtx.fillStyle = '#5e5650';
  bCtx.fillRect(0, 0, 256, 256);
  const rand5 = createSeededRandom(505);
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    const offset = (row % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + offset;
      const v = Math.floor(82 + rand5() * 34);
      bCtx.fillStyle = `rgb(${v + 12}, ${v}, ${v - 6})`;
      bCtx.fillRect(x + 1, y + 1, 30, 14);
    }
  }
  const brickWall = finalizeTexture(brickCanvas, 3, 3, maxAnisotropy);
  created.push(brickWall);

  // 6. Military Wood Crate
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#7b5c3b';
  wCtx.fillRect(0, 0, 256, 256);
  wCtx.strokeStyle = '#4a351f';
  wCtx.lineWidth = 14;
  wCtx.strokeRect(7, 7, 242, 242);
  wCtx.lineWidth = 10;
  wCtx.beginPath();
  wCtx.moveTo(14, 14);
  wCtx.lineTo(242, 242);
  wCtx.stroke();
  wCtx.strokeStyle = '#5c4228';
  wCtx.lineWidth = 2;
  for (let y = 32; y < 240; y += 32) {
    wCtx.beginPath();
    wCtx.moveTo(14, y);
    wCtx.lineTo(242, y);
    wCtx.stroke();
  }
  const woodCrate = finalizeTexture(woodCanvas, 1, 1, maxAnisotropy);
  created.push(woodCrate);

  // 7. Corrugated Shipping Container
  const contCanvas = document.createElement('canvas');
  contCanvas.width = 256;
  contCanvas.height = 256;
  const kCtx = contCanvas.getContext('2d')!;
  kCtx.fillStyle = '#ffffff';
  kCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    kCtx.fillStyle = 'rgba(0,0,0,0.22)';
    kCtx.fillRect(x, 0, 7, 256);
    kCtx.fillStyle = 'rgba(255,255,255,0.12)';
    kCtx.fillRect(x + 7, 0, 3, 256);
  }
  kCtx.strokeStyle = 'rgba(0,0,0,0.35)';
  kCtx.lineWidth = 8;
  kCtx.strokeRect(4, 4, 248, 248);
  const containerMetal = finalizeTexture(contCanvas, 2, 1, maxAnisotropy);
  created.push(containerMetal);

  // 8. Sandbag Weave
  const bagCanvas = document.createElement('canvas');
  bagCanvas.width = 256;
  bagCanvas.height = 256;
  const sbCtx = bagCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#9f8f6e';
  sbCtx.fillRect(0, 0, 256, 256);
  const rand6 = createSeededRandom(606);
  for (let y = 0; y < 256; y += 32) {
    const off = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 256; x += 64) {
      const shade = Math.floor(142 + rand6() * 24);
      sbCtx.fillStyle = `rgb(${shade}, ${shade - 14}, ${shade - 38})`;
      sbCtx.fillRect(x + off + 2, y + 2, 60, 28);
      sbCtx.strokeStyle = 'rgba(55,46,32,0.45)';
      sbCtx.lineWidth = 2;
      sbCtx.strokeRect(x + off + 2, y + 2, 60, 28);
    }
  }
  const sandbag = finalizeTexture(bagCanvas, 2, 1, maxAnisotropy);
  created.push(sandbag);

  return {
    grassGround,
    asphaltRoad,
    desertSand,
    concrete,
    brickWall,
    woodCrate,
    containerMetal,
    sandbag,
    dispose: () => {
      created.forEach((tex) => tex.dispose());
    },
  };
}
