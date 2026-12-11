import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export type GlbAssetKey =
  | 'xbot'
  | 'robot'
  | 'soccer_ball'
  | 'dugout'
  | 'floodlight_mast'
  | 'scoreboard'
  | 'camera_tripod'
  | 'skycam_drone'
  | 'corner_flag'
  | 'trophy'
  | 'trophy_plinth'
  | 'ball_cart'
  | 'tactics_easel'
  | 'park_tree'
  | 'broadcast_truck';

export const GLB_MODEL_URLS: Record<GlbAssetKey, string> = {
  xbot: './models/xbot.glb',
  robot: './models/robot.glb',
  soccer_ball: './models/soccer_ball.glb',
  dugout: './models/dugout.glb',
  floodlight_mast: './models/floodlight_mast.glb',
  scoreboard: './models/scoreboard.glb',
  camera_tripod: './models/camera_tripod.glb',
  skycam_drone: './models/skycam_drone.glb',
  corner_flag: './models/corner_flag.glb',
  trophy: './models/trophy.glb',
  trophy_plinth: './models/trophy_plinth.glb',
  ball_cart: './models/ball_cart.glb',
  tactics_easel: './models/tactics_easel.glb',
  park_tree: './models/park_tree.glb',
  broadcast_truck: './models/broadcast_truck.glb',
};

export interface LoadedGlbAsset {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  bounds: THREE.Box3;
  size: THREE.Vector3;
  center: THREE.Vector3;
}

class GlbAssetCache {
  private loader = new GLTFLoader();
  private cache = new Map<GlbAssetKey, LoadedGlbAsset>();
  private inflight = new Map<GlbAssetKey, Promise<LoadedGlbAsset | null>>();

  public getCached(key: GlbAssetKey): LoadedGlbAsset | null {
    return this.cache.get(key) ?? null;
  }

  public load(key: GlbAssetKey): Promise<LoadedGlbAsset | null> {
    const existing = this.cache.get(key);
    if (existing) return Promise.resolve(existing);

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const url = GLB_MODEL_URLS[key];
    const promise = new Promise<LoadedGlbAsset | null>((resolve) => {
      this.loader.load(
        url,
        (gltf: GLTF) => {
          const root = gltf.scene;
          root.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          bounds.getSize(size);
          bounds.getCenter(center);

          const asset: LoadedGlbAsset = {
            scene: root,
            animations: gltf.animations ?? [],
            bounds,
            size,
            center,
          };
          this.cache.set(key, asset);
          this.inflight.delete(key);
          resolve(asset);
        },
        undefined,
        () => {
          this.inflight.delete(key);
          resolve(null);
        },
      );
    });

    this.inflight.set(key, promise);
    return promise;
  }

  public async preloadAll(
    keys: GlbAssetKey[] = Object.keys(GLB_MODEL_URLS) as GlbAssetKey[],
  ): Promise<void> {
    await Promise.all(keys.map((k) => this.load(k)));
  }

  public cloneSkinned(key: GlbAssetKey): {
    root: THREE.Group;
    animations: THREE.AnimationClip[];
    asset: LoadedGlbAsset;
  } | null {
    const asset = this.cache.get(key);
    if (!asset) return null;
    const cloned = SkeletonUtils.clone(asset.scene) as THREE.Group;
    return {
      root: cloned,
      animations: asset.animations,
      asset,
    };
  }

  public cloneStatic(key: GlbAssetKey): {
    root: THREE.Group;
    animations: THREE.AnimationClip[];
    asset: LoadedGlbAsset;
  } | null {
    const asset = this.cache.get(key);
    if (!asset) return null;
    const cloned = asset.scene.clone(true);
    return {
      root: cloned,
      animations: asset.animations,
      asset,
    };
  }
}

export const glbAssets = new GlbAssetCache();
