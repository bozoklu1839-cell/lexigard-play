import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  Flame,
  GraduationCap,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { gunshipAudio } from './gunship/gunshipAudio';
import {
  buildCanyonEnvironment,
  createHelicopterModel,
  getCanyonHeight,
  HelicopterRig,
} from './gunship/sceneBuilder';
import {
  CombatHudState,
  getUpgradeCost,
  GUNSHIP_UPGRADE_CATALOG,
  GunshipProgress,
  GunshipScreen,
  loadGunshipProgress,
  saveGunshipProgress,
  TargetReticleHud,
  TrainingStageInfo,
  UpgradeKey,
} from './gunship/types';

interface MassiveGunshipGameProps {
  muted: boolean;
  onToggleMute: () => void;
  onBackToStudio: () => void;
  initialScreen?: 'MENU' | 'TRAINING' | 'COMBAT';
  onBestScoreChanged?: (best: number) => void;
}

interface EnemyEntity {
  id: number;
  rig: HelicopterRig;
  hp: number;
  maxHp: number;
  isAce: boolean;
  orbitAngle: number;
  orbitRadius: number;
  cruiseAlt: number;
  speed: number;
  fireCooldown: number;
  missileCooldown: number;
  strafeDir: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  fromPlayer: boolean;
}

interface MissileEntity {
  mesh: THREE.Group;
  vel: THREE.Vector3;
  speed: number;
  life: number;
  damage: number;
  fromPlayer: boolean;
  targetEnemyId: number | null;
  decoyed: boolean;
  smokeTimer: number;
}

interface FlareEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface FxParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  growSpeed: number;
}

const INITIAL_HUD: CombatHudState = {
  hp: 100,
  maxHp: 100,
  vulcanHeat: 0,
  vulcanOverheated: false,
  missiles: 6,
  maxMissiles: 6,
  missileReloadPct: 100,
  flares: 4,
  maxFlares: 4,
  flareCooldownPct: 100,
  score: 0,
  creditsEarned: 0,
  wave: 1,
  enemiesRemaining: 0,
  kills: 0,
  altitude: 42,
  speedKts: 0,
  incomingMissileWarning: false,
  incomingMissileDist: 0,
  lockedTargetId: null,
  hitFlash: false,
  damageFlash: false,
  bannerText: null,
  reticles: [],
  training: null,
};

export function MassiveGunshipGame({
  muted,
  onToggleMute,
  onBackToStudio,
  initialScreen = 'MENU',
  onBestScoreChanged,
}: MassiveGunshipGameProps) {
  const [screen, setScreen] = useState<GunshipScreen>(initialScreen);
  const [progress, setProgress] = useState<GunshipProgress>(() => loadGunshipProgress());
  const [hud, setHud] = useState<CombatHudState>(INITIAL_HUD);
  const [contextLost, setContextLost] = useState(false);
  const [showControlsHint, setShowControlsHint] = useState(true);
  const [lastSummary, setLastSummary] = useState({
    score: 0,
    wave: 1,
    kills: 0,
    creditsEarned: 0,
    isNewBest: false,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<GunshipScreen>(screen);
  const progressRef = useRef<GunshipProgress>(progress);
  const onBestChangedRef = useRef(onBestScoreChanged);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    onBestChangedRef.current = onBestScoreChanged;
  }, [onBestScoreChanged]);

  useEffect(() => {
    gunshipAudio.setMuted(muted);
  }, [muted]);

  // Shared live input state read by the Three.js loop
  const inputRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    fireVulcan: false,
    fireMissileQueued: false,
    fireFlareQueued: false,
    pointerAimX: 0, // -1..1 subtle yaw assist while holding mouse button
    pointerAimY: 0,
    pointerActive: false,
  });

  // Command bridge from React buttons into the active Three.js engine
  const engineActionsRef = useRef<{
    startCombat: () => void;
    startTraining: () => void;
    returnToMenu: () => void;
  }>({
    startCombat: () => {},
    startTraining: () => {},
    returnToMenu: () => {},
  });

  const updateProgress = useCallback((updater: (prev: GunshipProgress) => GunshipProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveGunshipProgress(next);
      progressRef.current = next;
      if (next.bestScore > prev.bestScore) {
        onBestChangedRef.current?.(next.bestScore);
      }
      return next;
    });
  }, []);

  const handleBuyUpgrade = useCallback(
    (key: UpgradeKey) => {
      const item = GUNSHIP_UPGRADE_CATALOG.find((u) => u.key === key);
      if (!item) return;
      const curLvl = progressRef.current.upgrades[key];
      if (curLvl >= item.maxLevel) return;
      const cost = getUpgradeCost(item, curLvl);
      if (progressRef.current.credits < cost) return;

      gunshipAudio.playUpgrade();
      updateProgress((prev) => ({
        ...prev,
        credits: prev.credits - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: prev.upgrades[key] + 1,
        },
      }));
    },
    [updateProgress]
  );

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current !== 'COMBAT' && screenRef.current !== 'TRAINING') return;
      const code = e.code;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = true;
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = true;
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = true;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = true;
      if (code === 'KeyE' || code === 'KeyR') inputRef.current.up = true;
      if (code === 'KeyQ' || code === 'KeyC') inputRef.current.down = true;
      if (code === 'Space') inputRef.current.fireVulcan = true;
      if (code === 'KeyF' || code === 'Enter') inputRef.current.fireMissileQueued = true;
      if (code === 'KeyX' || code === 'ShiftLeft' || code === 'ShiftRight') {
        inputRef.current.fireFlareQueued = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') inputRef.current.forward = false;
      if (code === 'KeyS' || code === 'ArrowDown') inputRef.current.backward = false;
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.right = false;
      if (code === 'KeyE' || code === 'KeyR') inputRef.current.up = false;
      if (code === 'KeyQ' || code === 'KeyC') inputRef.current.down = false;
      if (code === 'Space') inputRef.current.fireVulcan = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main Three.js 3D Engine Lifecycle
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL cleanly and configure performance tiers
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    let isSoftwareGl = false;
    if (probeGl) {
      const dbg = (probeGl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String((probeGl as WebGLRenderingContext).getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : '';
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();

    // Physically based IBL reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      1100
    );

    // Build canyon terrain, monolith spires, river bed, and sky dome
    buildCanyonEnvironment(scene, !isSoftwareGl);

    // Player attack helicopter
    const playerRig = createHelicopterModel('player', !isSoftwareGl);
    scene.add(playerRig.root);

    // Reusable projectile / missile / flare / FX geometries & materials
    const playerTracerGeo = new THREE.BoxGeometry(0.18, 0.18, 2.9);
    const playerTracerMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    const enemyTracerGeo = new THREE.BoxGeometry(0.24, 0.24, 2.6);
    const enemyTracerMat = new THREE.MeshBasicMaterial({ color: '#fb7185' });

    const missileBodyGeo = new THREE.CylinderGeometry(0.14, 0.14, 2.2, 6);
    missileBodyGeo.rotateX(Math.PI / 2);
    const missileTipGeo = new THREE.ConeGeometry(0.16, 0.55, 6);
    missileTipGeo.rotateX(-Math.PI / 2);
    const playerMissileMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.35,
      metalness: 0.7,
    });
    const enemyMissileMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.35,
      metalness: 0.5,
      emissive: '#991b1b',
      emissiveIntensity: 0.6,
    });
    const missileFlameGeo = new THREE.SphereGeometry(0.24, 6, 6);
    const missileFlameMat = new THREE.MeshBasicMaterial({ color: '#fb923c' });

    const flareGeo = new THREE.SphereGeometry(0.42, 6, 6);
    const flareMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

    const explosionGeo = new THREE.IcosahedronGeometry(1.1, 1);
    const smokeGeo = new THREE.DodecahedronGeometry(0.65, 0);

    // Mutable simulation state
    const enemies: EnemyEntity[] = [];
    const projectiles: ProjectileEntity[] = [];
    const missiles: MissileEntity[] = [];
    const flares: FlareEntity[] = [];
    const particles: FxParticle[] = [];

    let nextEnemyId = 1;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const sim = {
      // Player kinematics
      pos: new THREE.Vector3(0, 44, 20),
      vel: new THREE.Vector3(0, 0, 0),
      yaw: 0,
      pitch: 0,
      roll: 0,
      // Combat state
      hp: 100,
      maxHp: 100,
      vulcanHeat: 0,
      vulcanOverheated: false,
      vulcanTimer: 0,
      missiles: 6,
      maxMissiles: 6,
      missileReloadTimer: 0,
      flares: 4,
      maxFlares: 4,
      flareCooldown: 0,
      score: 0,
      creditsEarned: 0,
      wave: 1,
      kills: 0,
      waveClearDelay: 0,
      // Targeting
      lockTargetId: null as number | null,
      lockProgress: 0,
      // Feedback timers
      hitFlashTimer: 0,
      damageFlashTimer: 0,
      shakeIntensity: 0,
      bannerText: null as string | null,
      bannerTimer: 0,
      // Showcase camera angle for MENU / HANGAR
      orbitTime: 0,
      // Flight Training state
      trainingStep: 0, // 0: move, 1: vulcan kill, 2: missile kill, 3: flare dodge
      trainingDistMoved: 0,
      trainingStepDoneTimer: 0,
      trainingEnemyMissileFired: false,
      trainingCompletedFlag: false,
    };

    // Pre-allocated scratch objects (zero GC churn inside tick)
    const vForward = new THREE.Vector3();
    const vRight = new THREE.Vector3();
    const vTmp = new THREE.Vector3();
    const vTmp2 = new THREE.Vector3();
    const vCamTarget = new THREE.Vector3();
    const vCamLook = new THREE.Vector3();
    const vProj = new THREE.Vector3();

    const clearDynamicEntities = () => {
      for (const e of enemies) scene.remove(e.rig.root);
      enemies.length = 0;
      for (const p of projectiles) scene.remove(p.mesh);
      projectiles.length = 0;
      for (const m of missiles) scene.remove(m.mesh);
      missiles.length = 0;
      for (const f of flares) scene.remove(f.mesh);
      flares.length = 0;
      for (const pt of particles) {
        scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
      }
      particles.length = 0;
    };

    const spawnExplosion = (pos: THREE.Vector3, large: boolean) => {
      const count = large ? 16 : 7;
      for (let i = 0; i < count; i++) {
        const isFire = i < count * 0.65;
        const mat = new THREE.MeshBasicMaterial({
          color: isFire ? (i % 2 === 0 ? '#fb923c' : '#fde047') : '#475569',
          transparent: true,
          opacity: isFire ? 0.95 : 0.72,
        });
        const mesh = new THREE.Mesh(isFire ? explosionGeo : smokeGeo, mat);
        mesh.position.copy(pos);
        const s = large ? 0.9 + Math.random() * 1.4 : 0.4 + Math.random() * 0.5;
        mesh.scale.setScalar(s);
        scene.add(mesh);

        const speed = (large ? 22 : 10) * (0.4 + Math.random() * 0.8);
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI;
        particles.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(theta) * Math.cos(phi) * speed,
            Math.sin(phi) * speed + (isFire ? 4 : 8),
            Math.sin(theta) * Math.cos(phi) * speed
          ),
          life: large ? 0.65 + Math.random() * 0.45 : 0.35 + Math.random() * 0.25,
          maxLife: large ? 1.1 : 0.6,
          growSpeed: large ? 3.2 : 1.8,
        });
      }
    };

    const spawnSmokePuff = (pos: THREE.Vector3, color = '#cbd5e1', scale = 0.45) => {
      if (particles.length > 130) return;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.position.copy(pos);
      mesh.scale.setScalar(scale);
      scene.add(mesh);
      particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2, 1.5, (Math.random() - 0.5) * 2),
        life: 0.48,
        maxLife: 0.48,
        growSpeed: 1.4,
      });
    };

    const spawnEnemy = (isAce: boolean, angleOffset: number, dist: number, customHp?: number) => {
      const rig = createHelicopterModel(isAce ? 'ace' : 'enemy', !isSoftwareGl);
      const px = sim.pos.x + Math.sin(angleOffset) * dist;
      const pz = sim.pos.z - Math.cos(angleOffset) * dist;
      const clampedX = THREE.MathUtils.clamp(px, -210, 210);
      const clampedZ = THREE.MathUtils.clamp(pz, -230, 230);
      const ground = getCanyonHeight(clampedX, clampedZ);
      const alt = Math.max(ground + 22, 38 + Math.random() * 24);
      rig.root.position.set(clampedX, alt, clampedZ);
      scene.add(rig.root);

      const baseHp = customHp ?? (isAce ? 185 + sim.wave * 22 : 76 + sim.wave * 14);
      enemies.push({
        id: nextEnemyId++,
        rig,
        hp: baseHp,
        maxHp: baseHp,
        isAce,
        orbitAngle: angleOffset,
        orbitRadius: 68 + Math.random() * 44,
        cruiseAlt: alt,
        speed: isAce ? 21 : 25 + Math.min(12, sim.wave * 1.4),
        fireCooldown: 1.5 + Math.random() * 1.8,
        missileCooldown: isAce ? 5.5 : 8.5 + Math.random() * 4.5,
        strafeDir: Math.random() > 0.5 ? 1 : -1,
      });
    };

    const spawnWave = (waveNum: number) => {
      const count = Math.min(7, 2 + waveNum);
      const hasAce = waveNum % 3 === 0;
      for (let i = 0; i < count; i++) {
        const isAce = hasAce && i === 0;
        const ang = (i / count) * Math.PI * 1.4 - Math.PI * 0.7;
        spawnEnemy(isAce, ang, 130 + (i % 2) * 38);
      }
      sim.bannerText = hasAce
        ? `DALGA ${waveNum} · AĞIR TAARRUZ LİDERİ TESPİT EDİLDİ`
        : `DALGA ${waveNum} · ${count} DÜŞMAN HELİKOPTERİ`;
      sim.bannerTimer = 3.2;
    };

    const spawnMissile = (
      origin: THREE.Vector3,
      dir: THREE.Vector3,
      fromPlayer: boolean,
      targetEnemyId: number | null
    ) => {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(missileBodyGeo, fromPlayer ? playerMissileMat : enemyMissileMat);
      const tip = new THREE.Mesh(missileTipGeo, fromPlayer ? playerMissileMat : enemyMissileMat);
      tip.position.set(0, 0, -1.35);
      const flame = new THREE.Mesh(missileFlameGeo, missileFlameMat);
      flame.position.set(0, 0, 1.25);
      grp.add(body, tip, flame);
      grp.position.copy(origin);
      vTmp.copy(origin).add(dir);
      grp.lookAt(vTmp);
      scene.add(grp);

      const mLvl = progressRef.current.upgrades.missile;
      const spd = fromPlayer ? 132 + mLvl * 8 : 76;
      missiles.push({
        mesh: grp,
        vel: dir.clone().normalize().multiplyScalar(spd),
        speed: spd,
        life: fromPlayer ? 4.8 : 6.4,
        damage: fromPlayer ? 92 + mLvl * 26 : 24,
        fromPlayer,
        targetEnemyId,
        decoyed: false,
        smokeTimer: 0,
      });
    };

    const initPlayerStats = () => {
      const up = progressRef.current.upgrades;
      sim.pos.set(0, 44, 30);
      sim.vel.set(0, 0, 0);
      sim.yaw = 0;
      sim.pitch = 0;
      sim.roll = 0;

      sim.maxHp = 100 + (up.armor - 1) * 35;
      sim.hp = sim.maxHp;
      sim.vulcanHeat = 0;
      sim.vulcanOverheated = false;
      sim.vulcanTimer = 0;
      sim.maxMissiles = 4 + up.missile * 2;
      sim.missiles = sim.maxMissiles;
      sim.missileReloadTimer = 0;
      sim.maxFlares = 3 + up.flare;
      sim.flares = sim.maxFlares;
      sim.flareCooldown = 0;
      sim.score = 0;
      sim.creditsEarned = 0;
      sim.wave = 1;
      sim.kills = 0;
      sim.waveClearDelay = 0;
      sim.lockTargetId = null;
      sim.lockProgress = 0;
      sim.hitFlashTimer = 0;
      sim.damageFlashTimer = 0;
      sim.shakeIntensity = 0;
      sim.bannerText = null;
      sim.bannerTimer = 0;
    };

    const startCombatSession = () => {
      clearDynamicEntities();
      initPlayerStats();
      screenRef.current = 'COMBAT';
      setScreen('COMBAT');
      spawnWave(1);
    };

    const startTrainingSession = () => {
      clearDynamicEntities();
      initPlayerStats();
      sim.trainingStep = 0;
      sim.trainingDistMoved = 0;
      sim.trainingStepDoneTimer = 0;
      sim.trainingEnemyMissileFired = false;
      sim.trainingCompletedFlag = false;
      sim.bannerText = 'UÇUŞ EĞİTİMİ · KANYON VADİSİ TEST SAHASI';
      sim.bannerTimer = 3.0;
      screenRef.current = 'TRAINING';
      setScreen('TRAINING');
    };

    const returnToMenuSession = () => {
      clearDynamicEntities();
      initPlayerStats();
      sim.pos.set(0, 46, 10);
      screenRef.current = 'MENU';
      setScreen('MENU');
    };

    engineActionsRef.current = {
      startCombat: startCombatSession,
      startTraining: startTrainingSession,
      returnToMenu: returnToMenuSession,
    };

    // Launch initial mode if requested directly from Studio Portal
    if (screenRef.current === 'COMBAT') {
      startCombatSession();
    } else if (screenRef.current === 'TRAINING') {
      startTrainingSession();
    }

    const triggerGameOver = () => {
      gunshipAudio.playExplosion(true);
      const prevBest = progressRef.current.bestScore;
      const isNewBest = sim.score > prevBest;
      setLastSummary({
        score: sim.score,
        wave: sim.wave,
        kills: sim.kills,
        creditsEarned: sim.creditsEarned,
        isNewBest,
      });

      updateProgress((prev) => ({
        ...prev,
        credits: prev.credits + sim.creditsEarned,
        bestScore: Math.max(prev.bestScore, sim.score),
        bestWave: Math.max(prev.bestWave, sim.wave),
        totalKills: prev.totalKills + sim.kills,
      }));

      screenRef.current = 'GAME_OVER';
      setScreen('GAME_OVER');
    };

    const damageEnemy = (enemyIndex: number, amount: number, wasMissile: boolean) => {
      const enemy = enemies[enemyIndex];
      if (!enemy) return;
      enemy.hp -= amount;
      sim.hitFlashTimer = 0.14;
      gunshipAudio.playHitMarker();

      if (enemy.hp <= 0) {
        spawnExplosion(enemy.rig.root.position, true);
        gunshipAudio.playExplosion(true);
        scene.remove(enemy.rig.root);
        enemies.splice(enemyIndex, 1);
        sim.kills += 1;
        sim.shakeIntensity = Math.max(sim.shakeIntensity, 0.55);

        if (screenRef.current === 'COMBAT') {
          const pts = (enemy.isAce ? 450 : 180) + sim.wave * 35 + (wasMissile ? 40 : 0);
          const cred = enemy.isAce ? 110 : 45;
          sim.score += pts;
          sim.creditsEarned += cred;
        } else if (screenRef.current === 'TRAINING') {
          if (sim.trainingStep === 1 && !wasMissile) {
            sim.trainingStepDoneTimer = 0.9;
          } else if (sim.trainingStep === 2 && wasMissile) {
            sim.trainingStepDoneTimer = 0.9;
          }
        }
      } else {
        spawnExplosion(enemy.rig.root.position, false);
      }
    };

    const getTrainingHud = (): TrainingStageInfo | null => {
      if (screenRef.current !== 'TRAINING') return null;
      if (sim.trainingStep === 0) {
        const pct = Math.min(100, Math.round((sim.trainingDistMoved / 55) * 100));
        return {
          stepIndex: 0,
          title: 'Adım 1/4 · Uçuş Manevrası',
          instruction: 'W/A/S/D veya yön tuşlarıyla kanyon içinde uçuş yap ve irtifa kontrolünü test et (E/Q).',
          progressLabel: `%${pct}`,
          completed: pct >= 100,
        };
      }
      if (sim.trainingStep === 1) {
        return {
          stepIndex: 1,
          title: 'Adım 2/4 · 30mm Vulcan Topu',
          instruction: 'Boşluk (Space) veya Sol Tık ile döner namlulu topu ateşleyerek eğitim hedefini vur.',
          progressLabel: enemies.length === 0 ? 'İmha Edildi' : 'Hedef Aktif',
          completed: enemies.length === 0,
        };
      }
      if (sim.trainingStep === 2) {
        return {
          stepIndex: 2,
          title: 'Adım 3/4 · Güdümlü Füze Kilidi',
          instruction: 'Hedefi nişangahta tutup radar kilitlenince F tuşu veya Sağ Tık ile güdümlü füze fırlat.',
          progressLabel: sim.lockProgress >= 1 ? 'KİLİTLENDİ — ATEŞLE (F)' : `Kilitleniyor %${Math.round(sim.lockProgress * 100)}`,
          completed: enemies.length === 0,
        };
      }
      return {
        stepIndex: 3,
        title: 'Adım 4/4 · Flare Savunması',
        instruction: 'Sana doğru gelen düşman füzesini saptırmak için X veya Shift tuşuyla Flare bırak!',
        progressLabel: sim.trainingCompletedFlag ? 'Eğitim Tamamlandı!' : 'Gelen Füzeyi Savuştur',
        completed: sim.trainingCompletedFlag,
      };
    };

    // Frame loop with software-WebGL pacing guard
    let prevTime = performance.now();
    let hudSyncAcc = 0;

    const afterDraw = (fn: () => void) => {
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              timerId = window.setTimeout(fn, 80);
            } else {
              timerId = window.setTimeout(poll, 16);
            }
          };
          timerId = window.setTimeout(poll, 16);
          return;
        }
      }
      timerId = window.setTimeout(fn, 80);
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const mode = screenRef.current;

      // Always spin player rotors smoothly
      playerRig.mainRotor.rotation.y += dt * 26;
      playerRig.tailRotor.rotation.x += dt * 34;

      // MENU / HANGAR / GAME_OVER scenic showcase mode
      if (mode === 'MENU' || mode === 'HANGAR' || mode === 'GAME_OVER') {
        sim.orbitTime += dt;
        playerRig.root.position.set(
          0,
          46 + Math.sin(sim.orbitTime * 1.4) * 0.9,
          10
        );
        playerRig.root.rotation.set(
          Math.sin(sim.orbitTime * 0.9) * 0.04,
          mode === 'HANGAR' ? sim.orbitTime * 0.45 : Math.sin(sim.orbitTime * 0.35) * 0.16,
          Math.cos(sim.orbitTime * 1.1) * 0.06
        );

        if (mode === 'HANGAR') {
          const camX = Math.sin(sim.orbitTime * 0.25) * 14.5;
          const camZ = 10 + Math.cos(sim.orbitTime * 0.25) * 14.5;
          vCamTarget.set(camX + 2.5, 49.5, camZ);
          camera.position.lerp(vCamTarget, 1 - Math.exp(-4 * dt));
          camera.lookAt(2.2, 46.2, 10);
        } else {
          const camX = Math.sin(sim.orbitTime * 0.16) * 26;
          const camZ = 10 + Math.cos(sim.orbitTime * 0.16) * 24;
          vCamTarget.set(camX, 53 + Math.sin(sim.orbitTime * 0.4) * 2.5, camZ);
          camera.position.lerp(vCamTarget, 1 - Math.exp(-3 * dt));
          camera.lookAt(0, 44.5, 10);
        }

        renderer.render(scene, camera);
        scheduleNext();
        return;
      }

      // --- ACTIVE FLIGHT: COMBAT or TRAINING ---
      const inp = inputRef.current;
      const up = progressRef.current.upgrades;

      // 1. Flight controls & helicopter physics
      const yawInput =
        (inp.left ? 1 : 0) -
        (inp.right ? 1 : 0) +
        (inp.pointerActive ? -inp.pointerAimX * 0.85 : 0);
      sim.yaw += yawInput * 1.75 * dt;

      const thrustInput = (inp.forward ? 1 : 0) - (inp.backward ? 1 : 0);
      const climbInput =
        (inp.up ? 1 : 0) -
        (inp.down ? 1 : 0) +
        (inp.pointerActive ? -inp.pointerAimY * 0.55 : 0);

      vForward.set(-Math.sin(sim.yaw), 0, -Math.cos(sim.yaw));
      vRight.set(Math.cos(sim.yaw), 0, -Math.sin(sim.yaw));

      const targetForwardSpeed = thrustInput > 0 ? 54 : thrustInput < 0 ? -24 : 10;
      const targetVertSpeed = climbInput * 28;

      const targetVx = vForward.x * targetForwardSpeed;
      const targetVz = vForward.z * targetForwardSpeed;

      sim.vel.x = THREE.MathUtils.damp(sim.vel.x, targetVx, 3.6, dt);
      sim.vel.z = THREE.MathUtils.damp(sim.vel.z, targetVz, 3.6, dt);
      sim.vel.y = THREE.MathUtils.damp(sim.vel.y, targetVertSpeed, 4.5, dt);

      const prevX = sim.pos.x;
      const prevZ = sim.pos.z;
      sim.pos.addScaledVector(sim.vel, dt);

      // Keep helicopter inside the dramatic canyon airspace & safely above terrain
      sim.pos.x = THREE.MathUtils.clamp(sim.pos.x, -260, 260);
      sim.pos.z = THREE.MathUtils.clamp(sim.pos.z, -270, 270);
      const floorH = getCanyonHeight(sim.pos.x, sim.pos.z) + 12;
      sim.pos.y = THREE.MathUtils.clamp(sim.pos.y, floorH, 128);

      if (mode === 'TRAINING' && sim.trainingStep === 0) {
        sim.trainingDistMoved += Math.hypot(sim.pos.x - prevX, sim.pos.z - prevZ);
        if (sim.trainingDistMoved >= 55 && sim.trainingStepDoneTimer <= 0) {
          sim.trainingStepDoneTimer = 0.6;
        }
      }

      // Smooth aerodynamic banking & nose pitch
      const targetPitch = -thrustInput * 0.24;
      const targetRoll = yawInput * 0.42;
      sim.pitch = THREE.MathUtils.damp(sim.pitch, targetPitch, 6.5, dt);
      sim.roll = THREE.MathUtils.damp(sim.roll, targetRoll, 6.5, dt);

      playerRig.root.position.copy(sim.pos);
      playerRig.root.rotation.order = 'YXZ';
      playerRig.root.rotation.set(sim.pitch, sim.yaw, sim.roll);

      // Chase camera with subtle combat recoil/explosion shake
      sim.shakeIntensity = Math.max(0, sim.shakeIntensity - dt * 2.2);
      const shakeX = (Math.random() - 0.5) * sim.shakeIntensity * 1.4;
      const shakeY = (Math.random() - 0.5) * sim.shakeIntensity * 1.4;

      vCamTarget
        .copy(sim.pos)
        .addScaledVector(vForward, -19.5)
        .add(vTmp.set(shakeX, 6.8 + shakeY, 0));
      camera.position.lerp(vCamTarget, 1 - Math.exp(-7.5 * dt));

      vCamLook.copy(sim.pos).addScaledVector(vForward, 36).add(vTmp.set(0, 1.2, 0));
      camera.lookAt(vCamLook);

      // 2. Radar lock-on acquisition
      const lockTimeSec = Math.max(0.55, 1.35 - (up.missile - 1) * 0.17);
      let bestTarget: EnemyEntity | null = null;
      let bestScore = Infinity;

      const reticles: TargetReticleHud[] = [];
      for (const e of enemies) {
        vProj.copy(e.rig.root.position).project(camera);
        const inFront = vProj.z < 1;
        const sx = (vProj.x * 0.5 + 0.5) * 100;
        const sy = (-vProj.y * 0.5 + 0.5) * 100;
        const dist = sim.pos.distanceTo(e.rig.root.position);

        if (inFront && sx >= 4 && sx <= 96 && sy >= 4 && sy <= 96) {
          const centerDist = Math.hypot(sx - 50, sy - 48);
          if (centerDist < 24 && dist < 290 && centerDist < bestScore) {
            bestScore = centerDist;
            bestTarget = e;
          }
          reticles.push({
            id: e.id,
            x: sx,
            y: sy,
            distance: Math.round(dist),
            hpRatio: Math.max(0, e.hp / e.maxHp),
            lockProgress: sim.lockTargetId === e.id ? sim.lockProgress : 0,
            isLocked: sim.lockTargetId === e.id && sim.lockProgress >= 1,
            isPrimary: false,
            isAce: e.isAce,
          });
        }
      }

      if (bestTarget) {
        if (sim.lockTargetId === bestTarget.id) {
          sim.lockProgress = Math.min(1, sim.lockProgress + dt / lockTimeSec);
        } else {
          sim.lockTargetId = bestTarget.id;
          sim.lockProgress = 0.12;
        }
        gunshipAudio.playLockBeep(sim.lockProgress >= 1);
        const foundRet = reticles.find((r) => r.id === bestTarget!.id);
        if (foundRet) {
          foundRet.isPrimary = true;
          foundRet.lockProgress = sim.lockProgress;
          foundRet.isLocked = sim.lockProgress >= 1;
        }
      } else {
        sim.lockTargetId = null;
        sim.lockProgress = 0;
      }

      // 3. Player Weapons: 30mm Vulcan Cannon
      const coolingRate = 28 * (1 + (up.vulcan - 1) * 0.14);
      const fireInterval = Math.max(0.058, 0.088 - (up.vulcan - 1) * 0.007);
      const vulcanDmg = 16 + up.vulcan * 4;

      sim.vulcanTimer = Math.max(0, sim.vulcanTimer - dt);
      if (inp.fireVulcan && !sim.vulcanOverheated) {
        if (sim.vulcanTimer <= 0) {
          sim.vulcanTimer = fireInterval;
          sim.vulcanHeat = Math.min(100, sim.vulcanHeat + 4.4);
          if (sim.vulcanHeat >= 100) {
            sim.vulcanOverheated = true;
          }

          playerRig.muzzlePoint.getWorldPosition(vTmp);
          // Slight smart-lead assist toward enemy near crosshair
          if (bestTarget && bestScore < 14) {
            vTmp2.copy(bestTarget.rig.root.position).sub(vTmp).normalize();
          } else {
            vTmp2.copy(vCamLook).sub(vTmp).normalize();
          }
          // Subtle rotary cannon spread
          vTmp2.x += (Math.random() - 0.5) * 0.025;
          vTmp2.y += (Math.random() - 0.5) * 0.025;
          vTmp2.z += (Math.random() - 0.5) * 0.025;
          vTmp2.normalize();

          const tracer = new THREE.Mesh(playerTracerGeo, playerTracerMat);
          tracer.position.copy(vTmp);
          tracer.lookAt(vTmp.clone().add(vTmp2));
          scene.add(tracer);

          projectiles.push({
            mesh: tracer,
            vel: vTmp2.clone().multiplyScalar(255),
            life: 1.4,
            damage: vulcanDmg,
            fromPlayer: true,
          });
          gunshipAudio.playVulcanShot();
        }
      } else {
        sim.vulcanHeat = Math.max(0, sim.vulcanHeat - coolingRate * dt);
        if (sim.vulcanOverheated && sim.vulcanHeat <= 22) {
          sim.vulcanOverheated = false;
        }
      }

      // 4. Player Weapons: Homing Missiles
      if (sim.missiles < sim.maxMissiles) {
        sim.missileReloadTimer += dt;
        const reloadDur = Math.max(3.4, 6.2 - (up.missile - 1) * 0.65);
        if (sim.missileReloadTimer >= reloadDur) {
          sim.missileReloadTimer = 0;
          sim.missiles += 1;
        }
      } else {
        sim.missileReloadTimer = 0;
      }

      if (inp.fireMissileQueued) {
        inp.fireMissileQueued = false;
        if (sim.missiles > 0) {
          sim.missiles -= 1;
          const lockedId = sim.lockProgress >= 0.75 ? sim.lockTargetId : null;
          const launchOrigin = sim.pos
            .clone()
            .addScaledVector(vRight, sim.missiles % 2 === 0 ? 2.4 : -2.4)
            .add(vTmp.set(0, -0.5, 0));
          const launchDir = vCamLook.clone().sub(launchOrigin).normalize();
          spawnMissile(launchOrigin, launchDir, true, lockedId);
          gunshipAudio.playMissileLaunch();
          sim.shakeIntensity = Math.max(sim.shakeIntensity, 0.22);
        }
      }

      // 5. Player Defense: Countermeasure Flares
      const flareRechargeSec = Math.max(3.6, 8.5 - (up.flare - 1) * 1.1);
      if (sim.flareCooldown > 0) {
        sim.flareCooldown = Math.max(0, sim.flareCooldown - dt);
      } else if (sim.flares < sim.maxFlares) {
        // Passive flare restock over time
        sim.flareCooldown = flareRechargeSec;
        sim.flares += 1;
      }

      if (inp.fireFlareQueued) {
        inp.fireFlareQueued = false;
        if (sim.flares > 0) {
          sim.flares -= 1;
          gunshipAudio.playFlarePop();
          for (let i = 0; i < 5; i++) {
            const fm = new THREE.Mesh(flareGeo, flareMat);
            fm.position.copy(sim.pos).addScaledVector(vForward, -3.5);
            scene.add(fm);
            flares.push({
              mesh: fm,
              vel: new THREE.Vector3(
                (Math.random() - 0.5) * 24 - vForward.x * 16,
                -4 - Math.random() * 8,
                (Math.random() - 0.5) * 24 - vForward.z * 16
              ),
              life: 2.3 + Math.random() * 0.5,
            });
          }

          // Decoy every active incoming enemy homing missile!
          let deflectedAny = false;
          for (const m of missiles) {
            if (!m.fromPlayer && !m.decoyed) {
              m.decoyed = true;
              deflectedAny = true;
              // Veer missile away harmlessly
              m.vel.x += (Math.random() > 0.5 ? 1 : -1) * 55;
              m.vel.y -= 28;
            }
          }

          if (deflectedAny) {
            sim.bannerText = 'FLARE ETKİLİ · FÜZE KİLİDİ KIRILDI';
            sim.bannerTimer = 2.0;
            if (mode === 'TRAINING' && sim.trainingStep === 3 && !sim.trainingCompletedFlag) {
              sim.trainingCompletedFlag = true;
              sim.trainingStepDoneTimer = 1.6;
              updateProgress((prev) => ({
                ...prev,
                trainingCompleted: true,
                credits: prev.credits + (prev.trainingCompleted ? 80 : 250),
              }));
            }
          }
        }
      }

      // 6. Enemy Helicopter AI
      for (const e of enemies) {
        e.rig.mainRotor.rotation.y += dt * 24;
        e.rig.tailRotor.rotation.x += dt * 32;

        // Patrol / orbit around the player in the canyon
        e.orbitAngle += (e.speed / Math.max(40, e.orbitRadius)) * e.strafeDir * dt;
        const desiredX = THREE.MathUtils.clamp(
          sim.pos.x + Math.sin(e.orbitAngle) * e.orbitRadius,
          -235,
          235
        );
        const desiredZ = THREE.MathUtils.clamp(
          sim.pos.z + Math.cos(e.orbitAngle) * e.orbitRadius,
          -235,
          235
        );
        const eGround = getCanyonHeight(desiredX, desiredZ) + 18;
        const desiredY = Math.max(eGround, e.cruiseAlt + Math.sin(now * 0.0014 + e.id) * 6);

        vTmp.set(desiredX, desiredY, desiredZ).sub(e.rig.root.position);
        const distToGoal = vTmp.length();
        if (distToGoal > 0.5) {
          vTmp.normalize().multiplyScalar(Math.min(distToGoal, e.speed * dt));
          e.rig.root.position.add(vTmp);
        }

        // Face player gunship
        vTmp.copy(sim.pos).sub(e.rig.root.position);
        const targetYaw = Math.atan2(-vTmp.x, -vTmp.z);
        e.rig.root.rotation.order = 'YXZ';
        e.rig.root.rotation.y = THREE.MathUtils.damp(e.rig.root.rotation.y, targetYaw, 3.5, dt);
        e.rig.root.rotation.z = Math.sin(now * 0.002 + e.id) * 0.14 * e.strafeDir;

        // Weapons logic (training enemies in step 1-2 don't overwhelm player)
        const playerDist = vTmp.length();
        if (mode === 'COMBAT') {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && playerDist < 230) {
            e.fireCooldown = e.isAce ? 1.05 : 1.7 + Math.random() * 0.9;
            e.rig.muzzlePoint.getWorldPosition(vTmp2);
            const aim = sim.pos
              .clone()
              .sub(vTmp2)
              .normalize();
            aim.x += (Math.random() - 0.5) * 0.09;
            aim.y += (Math.random() - 0.5) * 0.09;
            aim.z += (Math.random() - 0.5) * 0.09;
            aim.normalize();

            const tr = new THREE.Mesh(enemyTracerGeo, enemyTracerMat);
            tr.position.copy(vTmp2);
            tr.lookAt(vTmp2.clone().add(aim));
            scene.add(tr);
            projectiles.push({
              mesh: tr,
              vel: aim.multiplyScalar(145),
              life: 2.0,
              damage: e.isAce ? 10 : 6,
              fromPlayer: false,
            });
          }

          e.missileCooldown -= dt;
          if (e.missileCooldown <= 0 && playerDist < 245 && playerDist > 42) {
            e.missileCooldown = e.isAce ? 7.5 : 11.5 + Math.random() * 4.0;
            const origin = e.rig.root.position.clone().add(vTmp2.set(0, -0.8, 0));
            const dir = sim.pos.clone().sub(origin).normalize();
            spawnMissile(origin, dir, false, null);
          }
        }
      }

      // 7. Update Bullet Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.vel, dt);

        let hit = false;
        if (p.fromPlayer) {
          for (let ei = enemies.length - 1; ei >= 0; ei--) {
            const e = enemies[ei];
            const hitRadius = e.isAce ? 6.5 : 5.2;
            if (p.mesh.position.distanceTo(e.rig.root.position) < hitRadius) {
              damageEnemy(ei, p.damage, false);
              hit = true;
              break;
            }
          }
        } else {
          if (p.mesh.position.distanceTo(sim.pos) < 3.8) {
            hit = true;
            if (mode === 'COMBAT') {
              sim.hp = Math.max(0, sim.hp - p.damage);
              sim.damageFlashTimer = 0.2;
              sim.shakeIntensity = Math.max(sim.shakeIntensity, 0.3);
            }
          }
        }

        if (hit || p.life <= 0) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      // 8. Update Homing Missiles & Warning Radar
      let incomingWarning = false;
      let nearestIncomingDist = 999;

      for (let i = missiles.length - 1; i >= 0; i--) {
        const m = missiles[i];
        m.life -= dt;
        m.smokeTimer -= dt;
        if (m.smokeTimer <= 0) {
          m.smokeTimer = 0.045;
          spawnSmokePuff(m.mesh.position, m.fromPlayer ? '#e2e8f0' : '#fca5a5', 0.42);
        }

        if (m.fromPlayer && m.targetEnemyId !== null) {
          const target = enemies.find((e) => e.id === m.targetEnemyId);
          if (target) {
            vTmp.copy(target.rig.root.position).sub(m.mesh.position).normalize().multiplyScalar(m.speed);
            m.vel.lerp(vTmp, 1 - Math.exp(-6.2 * dt));
            m.vel.normalize().multiplyScalar(m.speed);
          }
        } else if (!m.fromPlayer && !m.decoyed) {
          incomingWarning = true;
          const d = m.mesh.position.distanceTo(sim.pos);
          if (d < nearestIncomingDist) nearestIncomingDist = d;
          vTmp.copy(sim.pos).sub(m.mesh.position).normalize().multiplyScalar(m.speed);
          m.vel.lerp(vTmp, 1 - Math.exp(-3.4 * dt));
          m.vel.normalize().multiplyScalar(m.speed);
        }

        m.mesh.position.addScaledVector(m.vel, dt);
        vTmp.copy(m.mesh.position).add(m.vel);
        m.mesh.lookAt(vTmp);

        let exploded = false;
        if (m.fromPlayer) {
          for (let ei = enemies.length - 1; ei >= 0; ei--) {
            const e = enemies[ei];
            if (m.mesh.position.distanceTo(e.rig.root.position) < 7.5) {
              damageEnemy(ei, m.damage, true);
              exploded = true;
              break;
            }
          }
        } else if (!m.decoyed && m.mesh.position.distanceTo(sim.pos) < 4.8) {
          exploded = true;
          spawnExplosion(sim.pos, false);
          gunshipAudio.playExplosion(false);
          sim.damageFlashTimer = 0.35;
          sim.shakeIntensity = Math.max(sim.shakeIntensity, 0.7);
          if (mode === 'COMBAT') {
            sim.hp = Math.max(0, sim.hp - m.damage);
          } else if (mode === 'TRAINING' && sim.trainingStep === 3) {
            // Re-fire training missile so player can practice flare again
            sim.trainingEnemyMissileFired = false;
            sim.bannerText = 'TEKRAR DENE: FÜZE GELİRKEN X TUŞUNA BAS!';
            sim.bannerTimer = 2.4;
          }
        }

        if (exploded || m.life <= 0) {
          if (!exploded && m.life <= 0) {
            spawnExplosion(m.mesh.position, false);
          }
          scene.remove(m.mesh);
          missiles.splice(i, 1);
        }
      }

      if (incomingWarning) {
        gunshipAudio.playMissileWarning();
      }

      // 9. Update Flares & FX Particles
      for (let i = flares.length - 1; i >= 0; i--) {
        const f = flares[i];
        f.life -= dt;
        f.vel.y -= 9.5 * dt;
        f.mesh.position.addScaledVector(f.vel, dt);
        if (Math.random() < 0.35) {
          spawnSmokePuff(f.mesh.position, '#fef9c3', 0.32);
        }
        if (f.life <= 0) {
          scene.remove(f.mesh);
          flares.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.scale.addScalar(pt.growSpeed * dt);
        const mat = pt.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (pt.life / pt.maxLife) * 0.85);
        if (pt.life <= 0) {
          scene.remove(pt.mesh);
          mat.dispose();
          particles.splice(i, 1);
        }
      }

      // 10. Wave Progression (Combat) or Step Progression (Training)
      if (mode === 'COMBAT') {
        if (sim.hp <= 0) {
          triggerGameOver();
        } else if (enemies.length === 0) {
          sim.waveClearDelay += dt;
          if (sim.waveClearDelay === dt) {
            // Wave clear bonus + armor auto-repair
            const waveBonus = sim.wave * 200;
            const repairPct = 0.12 + (up.armor - 1) * 0.1;
            sim.score += waveBonus;
            sim.creditsEarned += 60 + sim.wave * 15;
            sim.hp = Math.min(sim.maxHp, Math.round(sim.hp + sim.maxHp * repairPct));
            sim.missiles = sim.maxMissiles;
            sim.flares = sim.maxFlares;
            sim.bannerText = `DALGA ${sim.wave} TEMİZLENDİ · +${waveBonus} PUAN`;
            sim.bannerTimer = 2.4;
          }
          if (sim.waveClearDelay >= 2.6) {
            sim.waveClearDelay = 0;
            sim.wave += 1;
            spawnWave(sim.wave);
          }
        }
      } else if (mode === 'TRAINING') {
        if (sim.trainingStepDoneTimer > 0) {
          sim.trainingStepDoneTimer -= dt;
          if (sim.trainingStepDoneTimer <= 0) {
            if (sim.trainingStep === 0) {
              sim.trainingStep = 1;
              spawnEnemy(false, 0, 95, 64);
              sim.bannerText = 'HEDEF DOĞDU · 30MM VULCAN İLE İMHA ET';
              sim.bannerTimer = 2.6;
            } else if (sim.trainingStep === 1) {
              sim.trainingStep = 2;
              sim.missiles = sim.maxMissiles;
              spawnEnemy(false, 0.25, 118, 95);
              sim.bannerText = 'HEDEF DOĞDU · KİLİTLEN VE FÜZE FIRLAT (F)';
              sim.bannerTimer = 2.6;
            } else if (sim.trainingStep === 2) {
              sim.trainingStep = 3;
              sim.flares = sim.maxFlares;
              sim.trainingEnemyMissileFired = false;
              spawnEnemy(false, -0.2, 135, 140);
              sim.bannerText = 'FÜZE SAVUNMASI · FLARE (X) İÇİN HAZIRLAN';
              sim.bannerTimer = 2.6;
            } else if (sim.trainingStep === 3 && sim.trainingCompletedFlag) {
              sim.bannerText = 'EĞİTİM TAMAMLANDI · +250 KREDİ! SAVAŞA HAZIRSIN';
              sim.bannerTimer = 4.0;
            }
          }
        } else if (sim.trainingStep === 3 && !sim.trainingCompletedFlag && !sim.trainingEnemyMissileFired) {
          const trainer = enemies[0];
          if (trainer) {
            sim.trainingEnemyMissileFired = true;
            const origin = trainer.rig.root.position.clone();
            const dir = sim.pos.clone().sub(origin).normalize();
            spawnMissile(origin, dir, false, null);
          }
        }
      }

      // Timers
      sim.hitFlashTimer = Math.max(0, sim.hitFlashTimer - dt);
      sim.damageFlashTimer = Math.max(0, sim.damageFlashTimer - dt);
      if (sim.bannerTimer > 0) {
        sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
        if (sim.bannerTimer === 0) sim.bannerText = null;
      }

      // Throttled HUD sync to React (~20fps for crisp zero-lag UI)
      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.05) {
        hudSyncAcc = 0;
        const reloadDur = Math.max(3.4, 6.2 - (up.missile - 1) * 0.65);
        setHud({
          hp: Math.round(sim.hp),
          maxHp: sim.maxHp,
          vulcanHeat: Math.round(sim.vulcanHeat),
          vulcanOverheated: sim.vulcanOverheated,
          missiles: sim.missiles,
          maxMissiles: sim.maxMissiles,
          missileReloadPct:
            sim.missiles >= sim.maxMissiles
              ? 100
              : Math.round((sim.missileReloadTimer / reloadDur) * 100),
          flares: sim.flares,
          maxFlares: sim.maxFlares,
          flareCooldownPct:
            sim.flareCooldown <= 0
              ? 100
              : Math.round((1 - sim.flareCooldown / flareRechargeSec) * 100),
          score: sim.score,
          creditsEarned: sim.creditsEarned,
          wave: sim.wave,
          enemiesRemaining: enemies.length,
          kills: sim.kills,
          altitude: Math.max(10, Math.round(sim.pos.y * 12)),
          speedKts: Math.round(Math.hypot(sim.vel.x, sim.vel.z) * 3.1),
          incomingMissileWarning: incomingWarning,
          incomingMissileDist: Math.round(nearestIncomingDist),
          lockedTargetId: sim.lockProgress >= 1 ? sim.lockTargetId : null,
          hitFlash: sim.hitFlashTimer > 0,
          damageFlash: sim.damageFlashTimer > 0,
          bannerText: sim.bannerText,
          reticles,
          training: getTrainingHud(),
        });
      }

      renderer.render(scene, camera);
      scheduleNext();
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    scheduleNext();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      clearDynamicEntities();
      envTarget.dispose();
      playerTracerGeo.dispose();
      playerTracerMat.dispose();
      enemyTracerGeo.dispose();
      enemyTracerMat.dispose();
      missileBodyGeo.dispose();
      missileTipGeo.dispose();
      playerMissileMat.dispose();
      enemyMissileMat.dispose();
      missileFlameGeo.dispose();
      missileFlameMat.dispose();
      flareGeo.dispose();
      flareMat.dispose();
      explosionGeo.dispose();
      smokeGeo.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [updateProgress]);

  // Pointer combat controls on viewport (Left-click Vulcan + gentle steer, Right-click Homing Missile)
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screen !== 'COMBAT' && screen !== 'TRAINING') return;
    if (e.button === 2) {
      inputRef.current.fireMissileQueued = true;
      return;
    }
    inputRef.current.fireVulcan = true;
    inputRef.current.pointerActive = true;
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.pointerAimX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    inputRef.current.pointerAimY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!inputRef.current.pointerActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.pointerAimX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    inputRef.current.pointerAimY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handleViewportPointerUp = () => {
    inputRef.current.fireVulcan = false;
    inputRef.current.pointerActive = false;
    inputRef.current.pointerAimX = 0;
    inputRef.current.pointerAimY = 0;
  };

  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0c1220] text-[#f1f5f9] select-none">
      {/* Dedicated isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerLeave={handleViewportPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className={`absolute inset-0 ${screen === 'COMBAT' || screen === 'TRAINING' ? 'cursor-crosshair' : ''}`}
      />

      {/* WebGL Context Lost Banner */}
      {contextLost ? (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0a0f1c]/95 p-6 text-center">
          <div className="max-w-sm rounded-xl border border-amber-500/40 bg-[#141c2f] p-6">
            <h2 className="font-display text-lg font-bold text-white">3D Grafik Bağlantısı Yenileniyor</h2>
            <p className="mt-2 text-sm text-slate-300">
              WebGL bağlamı geçici olarak kesildi. Sayfa otomatik olarak toparlanacaktır.
            </p>
          </div>
        </div>
      ) : null}

      {/* Top Left / Right Utility Bar (Minimal solid surface — no backdrop-blur over WebGL) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (screen === 'MENU') {
                onBackToStudio();
              } else {
                engineActionsRef.current.returnToMenu();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0e1526]/90 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-amber-400/60 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {screen === 'MENU' ? 'Lexigard Play' : 'Ana Menü'}
          </button>

          {screen === 'COMBAT' || screen === 'TRAINING' ? (
            <div className="hidden sm:flex items-center gap-4 rounded-lg border border-white/10 bg-[#0e1526]/90 px-3.5 py-2 text-xs">
              {screen === 'COMBAT' ? (
                <>
                  <div>
                    <span className="text-slate-400">Dalga </span>
                    <span className="font-mono-num font-bold text-amber-400">{hud.wave}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Hedef </span>
                    <span className="font-mono-num font-bold text-rose-400">{hud.enemiesRemaining}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Puan </span>
                    <span className="font-mono-num font-bold text-white">
                      {hud.score.toLocaleString('tr-TR')}
                    </span>
                  </div>
                </>
              ) : (
                <span className="font-semibold text-emerald-400">Uçuş Eğitimi Modu</span>
              )}
            </div>
          ) : null}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {screen === 'MENU' || screen === 'HANGAR' ? (
            <div className="hidden sm:flex items-center gap-4 rounded-lg border border-white/10 bg-[#0e1526]/90 px-3.5 py-2 text-xs">
              <div>
                <span className="text-slate-400">Kredi </span>
                <span className="font-mono-num font-bold text-amber-400">
                  {progress.credits.toLocaleString('tr-TR')}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Rekor </span>
                <span className="font-mono-num font-bold text-white">
                  {progress.bestScore.toLocaleString('tr-TR')}
                </span>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0e1526]/90 text-slate-200 hover:border-white/35 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* ==================== MAIN MENU OVERLAY ==================== */}
      {screen === 'MENU' ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-6">
          <div className="pointer-events-auto w-full max-w-[490px] rounded-2xl border border-amber-500/25 bg-[#0d1424]/92 p-6 shadow-2xl sm:p-7">
            <div className="text-center">
              <div className="text-xs font-semibold tracking-wider text-amber-400 uppercase">
                Lexigard Play · 3D Hava Muharebesi Simülatörü
              </div>
              <h1 className="mt-1.5 font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
                MASSIVE GUNSHIP
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Kanyon vadilerinde düşman taarruz helikopterleriyle it dalaşına girin. 30mm döner
                namlulu otomatik top ve kilitlenen güdümlü füzelerle hedefleri imha edin!
              </p>
            </div>

            {/* 3 Core Combat Capabilities */}
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3 text-center">
                <Crosshair className="mx-auto h-5 w-5 text-amber-400" />
                <div className="mt-1.5 text-xs font-bold text-white">30mm Vulcan</div>
                <div className="mt-0.5 text-[11px] text-slate-400">Hızlı izli mermi</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3 text-center">
                <Target className="mx-auto h-5 w-5 text-rose-400" />
                <div className="mt-1.5 text-xs font-bold text-white">Güdümlü Füzeler</div>
                <div className="mt-0.5 text-[11px] text-slate-400">Akıllı hedef kilidi</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3 text-center">
                <Flame className="mx-auto h-5 w-5 text-sky-400" />
                <div className="mt-1.5 text-xs font-bold text-white">Flare Savunması</div>
                <div className="mt-0.5 text-[11px] text-slate-400">Füzeleri saptır</div>
              </div>
            </div>

            {/* Primary Mode Buttons matching Massive Gunship layout */}
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineActionsRef.current.startTraining()}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
              >
                <GraduationCap className="h-4.5 w-4.5" />
                <span>UÇUŞ EĞİTİMİNE BAŞLA</span>
                {!progress.trainingCompleted ? (
                  <span className="ml-1 border-l border-white/30 pl-2 text-[11px] font-bold text-emerald-100">
                    ÖNERİLEN
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => setScreen('HANGAR')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-[#152440] px-5 py-3 text-sm font-bold text-sky-100 transition-colors hover:border-sky-400/65 hover:bg-[#1a2d50] cursor-pointer"
              >
                <Wrench className="h-4 w-4 text-sky-400" />
                <span>HANGAR &amp; TERSANE</span>
                <span className="font-mono-num text-xs text-amber-400">
                  · {progress.credits.toLocaleString('tr-TR')} Kredi
                </span>
              </button>

              <button
                type="button"
                onClick={() => engineActionsRef.current.startCombat()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-3.5 text-sm font-black text-white transition-all hover:brightness-110 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>DOĞRUDAN SAVAŞA GİR</span>
              </button>
            </div>

            {/* Quick record strip */}
            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs text-slate-400">
              <span>
                En Yüksek Dalga:{' '}
                <strong className="font-mono-num text-white">{progress.bestWave || 0}</strong>
              </span>
              <span>
                İmha Edilen:{' '}
                <strong className="font-mono-num text-white">{progress.totalKills}</strong>
              </span>
              <span>
                Rekor:{' '}
                <strong className="font-mono-num text-amber-400">
                  {progress.bestScore.toLocaleString('tr-TR')}
                </strong>
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {/* ==================== HANGAR & TERSANE OVERLAY ==================== */}
      {screen === 'HANGAR' ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-end p-4 pt-16 sm:p-8">
          <div className="pointer-events-auto flex max-h-full w-full max-w-[440px] flex-col overflow-y-auto rounded-2xl border border-sky-400/30 bg-[#0d1424]/94 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <div className="text-xs font-semibold text-sky-400">Taarruz Helikopteri Modifikasyonu</div>
                <h2 className="font-display text-2xl font-extrabold text-white">Hangar &amp; Tersane</h2>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-400">Mevcut Kredi</div>
                <div className="font-mono-num text-xl font-black text-amber-400">
                  {progress.credits.toLocaleString('tr-TR')}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {GUNSHIP_UPGRADE_CATALOG.map((item) => {
                const lvl = progress.upgrades[item.key];
                const isMax = lvl >= item.maxLevel;
                const cost = getUpgradeCost(item, lvl);
                const canAfford = !isMax && progress.credits >= cost;

                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-white/10 bg-[#131d33] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{item.title}</div>
                        <div className="mt-0.5 text-xs text-slate-400">{item.subtitle}</div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-amber-400 shrink-0">
                        Sv. {lvl}/{item.maxLevel}
                      </span>
                    </div>

                    {/* Level segment progress bar */}
                    <div className="mt-2.5 flex gap-1">
                      {Array.from({ length: item.maxLevel }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 flex-1 rounded-sm ${
                            idx < lvl ? 'bg-amber-400' : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="font-mono-num text-[11px] text-sky-300">
                        {item.effectText(lvl)}
                      </span>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleBuyUpgrade(item.key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                          isMax
                            ? 'bg-emerald-900/50 text-emerald-300 cursor-default'
                            : canAfford
                              ? 'bg-amber-500 text-[#0c1220] hover:bg-amber-400 cursor-pointer'
                              : 'bg-white/10 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? 'MAKSİMUM' : `Yükselt (${cost})`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex gap-2.5 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setScreen('MENU')}
                className="flex-1 rounded-xl border border-white/15 bg-[#152038] py-3 text-xs font-bold text-slate-200 hover:bg-[#1b2947] cursor-pointer"
              >
                Geri Dön
              </button>
              <button
                type="button"
                onClick={() => engineActionsRef.current.startCombat()}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-xs font-black text-white hover:brightness-110 cursor-pointer"
              >
                Savaşa Çık
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ==================== ACTIVE COMBAT & TRAINING HUD ==================== */}
      {screen === 'COMBAT' || screen === 'TRAINING' ? (
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Damage Red Vignette */}
          {hud.damageFlash ? (
            <div className="absolute inset-0 border-[6px] border-rose-500/75 bg-rose-600/15" />
          ) : null}

          {/* Center Gunship Crosshair & Hit Marker */}
          <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <div className="h-11 w-11 rounded-full border border-emerald-400/55" />
              <div className="absolute h-3 w-[1.5px] -top-1 bg-emerald-400/80" />
              <div className="absolute h-3 w-[1.5px] -bottom-1 bg-emerald-400/80" />
              <div className="absolute w-3 h-[1.5px] -left-1 bg-emerald-400/80" />
              <div className="absolute w-3 h-[1.5px] -right-1 bg-emerald-400/80" />
              <div className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              {hud.hitFlash ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-6 w-6 rotate-45 border-2 border-amber-300" />
                </div>
              ) : null}
            </div>
          </div>

          {/* 3D-Projected Target Lock-On Reticles */}
          {hud.reticles.map((r) => (
            <div
              key={r.id}
              style={{ left: `${r.x}%`, top: `${r.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <div
                className={`relative flex h-12 w-12 items-center justify-center border-2 ${
                  r.isLocked
                    ? 'border-rose-500'
                    : r.isPrimary
                      ? 'border-amber-400'
                      : 'border-emerald-400/65'
                }`}
              >
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-center">
                  <div
                    className={`font-mono-num text-[10px] font-bold ${
                      r.isLocked ? 'text-rose-400' : 'text-emerald-300'
                    }`}
                  >
                    {r.isLocked ? 'KİLİTLENDİ' : r.isAce ? 'LİDER' : `${r.distance}m`}
                  </div>
                  <div className="mx-auto mt-0.5 h-1 w-10 bg-black/70">
                    <div
                      className={`h-full ${r.isAce ? 'bg-amber-400' : 'bg-rose-500'}`}
                      style={{ width: `${Math.round(r.hpRatio * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Incoming Missile Warning Alert */}
          {hud.incomingMissileWarning ? (
            <div className="absolute left-1/2 top-16 -translate-x-1/2 rounded-lg border-2 border-rose-500 bg-rose-950/95 px-4 py-2 text-center shadow-lg">
              <div className="text-xs font-black tracking-wider text-rose-200">
                FÜZE UYARISI! ({hud.incomingMissileDist}m) — FLARE AT [X]
              </div>
            </div>
          ) : null}

          {/* Wave / Action Status Banner */}
          {hud.bannerText && !hud.incomingMissileWarning ? (
            <div className="absolute left-1/2 top-16 -translate-x-1/2 rounded-lg border border-amber-400/45 bg-[#0e1526]/92 px-4 py-2 text-xs font-bold tracking-wide text-amber-200">
              {hud.bannerText}
            </div>
          ) : null}

          {/* Flight Training Objective Card */}
          {hud.training ? (
            <div className="pointer-events-auto absolute left-4 top-16 w-[300px] rounded-xl border border-emerald-400/40 bg-[#0d1626]/94 p-3.5 sm:left-6">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-400">
                <span>{hud.training.title}</span>
                <span className="font-mono-num text-amber-300">{hud.training.progressLabel}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                {hud.training.instruction}
              </p>
              {hud.training.stepIndex === 3 && hud.training.completed ? (
                <button
                  type="button"
                  onClick={() => engineActionsRef.current.startCombat()}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 py-2 text-xs font-black text-[#0c1220] hover:bg-amber-400 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Gerçek Savaşa Geç
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Flight Telemetry (Top Right below mute) */}
          <div className="absolute right-4 top-16 hidden rounded-lg border border-white/10 bg-[#0d1525]/88 px-3 py-2 text-right font-mono-num text-[11px] text-slate-300 sm:block sm:right-6">
            <div>
              İRTİFA <span className="font-bold text-emerald-400">{hud.altitude} ft</span>
            </div>
            <div>
              HIZ <span className="font-bold text-sky-300">{hud.speedKts} kts</span>
            </div>
          </div>

          {/* Bottom Cockpit Instrumentation + Touch Controls */}
          <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-3 sm:p-5">
            {/* Left: Touch Flight Pad (always accessible on small screens / clickable on desktop) */}
            <div className="flex items-center gap-2">
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#0d1525]/90 p-1.5 sm:hidden">
                <div />
                <button
                  type="button"
                  onPointerDown={() => (inputRef.current.forward = true)}
                  onPointerUp={() => (inputRef.current.forward = false)}
                  onPointerLeave={() => (inputRef.current.forward = false)}
                  aria-label="İleri"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#192642] text-white active:bg-amber-500"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => (inputRef.current.left = true)}
                  onPointerUp={() => (inputRef.current.left = false)}
                  onPointerLeave={() => (inputRef.current.left = false)}
                  aria-label="Sol"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#192642] text-white active:bg-amber-500"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (inputRef.current.backward = true)}
                  onPointerUp={() => (inputRef.current.backward = false)}
                  onPointerLeave={() => (inputRef.current.backward = false)}
                  aria-label="Geri"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#192642] text-white active:bg-amber-500"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (inputRef.current.right = true)}
                  onPointerUp={() => (inputRef.current.right = false)}
                  onPointerLeave={() => (inputRef.current.right = false)}
                  aria-label="Sağ"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#192642] text-white active:bg-amber-500"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Hull Armor & Vulcan Heat Panel */}
              <div className="w-[195px] rounded-xl border border-white/12 bg-[#0d1525]/92 p-3 sm:w-[230px]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-semibold text-slate-300">
                    <Shield className="h-3.5 w-3.5 text-emerald-400" />
                    Zırh
                  </span>
                  <span className="font-mono-num font-bold text-white">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-white/10">
                  <div
                    className={`h-full transition-all ${
                      hpPct > 50 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${hpPct}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-semibold text-slate-300">
                    <Zap className="h-3.5 w-3.5 text-amber-400" />
                    30mm Isı
                  </span>
                  <span
                    className={`font-mono-num font-bold ${
                      hud.vulcanOverheated ? 'text-rose-400' : 'text-amber-300'
                    }`}
                  >
                    {hud.vulcanOverheated ? 'SOĞUYOR' : `%${hud.vulcanHeat}`}
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-white/10">
                  <div
                    className={`h-full ${hud.vulcanOverheated ? 'bg-rose-500' : 'bg-amber-400'}`}
                    style={{ width: `${hud.vulcanHeat}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Center: Optional Compact Keyboard Legend */}
            {showControlsHint ? (
              <div className="hidden lg:flex items-center gap-3 rounded-lg border border-white/10 bg-[#0d1525]/88 px-3.5 py-2 text-[11px] text-slate-300">
                <span>
                  <strong className="text-white">WASD</strong> Uçuş
                </span>
                <span>
                  <strong className="text-white">E/Q</strong> İrtifa
                </span>
                <span>
                  <strong className="text-amber-300">Space / Sol Tık</strong> Vulcan
                </span>
                <span>
                  <strong className="text-rose-300">F / Sağ Tık</strong> Füze
                </span>
                <span>
                  <strong className="text-sky-300">X / Shift</strong> Flare
                </span>
                <button
                  type="button"
                  onClick={() => setShowControlsHint(false)}
                  className="ml-1 text-slate-500 hover:text-white cursor-pointer"
                >
                  Gizle
                </button>
              </div>
            ) : null}

            {/* Right: Tactile Weapon & Countermeasure Triggers */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => (inputRef.current.fireVulcan = true)}
                onPointerUp={() => (inputRef.current.fireVulcan = false)}
                onPointerLeave={() => (inputRef.current.fireVulcan = false)}
                className="flex flex-col items-center justify-center rounded-xl border border-amber-400/45 bg-[#1a2236]/95 px-3.5 py-2.5 text-amber-300 hover:bg-amber-500/20 active:scale-95 cursor-pointer"
              >
                <Crosshair className="h-4 w-4" />
                <span className="mt-0.5 text-[11px] font-bold">VULCAN</span>
              </button>

              <button
                type="button"
                onClick={() => (inputRef.current.fireMissileQueued = true)}
                disabled={hud.missiles <= 0}
                className={`flex flex-col items-center justify-center rounded-xl border px-3.5 py-2.5 active:scale-95 cursor-pointer ${
                  hud.lockedTargetId !== null && hud.missiles > 0
                    ? 'border-rose-500 bg-rose-600/90 text-white'
                    : hud.missiles > 0
                      ? 'border-rose-400/45 bg-[#1a2236]/95 text-rose-300 hover:bg-rose-500/20'
                      : 'border-white/10 bg-[#121828]/80 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Target className="h-4 w-4" />
                <span className="mt-0.5 font-mono-num text-[11px] font-bold">
                  FÜZE ({hud.missiles})
                </span>
              </button>

              <button
                type="button"
                onClick={() => (inputRef.current.fireFlareQueued = true)}
                disabled={hud.flares <= 0}
                className={`flex flex-col items-center justify-center rounded-xl border px-3.5 py-2.5 active:scale-95 cursor-pointer ${
                  hud.incomingMissileWarning && hud.flares > 0
                    ? 'border-sky-300 bg-sky-500 text-[#0c1220]'
                    : hud.flares > 0
                      ? 'border-sky-400/45 bg-[#1a2236]/95 text-sky-300 hover:bg-sky-500/20'
                      : 'border-white/10 bg-[#121828]/80 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="h-4 w-4" />
                <span className="mt-0.5 font-mono-num text-[11px] font-bold">
                  FLARE ({hud.flares})
                </span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* ==================== GAME OVER DEBRIEF ==================== */}
      {screen === 'GAME_OVER' ? (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center p-4">
          <div className="pointer-events-auto w-full max-w-[430px] rounded-2xl border border-rose-500/40 bg-[#0d1424]/95 p-6 text-center shadow-2xl">
            <div className="text-xs font-bold tracking-wider text-rose-400 uppercase">
              Görev Sonlandı
            </div>
            <h2 className="mt-1 font-display text-3xl font-black text-white">
              Helikopter Düşürüldü
            </h2>
            {lastSummary.isNewBest ? (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                Yeni Kişisel Rekor!
              </div>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2.5 text-left">
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3">
                <div className="text-[11px] text-slate-400">Toplam Puan</div>
                <div className="mt-0.5 font-mono-num text-xl font-black text-white">
                  {lastSummary.score.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3">
                <div className="text-[11px] text-slate-400">Kazanılan Kredi</div>
                <div className="mt-0.5 font-mono-num text-xl font-black text-amber-400">
                  +{lastSummary.creditsEarned.toLocaleString('tr-TR')}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3">
                <div className="text-[11px] text-slate-400">Ulaşılan Dalga</div>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-sky-300">
                  Dalga {lastSummary.wave}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#131d33] p-3">
                <div className="text-[11px] text-slate-400">İmha Edilen Hedef</div>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-rose-300">
                  {lastSummary.kills} Helikopter
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineActionsRef.current.startCombat()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-sm font-black text-white hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Tekrar Savaşa Gir
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setScreen('HANGAR')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-[#152440] py-2.5 text-xs font-bold text-sky-100 hover:bg-[#1b2f52] cursor-pointer"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Hangar
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('MENU')}
                  className="rounded-xl border border-white/15 bg-[#141c2f] py-2.5 text-xs font-bold text-slate-200 hover:bg-[#1b2640] cursor-pointer"
                >
                  Ana Menü
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
