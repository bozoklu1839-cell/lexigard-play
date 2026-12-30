import * as THREE from 'three';

export interface HelicopterRig {
  root: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  muzzlePoint: THREE.Object3D;
}

/**
 * Deterministic canyon valley heightfield shared by the 3D mesh and flight floor checks.
 * Creates an expansive winding desert canyon with dramatic terraced cliffs on both flanks
 * and a clear combat valley floor down the middle.
 */
export function getCanyonHeight(x: number, z: number): number {
  const valleyCenter = Math.sin(z * 0.0065) * 65 + Math.cos(z * 0.0028) * 35;
  const distFromCenter = Math.abs(x - valleyCenter);

  // Smooth U-shaped canyon floor transitioning into steep terraced canyon walls
  const floorNoise =
    Math.sin(x * 0.025) * Math.cos(z * 0.025) * 3.5 +
    Math.sin(x * 0.07 + z * 0.05) * 1.4;

  if (distFromCenter < 72) {
    return Math.max(-2, floorNoise);
  }

  const wallT = Math.min(1, (distFromCenter - 72) / 150);
  const smoothWall = wallT * wallT * (3 - 2 * wallT);

  // Terraced strata plateaus for authentic desert canyon look
  const rawWall = smoothWall * 92;
  const strata = Math.floor(rawWall / 14) * 14 + ((rawWall % 14) / 14) ** 2 * 14;
  const ridgeDetail =
    Math.sin(x * 0.035 + z * 0.022) * 9 * wallT +
    Math.cos(x * 0.015 - z * 0.04) * 11 * wallT;

  // Outer perimeter mountains so world feels continuous into the horizon haze
  const radial = Math.hypot(x, z);
  const rimBoost = radial > 320 ? Math.min(70, (radial - 320) * 0.45) : 0;

  return floorNoise + strata + ridgeDetail + rimBoost;
}

/**
 * Builds the 3D canyon valley terrain, desert mesas/spires (InstancedMesh),
 * canyon river glint strip, and sunset horizon dome.
 */
export function buildCanyonEnvironment(scene: THREE.Scene, enableShadows: boolean): void {
  // Sunset desert canyon atmospheric fog + sky background
  const fogColor = new THREE.Color('#1c2434');
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(fogColor, 0.00215);

  // Sky hemisphere dome with warm sunset horizon blending into deep cobalt zenith
  const skyGeo = new THREE.SphereGeometry(760, 24, 16);
  const skyPos = skyGeo.attributes.position;
  const skyColors = new Float32Array(skyPos.count * 3);
  const cZenith = new THREE.Color('#0c1324');
  const cMid = new THREE.Color('#1f2c44');
  const cHorizon = new THREE.Color('#9c563a');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < skyPos.count; i++) {
    const y = skyPos.getY(i);
    const h = THREE.MathUtils.clamp((y + 60) / 560, 0, 1);
    if (h < 0.25) {
      tmpColor.lerpColors(cHorizon, cMid, h / 0.25);
    } else {
      tmpColor.lerpColors(cMid, cZenith, (h - 0.25) / 0.75);
    }
    skyColors[i * 3] = tmpColor.r;
    skyColors[i * 3 + 1] = tmpColor.g;
    skyColors[i * 3 + 2] = tmpColor.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Warm low-angle canyon sun + cool zenith / terracotta ground hemisphere fill
  const hemiLight = new THREE.HemisphereLight('#8cb8e8', '#6b3e2e', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffd19c', 2.4);
  sunLight.position.set(160, 175, -190);
  if (enableShadows) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 550;
    sunLight.shadow.camera.left = -180;
    sunLight.shadow.camera.right = 180;
    sunLight.shadow.camera.top = 180;
    sunLight.shadow.camera.bottom = -180;
    sunLight.shadow.bias = -0.0005;
  }
  scene.add(sunLight);

  // Subtle rim bounce light from opposite canyon face
  const bounceLight = new THREE.DirectionalLight('#6495ed', 0.55);
  bounceLight.position.set(-140, 80, 150);
  scene.add(bounceLight);

  // Sculpted canyon terrain heightfield
  const terrainSize = 1040;
  const segments = 92;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segments, segments);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cFloor = new THREE.Color('#3b302a');
  const cSand = new THREE.Color('#7a533c');
  const cOchre = new THREE.Color('#a66341');
  const cMesaTop = new THREE.Color('#c27d52');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getCanyonHeight(x, z);
    pos.setY(i, y);

    if (y < 6) {
      tmpColor.lerpColors(cFloor, cSand, THREE.MathUtils.clamp((y + 2) / 8, 0, 1));
    } else if (y < 38) {
      const band = (Math.sin(y * 0.42) + 1) * 0.5;
      tmpColor.lerpColors(cSand, cOchre, THREE.MathUtils.clamp((y - 6) / 32, 0, 1) * 0.75 + band * 0.25);
    } else {
      tmpColor.lerpColors(cOchre, cMesaTop, THREE.MathUtils.clamp((y - 38) / 55, 0, 1));
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  if (enableShadows) {
    terrainMesh.receiveShadow = true;
  }
  scene.add(terrainMesh);

  // Subtle dark-slate canyon river bed at valley bottom for spatial speed perception
  const riverGeo = new THREE.PlaneGeometry(22, terrainSize * 0.9, 1, 48);
  riverGeo.rotateX(-Math.PI / 2);
  const rPos = riverGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const z = rPos.getZ(i);
    const cx = Math.sin(z * 0.0065) * 65 + Math.cos(z * 0.0028) * 35;
    rPos.setX(i, rPos.getX(i) + cx);
    rPos.setY(i, -0.4);
  }
  riverGeo.computeVertexNormals();
  const riverMat = new THREE.MeshStandardMaterial({
    color: '#1b384c',
    roughness: 0.22,
    metalness: 0.65,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  scene.add(riverMesh);

  // Instanced sandstone monolith spires along the canyon edges
  const spireGeo = new THREE.CylinderGeometry(3.2, 8.5, 34, 6);
  const spireMat = new THREE.MeshStandardMaterial({
    color: '#8f553b',
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const spireCount = 58;
  const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
  const dummy = new THREE.Object3D();

  let placed = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  while (placed < spireCount) {
    const z = (rand() - 0.5) * 760;
    const valleyCenter = Math.sin(z * 0.0065) * 65 + Math.cos(z * 0.0028) * 35;
    const side = placed % 2 === 0 ? 1 : -1;
    const offset = 88 + rand() * 145;
    const x = valleyCenter + side * offset;
    const y = getCanyonHeight(x, z);

    const sx = 0.8 + rand() * 1.9;
    const sy = 0.7 + rand() * 1.7;
    const sz = 0.8 + rand() * 1.9;

    dummy.position.set(x, y + 10 * sy, z);
    dummy.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.12);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    spires.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  spires.instanceMatrix.needsUpdate = true;
  scene.add(spires);
}

/**
 * Constructs a composite 11-part 3D attack helicopter gunship (THREE.Group)
 * facing local -Z so standard Three.js forward motion & lookAt work seamlessly.
 */
export function createHelicopterModel(
  variant: 'player' | 'enemy' | 'ace',
  enableShadows: boolean
): HelicopterRig {
  const root = new THREE.Group();

  const hullColor =
    variant === 'player' ? '#2c3642' : variant === 'ace' ? '#241c24' : '#4f2b2b';
  const accentColor =
    variant === 'player' ? '#f59e0b' : variant === 'ace' ? '#fb7185' : '#ef4444';
  const metalColor = '#475569';

  const hullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    roughness: 0.44,
    metalness: 0.58,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.35,
    metalness: 0.45,
    emissive: variant === 'player' ? '#78350f' : '#7f1d1d',
    emissiveIntensity: 0.25,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: metalColor,
    roughness: 0.35,
    metalness: 0.82,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: variant === 'player' ? '#38bdf8' : '#f97316',
    roughness: 0.12,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: variant === 'player' ? '#0c4a6e' : '#7c2d12',
    emissiveIntensity: 0.35,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.5,
    metalness: 0.4,
  });

  const scale = variant === 'ace' ? 1.28 : 1.0;
  root.scale.setScalar(scale);

  // 1. Armored main fuselage body
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.45, 5.2), hullMat);
  body.position.set(0, 0.1, 0);
  root.add(body);

  // 2. Tapered nose cone facing -Z
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.5, 4), hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.rotation.y = Math.PI / 4;
  nose.scale.set(1.05, 1, 0.72);
  nose.position.set(0, -0.02, -3.7);
  root.add(nose);

  // 3. Tinted armored cockpit canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.82, 2.75), canopyMat);
  canopy.position.set(0, 0.78, -1.35);
  canopy.rotation.x = 0.2;
  root.add(canopy);

  // 4. Side engine nacelles + squadron accent stripes
  [-1.25, 1.25].forEach((side) => {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.9, 8), darkMetalMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(side, 0.55, 0.45);
    root.add(nacelle);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 3.1), accentMat);
    stripe.position.set(side * 0.9, 0.1, -0.2);
    root.add(stripe);
  });

  // 5. Stub weapon wings + rocket/missile pods
  const wings = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 1.35), hullMat);
  wings.position.set(0, -0.1, -0.2);
  root.add(wings);

  [-2.35, 2.35].forEach((x) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.75, 8), darkMetalMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(x, -0.45, -0.35);
    root.add(pod);

    const podTip = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.18, 8), accentMat);
    podTip.rotation.x = Math.PI / 2;
    podTip.position.set(x, -0.45, -1.24);
    root.add(podTip);
  });

  // 6. Chin-mounted 30mm Vulcan rotary cannon turret
  const turretBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.45, 8), darkMetalMat);
  turretBase.position.set(0, -0.82, -2.55);
  root.add(turretBase);

  const vulcanBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.1, 8), darkMetalMat);
  vulcanBarrel.rotation.x = Math.PI / 2;
  vulcanBarrel.position.set(0, -0.92, -3.55);
  root.add(vulcanBarrel);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, -0.92, -4.7);
  root.add(muzzlePoint);

  // 7. Tail boom + vertical tail fin + horizontal stabilizer
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 6.2), hullMat);
  tailBoom.position.set(0, 0.28, 5.2);
  root.add(tailBoom);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.25, 1.25), accentMat);
  tailFin.position.set(0, 1.15, 7.9);
  tailFin.rotation.x = -0.22;
  root.add(tailFin);

  const tailHoriz = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.75), hullMat);
  tailHoriz.position.set(0, 0.45, 7.55);
  root.add(tailHoriz);

  // 8. Heavy landing skids
  [-1.05, 1.05].forEach((x) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 6), darkMetalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(x, -1.25, -0.2);
    root.add(skid);

    [-1.1, 1.1].forEach((z) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), darkMetalMat);
      strut.position.set(x * 0.85, -0.85, z);
      strut.rotation.z = x > 0 ? -0.35 : 0.35;
      root.add(strut);
    });
  });

  // 9. Rotor mast + 4-blade main rotor group
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.95, 8), darkMetalMat);
  mast.position.set(0, 1.32, -0.1);
  root.add(mast);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.82, -0.1);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.22, 8), darkMetalMat);
  mainRotor.add(hub);

  for (let i = 0; i < 4; i++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.y = (i * Math.PI) / 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 5.4), bladeMat);
    blade.position.set(0, 0, 2.85);
    bladeHolder.add(blade);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.055, 0.42), accentMat);
    tip.position.set(0, 0, 5.35);
    bladeHolder.add(tip);
    mainRotor.add(bladeHolder);
  }
  root.add(mainRotor);

  // 10. Tail anti-torque rotor group
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.34, 1.35, 8.05);
  for (let i = 0; i < 2; i++) {
    const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.75, 0.18), bladeMat);
    tBlade.rotation.x = (i * Math.PI) / 2;
    tailRotor.add(tBlade);
  }
  root.add(tailRotor);

  if (enableShadows) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
      }
    });
  }

  return { root, mainRotor, tailRotor, muzzlePoint };
}
