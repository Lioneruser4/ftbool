import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import {
  GoalRig,
  PlayerRig,
  animatePlayerRig,
  createBallMesh,
  createGoalGroup,
  createPlayerRig,
  createStadiumEnvironment,
  updateGoalNetRipple,
} from './models';
import {
  BALL_RADIUS,
  DIFFICULTY_PROFILES,
  GOAL_DEPTH,
  GOAL_HALF_Z,
  GOAL_HEIGHT,
  GRAVITY,
  PITCH_HALF_X,
  PITCH_HALF_Z,
  PLAYER_RADIUS,
  computeBotDecision,
  computePassVelocity,
  computeShotVelocity,
  createInitialBall,
  createInitialPlayers,
  detectGoal,
  detectOutOfBounds,
  findBestPassTarget,
  OutOfBoundsResult,
} from './rules';
import { createContactShadowTexture } from './textures';
import {
  BallSim,
  CameraMode,
  CustomTeamConfig,
  GamePhase,
  GameSettings,
  GoalEvent,
  HudSnapshot,
  MatchSettings,
  MatchStats,
  PlayerSim,
  SetPieceEvent,
} from './types';

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _color = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  colorHex: number;
}

export interface FootballEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchEnd: (stats: MatchStats) => void;
  onPhaseRequest: (phase: GamePhase) => void;
}

export interface TouchInputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
}

export class FootballEngine {
  private container: HTMLElement;
  private callbacks: FootballEngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private matchSettings: MatchSettings;
  private gameSettings: GameSettings;
  private phase: GamePhase = 'title';

  private players: PlayerSim[] = [];
  private playerRigs = new Map<string, PlayerRig>();
  private ball: BallSim = createInitialBall();
  private ballVisual: { group: THREE.Group; sphere: THREE.Mesh; shadow: THREE.Mesh };
  private leftGoal: GoalRig;
  private rightGoal: GoalRig;
  private stadium: ReturnType<typeof createStadiumEnvironment>;
  private shadowTex: THREE.CanvasTexture;

  // Pooled particle InstancedMesh
  private particleCount = 96;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private particleMesh: THREE.InstancedMesh;

  // Match state
  private timeRemaining = 180;
  private stats: MatchStats = {
    homeScore: 0,
    awayScore: 0,
    homeShots: 0,
    awayShots: 0,
    homePasses: 0,
    awayPasses: 0,
    homePossessionTime: 0,
    awayPossessionTime: 0,
  };
  private goalCelebrationTimer = 0;
  private lastGoalEvent: GoalEvent | null = null;
  private setPieceTimer = 0;
  private lastSetPieceEvent: SetPieceEvent | null = null;
  private hitstopTimer = 0;
  private trauma = 0;

  // Input state
  private keysPressed = new Set<string>();
  private justPressed = new Set<string>();
  private touchInput: TouchInputState = { moveX: 0, moveZ: 0, sprint: false };
  private isChargingShot = false;
  private shotCharge = 0;
  private isChargingShot2 = false;
  private shotCharge2 = 0;
  private gkHoldTimer = 0;

  // Loop & timing
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hudSyncAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  // Smooth camera state
  private camPosCurrent = new THREE.Vector3(0, 26, 36);
  private camLookCurrent = new THREE.Vector3(0, 0, 0);

  constructor(
    container: HTMLElement,
    matchSettings: MatchSettings,
    gameSettings: GameSettings,
    callbacks: FootballEngineCallbacks,
  ) {
    this.container = container;
    this.matchSettings = { ...matchSettings };
    this.gameSettings = { ...gameSettings };
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && gameSettings.highQuality;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyHex = 0x101c2e;
    this.scene.background = new THREE.Color(skyHex);
    this.scene.fog = new THREE.FogExp2(skyHex, 0.0068);

    const aspect = width / height;
    const fov = aspect < 1 ? Math.min(72, 48 / Math.pow(aspect, 0.42)) : 48;
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.3, 280);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    // Studio & Stadium Environment Map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm Key + Cool Sky Fill + Rim Lighting
    const hemi = new THREE.HemisphereLight(0x9dc7f7, 0x1b3d24, 0.78);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
    keyLight.position.set(22, 34, 20);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.camera.left = -36;
    keyLight.shadow.camera.right = 36;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfd8ff, 0.55);
    rimLight.position.set(-24, 18, -22);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.shadowTex = createContactShadowTexture();

    this.stadium = createStadiumEnvironment(maxAniso);
    this.scene.add(this.stadium.group);

    this.leftGoal = createGoalGroup('left');
    this.rightGoal = createGoalGroup('right');
    this.scene.add(this.leftGoal.group, this.rightGoal.group);

    this.ballVisual = createBallMesh(maxAniso, this.shadowTex);
    this.scene.add(this.ballVisual.group, this.ballVisual.shadow);

    // Pooled particle InstancedMesh
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const pMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        colorHex: 0xffffff,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.rebuildMatchActors();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    soundEngine.setEnabled(gameSettings.soundEnabled);
    this.lastTime = performance.now();
    this.tick();
  }

  private teamsEqual(a: CustomTeamConfig, b: CustomTeamConfig): boolean {
    return (
      a.name === b.name &&
      a.shortName === b.shortName &&
      a.primaryColor === b.primaryColor &&
      a.secondaryColor === b.secondaryColor &&
      a.shortsColor === b.shortsColor &&
      a.gkColor === b.gkColor &&
      a.formation === b.formation
    );
  }

  private rebuildMatchActors() {
    // Clean up existing player rigs
    for (const rig of this.playerRigs.values()) {
      this.scene.remove(rig.root);
      rig.disposables.forEach((d) => d.dispose());
    }
    this.playerRigs.clear();

    this.players = createInitialPlayers(
      this.matchSettings.teamSize,
      this.matchSettings.homeTeam.formation,
      this.matchSettings.awayTeam.formation,
      this.matchSettings.playerMode,
    );

    this.players.forEach((p, idx) => {
      const teamConfig =
        p.team === 'home' ? this.matchSettings.homeTeam : this.matchSettings.awayTeam;
      const rig = createPlayerRig(teamConfig, p.number, p.role, this.shadowTex, idx + 1);
      this.playerRigs.set(p.id, rig);
      this.scene.add(rig.root);
    });

    this.resetPositionsForKickoff();
  }

  private resetPositionsForKickoff() {
    const fresh = createInitialPlayers(
      this.matchSettings.teamSize,
      this.matchSettings.homeTeam.formation,
      this.matchSettings.awayTeam.formation,
      this.matchSettings.playerMode,
    );
    this.players.forEach((p, i) => {
      const f = fresh[i];
      p.x = f.x;
      p.y = 0;
      p.z = f.z;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.facing = f.facing;
      p.animState = 'idle';
      p.animTimer = 0;
      p.kickCooldown = 0;
      p.tackleCooldown = 0;
      p.dribbleTimer = 0;
      p.stamina = Math.max(65, p.stamina);
      p.isHumanControlled = f.isHumanControlled;
      p.humanSlot = f.humanSlot;
    });

    this.ball = createInitialBall();
    this.isChargingShot = false;
    this.shotCharge = 0;
    this.isChargingShot2 = false;
    this.shotCharge2 = 0;
    this.gkHoldTimer = 0;
  }

  public startNewMatch(matchSettings: MatchSettings, gameSettings: GameSettings) {
    const teamChanged =
      matchSettings.teamSize !== this.matchSettings.teamSize ||
      matchSettings.playerMode !== this.matchSettings.playerMode ||
      !this.teamsEqual(matchSettings.homeTeam, this.matchSettings.homeTeam) ||
      !this.teamsEqual(matchSettings.awayTeam, this.matchSettings.awayTeam);

    this.matchSettings = {
      ...matchSettings,
      homeTeam: { ...matchSettings.homeTeam },
      awayTeam: { ...matchSettings.awayTeam },
    };
    this.gameSettings = { ...gameSettings };
    soundEngine.setEnabled(gameSettings.soundEnabled);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && gameSettings.highQuality;

    this.timeRemaining = matchSettings.durationSeconds;
    this.stats = {
      homeScore: 0,
      awayScore: 0,
      homeShots: 0,
      awayShots: 0,
      homePasses: 0,
      awayPasses: 0,
      homePossessionTime: 0,
      awayPossessionTime: 0,
    };
    this.goalCelebrationTimer = 0;
    this.lastGoalEvent = null;
    this.setPieceTimer = 0;
    this.lastSetPieceEvent = null;

    if (teamChanged) {
      this.rebuildMatchActors();
    } else {
      this.resetPositionsForKickoff();
    }

    this.phase = 'playing';
    this.keysPressed.clear();
    this.justPressed.clear();
    soundEngine.playWhistle('kickoff');
    this.emitHudSnapshot();
  }

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    this.keysPressed.clear();
    this.justPressed.clear();
    this.isChargingShot = false;
    this.shotCharge = 0;
    this.emitHudSnapshot();
  }

  public updateGameSettings(next: GameSettings) {
    this.gameSettings = { ...next };
    soundEngine.setEnabled(next.soundEnabled);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && next.highQuality;
    this.emitHudSnapshot();
  }

  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ['dynamic', 'broadcast', 'close', 'pro', 'overhead'];
    const idx = order.indexOf(this.gameSettings.cameraMode);
    const next = order[(idx + 1) % order.length];
    this.gameSettings.cameraMode = next;
    this.emitHudSnapshot();
    return next;
  }

  public adjustCameraZoom(delta: number): number {
    const current = this.gameSettings.cameraZoom ?? 1.0;
    const next = Math.max(0.6, Math.min(1.55, Number((current + delta).toFixed(2))));
    this.gameSettings.cameraZoom = next;
    this.emitHudSnapshot();
    return next;
  }

  public setTouchInput(next: Partial<TouchInputState>) {
    Object.assign(this.touchInput, next);
  }

  public triggerTouchAction(action: 'pass' | 'shoot' | 'jump' | 'switch') {
    if (this.phase !== 'playing') return;
    if (action === 'pass') this.justPressed.add('KeyE');
    if (action === 'jump') this.justPressed.add('Space');
    if (action === 'switch') this.justPressed.add('KeyQ');
    if (action === 'shoot') {
      this.isChargingShot = true;
      this.shotCharge = 0.72;
      this.releaseHumanShot();
    }
  }

  public startShotCharge() {
    if (this.phase !== 'playing') return;
    this.isChargingShot = true;
    this.shotCharge = Math.max(this.shotCharge, 0.24);
  }

  public releaseShotCharge() {
    if (this.phase !== 'playing') {
      this.isChargingShot = false;
      this.shotCharge = 0;
      return;
    }
    if (this.isChargingShot) {
      this.releaseHumanShot();
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
        e.code,
      ) &&
      this.phase === 'playing'
    ) {
      e.preventDefault();
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') {
        this.callbacks.onPhaseRequest('paused');
        return;
      } else if (this.phase === 'paused') {
        this.callbacks.onPhaseRequest('playing');
        return;
      }
    }

    if (this.phase !== 'playing') return;

    if (!this.keysPressed.has(e.code)) {
      this.justPressed.add(e.code);
      if (e.code === 'KeyF') {
        this.isChargingShot = true;
        this.shotCharge = 0.22;
      }
      if (
        this.matchSettings.playerMode !== 'solo' &&
        (e.code === 'KeyL' || e.code === 'Slash')
      ) {
        this.isChargingShot2 = true;
        this.shotCharge2 = 0.22;
      }
      if (e.code === 'KeyC') {
        this.cycleCameraMode();
      }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') {
        this.adjustCameraZoom(-0.12);
      }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
        this.adjustCameraZoom(0.12);
      }
      if (e.code === 'KeyM') {
        this.gameSettings.soundEnabled = !this.gameSettings.soundEnabled;
        soundEngine.setEnabled(this.gameSettings.soundEnabled);
        this.emitHudSnapshot();
      }
    }
    this.keysPressed.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
    if (e.code === 'KeyF' && this.isChargingShot) {
      this.releaseHumanShot(1);
    }
    if (
      this.matchSettings.playerMode !== 'solo' &&
      (e.code === 'KeyL' || e.code === 'Slash') &&
      this.isChargingShot2
    ) {
      this.releaseHumanShot(2);
    }
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing' || e.button !== 0) return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    this.isChargingShot = true;
    this.shotCharge = 0.25;
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (this.phase !== 'playing' || e.button !== 0) return;
    if (this.isChargingShot) {
      this.releaseHumanShot(1);
    }
  };

  private handleBlur = () => {
    this.keysPressed.clear();
    this.justPressed.clear();
    this.isChargingShot = false;
    this.shotCharge = 0;
    this.isChargingShot2 = false;
    this.shotCharge2 = 0;
  };

  private handleResize = () => {
    if (this.disposed) return;
    window.scrollTo(0, 0);
    const width = Math.max(
      1,
      this.container.clientWidth ||
        window.visualViewport?.width ||
        window.innerWidth,
    );
    const height = Math.max(
      1,
      this.container.clientHeight ||
        window.visualViewport?.height ||
        window.innerHeight,
    );
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? Math.min(72, 48 / Math.pow(aspect, 0.42)) : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    const step = e.deltaY > 0 ? 0.1 : -0.1;
    this.adjustCameraZoom(step);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('fullscreenchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, {
      passive: false,
    });
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    colors: number[],
    speedScale = 4.5,
    size = 1.0,
  ) {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particleCount;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.45 + Math.random() * 0.65;
      slot.x = x + (Math.random() - 0.5) * 0.4;
      slot.y = y + Math.random() * 0.3;
      slot.z = z + (Math.random() - 0.5) * 0.4;
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speedScale;
      slot.vx = Math.cos(angle) * spd;
      slot.vy = (0.6 + Math.random() * 1.1) * speedScale;
      slot.vz = Math.sin(angle) * spd;
      slot.size = size * (0.7 + Math.random() * 0.7);
      slot.colorHex = colors[i % colors.length];
    }
  }

  private getHumanPlayer(slot: 1 | 2 = 1): PlayerSim {
    if (slot === 2) {
      return (
        this.players.find((p) => p.humanSlot === 2) ||
        this.getHumanPlayer(1)
      );
    }
    return (
      this.players.find((p) => p.humanSlot === 1) ||
      this.players.find((p) => p.isHumanControlled) ||
      this.players.find((p) => p.team === 'home' && p.role !== 'gk') ||
      this.players[0]
    );
  }

  private switchHumanPlayer(slot: 1 | 2 = 1) {
    const targetTeam =
      slot === 2 && this.matchSettings.playerMode === 'versus' ? 'away' : 'home';
    const candidates = this.players.filter(
      (p) => p.team === targetTeam && p.role !== 'gk',
    );
    if (candidates.length <= 1) return;
    const current = this.getHumanPlayer(slot);
    let best: PlayerSim | null = null;
    let bestDist = Infinity;
    for (const c of candidates) {
      if (c.id === current.id || (c.humanSlot && c.humanSlot !== slot)) continue;
      const d = Math.hypot(this.ball.x - c.x, this.ball.z - c.z);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    if (best) {
      current.isHumanControlled = false;
      current.humanSlot = null;
      best.isHumanControlled = true;
      best.humanSlot = slot;
    }
  }

  private transferHumanControlTo(target: PlayerSim) {
    if (target.role === 'gk') return;

    if (target.team === 'home') {
      if (this.matchSettings.playerMode === 'coop') {
        if (target.isHumanControlled && target.humanSlot) return;
        const p1 = this.players.find((p) => p.humanSlot === 1);
        const p2 = this.players.find((p) => p.humanSlot === 2);
        const d1 = p1 ? Math.hypot(p1.x - target.x, p1.z - target.z) : Infinity;
        const d2 = p2 ? Math.hypot(p2.x - target.x, p2.z - target.z) : Infinity;
        const slotToTransfer: 1 | 2 = !p1 ? 1 : !p2 ? 2 : d1 >= d2 ? 1 : 2;
        const prev = slotToTransfer === 1 ? p1 : p2;
        if (prev) {
          prev.isHumanControlled = false;
          prev.humanSlot = null;
        }
        target.isHumanControlled = true;
        target.humanSlot = slotToTransfer;
        return;
      }

      const prev = this.players.find((p) => p.humanSlot === 1);
      if (prev && prev.id === target.id) return;
      for (const p of this.players) {
        if (p.team === 'home' && p.humanSlot === 1) {
          p.isHumanControlled = false;
          p.humanSlot = null;
        }
      }
      target.isHumanControlled = true;
      target.humanSlot = 1;
    } else if (
      target.team === 'away' &&
      this.matchSettings.playerMode === 'versus'
    ) {
      const prev = this.players.find((p) => p.humanSlot === 2);
      if (prev && prev.id === target.id) return;
      for (const p of this.players) {
        if (p.team === 'away' && p.humanSlot === 2) {
          p.isHumanControlled = false;
          p.humanSlot = null;
        }
      }
      target.isHumanControlled = true;
      target.humanSlot = 2;
    }
  }

  private assignBallOwner(player: PlayerSim) {
    if (this.ball.ownerId !== player.id) {
      player.dribbleTimer = 0;
    }
    this.ball.ownerId = player.id;
    this.ball.lastTouchTeam = player.team;
    this.ball.lastTouchPlayerId = player.id;
    this.transferHumanControlTo(player);
  }

  private getHumanMoveInput(slot: 1 | 2): { x: number; z: number } {
    let mx = 0;
    let mz = 0;
    if (slot === 1) {
      if (this.keysPressed.has('KeyW')) mz -= 1;
      if (this.keysPressed.has('KeyS')) mz += 1;
      if (this.keysPressed.has('KeyA')) mx -= 1;
      if (this.keysPressed.has('KeyD')) mx += 1;
      if (this.matchSettings.playerMode === 'solo') {
        if (this.keysPressed.has('ArrowUp')) mz -= 1;
        if (this.keysPressed.has('ArrowDown')) mz += 1;
        if (this.keysPressed.has('ArrowLeft')) mx -= 1;
        if (this.keysPressed.has('ArrowRight')) mx += 1;
      }
      mx += this.touchInput.moveX;
      mz += this.touchInput.moveZ;
    } else {
      if (this.keysPressed.has('ArrowUp')) mz -= 1;
      if (this.keysPressed.has('ArrowDown')) mz += 1;
      if (this.keysPressed.has('ArrowLeft')) mx -= 1;
      if (this.keysPressed.has('ArrowRight')) mx += 1;
    }
    return { x: mx, z: mz };
  }

  private releaseHumanShot(slot: 1 | 2 = 1) {
    const human = this.getHumanPlayer(slot);
    const chargeVal = slot === 2 ? this.shotCharge2 : this.shotCharge;
    const charge = Math.max(0.25, Math.min(1, chargeVal));
    if (slot === 2) {
      this.isChargingShot2 = false;
      this.shotCharge2 = 0;
    } else {
      this.isChargingShot = false;
      this.shotCharge = 0;
    }

    if (human.kickCooldown > 0) return;
    const distToBall = Math.hypot(this.ball.x - human.x, this.ball.z - human.z);
    const maxReach =
      this.ball.ownerId && this.ball.ownerId !== human.id ? 1.15 : 1.9;
    if (distToBall < maxReach && this.ball.y < 1.8) {
      const aim = this.getHumanMoveInput(slot);
      const aimMag = Math.hypot(aim.x, aim.z);
      const dirX = aimMag > 0.15 ? aim.x / aimMag : Math.cos(human.facing);
      const dirZ = aimMag > 0.15 ? aim.z / aimMag : Math.sin(human.facing);
      this.executeKick(human, 'shoot', dirX, dirZ, charge);
    }
  }

  private executeKick(
    player: PlayerSim,
    kind: 'pass' | 'shoot',
    dirX: number,
    dirZ: number,
    powerRatio: number,
    targetX?: number,
    targetZ?: number,
  ) {
    const oppGoalX = player.team === 'home' ? PITCH_HALF_X : -PITCH_HALF_X;
    this.ball.ownerId = null;
    this.ball.lastTouchTeam = player.team;
    this.ball.lastTouchPlayerId = player.id;
    player.kickCooldown = kind === 'shoot' ? 0.36 : 0.28;
    player.animState = kind;
    player.animTimer = kind === 'shoot' ? 0.34 : 0.24;

    if (kind === 'pass') {
      const teammates = this.players.filter((p) => p.team === player.team);
      const opponents = this.players.filter((p) => p.team !== player.team);
      let mate: PlayerSim | null = null;
      if (targetX !== undefined && targetZ !== undefined) {
        let bestD = 2.6;
        for (const t of teammates) {
          if (t.id === player.id) continue;
          const d = Math.hypot(t.x - targetX, t.z - targetZ);
          if (d < bestD) {
            bestD = d;
            mate = t;
          }
        }
      } else {
        // Pass to a teammate in the forward/lateral aim hemisphere (never spin around backward!)
        mate = findBestPassTarget(player, teammates, dirX, dirZ, opponents, 0.02);
      }

      const tx = mate ? mate.x : targetX ?? player.x + dirX * 11;
      const tz = mate ? mate.z : targetZ ?? player.z + dirZ * 11;
      const vel = computePassVelocity(
        this.ball.x,
        this.ball.z,
        tx,
        tz,
        mate?.vx ?? 0,
        mate?.vz ?? 0,
      );
      this.ball.vx = vel.vx;
      this.ball.vy = vel.vy;
      this.ball.vz = vel.vz;
      if (player.team === 'home') this.stats.homePasses += 1;
      else this.stats.awayPasses += 1;

      soundEngine.playKick(0.35);
      this.spawnParticles(this.ball.x, 0.1, this.ball.z, 5, [0x4ade80, 0xfef08a], 3.0, 0.65);

      // Automatically switch human control to home outfield pass receiver (even on GK/bot passes)
      if (mate && mate.role !== 'gk') {
        this.transferHumanControlTo(mate);
      }
    } else {
      const aimX = targetX !== undefined ? targetX - player.x : dirX;
      const aimZ = targetZ !== undefined ? targetZ - player.z : dirZ;
      const vel = computeShotVelocity(
        player.x,
        player.z,
        aimX,
        aimZ,
        powerRatio,
        oppGoalX,
        player.isHumanControlled ? 0.38 : 0.15,
      );
      this.ball.vx = vel.vx;
      this.ball.vy = vel.vy;
      this.ball.vz = vel.vz;
      this.ball.spinZ = (Math.random() - 0.5) * 8;

      if (player.team === 'home') this.stats.homeShots += 1;
      else this.stats.awayShots += 1;

      soundEngine.playKick(0.65 + powerRatio * 0.35);
      this.hitstopTimer = powerRatio > 0.72 ? 0.035 : 0;
      this.trauma = Math.min(0.6, this.trauma + powerRatio * 0.25);
      this.spawnParticles(this.ball.x, 0.15, this.ball.z, 10, [0xfacc15, 0xf8fafc, 0x4ade80], 5.5, 0.85);
    }
  }

  private stepSimulation(rawDt: number) {
    const dt = Math.min(rawDt, 0.05);
    const speedFactor =
      this.matchSettings.gameSpeed === 'slow'
        ? 0.84
        : this.matchSettings.gameSpeed === 'fast'
          ? 1.16
          : 1.0;

    // Update particles & goal net ripples even during hitstop/goal pause
    this.updateParticles(dt);
    updateGoalNetRipple(this.leftGoal, this.elapsed, dt);
    updateGoalNetRipple(this.rightGoal, this.elapsed, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.4);

    if (this.phase === 'title') {
      // Ambient stadium warm-up motion behind Lobby
      for (const p of this.players) {
        if (p.role === 'gk') continue;
        const t = this.elapsed * 0.72 + p.number;
        p.vx = Math.cos(t) * 1.4;
        p.vz = Math.sin(t * 1.3) * 1.3;
        p.x = p.homeX + Math.sin(t) * 2.0;
        p.z = p.homeZ + Math.cos(t * 1.3) * 1.6;
        p.facing = Math.atan2(p.vz, p.vx);
        p.gaitPhase += Math.hypot(p.vx, p.vz) * dt * 2.1;
        p.animState = 'run';
      }
      this.updateVisualTransforms(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.phase !== 'playing') {
      this.updateVisualTransforms(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateVisualTransforms(dt);
      this.updateCamera(dt);
      return;
    }

    // Handle active goal celebration pause
    if (this.goalCelebrationTimer > 0) {
      this.goalCelebrationTimer -= dt;
      this.stepBallPhysics(dt * 0.65, false, false);
      for (const p of this.players) {
        if (
          this.lastGoalEvent &&
          p.team === this.lastGoalEvent.scoringTeam &&
          p.role !== 'gk'
        ) {
          p.animState = 'celebrate';
        } else {
          p.animState = 'idle';
        }
      }
      if (this.goalCelebrationTimer <= 0) {
        this.lastGoalEvent = null;
        this.resetPositionsForKickoff();
        soundEngine.playWhistle('kickoff');
        this.emitHudSnapshot();
      }
      this.updateVisualTransforms(dt);
      this.updateCamera(dt);
      return;
    }

    // Handle out-of-bounds set-piece restart pause (Taç / Korner / Kale Vuruşu)
    if (this.setPieceTimer > 0) {
      this.setPieceTimer -= dt;
      this.stepBallPhysics(dt * 0.35, false, false);
      for (const p of this.players) {
        p.vx = 0;
        p.vz = 0;
        p.animState = 'idle';
      }
      if (this.setPieceTimer <= 0) {
        this.lastSetPieceEvent = null;
        this.justPressed.clear();
        this.emitHudSnapshot();
      }
      this.updateVisualTransforms(dt);
      this.updateCamera(dt);
      return;
    }

    // Match Clock
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.phase = 'gameover';
      soundEngine.playWhistle('fulltime');
      soundEngine.playVictoryFanfare(this.stats.homeScore >= this.stats.awayScore);
      this.emitHudSnapshot();
      this.callbacks.onMatchEnd({ ...this.stats });
      return;
    }

    // Charge shots while key/mouse/touch button held
    if (this.isChargingShot) {
      this.shotCharge = Math.min(1, this.shotCharge + dt * 1.1);
    }
    if (this.isChargingShot2) {
      this.shotCharge2 = Math.min(1, this.shotCharge2 + dt * 1.1);
    }
    if (this.gkHoldTimer > 0) {
      this.gkHoldTimer = Math.max(0, this.gkHoldTimer - dt);
    }

    const simDt = dt * speedFactor;

    // Guarantee invariant: if any home outfield player currently owns the ball, human controls them
    if (this.ball.ownerId) {
      const currentOwner = this.players.find((o) => o.id === this.ball.ownerId);
      if (currentOwner && currentOwner.role !== 'gk' && !currentOwner.isHumanControlled) {
        this.transferHumanControlTo(currentOwner);
      }
    }

    // Pick at most 1 defending/loose-ball presser per team; NEVER chase your own teammate with the ball!
    const currentBallOwner = this.ball.ownerId
      ? this.players.find((o) => o.id === this.ball.ownerId)
      : undefined;
    const chaserByTeam: Record<'home' | 'away', string | null> = {
      home: null,
      away: null,
    };
    (['home', 'away'] as const).forEach((team) => {
      if (currentBallOwner && currentBallOwner.team === team) {
        chaserByTeam[team] = null;
        return;
      }

      let bestBotId: string | null = null;
      let bestBotDist = Infinity;
      let closestHumanDist = Infinity;
      for (const p of this.players) {
        if (p.team !== team || p.role === 'gk') continue;
        const d = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
        if (p.isHumanControlled) {
          if (d < closestHumanDist) closestHumanDist = d;
        } else if (d < bestBotDist) {
          bestBotDist = d;
          bestBotId = p.id;
        }
      }

      // If a human player is already closer to a loose ball (or right on it), let teammates spread into pass lanes
      if (!currentBallOwner && closestHumanDist < Math.min(bestBotDist + 1.2, 4.5)) {
        chaserByTeam[team] = null;
      } else {
        chaserByTeam[team] = bestBotId;
      }
    });

    const diffProfile = DIFFICULTY_PROFILES[this.matchSettings.difficulty];

    // Switch human players
    if (this.justPressed.has('KeyQ')) {
      this.switchHumanPlayer(1);
    }
    if (
      this.matchSettings.playerMode !== 'solo' &&
      (this.justPressed.has('KeyO') || this.justPressed.has('Period'))
    ) {
      this.switchHumanPlayer(2);
    }

    // Step each player
    for (const p of this.players) {
      p.kickCooldown = Math.max(0, p.kickCooldown - simDt);
      p.tackleCooldown = Math.max(0, p.tackleCooldown - simDt);
      if (this.ball.ownerId === p.id) {
        p.dribbleTimer += simDt;
      } else {
        p.dribbleTimer = 0;
      }
      p.landingSquash = Math.max(0, p.landingSquash - simDt * 4.5);
      if (p.animTimer > 0) {
        p.animTimer = Math.max(0, p.animTimer - simDt);
        if (p.animTimer === 0 && ['pass', 'shoot', 'dive'].includes(p.animState)) {
          p.animState = 'idle';
        }
      }

      let moveX = 0;
      let moveZ = 0;
      let wantSprint = false;
      let wantJump = false;

      if (p.isHumanControlled) {
        const slot = p.humanSlot ?? 1;
        if (slot === 1) {
          if (this.keysPressed.has('KeyW')) moveZ -= 1;
          if (this.keysPressed.has('KeyS')) moveZ += 1;
          if (this.keysPressed.has('KeyA')) moveX -= 1;
          if (this.keysPressed.has('KeyD')) moveX += 1;
          if (this.matchSettings.playerMode === 'solo') {
            if (this.keysPressed.has('ArrowUp')) moveZ -= 1;
            if (this.keysPressed.has('ArrowDown')) moveZ += 1;
            if (this.keysPressed.has('ArrowLeft')) moveX -= 1;
            if (this.keysPressed.has('ArrowRight')) moveX += 1;
          }

          moveX += this.touchInput.moveX;
          moveZ += this.touchInput.moveZ;

          wantSprint =
            this.keysPressed.has('ShiftLeft') ||
            (this.matchSettings.playerMode === 'solo' &&
              this.keysPressed.has('ShiftRight')) ||
            this.touchInput.sprint;
          wantJump = this.justPressed.has('Space');

          if (this.justPressed.has('KeyE') || this.justPressed.has('KeyX')) {
            const distToBall = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
            const maxReach =
              this.ball.ownerId && this.ball.ownerId !== p.id ? 1.15 : 1.85;
            if (distToBall < maxReach && this.ball.y < 1.6 && p.kickCooldown <= 0) {
              const aimMag = Math.hypot(moveX, moveZ);
              const px = aimMag > 0.15 ? moveX / aimMag : Math.cos(p.facing);
              const pz = aimMag > 0.15 ? moveZ / aimMag : Math.sin(p.facing);
              this.executeKick(p, 'pass', px, pz, 0.5);
            } else if (distToBall >= maxReach) {
              this.switchHumanPlayer(1);
            }
          }
        } else {
          // Player 2 controls (2-player Co-op or Versus)
          if (this.keysPressed.has('ArrowUp')) moveZ -= 1;
          if (this.keysPressed.has('ArrowDown')) moveZ += 1;
          if (this.keysPressed.has('ArrowLeft')) moveX -= 1;
          if (this.keysPressed.has('ArrowRight')) moveX += 1;

          wantSprint = this.keysPressed.has('ShiftRight');
          wantJump = this.justPressed.has('KeyK') || this.justPressed.has('Numpad0');

          if (this.justPressed.has('Enter')) {
            const distToBall = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
            const maxReach =
              this.ball.ownerId && this.ball.ownerId !== p.id ? 1.15 : 1.85;
            if (distToBall < maxReach && this.ball.y < 1.6 && p.kickCooldown <= 0) {
              const aimMag = Math.hypot(moveX, moveZ);
              const px = aimMag > 0.15 ? moveX / aimMag : Math.cos(p.facing);
              const pz = aimMag > 0.15 ? moveZ / aimMag : Math.sin(p.facing);
              this.executeKick(p, 'pass', px, pz, 0.5);
            } else if (distToBall >= maxReach) {
              this.switchHumanPlayer(2);
            }
          }
        }
      } else {
        const decision = computeBotDecision(
          p,
          this.players,
          this.ball,
          this.matchSettings.difficulty,
          chaserByTeam[p.team] === p.id,
        );
        moveX = decision.moveX;
        moveZ = decision.moveZ;
        wantSprint = decision.sprint;
        wantJump = decision.jump;

        if (decision.action === 'dive' && p.animTimer <= 0) {
          p.animState = 'dive';
          p.animTimer = 0.48;
          p.diveDirZ = decision.moveZ;
          p.vz += Math.sign(decision.moveZ || 1) * diffProfile.gkSaveSpeed;
        } else if (
          decision.action === 'pass' &&
          p.kickCooldown <= 0 &&
          !(p.role === 'gk' && this.gkHoldTimer > 0)
        ) {
          const jitter = (Math.random() - 0.5) * diffProfile.passAccuracy;
          const dx = decision.targetX - p.x;
          const dz = decision.targetZ - p.z;
          const cos = Math.cos(jitter);
          const sin = Math.sin(jitter);
          this.executeKick(
            p,
            'pass',
            dx * cos - dz * sin,
            dx * sin + dz * cos,
            0.5,
            decision.targetX,
            decision.targetZ,
          );
        } else if (
          decision.action === 'shoot' &&
          p.kickCooldown <= 0 &&
          !(p.role === 'gk' && this.gkHoldTimer > 0)
        ) {
          const noiseZ = (Math.random() - 0.5) * diffProfile.shotAccuracy * 2;
          this.executeKick(
            p,
            'shoot',
            decision.targetX - p.x,
            decision.targetZ + noiseZ - p.z,
            decision.shotPower,
            decision.targetX,
            decision.targetZ + noiseZ,
          );
        }
      }

      // Normalize movement vector (preserves proportional analog joystick control!)
      const mag = Math.hypot(moveX, moveZ);
      if (mag > 1) {
        moveX /= mag;
        moveZ /= mag;
      }

      const isSprinting = wantSprint && p.stamina > 8 && mag > 0.1;
      if (isSprinting) {
        p.stamina = Math.max(0, p.stamina - simDt * 20);
      } else {
        p.stamina = Math.min(100, p.stamina + simDt * 15);
      }

      const baseSpeed = p.role === 'gk' ? 4.4 : 5.3;
      const botMul = p.isHumanControlled ? 1.0 : diffProfile.botSpeedMultiplier;
      const targetSpeed = baseSpeed * botMul * (isSprinting ? 1.28 : 1.0);

      const targetVx = moveX * targetSpeed;
      const targetVz = moveZ * targetSpeed;
      const accel = 1 - Math.exp(-11.5 * simDt);
      p.vx += (targetVx - p.vx) * accel;
      p.vz += (targetVz - p.vz) * accel;

      // Jump & Aerial Header
      if (wantJump && p.y <= 0.02) {
        p.vy = 6.9;
        p.animState = 'jump';
        if (p.isHumanControlled) soundEngine.playJump();
      }

      p.vy -= GRAVITY * simDt;
      p.x += p.vx * simDt;
      p.z += p.vz * simDt;
      p.y += p.vy * simDt;

      if (p.y <= 0) {
        if (p.vy < -3.5) {
          p.landingSquash = 1.0;
        }
        p.y = 0;
        p.vy = 0;
        if (p.animState === 'jump') p.animState = 'idle';
      }

      // Keep players within playable touchline/endline apron & away from side netting
      p.x = Math.max(-PITCH_HALF_X - 0.9, Math.min(PITCH_HALF_X + 0.9, p.x));
      p.z = Math.max(-PITCH_HALF_Z - 0.9, Math.min(PITCH_HALF_Z + 0.9, p.z));
      if (Math.abs(p.z) > GOAL_HALF_Z - 0.15 && Math.abs(p.x) > PITCH_HALF_X - 0.05) {
        p.x = Math.sign(p.x) * (PITCH_HALF_X - 0.05);
      }

      const moveSpeed = Math.hypot(p.vx, p.vz);
      if (p.role === 'gk' && p.animState !== 'dive') {
        // FIFA-style GK always faces the ball & pitch while side-shuffling across goal
        const lookToBall = Math.atan2(this.ball.z - p.z, this.ball.x - p.x);
        let diff = lookToBall - p.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.facing += diff * (1 - Math.exp(-8.5 * simDt));
      } else if (moveSpeed > 0.35) {
        const desiredFacing = Math.atan2(p.vz, p.vx);
        let diff = desiredFacing - p.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.facing += diff * (1 - Math.exp(-9.5 * simDt));
      }

      // Distance-synced gait phase (never skates!)
      p.gaitPhase += moveSpeed * simDt * 2.15;

      if (p.animTimer <= 0 && p.y <= 0.02) {
        if (moveSpeed > 6.1) p.animState = 'sprint';
        else if (moveSpeed > 0.35) p.animState = 'run';
        else p.animState = 'idle';
      }
    }

    // Player-to-Player Soft Separation (extra clearance near the ball so two players never pinch it)
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const nearBall =
          Math.hypot(a.x - this.ball.x, a.z - this.ball.z) < 1.5 ||
          Math.hypot(b.x - this.ball.x, b.z - this.ball.z) < 1.5;
        const minD = nearBall ? PLAYER_RADIUS * 2.25 : PLAYER_RADIUS * 2.0;
        if (d > 0.001 && d < minD) {
          const push = (minD - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          a.x -= nx * push;
          a.z -= nz * push;
          b.x += nx * push;
          b.z += nz * push;
        }
      }
    }

    // Goalpost collision push-out so players never snag on goalposts
    const pPostXs = [-PITCH_HALF_X, PITCH_HALF_X];
    const pPostZs = [-GOAL_HALF_Z, GOAL_HALF_Z];
    const minPostDist = PLAYER_RADIUS + 0.14;
    for (const p of this.players) {
      for (const px of pPostXs) {
        for (const pz of pPostZs) {
          const dx = p.x - px;
          const dz = p.z - pz;
          const d = Math.hypot(dx, dz);
          if (d < minPostDist && d > 0.001) {
            p.x = px + (dx / d) * minPostDist;
            p.z = pz + (dz / d) * minPostDist;
          }
        }
      }
    }

    // Ball-Player Dribbling, Interception & Header Collisions
    this.handleBallPlayerInteractions(simDt);

    // Step Ball Physics, Goal Detection & Out-of-Bounds Restarts
    this.stepBallPhysics(simDt, true, true);

    // Track possession stats
    if (this.ball.lastTouchTeam === 'home') this.stats.homePossessionTime += simDt;
    else if (this.ball.lastTouchTeam === 'away') this.stats.awayPossessionTime += simDt;

    this.justPressed.clear();
    this.updateVisualTransforms(dt);
    this.updateCamera(dt);

    // Throttle React HUD updates to <= 12Hz
    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private handleBallPlayerInteractions(dt: number) {
    let ownershipChanged = false;

    for (const p of this.players) {
      if (p.kickCooldown > 0 || ownershipChanged) continue;
      const dx = this.ball.x - p.x;
      const dz = this.ball.z - p.z;
      const distXZ = Math.hypot(dx, dz);

      // Aerial header when player jumps into ball
      if (p.y > 0.25 && distXZ < 0.95 && Math.abs(this.ball.y - (p.y + 1.55)) < 0.65) {
        const hx = Math.cos(p.facing);
        const hz = Math.sin(p.facing);
        this.ball.ownerId = null;
        this.ball.lastTouchTeam = p.team;
        this.ball.lastTouchPlayerId = p.id;
        this.ball.vx = hx * 13.5 + p.vx * 0.4;
        this.ball.vy = 4.2;
        this.ball.vz = hz * 13.5 + p.vz * 0.4;
        p.kickCooldown = 0.3;
        this.transferHumanControlTo(p);
        soundEngine.playKick(0.5);
        ownershipChanged = true;
        continue;
      }

      // Goalkeeper dive/save block (only on loose balls or opponent shots, never re-catching own hold!)
      if (
        p.role === 'gk' &&
        distXZ < 1.05 &&
        this.ball.y < 2.2 &&
        this.ball.ownerId !== p.id &&
        p.tackleCooldown <= 0
      ) {
        const currentOwner = this.ball.ownerId
          ? this.players.find((o) => o.id === this.ball.ownerId)
          : null;
        if (!currentOwner || currentOwner.team !== p.team) {
          if (currentOwner) {
            currentOwner.tackleCooldown = 0.85;
            currentOwner.kickCooldown = 0.4;
          }
          p.tackleCooldown = 0.55;
          this.gkHoldTimer = 0.45;
          this.assignBallOwner(p);
          this.ball.x = p.x + Math.cos(p.facing) * 0.48;
          this.ball.z = p.z + Math.sin(p.facing) * 0.48;
          this.ball.y = BALL_RADIUS;
          this.ball.vx = 0;
          this.ball.vy = 0;
          this.ball.vz = 0;
          soundEngine.playKick(0.45);
          ownershipChanged = true;
          continue;
        }
      }

      // Dribble control / opponent tackle steal (trap passes cleanly up to thigh height)
      if (p.role !== 'gk' && this.ball.y < 1.45) {
        if (this.ball.ownerId === null && distXZ < 1.0) {
          p.tackleCooldown = Math.max(p.tackleCooldown, 0.25);
          this.assignBallOwner(p);
          ownershipChanged = true;
          continue;
        }
        if (
          this.ball.ownerId !== null &&
          this.ball.ownerId !== p.id &&
          distXZ < 0.82 &&
          p.tackleCooldown <= 0
        ) {
          const currentOwner = this.players.find((o) => o.id === this.ball.ownerId);
          if (currentOwner && currentOwner.team !== p.team) {
            currentOwner.tackleCooldown = 0.9;
            currentOwner.kickCooldown = 0.42;
            p.tackleCooldown = 0.55;

            // Gently separate contested players & place ball cleanly in stealer's stride
            const sepX = currentOwner.x - p.x;
            const sepZ = currentOwner.z - p.z;
            const sepD = Math.hypot(sepX, sepZ) || 1;
            currentOwner.x += (sepX / sepD) * 0.35;
            currentOwner.z += (sepZ / sepD) * 0.35;

            this.assignBallOwner(p);
            this.ball.x = p.x + Math.cos(p.facing) * 0.56;
            this.ball.z = p.z + Math.sin(p.facing) * 0.56;
            this.ball.y = BALL_RADIUS;
            this.ball.vy = 0;
            soundEngine.playKick(0.32);
            ownershipChanged = true;
            continue;
          }
        }
      }
    }

    // Smooth, frame-rate-independent dribble touch in front of owner's cleats
    if (this.ball.ownerId) {
      const owner = this.players.find((p) => p.id === this.ball.ownerId);
      if (owner) {
        const dist = Math.hypot(this.ball.x - owner.x, this.ball.z - owner.z);
        if (dist > 1.75 || this.ball.y > 1.35) {
          this.ball.ownerId = null;
          owner.kickCooldown = Math.max(owner.kickCooldown, 0.2);
          owner.dribbleTimer = 0;
        } else {
          const leadDist = owner.role === 'gk' ? 0.48 : 0.56;
          const leadX = owner.x + Math.cos(owner.facing) * leadDist;
          const leadZ = owner.z + Math.sin(owner.facing) * leadDist;
          const follow = 1 - Math.exp(-22 * dt);
          const prevX = this.ball.x;
          const prevZ = this.ball.z;
          this.ball.x += (leadX - this.ball.x) * follow;
          this.ball.z += (leadZ - this.ball.z) * follow;
          const invDt = dt > 0.001 ? 1 / dt : 60;
          this.ball.vx = (this.ball.x - prevX) * invDt;
          this.ball.vz = (this.ball.z - prevZ) * invDt;
          this.ball.y = BALL_RADIUS;
          this.ball.vy = 0;
        }
      } else {
        this.ball.ownerId = null;
      }
    }
  }

  private stepBallPhysics(dt: number, checkGoals: boolean, checkBounds: boolean) {
    if (!this.ball.ownerId) {
      this.ball.vy -= GRAVITY * dt;
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      this.ball.z += this.ball.vz * dt;

      // Air drag
      const airDrag = Math.exp(-0.35 * dt);
      this.ball.vx *= airDrag;
      this.ball.vz *= airDrag;

      // Ground bounce & grass rolling friction
      if (this.ball.y <= BALL_RADIUS) {
        if (this.ball.vy < -2.4) {
          soundEngine.playBounce(Math.min(1, Math.abs(this.ball.vy) / 14));
        }
        this.ball.y = BALL_RADIUS;
        this.ball.vy = Math.abs(this.ball.vy) > 1.8 ? -this.ball.vy * 0.58 : 0;
        const groundDrag = Math.exp(-1.55 * dt);
        this.ball.vx *= groundDrag;
        this.ball.vz *= groundDrag;
      }
    }

    // Goalpost & Crossbar collisions
    const postXs = [-PITCH_HALF_X, PITCH_HALF_X];
    const postZs = [-GOAL_HALF_Z, GOAL_HALF_Z];
    for (const px of postXs) {
      for (const pz of postZs) {
        if (this.ball.y < GOAL_HEIGHT + BALL_RADIUS) {
          const dx = this.ball.x - px;
          const dz = this.ball.z - pz;
          const d = Math.hypot(dx, dz);
          const minD = BALL_RADIUS + 0.08;
          if (d < minD && d > 0.001) {
            const nx = dx / d;
            const nz = dz / d;
            this.ball.x = px + nx * minD;
            this.ball.z = pz + nz * minD;
            const dot = this.ball.vx * nx + this.ball.vz * nz;
            if (dot < 0) {
              this.ball.vx -= 1.75 * dot * nx;
              this.ball.vz -= 1.75 * dot * nz;
              soundEngine.playPostHit();
              this.trauma = Math.min(0.6, this.trauma + 0.2);
            }
          }
        }
      }
    }

    // Goal detection!
    if (checkGoals && this.goalCelebrationTimer <= 0) {
      const scoredBy = detectGoal(this.ball);
      if (scoredBy) {
        this.onGoalScored(scoredBy);
        return;
      }
    }

    // Out-of-Bounds detection (Taç / Korner / Kale Vuruşu) stops ball cleanly before players snag
    if (checkBounds && this.goalCelebrationTimer <= 0 && this.setPieceTimer <= 0) {
      const oob = detectOutOfBounds(this.ball);
      if (oob) {
        this.onOutOfBounds(oob);
        return;
      }
    }

    // Keep ball inside goal net cavity during celebration
    const inGoalZ = Math.abs(this.ball.z) < GOAL_HALF_Z - BALL_RADIUS;
    if (inGoalZ && this.ball.y < GOAL_HEIGHT) {
      const maxGoalX = PITCH_HALF_X + GOAL_DEPTH - BALL_RADIUS;
      if (this.ball.x > maxGoalX) {
        this.ball.x = maxGoalX;
        this.ball.vx = -Math.abs(this.ball.vx) * 0.35;
      }
      if (this.ball.x < -maxGoalX) {
        this.ball.x = -maxGoalX;
        this.ball.vx = Math.abs(this.ball.vx) * 0.35;
      }
    }

    // Safety perimeter clamp (only hit during celebrations/rests)
    const boundX = PITCH_HALF_X + 2.4;
    const boundZ = PITCH_HALF_Z + 2.1;
    if (!inGoalZ || this.ball.y >= GOAL_HEIGHT) {
      if (this.ball.x > boundX) {
        this.ball.x = boundX;
        this.ball.vx = -Math.abs(this.ball.vx) * 0.55;
      } else if (this.ball.x < -boundX) {
        this.ball.x = -boundX;
        this.ball.vx = Math.abs(this.ball.vx) * 0.55;
      }
    }
    if (this.ball.z > boundZ) {
      this.ball.z = boundZ;
      this.ball.vz = -Math.abs(this.ball.vz) * 0.55;
    } else if (this.ball.z < -boundZ) {
      this.ball.z = -boundZ;
      this.ball.vz = Math.abs(this.ball.vz) * 0.55;
    }
  }

  private onOutOfBounds(oob: OutOfBoundsResult) {
    this.ball.ownerId = null;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.x = oob.restartX;
    this.ball.y = BALL_RADIUS;
    this.ball.z = oob.restartZ;

    const candidates = this.players.filter((p) => p.team === oob.awardedTeam);
    let taker: PlayerSim | undefined;
    if (oob.type === 'goalkick') {
      taker = candidates.find((p) => p.role === 'gk') || candidates[0];
    } else {
      const outfielders = candidates.filter((p) => p.role !== 'gk');
      const pool = outfielders.length > 0 ? outfielders : candidates;
      let bestD = Infinity;
      for (const c of pool) {
        const d = Math.hypot(c.x - oob.restartX, c.z - oob.restartZ);
        if (d < bestD) {
          bestD = d;
          taker = c;
        }
      }
    }

    if (taker) {
      const toCenterX = 0 - oob.restartX;
      const toCenterZ = 0 - oob.restartZ;
      const len = Math.hypot(toCenterX, toCenterZ) || 1;
      const dirX = toCenterX / len;
      const dirZ = toCenterZ / len;
      taker.x = Math.max(
        -PITCH_HALF_X - 0.7,
        Math.min(PITCH_HALF_X + 0.7, oob.restartX - dirX * 0.9),
      );
      taker.z = Math.max(
        -PITCH_HALF_Z - 0.7,
        Math.min(PITCH_HALF_Z + 0.7, oob.restartZ - dirZ * 0.9),
      );
      taker.y = 0;
      taker.vx = 0;
      taker.vy = 0;
      taker.vz = 0;
      taker.facing = Math.atan2(dirZ, dirX);
      taker.kickCooldown = 0.15;

      if (oob.awardedTeam === 'home' && taker.role !== 'gk') {
        this.transferHumanControlTo(taker);
      }
    }

    for (const p of this.players) {
      if (taker && p.id === taker.id) continue;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      p.y = 0;
      const dx = p.x - oob.restartX;
      const dz = p.z - oob.restartZ;
      const d = Math.hypot(dx, dz);
      if (d < 4.2) {
        const nx = d > 0.05 ? dx / d : oob.restartX > 0 ? -1 : 1;
        const nz = d > 0.05 ? dz / d : oob.restartZ > 0 ? -1 : 1;
        p.x = Math.max(
          -PITCH_HALF_X + 0.6,
          Math.min(PITCH_HALF_X - 0.6, oob.restartX + nx * 4.4),
        );
        p.z = Math.max(
          -PITCH_HALF_Z + 0.6,
          Math.min(PITCH_HALF_Z - 0.6, oob.restartZ + nz * 4.4),
        );
      }
    }

    const teamCfg =
      oob.awardedTeam === 'home'
        ? this.matchSettings.homeTeam
        : this.matchSettings.awayTeam;

    this.lastSetPieceEvent = {
      type: oob.type,
      awardedTeam: oob.awardedTeam,
      teamName: teamCfg.name,
      restartX: oob.restartX,
      restartZ: oob.restartZ,
    };
    this.setPieceTimer = 0.85;
    this.isChargingShot = false;
    this.shotCharge = 0;

    soundEngine.playWhistle('kickoff');
    this.emitHudSnapshot();
  }

  private onGoalScored(scoringTeam: 'home' | 'away') {
    if (scoringTeam === 'home') {
      this.stats.homeScore += 1;
      this.rightGoal.rippleStrength = 1.0;
    } else {
      this.stats.awayScore += 1;
      this.leftGoal.rippleStrength = 1.0;
    }

    const scorer =
      this.players.find((p) => p.id === this.ball.lastTouchPlayerId) ||
      this.players.find((p) => p.team === scoringTeam && p.role !== 'gk');
    const teamCfg =
      scoringTeam === 'home'
        ? this.matchSettings.homeTeam
        : this.matchSettings.awayTeam;

    this.lastGoalEvent = {
      scoringTeam,
      scorerNumber: scorer?.number ?? 10,
      teamName: teamCfg.name,
      isOwnGoal: scorer ? scorer.team !== scoringTeam : false,
    };
    this.goalCelebrationTimer = 2.6;
    this.setPieceTimer = 0;
    this.lastSetPieceEvent = null;
    this.trauma = 0.55;

    soundEngine.playWhistle('goal');
    soundEngine.playGoalCheer();
    this.spawnParticles(
      this.ball.x,
      1.4,
      this.ball.z,
      40,
      [0xfacc15, 0xef4444, 0x3b82f6, 0x10b981, 0xffffff],
      8.5,
      1.3,
    );
    this.emitHudSnapshot();
  }

  private updateParticles(dt: number) {
    let anyChanged = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;

      const fade = 1 - p.life / p.maxLife;
      const s = p.size * fade;
      _pos.set(p.x, p.y, p.z);
      _quat.setFromAxisAngle(_v1.set(0, 1, 0), p.life * 6);
      _scale.set(s, s, s);
      _mat4.compose(_pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.colorHex));
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateVisualTransforms(dt: number) {
    // Players
    for (const p of this.players) {
      const rig = this.playerRigs.get(p.id);
      if (rig) {
        animatePlayerRig(rig, p, this.elapsed, dt);
      }
    }

    // Ball position & realistic spin roll
    this.ballVisual.group.position.set(this.ball.x, this.ball.y, this.ball.z);
    const speedXZ = Math.hypot(this.ball.vx, this.ball.vz);
    if (speedXZ > 0.1) {
      _v1.set(-this.ball.vz, 0, this.ball.vx).normalize();
      this.ballVisual.sphere.rotateOnWorldAxis(
        _v1,
        -(speedXZ * dt) / BALL_RADIUS,
      );
    }

    // Ball ground shadow
    this.ballVisual.shadow.position.set(this.ball.x, 0.015, this.ball.z);
    const ballAir = Math.max(0.4, 1 - (this.ball.y - BALL_RADIUS) * 0.14);
    this.ballVisual.shadow.scale.set(ballAir, ballAir, 1);

    // Crowd cheering on goal!
    const cheerIntensity = this.goalCelebrationTimer > 0 ? 0.52 : 0.06;
    const cheerSpeed = this.goalCelebrationTimer > 0 ? 10 : 2.2;
    for (let i = 0; i < this.stadium.crowdBaseMatrices.length; i++) {
      const base = this.stadium.crowdBaseMatrices[i];
      const hop =
        Math.max(0, Math.sin(this.elapsed * cheerSpeed + this.stadium.crowdPhases[i])) *
        cheerIntensity;
      _mat4.copy(base);
      _mat4.elements[13] += hop;
      this.stadium.crowdMesh.setMatrixAt(i, _mat4);
    }
    this.stadium.crowdMesh.instanceMatrix.needsUpdate = true;

    // Corner flag flutter
    for (let i = 0; i < this.stadium.cornerFlags.length; i++) {
      this.stadium.cornerFlags[i].rotation.y =
        Math.sin(this.elapsed * 4.5 + i) * 0.25;
    }
  }

  private updateCamera(dt: number) {
    if (this.phase === 'title') {
      // Smooth stadium flyover tour inside the open bowl showing pitch, goals, crowd & floodlights
      const a = this.elapsed * 0.14;
      _camPos.set(Math.sin(a) * 26, 14.5 + Math.sin(a * 0.7) * 2.2, Math.cos(a) * 21);
      _camTarget.set(0, 1.2, 0);
    } else if (this.goalCelebrationTimer > 0) {
      // Dramatic zoom toward goal scorer / goal mouth
      _camTarget.set(this.ball.x * 0.75, 1.4, this.ball.z * 0.5);
      const side = this.ball.x > 0 ? -1 : 1;
      _camPos.set(
        this.ball.x + side * 12,
        6.5,
        this.ball.z + (this.ball.z >= 0 ? 11 : -11),
      );
    } else {
      const human = this.getHumanPlayer();
      const mode = this.gameSettings.cameraMode;
      const zoom = Math.max(0.6, Math.min(1.55, this.gameSettings.cameraZoom ?? 1.0));
      const focusX = this.ball.x * 0.65 + human.x * 0.35;
      const focusZ = this.ball.z * 0.65 + human.z * 0.35;

      if (mode === 'broadcast') {
        _camTarget.set(focusX * 0.65, 0.5, focusZ * 0.5);
        _camPos.set(
          focusX * 0.65 + (focusX * -0.2) * zoom,
          Math.max(3.6, 21.5 * zoom),
          focusZ * 0.5 + (29.0 - focusZ * 0.3) * zoom,
        );
      } else if (mode === 'close') {
        _camTarget.set(
          human.x * 0.4 + this.ball.x * 0.6,
          1.1,
          human.z * 0.4 + this.ball.z * 0.6,
        );
        _camPos.set(
          _camTarget.x - 10.0 * zoom,
          Math.max(3.2, 7.6 * zoom),
          _camTarget.z + 11.2 * zoom,
        );
      } else if (mode === 'pro') {
        const attackDir = human.team === 'home' ? 1 : -1;
        _camTarget.set(
          human.x + attackDir * 9.5,
          1.1,
          human.z * 0.65 + this.ball.z * 0.35,
        );
        _camPos.set(
          human.x - attackDir * 11.2 * zoom,
          Math.max(3.2, 6.2 * zoom),
          human.z - human.z * 0.14 * zoom,
        );
      } else if (mode === 'overhead') {
        _camTarget.set(focusX * 0.45, 0, focusZ * 0.45);
        _camPos.set(
          _camTarget.x,
          Math.max(8.0, 32.5 * zoom),
          _camTarget.z + 9.2 * zoom,
        );
      } else {
        // Dynamic 3/4 action cam inside bowl edge
        _camTarget.set(focusX * 0.78, 0.8, focusZ * 0.62);
        _camPos.set(
          _camTarget.x + (-focusX * 0.26 - 5.5) * zoom,
          Math.max(3.5, 16.5 * zoom),
          _camTarget.z + (23.0 - focusZ * 0.24) * zoom,
        );
      }
    }

    const dampFactor = 1 - Math.exp(-5.5 * dt);
    this.camPosCurrent.lerp(_camPos, dampFactor);
    this.camLookCurrent.lerp(_camTarget, dampFactor);

    // Trauma camera shake
    const shake = this.trauma * this.trauma * 0.45;
    this.camera.position.set(
      this.camPosCurrent.x + (Math.random() - 0.5) * shake,
      this.camPosCurrent.y + (Math.random() - 0.5) * shake,
      this.camPosCurrent.z + (Math.random() - 0.5) * shake,
    );
    this.camera.lookAt(this.camLookCurrent);
  }

  private emitHudSnapshot() {
    const human = this.getHumanPlayer(1);
    const human2 =
      this.matchSettings.playerMode !== 'solo' ? this.getHumanPlayer(2) : null;
    this.callbacks.onHudUpdate({
      phase: this.phase,
      timeRemaining: this.timeRemaining,
      stats: { ...this.stats },
      stamina: Math.round(human?.stamina ?? 100),
      shotCharge: this.shotCharge,
      isChargingShot: this.isChargingShot,
      activePlayerNumber: human?.number ?? 10,
      secondPlayerNumber: human2?.number ?? null,
      playerMode: this.matchSettings.playerMode,
      goalBanner: this.lastGoalEvent ? { ...this.lastGoalEvent } : null,
      setPieceBanner: this.lastSetPieceEvent ? { ...this.lastSetPieceEvent } : null,
      cameraMode: this.gameSettings.cameraMode,
      cameraZoom: this.gameSettings.cameraZoom ?? 1.0,
      soundEnabled: this.gameSettings.soundEnabled,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += Math.min(rawDt, 0.05);

    this.stepSimulation(rawDt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    document.removeEventListener('fullscreenchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);

    for (const rig of this.playerRigs.values()) {
      rig.disposables.forEach((d) => d.dispose());
    }
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
