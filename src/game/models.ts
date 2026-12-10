import * as THREE from 'three';
import { ObstacleDef } from './mapsData';
import { ProceduralTextureSet } from './textures';
import { WeaponId } from './types';

export interface WeaponViewModel {
  group: THREE.Group;
  muzzleAnchor: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  slideOrBolt?: THREE.Object3D;
}

export interface EnemyVisualRig {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  muzzleAnchor: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hpBarBg: THREE.Mesh;
  hpSpriteGroup: THREE.Group;
}

/**
 * Builds composite 5-10 part procedural first-person weapon viewmodels
 */
export function buildWeaponViewModel(weaponId: WeaponId): WeaponViewModel {
  const group = new THREE.Group();

  const gunmetal = new THREE.MeshStandardMaterial({
    color: 0x262a30,
    roughness: 0.28,
    metalness: 0.88,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.38,
    metalness: 0.82,
  });
  const polymer = new THREE.MeshStandardMaterial({
    color: 0x1e2126,
    roughness: 0.72,
    metalness: 0.12,
  });
  const tanPolymer = new THREE.MeshStandardMaterial({
    color: 0x7a6a52,
    roughness: 0.68,
    metalness: 0.1,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c24,
    roughness: 0.65,
    metalness: 0.05,
  });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.2,
  });
  const redDotMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const muzzleAnchor = new THREE.Object3D();
  let slideOrBolt: THREE.Object3D | undefined;

  if (weaponId === 'assault_rifle') {
    // Upper & lower receiver
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.34), gunmetal);
    receiver.position.set(0, 0, -0.02);
    group.add(receiver);

    // Handguard / Picatinny rail shroud
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.072, 0.28), polymer);
    handguard.position.set(0, 0.008, -0.32);
    group.add(handguard);

    // Barrel + suppressor/flash hider
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.26, 12), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.012, -0.54);
    group.add(barrel);

    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.065, 10), darkSteel);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.012, -0.68);
    group.add(flashHider);

    // Stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.24), tanPolymer);
    stock.position.set(0, -0.02, 0.24);
    group.add(stock);

    // Grip & Curved Magazine
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.065), tanPolymer);
    grip.position.set(0, -0.095, 0.07);
    grip.rotation.x = 0.28;
    group.add(grip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.17, 0.072), darkSteel);
    mag.position.set(0, -0.125, -0.11);
    mag.rotation.x = -0.18;
    group.add(mag);

    // Holographic Sight
    const holoHousing = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.048, 0.09), darkSteel);
    holoHousing.position.set(0, 0.072, -0.03);
    group.add(holoHousing);

    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 8), redDotMat);
    dot.position.set(0, 0.075, -0.03);
    group.add(dot);

    muzzleAnchor.position.set(0, 0.012, -0.72);
  } else if (weaponId === 'sniper_rifle') {
    // Stock & Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.088, 0.44), tanPolymer);
    chassis.position.set(0, -0.01, -0.04);
    group.add(chassis);

    const buttstock = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.12, 0.28), tanPolymer);
    buttstock.position.set(0, -0.03, 0.28);
    group.add(buttstock);

    // Heavy fluted barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.56, 14), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.52);
    group.add(barrel);

    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.04, 0.085), gunmetal);
    muzzleBrake.position.set(0, 0.02, -0.82);
    group.add(muzzleBrake);

    // Scope mount + long tube + lenses
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 14), darkSteel);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.085, -0.08);
    group.add(scopeTube);

    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.025, 0.08, 14), darkSteel);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0, 0.085, -0.27);
    group.add(scopeBell);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), opticGlass);
    lens.position.set(0, 0.085, 0.092);
    group.add(lens);

    // Bolt handle
    const bolt = new THREE.Group();
    const boltKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.055, 8), gunmetal);
    boltKnob.rotation.z = Math.PI / 2;
    boltKnob.position.set(0.045, 0.025, 0.02);
    bolt.add(boltKnob);
    group.add(bolt);
    slideOrBolt = bolt;

    // Magazine & Grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.115, 0.06), polymer);
    grip.position.set(0, -0.09, 0.09);
    grip.rotation.x = 0.25;
    group.add(grip);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.09, 0.09), darkSteel);
    mag.position.set(0, -0.08, -0.09);
    group.add(mag);

    muzzleAnchor.position.set(0, 0.02, -0.87);
  } else if (weaponId === 'shotgun') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.092, 0.3), gunmetal);
    receiver.position.set(0, 0, -0.02);
    group.add(receiver);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.115, 0.27), woodMat);
    stock.position.set(0, -0.035, 0.24);
    stock.rotation.x = 0.12;
    group.add(stock);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.022, 0.5, 14), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.024, -0.4);
    group.add(barrel);

    const underTube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.44, 12), gunmetal);
    underTube.rotation.x = Math.PI / 2;
    underTube.position.set(0, -0.016, -0.37);
    group.add(underTube);

    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 12), woodMat);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, -0.018, -0.34);
    group.add(pump);
    slideOrBolt = pump;

    const frontBead = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), redDotMat);
    frontBead.position.set(0, 0.048, -0.63);
    group.add(frontBead);

    muzzleAnchor.position.set(0, 0.024, -0.66);
  } else if (weaponId === 'smg') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.09, 0.28), polymer);
    receiver.position.set(0, 0.005, -0.03);
    group.add(receiver);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.16), darkSteel);
    shroud.position.set(0, 0.01, -0.24);
    group.add(shroud);

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 14), darkSteel);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.014, -0.41);
    group.add(suppressor);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.058), polymer);
    grip.position.set(0, -0.09, 0.05);
    grip.rotation.x = 0.25;
    group.add(grip);

    const stickMag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.19, 0.045), darkSteel);
    stickMag.position.set(0, -0.13, -0.12);
    stickMag.rotation.x = -0.12;
    group.add(stickMag);

    const microSight = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.065, 12), gunmetal);
    microSight.rotation.x = Math.PI / 2;
    microSight.position.set(0, 0.07, -0.04);
    group.add(microSight);

    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 8, 8), redDotMat);
    dot.position.set(0, 0.07, -0.04);
    group.add(dot);

    muzzleAnchor.position.set(0, 0.014, -0.51);
  } else {
    // Pistol (M9 Sidearm)
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.21), polymer);
    frame.position.set(0, -0.005, -0.05);
    group.add(frame);

    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.046, 0.23), gunmetal);
    slide.position.set(0, 0.034, -0.06);
    group.add(slide);
    slideOrBolt = slide;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.06, 10), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.034, -0.19);
    group.add(barrel);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.115, 0.056), polymer);
    grip.position.set(0, -0.072, 0.02);
    grip.rotation.x = 0.22;
    group.add(grip);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.012), redDotMat);
    frontSight.position.set(0, 0.062, -0.16);
    group.add(frontSight);

    muzzleAnchor.position.set(0, 0.034, -0.23);
  }

  // Muzzle flash star geometry
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const flashGeo = new THREE.ConeGeometry(0.065, 0.22, 6);
  flashGeo.rotateX(-Math.PI / 2);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.visible = false;
  muzzleAnchor.add(muzzleFlash);
  group.add(muzzleAnchor);

  return { group, muzzleAnchor, muzzleFlash, slideOrBolt };
}

/**
 * Builds articulated 10+ part Enemy Soldier rig with bottom-center pivot at y=0
 */
export function buildEnemySoldier(
  enemyId: string,
  archetype: 'rifleman' | 'heavy' | 'scout'
): EnemyVisualRig {
  const root = new THREE.Group();

  const fatiguesColor =
    archetype === 'heavy' ? 0x3a322d : archetype === 'scout' ? 0x4b5340 : 0x3b4439;
  const armorColor =
    archetype === 'heavy' ? 0x22262b : archetype === 'scout' ? 0x5c5340 : 0x2d332d;
  const visorColor = archetype === 'heavy' ? 0xef4444 : archetype === 'scout' ? 0xf59e0b : 0xf97316;

  const fatiguesMat = new THREE.MeshStandardMaterial({
    color: fatiguesColor,
    roughness: 0.84,
    metalness: 0.05,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: armorColor,
    roughness: 0.48,
    metalness: 0.35,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x181a1d,
    roughness: 0.78,
    metalness: 0.15,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb98d6e,
    roughness: 0.72,
    metalness: 0.02,
  });
  const gunMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e23,
    roughness: 0.32,
    metalness: 0.85,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: visorColor,
    emissive: visorColor,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.4,
  });

  const scaleFactor = archetype === 'heavy' ? 1.12 : archetype === 'scout' ? 0.95 : 1.0;
  root.scale.setScalar(scaleFactor);

  const tagHitbox = (obj: THREE.Object3D, isHead: boolean) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.enemyId = enemyId;
        child.userData.isHead = isHead;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  };

  // Legs (hip pivot at y = 0.86)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.86, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.24), fatiguesMat);
    thigh.position.y = -0.23;
    leg.add(thigh);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.34, 0.21), fatiguesMat);
    shin.position.y = -0.6;
    leg.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.3), bootMat);
    boot.position.set(0, -0.79, 0.04);
    leg.add(boot);
    tagHitbox(leg, false);
    return leg;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  root.add(leftLeg, rightLeg);

  // Torso (waist at y = 0.88)
  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.3), fatiguesMat);
  chest.position.y = 0.31;
  torso.add(chest);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.34), armorMat);
  vest.position.y = 0.34;
  torso.add(vest);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.16), armorMat);
  backpack.position.set(0, 0.35, -0.22);
  torso.add(backpack);
  tagHitbox(torso, false);
  root.add(torso);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 0.56, 0.02);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.16), fatiguesMat);
  lSleeve.position.set(0, -0.18, 0.16);
  lSleeve.rotation.x = -Math.PI / 2.6;
  leftArm.add(lSleeve);
  tagHitbox(leftArm, false);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.56, 0.02);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.16), fatiguesMat);
  rSleeve.position.set(0, -0.16, 0.18);
  rSleeve.rotation.x = -Math.PI / 2.2;
  rightArm.add(rSleeve);

  // Enemy Rifle attached to right arm
  const rifleBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.68), gunMat);
  rifleBody.position.set(-0.14, -0.2, 0.44);
  rightArm.add(rifleBody);

  const rifleMag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.08), gunMat);
  rifleMag.position.set(-0.14, -0.31, 0.44);
  rightArm.add(rifleMag);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(-0.14, -0.19, 0.8);
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb703 })
  );
  muzzleFlash.visible = false;
  muzzleAnchor.add(muzzleFlash);
  rightArm.add(muzzleAnchor);

  tagHitbox(rightArm, false);
  torso.add(rightArm);

  // Head + Tactical Helmet + Glowing Visor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.74, 0);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
  headGroup.add(face);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.34), armorMat);
  helmet.position.y = 0.11;
  headGroup.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.06), visorMat);
  visor.position.set(0, 0.03, 0.14);
  headGroup.add(visor);
  tagHitbox(headGroup, true);
  torso.add(headGroup);

  // World-space Health Bar above helmet
  const hpSpriteGroup = new THREE.Group();
  hpSpriteGroup.position.set(0, 2.08, 0);
  const hpBarBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
  );
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.065),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
  );
  hpBarFill.position.z = 0.01;
  hpSpriteGroup.add(hpBarBg, hpBarFill);
  root.add(hpSpriteGroup);

  return {
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    torso,
    headGroup,
    muzzleAnchor,
    muzzleFlash,
    hpBarFill,
    hpBarBg,
    hpSpriteGroup,
  };
}

/**
 * Builds composite 3-10 part map obstacle props grounded at y = 0
 */
export function buildObstacleMesh(def: ObstacleDef, textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  group.position.set(def.x, 0, def.z);
  if (def.rotationY) {
    group.rotation.y = def.rotationY;
  }

  const addShadowMesh = (mesh: THREE.Mesh, cast = true, receive = true) => {
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  if (def.type === 'building') {
    const wallMat = new THREE.MeshStandardMaterial({
      color: def.color ?? 0x625a54,
      map: textures.brickWall,
      roughness: 0.88,
      metalness: 0.05,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x3b3f45,
      map: textures.concrete,
      roughness: 0.72,
      metalness: 0.15,
    });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x161f29,
      roughness: 0.15,
      metalness: 0.65,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), wallMat);
    body.position.y = def.h / 2;
    addShadowMesh(body);

    // Roof parapet + AC unit
    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.4, 0.45, def.d + 0.4), trimMat);
    roofRim.position.y = def.h + 0.22;
    addShadowMesh(roofRim);

    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.8), trimMat);
    acUnit.position.set(def.w * 0.2, def.h + 0.9, -def.d * 0.15);
    addShadowMesh(acUnit);

    // Recessed window panels on front/back
    const floors = Math.max(1, Math.floor(def.h / 3.8));
    const cols = Math.max(2, Math.floor(def.w / 4.2));
    for (let f = 0; f < floors; f++) {
      const wy = 2.0 + f * 3.4;
      if (wy > def.h - 1.2) continue;
      for (let c = 0; c < cols; c++) {
        const wx = -def.w / 2 + ((c + 0.5) / cols) * def.w;
        const winF = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.12), windowMat);
        winF.position.set(wx, wy, def.d / 2 + 0.03);
        group.add(winF);

        const winB = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.12), windowMat);
        winB.position.set(wx, wy, -def.d / 2 - 0.03);
        group.add(winB);
      }
    }
  } else if (def.type === 'wall' || def.type === 'barrier') {
    const mat = new THREE.MeshStandardMaterial({
      color: def.color ?? 0x777c82,
      map: textures.concrete,
      roughness: 0.85,
      metalness: 0.08,
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), mat);
    wall.position.y = def.h / 2;
    addShadowMesh(wall);

    if (def.type === 'barrier') {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(def.w * 0.92, 0.16, def.d + 0.04),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 })
      );
      stripe.position.y = def.h * 0.72;
      group.add(stripe);
    }
  } else if (def.type === 'container') {
    const cMat = new THREE.MeshStandardMaterial({
      color: def.color ?? 0x3b5944,
      map: textures.containerMetal,
      roughness: 0.52,
      metalness: 0.55,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x202428,
      roughness: 0.45,
      metalness: 0.75,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), cMat);
    box.position.y = def.h / 2;
    addShadowMesh(box);

    const railTop = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.08, 0.16, def.d + 0.08), frameMat);
    railTop.position.y = def.h - 0.05;
    addShadowMesh(railTop, false, true);
  } else if (def.type === 'sandbag') {
    const bagMat = new THREE.MeshStandardMaterial({
      map: textures.sandbag,
      roughness: 0.92,
      metalness: 0.02,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h * 0.65, def.d), bagMat);
    base.position.y = def.h * 0.325;
    addShadowMesh(base);

    const topTier = new THREE.Mesh(
      new THREE.BoxGeometry(def.w * 0.88, def.h * 0.4, def.d * 0.8),
      bagMat
    );
    topTier.position.y = def.h * 0.82;
    addShadowMesh(topTier);
  } else if (def.type === 'crate') {
    const crateMat = new THREE.MeshStandardMaterial({
      map: textures.woodCrate,
      roughness: 0.82,
      metalness: 0.05,
    });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h * 0.6, def.d), crateMat);
    c1.position.y = def.h * 0.3;
    addShadowMesh(c1);

    const c2 = new THREE.Mesh(
      new THREE.BoxGeometry(def.w * 0.55, def.h * 0.42, def.d * 0.55),
      crateMat
    );
    c2.position.set(def.w * 0.12, def.h * 0.8, -def.d * 0.1);
    c2.rotation.y = 0.22;
    addShadowMesh(c2);
  } else if (def.type === 'watchtower') {
    const wood = new THREE.MeshStandardMaterial({
      map: textures.woodCrate,
      roughness: 0.82,
      metalness: 0.08,
    });
    const metal = new THREE.MeshStandardMaterial({
      color: 0x3b4248,
      roughness: 0.45,
      metalness: 0.65,
    });
    const postOffsets = [
      [-1.5, -1.5],
      [1.5, -1.5],
      [-1.5, 1.5],
      [1.5, 1.5],
    ];
    postOffsets.forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, 7.2, 0.34), metal);
      post.position.set(px, 3.6, pz);
      addShadowMesh(post);
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 4.2), wood);
    deck.position.y = 7.0;
    addShadowMesh(deck);
    const railing = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.1, 4.1), wood);
    railing.position.y = 7.75;
    addShadowMesh(railing);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 4), metal);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 10.2;
    addShadowMesh(roof);
  } else if (def.type === 'vehicle_humvee' || def.type === 'vehicle_apc' || def.type === 'vehicle_sedan') {
    const bodyColor =
      def.type === 'vehicle_humvee'
        ? 0x5c6449
        : def.type === 'vehicle_apc'
        ? 0x6b6759
        : def.color ?? 0x7c342b;
    const hullMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.55,
      metalness: 0.42,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x181a1d,
      roughness: 0.88,
      metalness: 0.08,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1b2b36,
      roughness: 0.15,
      metalness: 0.75,
    });

    const chassisH = def.type === 'vehicle_apc' ? 1.35 : 0.95;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(def.w * 0.92, chassisH, def.d * 0.95), hullMat);
    hull.position.y = chassisH * 0.5 + 0.48;
    addShadowMesh(hull);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(def.w * 0.78, def.h * 0.45, def.d * 0.48),
      hullMat
    );
    cabin.position.set(0, chassisH + 0.45 + def.h * 0.2, -0.2);
    addShadowMesh(cabin);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(def.w * 0.72, def.h * 0.3, 0.12),
      glassMat
    );
    windshield.position.set(0, chassisH + 0.45 + def.h * 0.2, def.d * 0.24);
    group.add(windshield);

    if (def.type === 'vehicle_apc') {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.65, 8), hullMat);
      turret.position.set(0, def.h + 0.2, -0.3);
      addShadowMesh(turret);
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.2, 10), tireMat);
      cannon.rotation.x = Math.PI / 2;
      cannon.position.set(0, def.h + 0.25, 1.0);
      addShadowMesh(cannon);
    }

    const wheelRadius = def.type === 'vehicle_sedan' ? 0.42 : 0.54;
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.36, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const zPositions =
      def.type === 'vehicle_apc'
        ? [-def.d * 0.34, 0, def.d * 0.34]
        : [-def.d * 0.32, def.d * 0.32];
    for (const wz of zPositions) {
      for (const side of [-1, 1]) {
        const wheel = new THREE.Mesh(wheelGeo, tireMat);
        wheel.position.set(side * (def.w * 0.46), wheelRadius, wz);
        addShadowMesh(wheel);
      }
    }
  } else if (def.type === 'silo') {
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x9aa0a6,
      roughness: 0.38,
      metalness: 0.75,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.48,
      metalness: 0.4,
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, def.h - 1.5, 20), steelMat);
    tank.position.y = (def.h - 1.5) / 2;
    addShadowMesh(tank);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.0, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      steelMat
    );
    dome.position.y = def.h - 1.5;
    addShadowMesh(dome);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 0.65, 20), bandMat);
    stripe.position.y = def.h * 0.62;
    group.add(stripe);
  } else if (def.type === 'radar') {
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x8f7e64,
      map: textures.concrete,
      roughness: 0.8,
      metalness: 0.15,
    });
    const dishMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.32,
      metalness: 0.78,
      side: THREE.DoubleSide,
    });
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.2, 5.5), baseMat);
    pedestal.position.y = 2.6;
    addShadowMesh(pedestal);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 3.8, 12), dishMat);
    mast.position.y = 7.0;
    addShadowMesh(mast);
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 18, 12, 0, Math.PI * 2, 0, 1.15),
      dishMat
    );
    dish.position.set(0, 9.6, 0.6);
    dish.rotation.x = Math.PI * 0.68;
    addShadowMesh(dish);
  }

  return group;
}

/**
 * Builds composite multi-part trees grounded at y = 0
 */
export function buildTreeMesh(kind: 'pine' | 'palm' | 'dead', scale: number): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: kind === 'palm' ? 0x6f553b : 0x4b3828,
    roughness: 0.92,
    metalness: 0.02,
  });

  if (kind === 'pine') {
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x2c4a2b,
      roughness: 0.84,
      metalness: 0.02,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 3.2, 8), trunkMat);
    trunk.position.y = 1.6;
    trunk.castShadow = true;
    group.add(trunk);

    const tiers = [
      { r: 2.3, h: 3.2, y: 3.6 },
      { r: 1.85, h: 2.8, y: 5.4 },
      { r: 1.3, h: 2.4, y: 7.0 },
    ];
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), foliageMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      group.add(cone);
    });
  } else if (kind === 'palm') {
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x4b6e35,
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 6.2, 8), trunkMat);
    trunk.position.y = 3.1;
    trunk.castShadow = true;
    group.add(trunk);

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2, 4), frondMat);
      frond.position.set(Math.cos(angle) * 1.2, 6.0, Math.sin(angle) * 1.2);
      frond.rotation.z = -Math.PI / 2.5;
      frond.rotation.y = -angle;
      frond.castShadow = true;
      group.add(frond);
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 4.4, 7), trunkMat);
    trunk.position.y = 2.2;
    trunk.castShadow = true;
    group.add(trunk);
    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.2, 6), trunkMat);
    branch1.position.set(0.7, 3.4, 0.2);
    branch1.rotation.z = -0.7;
    branch1.castShadow = true;
    group.add(branch1);
    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.8, 6), trunkMat);
    branch2.position.set(-0.6, 2.8, -0.3);
    branch2.rotation.z = 0.75;
    branch2.castShadow = true;
    group.add(branch2);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds glowing rotating Supply Pickup Crate (Health or Ammo)
 */
export function buildPickupMesh(kind: 'health' | 'ammo'): THREE.Group {
  const group = new THREE.Group();
  const isHealth = kind === 'health';

  const baseMat = new THREE.MeshStandardMaterial({
    color: isHealth ? 0xf8fafc : 0x3b4d33,
    roughness: 0.45,
    metalness: 0.25,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isHealth ? 0xef4444 : 0xf59e0b,
    emissive: isHealth ? 0xef4444 : 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.2,
  });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.56, 0.65), baseMat);
  crate.position.y = 0.45;
  crate.castShadow = true;
  group.add(crate);

  const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.68), accentMat);
  stripe1.position.y = 0.45;
  group.add(stripe1);

  const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.68), accentMat);
  stripe2.position.y = 0.45;
  group.add(stripe2);

  return group;
}
