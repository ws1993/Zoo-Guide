'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE_NS from 'three';
import { getTigerPilotAnimal, TIGER_PET_ASSETS } from '@/lib/zoo/petPilot';

export type StudioLightingPreset = 'warm' | 'gallery' | 'rim';

export interface PetModel3DStageProps {
  /** 默认尝试自动探测的站点内 .glb 路径（存在即自动加载，404 静默显示浮雕占位）。 */
  defaultModelUrl?: string;
  /** 单通道音频播放回调。 */
  onPlayAudio?: (url: string, kind: 'call' | 'name' | 'kid', label: string) => void;
  /** 当前正在播放的音频类型，驱动 3D 音频律动弹跳。 */
  activeAudioKind?: 'call' | 'name' | 'kid' | null;
}

interface LoadedModelMeta {
  source: 'placeholder' | 'site-glb' | 'local-glb';
  name: string;
  meshCount: number;
  triangleCount: number;
  animations: string[];
}

interface FloatingParticle {
  id: number;
  x: number;
  y: number;
  glyph: string;
  dx: number;
}

interface SceneHandle {
  loadGlbFromUrl: (url: string, label: string, source: 'site-glb' | 'local-glb') => Promise<void>;
  restorePlaceholder: () => void;
  setPreset: (preset: StudioLightingPreset) => void;
  setClayFinish: (enabled: boolean) => void;
  setAutoSpin: (enabled: boolean) => void;
  triggerBounce: (strength?: number) => void;
  resetCamera: () => void;
  playClip: (index: number) => void;
}

const PRESET_LABELS: Readonly<Record<StudioLightingPreset, string>> = {
  warm: '暖阳软陶',
  gallery: '展馆清透',
  rim: '轮廓逆光',
};

function createSoftShadowTexture(THREE: typeof THREE_NS): THREE_NS.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(62, 42, 24, 0.30)');
    grad.addColorStop(0.55, 'rgba(62, 42, 24, 0.11)');
    grad.addColorStop(1, 'rgba(62, 42, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeObject3D(root: THREE_NS.Object3D): void {
  const geometries = new Set<THREE_NS.BufferGeometry>();
  const materials = new Set<THREE_NS.Material>();
  const textures = new Set<THREE_NS.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE_NS.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      materials.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const value of Object.values(record)) {
        if (value && typeof value === 'object' && 'isTexture' in value && (value as { isTexture: boolean }).isTexture) {
          textures.add(value as THREE_NS.Texture);
        }
      }
    }
  });

  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
  for (const t of textures) t.dispose();
}

export function PetModel3DStage({
  defaultModelUrl = TIGER_PET_ASSETS.defaultModelUrl,
  onPlayAudio,
  activeAudioKind = null,
}: PetModel3DStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sceneHandleRef = useRef<SceneHandle | null>(null);
  const localBlobUrlRef = useRef<string | null>(null);
  const activeAudioRef = useRef<'call' | 'name' | 'kid' | null>(activeAudioKind);
  const particleIdRef = useRef(1);

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [preset, setPreset] = useState<StudioLightingPreset>('warm');
  const [clayFinish, setClayFinish] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);
  const [activeClip, setActiveClip] = useState(0);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [meta, setMeta] = useState<LoadedModelMeta>({
    source: 'placeholder',
    name: '3D 软陶浮雕立牌（等待放入 .glb）',
    meshCount: 2,
    triangleCount: 0,
    animations: [],
  });

  const tiger = getTigerPilotAnimal();

  useEffect(() => {
    activeAudioRef.current = activeAudioKind;
    if (activeAudioKind) {
      sceneHandleRef.current?.triggerBounce(0.9);
    }
  }, [activeAudioKind]);

  const spawnParticles = useCallback((px: number, py: number, glyphs: readonly string[]) => {
    const created: FloatingParticle[] = glyphs.map((glyph, idx) => ({
      id: particleIdRef.current++,
      x: px + (idx - 1) * 18,
      y: py - 10,
      glyph,
      dx: (idx - 1) * 20 + (Math.random() - 0.5) * 12,
    }));
    setParticles((prev) => [...prev.slice(-10), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((p) => p.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 950);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let disposeAll: (() => void) | null = null;

    const init = async () => {
      try {
        const [THREE, { RoomEnvironment }, { GLTFLoader }, { DRACOLoader }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
          import('three/examples/jsm/loaders/GLTFLoader.js'),
          import('three/examples/jsm/loaders/DRACOLoader.js'),
        ]);
        if (cancelled) return;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(320, 320, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(new THREE.Color('#FDF2E7'), 1);

        const canvas = renderer.domElement;
        canvas.className = 'pet-pilot-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(canvas);

        const scene = new THREE.Scene();

        // 零外链软箱环境光
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new RoomEnvironment();
        const envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.55;
        envScene.dispose();
        pmrem.dispose();

        const hemi = new THREE.HemisphereLight(0xfffaf2, 0xe8d0b5, 0.86);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
        keyLight.position.set(2.4, 3.8, 3.4);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xffdca8, 1.28);
        rimLight.position.set(-2.6, 2.2, -3.0);
        scene.add(rimLight);

        const fillLight = new THREE.DirectionalLight(0xf6f3ff, 0.42);
        fillLight.position.set(-2.5, 1.0, 2.4);
        scene.add(fillLight);

        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
        camera.position.set(0, 0.78, 4.35);
        camera.lookAt(0, 0.68, 0);

        // 底座 + 阴影 + 角色根节点
        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        const pedestalMat = new THREE.MeshStandardMaterial({
          color: 0xf7e6d4,
          roughness: 0.72,
          metalness: 0.02,
        });
        const pedestalRingMat = new THREE.MeshStandardMaterial({
          color: 0xd97724,
          roughness: 0.55,
          metalness: 0.06,
        });
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.04, 0.13, 48), pedestalMat);
        pedestal.position.set(0, -0.065, 0);
        stageGroup.add(pedestal);

        const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(0.955, 0.018, 12, 64), pedestalRingMat);
        pedestalRing.rotation.x = Math.PI / 2;
        pedestalRing.position.set(0, 0.002, 0);
        stageGroup.add(pedestalRing);

        const shadowTex = createSoftShadowTexture(THREE);
        const shadowMat = new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
        });
        const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), shadowMat);
        shadowMesh.rotation.x = -Math.PI / 2;
        shadowMesh.position.set(0, 0.006, 0);
        stageGroup.add(shadowMesh);

        const modelAnchor = new THREE.Group();
        stageGroup.add(modelAnchor);

        let activeModel: THREE_NS.Object3D | null = null;
        let mixer: THREE_NS.AnimationMixer | null = null;
        let clips: THREE_NS.AnimationClip[] = [];
        let activeAction: THREE_NS.AnimationAction | null = null;
        let clayFinishEnabled = true;
        let autoSpinEnabled = false;
        const originalMaterialProps = new WeakMap<
          THREE_NS.MeshStandardMaterial,
          { roughness: number; metalness: number }
        >();

        const applyClayFinish = (root: THREE_NS.Object3D, enabled: boolean) => {
          root.traverse((obj) => {
            const mesh = obj as THREE_NS.Mesh;
            if (!mesh.isMesh) return;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const mat of mats) {
              if (!mat || !('roughness' in mat) || !('metalness' in mat)) continue;
              const std = mat as THREE_NS.MeshStandardMaterial;
              if (!originalMaterialProps.has(std)) {
                originalMaterialProps.set(std, {
                  roughness: std.roughness,
                  metalness: std.metalness,
                });
              }
              const orig = originalMaterialProps.get(std)!;
              if (enabled) {
                std.roughness = Math.max(orig.roughness, 0.64);
                std.metalness = Math.min(orig.metalness, 0.06);
              } else {
                std.roughness = orig.roughness;
                std.metalness = orig.metalness;
              }
              std.needsUpdate = true;
            }
          });
        };

        const clearCurrentModel = () => {
          if (mixer) {
            mixer.stopAllAction();
            mixer = null;
          }
          activeAction = null;
          clips = [];
          if (activeModel) {
            modelAnchor.remove(activeModel);
            disposeObject3D(activeModel);
            activeModel = null;
          }
        };

        // 构建默认 3D 浮雕盲盒立牌（在用户放入真 .glb 之前提供可旋转、可捏弹的真实 Three.js 底座体验）
        const buildPlaceholderStandee = async () => {
          clearCurrentModel();
          const texLoader = new THREE.TextureLoader();
          const [colorTex, depthTex] = await Promise.all([
            texLoader.loadAsync(TIGER_PET_ASSETS.idle),
            texLoader.loadAsync(TIGER_PET_ASSETS.depth),
          ]);
          if (cancelled) {
            colorTex.dispose();
            depthTex.dispose();
            return;
          }
          colorTex.colorSpace = THREE.SRGBColorSpace;
          colorTex.anisotropy = 4;

          const standeeGroup = new THREE.Group();

          // 圆角盲盒徽章外壳（双面旋转都精致）
          const coinRadius = 0.72;
          const coinThickness = 0.12;
          const rimGeo = new THREE.CylinderGeometry(coinRadius, coinRadius, coinThickness, 64);
          rimGeo.rotateX(Math.PI / 2);
          const rimMat = new THREE.MeshStandardMaterial({
            color: 0xf7dec2,
            roughness: 0.65,
            metalness: 0.04,
          });
          const rimMesh = new THREE.Mesh(rimGeo, rimMat);
          standeeGroup.add(rimMesh);

          // 正面 3D 深度位移浮雕圆面
          const frontGeo = new THREE.CircleGeometry(coinRadius - 0.03, 72);
          // 用细密网格平面 + 圆形裁剪获得真正的 3D 立体浮雕起伏
          frontGeo.dispose();
          const reliefGeo = new THREE.PlaneGeometry(1.36, 1.36, 72, 72);
          const posAttr = reliefGeo.attributes.position;
          const uvAttr = reliefGeo.attributes.uv;
          // 柔和压圆外圈，契合盲盒圆章轮廓
          if (posAttr && uvAttr) {
            for (let i = 0; i < posAttr.count; i++) {
              const x = posAttr.getX(i);
              const y = posAttr.getY(i);
              const r = Math.hypot(x, y);
              const maxR = coinRadius - 0.032;
              if (r > maxR) {
                const s = maxR / r;
                posAttr.setXY(i, x * s, y * s);
                uvAttr.setXY(i, 0.5 + (x * s) / 1.36, 0.5 + (y * s) / 1.36);
              }
            }
          }
          reliefGeo.computeVertexNormals();

          const reliefMat = new THREE.MeshStandardMaterial({
            map: colorTex,
            displacementMap: depthTex,
            displacementScale: 0.24,
            displacementBias: 0,
            roughness: 0.68,
            metalness: 0.02,
          });
          const frontRelief = new THREE.Mesh(reliefGeo, reliefMat);
          frontRelief.position.z = coinThickness / 2 + 0.002;
          standeeGroup.add(frontRelief);

          // 背面铭牌（转到背面时清晰提示：拖入 .glb 即可变成 360° 立体小老虎）
          const backCanvas = document.createElement('canvas');
          backCanvas.width = 512;
          backCanvas.height = 512;
          const bctx = backCanvas.getContext('2d');
          if (bctx) {
            bctx.fillStyle = '#FDF2E7';
            bctx.fillRect(0, 0, 512, 512);
            bctx.strokeStyle = '#D97724';
            bctx.lineWidth = 10;
            bctx.beginPath();
            bctx.arc(256, 256, 218, 0, Math.PI * 2);
            bctx.stroke();

            bctx.fillStyle = '#C7622B';
            bctx.font = 'bold 42px sans-serif';
            bctx.textAlign = 'center';
            bctx.fillText('青岩虎豹岭', 256, 212);

            bctx.fillStyle = '#6B5848';
            bctx.font = '600 28px sans-serif';
            bctx.fillText('拖入 tiger.glb', 256, 274);
            bctx.fillText('解锁真 360° 软陶手办', 256, 318);
          }
          const backTex = new THREE.CanvasTexture(backCanvas);
          backTex.colorSpace = THREE.SRGBColorSpace;
          const backMat = new THREE.MeshStandardMaterial({
            map: backTex,
            roughness: 0.72,
            metalness: 0.02,
          });
          const backMesh = new THREE.Mesh(new THREE.CircleGeometry(coinRadius - 0.032, 64), backMat);
          backMesh.rotation.y = Math.PI;
          backMesh.position.z = -coinThickness / 2 - 0.002;
          standeeGroup.add(backMesh);

          // 立在底座正中上方
          standeeGroup.position.set(0, coinRadius + 0.06, 0);
          modelAnchor.add(standeeGroup);
          activeModel = standeeGroup;

          setMeta({
            source: 'placeholder',
            name: '3D 软陶浮雕立牌（拖入 .glb 即替换）',
            meshCount: 3,
            triangleCount: Math.round((reliefGeo.index?.count ?? 0) / 3),
            animations: [],
          });
          setActiveClip(0);
          setErrorText(null);
        };

        const gltfLoader = new GLTFLoader();
        const dracoLoader = new DRACOLoader();
        // 仅在加载 Draco 压缩模型时才会按需拉取解码器，普通 .glb 零外链请求
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
        gltfLoader.setDRACOLoader(dracoLoader);

        const loadGlbFromUrl = async (url: string, label: string, source: 'site-glb' | 'local-glb') => {
          setLoadingText(`正在加载 ${label}…`);
          setErrorText(null);
          try {
            const gltf = await gltfLoader.loadAsync(url);
            if (cancelled) {
              disposeObject3D(gltf.scene);
              return;
            }
            clearCurrentModel();

            const root = gltf.scene;
            const wrapper = new THREE.Group();
            wrapper.add(root);

            // 自动归一化尺寸并精准落脚到 y = 0 底座平面
            root.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            const maxDim = Math.max(size.x, size.y, size.z, 0.001);
            const targetHeight = 1.48;
            const scale = targetHeight / maxDim;
            root.scale.setScalar(scale);

            root.updateMatrixWorld(true);
            const scaledBox = new THREE.Box3().setFromObject(root);
            const scaledCenter = new THREE.Vector3();
            scaledBox.getCenter(scaledCenter);

            root.position.x -= scaledCenter.x;
            root.position.z -= scaledCenter.z;
            root.position.y -= scaledBox.min.y;

            let meshCount = 0;
            let triangleCount = 0;
            root.traverse((obj) => {
              const mesh = obj as THREE_NS.Mesh;
              if (!mesh.isMesh) return;
              meshCount += 1;
              if (mesh.geometry) {
                const idx = mesh.geometry.index;
                const pos = mesh.geometry.attributes.position;
                triangleCount += idx ? Math.round(idx.count / 3) : pos ? Math.round(pos.count / 3) : 0;
              }
            });

            applyClayFinish(root, clayFinishEnabled);
            modelAnchor.add(wrapper);
            activeModel = wrapper;

            clips = gltf.animations ?? [];
            if (clips.length > 0) {
              mixer = new THREE.AnimationMixer(root);
              activeAction = mixer.clipAction(clips[0]!);
              activeAction.play();
            }

            setMeta({
              source,
              name: label,
              meshCount,
              triangleCount,
              animations: clips.map((c, idx) => c.name || `动作 ${idx + 1}`),
            });
            setActiveClip(0);
            bounceStart = performance.now() / 1000;
            bounceStrength = 1.0;
          } catch (err) {
            const msg = err instanceof Error ? err.message : '模型解析失败';
            setErrorText(`加载失败：${msg}（请确认是有效的 .glb 文件）`);
          } finally {
            setLoadingText(null);
          }
        };

        const applyPreset = (next: StudioLightingPreset) => {
          if (next === 'warm') {
            renderer.setClearColor(new THREE.Color('#FDF2E7'), 1);
            renderer.toneMappingExposure = 1.06;
            scene.environmentIntensity = 0.56;
            keyLight.color.setHex(0xfff4e0);
            keyLight.intensity = 1.38;
            rimLight.color.setHex(0xffdca8);
            rimLight.intensity = 1.28;
            fillLight.intensity = 0.42;
          } else if (next === 'gallery') {
            renderer.setClearColor(new THREE.Color('#F7F3EA'), 1);
            renderer.toneMappingExposure = 1.04;
            scene.environmentIntensity = 0.72;
            keyLight.color.setHex(0xffffff);
            keyLight.intensity = 1.25;
            rimLight.color.setHex(0xe8f1ff);
            rimLight.intensity = 0.85;
            fillLight.intensity = 0.62;
          } else {
            renderer.setClearColor(new THREE.Color('#F5E6D6'), 1);
            renderer.toneMappingExposure = 1.1;
            scene.environmentIntensity = 0.42;
            keyLight.color.setHex(0xffe6c4);
            keyLight.intensity = 1.1;
            rimLight.color.setHex(0xffb463);
            rimLight.intensity = 2.35;
            fillLight.intensity = 0.34;
          }
        };

        // 交互物理状态：360° 惯性拖拽 + 鼠标视线微跟随 + 果冻 Q 弹
        let isDragging = false;
        let dragDistance = 0;
        let lastPointerX = 0;
        let lastPointerY = 0;
        let targetYaw = 0;
        let currentYaw = 0;
        let targetPitch = 0;
        let currentPitch = 0;
        let yawVelocity = 0;
        let lookX = 0;
        let lookY = 0;
        let curLookX = 0;
        let curLookY = 0;
        let bounceStart = -10;
        let bounceStrength = 0;

        const onPointerDown = (e: PointerEvent) => {
          if (e.button !== 0) return;
          isDragging = true;
          dragDistance = 0;
          yawVelocity = 0;
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
          try {
            host.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        };

        const onPointerMove = (e: PointerEvent) => {
          if (isDragging) {
            const dx = e.clientX - lastPointerX;
            const dy = e.clientY - lastPointerY;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            dragDistance += Math.hypot(dx, dy);
            targetYaw += dx * 0.014;
            yawVelocity = dx * 0.014;
            targetPitch = Math.max(-0.42, Math.min(0.45, targetPitch + dy * 0.008));
            return;
          }
          const rect = host.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          lookX = Math.max(-1, Math.min(1, (e.clientX - cx) / Math.max(window.innerWidth * 0.45, 240)));
          lookY = Math.max(-1, Math.min(1, (e.clientY - cy) / Math.max(window.innerHeight * 0.45, 220)));
        };

        const onPointerUp = (e: PointerEvent) => {
          if (!isDragging) return;
          isDragging = false;
          try {
            if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId);
          } catch {
            // ignore
          }
          // 轻点（非拖拽）触发软陶果冻弹跳 + 粒子特效
          if (dragDistance < 6) {
            bounceStart = performance.now() / 1000;
            bounceStrength = 1.05;
            const stage = stageRef.current;
            if (stage) {
              const rect = stage.getBoundingClientRect();
              spawnParticles(e.clientX - rect.left, e.clientY - rect.top, ['✨', '💛', '🐾']);
            }
          }
        };

        const onDoubleClick = () => {
          targetYaw = 0;
          targetPitch = 0;
          yawVelocity = 0;
        };

        host.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerup', onPointerUp);
        host.addEventListener('pointercancel', onPointerUp);
        host.addEventListener('dblclick', onDoubleClick);

        sceneHandleRef.current = {
          loadGlbFromUrl,
          restorePlaceholder: () => {
            void buildPlaceholderStandee();
          },
          setPreset: (next) => applyPreset(next),
          setClayFinish: (enabled) => {
            clayFinishEnabled = enabled;
            if (activeModel) applyClayFinish(activeModel, enabled);
          },
          setAutoSpin: (enabled) => {
            autoSpinEnabled = enabled;
          },
          triggerBounce: (strength = 1.0) => {
            bounceStart = performance.now() / 1000;
            bounceStrength = strength;
          },
          resetCamera: () => {
            targetYaw = 0;
            targetPitch = 0;
            yawVelocity = 0;
          },
          playClip: (index: number) => {
            if (!mixer || !clips[index]) return;
            const nextAction = mixer.clipAction(clips[index]!);
            if (activeAction && activeAction !== nextAction) {
              activeAction.fadeOut(0.22);
            }
            nextAction.reset().fadeIn(0.22).play();
            activeAction = nextAction;
            setActiveClip(index);
          },
        };

        // 先尝试静默探测站点是否已放入 public/assets/models/tiger.glb；若无则立即展示 3D 浮雕占位
        let loadedSiteGlb = false;
        if (defaultModelUrl) {
          try {
            const headRes = await fetch(defaultModelUrl, { method: 'HEAD' });
            if (headRes.ok && !cancelled) {
              await loadGlbFromUrl(defaultModelUrl, defaultModelUrl.split('/').pop() ?? 'tiger.glb', 'site-glb');
              loadedSiteGlb = true;
            }
          } catch {
            // 站点尚未放入 tiger.glb 属正常情况，静默进入占位模式
          }
        }
        if (!loadedSiteGlb && !cancelled) {
          await buildPlaceholderStandee();
        }

        let isVisible = true;
        const onVisibility = () => {
          isVisible = document.visibilityState === 'visible';
          lastSec = performance.now() / 1000;
        };
        document.addEventListener('visibilitychange', onVisibility);

        let lastSec = performance.now() / 1000;

        const tick = () => {
          rafId = window.requestAnimationFrame(tick);
          if (!isVisible) return;

          const now = performance.now() / 1000;
          const dt = Math.min(0.05, Math.max(0, now - lastSec));
          lastSec = now;

          if (mixer) mixer.update(dt);

          // 拖拽惯性滑行 + 自动转盘
          if (!isDragging) {
            targetYaw += yawVelocity;
            yawVelocity *= Math.exp(-6.2 * dt);
            if (Math.abs(yawVelocity) < 0.0004) yawVelocity = 0;
            if (autoSpinEnabled) {
              targetYaw += dt * 0.72;
            }
          }

          const damp = 1 - Math.exp(-9.0 * dt);
          const lookDamp = 1 - Math.exp(-5.5 * dt);
          currentYaw += (targetYaw - currentYaw) * damp;
          currentPitch += (targetPitch - currentPitch) * damp;
          curLookX += (lookX - curLookX) * lookDamp;
          curLookY += (lookY - curLookY) * lookDamp;

          // 果冻 Q 弹弹簧（点击或声音播报）
          const elapsed = now - bounceStart;
          let hop = 0;
          let squash = 0;
          let wiggleZ = 0;
          if (elapsed >= 0 && elapsed < 1.05) {
            const p = elapsed / 1.05;
            const env = Math.exp(-4.0 * p);
            hop = Math.abs(Math.sin(p * Math.PI * 2.1)) * 0.16 * env * bounceStrength;
            squash = Math.sin(p * Math.PI * 3.8) * 0.14 * env * bounceStrength;
            wiggleZ = Math.sin(p * Math.PI * 4.0) * 0.08 * env * bounceStrength;
          }

          if (activeAudioRef.current) {
            const pulse = Math.abs(Math.sin(now * (activeAudioRef.current === 'call' ? 11.2 : 8.0)));
            hop += pulse * 0.06;
            squash += Math.sin(now * 9.5) * 0.05;
          }

          const breath = Math.sin(now * 2.2) * 0.014;

          stageGroup.rotation.y = currentYaw + curLookX * 0.18;
          stageGroup.rotation.x = currentPitch * 0.45 + curLookY * 0.08;

          modelAnchor.position.y = hop;
          modelAnchor.rotation.z = wiggleZ;
          modelAnchor.scale.set(
            1 + squash - breath * 0.6,
            1 - squash * 0.85 + breath,
            1 + squash * 0.9 - breath * 0.6,
          );

          const shadowScale = Math.max(0.72, 1 - hop * 1.2);
          shadowMesh.scale.set(shadowScale, shadowScale, 1);

          renderer.render(scene, camera);
        };

        renderer.render(scene, camera);
        setReady(true);
        rafId = window.requestAnimationFrame(tick);

        disposeAll = () => {
          window.cancelAnimationFrame(rafId);
          sceneHandleRef.current = null;
          host.removeEventListener('pointerdown', onPointerDown);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          host.removeEventListener('pointercancel', onPointerUp);
          host.removeEventListener('dblclick', onDoubleClick);
          document.removeEventListener('visibilitychange', onVisibility);
          clearCurrentModel();
          dracoLoader.dispose();
          pedestal.geometry.dispose();
          pedestalMat.dispose();
          pedestalRing.geometry.dispose();
          pedestalRingMat.dispose();
          shadowMesh.geometry.dispose();
          shadowMat.dispose();
          shadowTex.dispose();
          envRT.dispose();
          renderer.dispose();
          if (canvas.parentNode === host) host.removeChild(canvas);
        };
      } catch (err) {
        console.error('[PetModel3DStage] WebGL init failed:', err);
        if (!cancelled) setFailed(true);
      }
    };

    void init();

    return () => {
      cancelled = true;
      disposeAll?.();
      if (localBlobUrlRef.current) {
        URL.revokeObjectURL(localBlobUrlRef.current);
        localBlobUrlRef.current = null;
      }
    };
  }, [defaultModelUrl, spawnParticles]);

  const handleLocalFile = useCallback((file: File | undefined) => {
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setErrorText('请上传 .glb 或 .gltf 格式的 3D 模型文件。');
      return;
    }
    if (localBlobUrlRef.current) {
      URL.revokeObjectURL(localBlobUrlRef.current);
    }
    const blobUrl = URL.createObjectURL(file);
    localBlobUrlRef.current = blobUrl;
    void sceneHandleRef.current?.loadGlbFromUrl(blobUrl, file.name, 'local-glb');
  }, []);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    handleLocalFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="pet-pilot-body">
      <div className="pet-pilot-bubble is-3d-meta" role="status" aria-live="polite">
        <span className="pet-pilot-bubble-badge">
          {meta.source === 'placeholder' ? '等待真 .glb' : meta.source === 'site-glb' ? '已自动加载站点 .glb' : '本地 .glb 试玩中'}
        </span>
        <p className="pet-pilot-bubble-text">
          {errorText ??
            (meta.source === 'placeholder'
              ? '左右拖拽 360° 旋转、轻点触发果冻弹跳、双击复位。直接拖入 .glb 立即变真 3D 盲盒！'
              : `已载入 ${meta.name}（${meta.meshCount} 网格 · ${meta.triangleCount.toLocaleString()} 三角面${meta.animations.length ? ` · ${meta.animations.length} 段骨骼动画` : ''}）`)}
        </p>
      </div>

      <div
        ref={stageRef}
        className={`pet-pilot-stage is-orbitable${isDragOver ? ' is-drag-over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        {!failed && <div ref={hostRef} className={`pet-pilot-gl-host${ready ? ' is-ready' : ''}`} />}
        {failed && (
          <div className="pet-pilot-error-box">当前浏览器未能初始化 WebGL，无法展示 3D 舞台。</div>
        )}

        {loadingText && <div className="pet-pilot-overlay-pill">{loadingText}</div>}
        {isDragOver && <div className="pet-pilot-drop-mask">松手即可载入 .glb 3D 萌宠</div>}

        <div className="pet-pilot-particles" aria-hidden="true">
          {particles.map((p) => (
            <span
              key={p.id}
              className="pet-particle"
              style={{
                left: `${p.x}px`,
                top: `${p.y}px`,
                ['--dx' as string]: `${p.dx.toFixed(1)}px`,
              }}
            >
              {p.glyph}
            </span>
          ))}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="sr-only"
        onChange={(e) => {
          handleLocalFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="pet-pilot-control-group">
        <div className="pet-pilot-chip-row" aria-label="切换柔光棚灯光">
          {(['warm', 'gallery', 'rim'] as const).map((key) => (
            <button
              key={key}
              type="button"
              className={`pet-chip-btn${preset === key ? ' is-active' : ''}`}
              onClick={() => {
                setPreset(key);
                sceneHandleRef.current?.setPreset(key);
              }}
            >
              {PRESET_LABELS[key]}
            </button>
          ))}
          <button
            type="button"
            className={`pet-chip-btn${autoSpin ? ' is-active' : ''}`}
            onClick={() => {
              const next = !autoSpin;
              setAutoSpin(next);
              sceneHandleRef.current?.setAutoSpin(next);
            }}
          >
            {autoSpin ? '停止自转' : '展台自转'}
          </button>
        </div>

        {meta.animations.length > 0 && (
          <div className="pet-pilot-chip-row" aria-label="模型内置骨骼动画">
            {meta.animations.map((clipName, idx) => (
              <button
                key={`${clipName}-${idx}`}
                type="button"
                className={`pet-chip-btn${activeClip === idx ? ' is-active' : ''}`}
                onClick={() => sceneHandleRef.current?.playClip(idx)}
              >
                ▶ {clipName}
              </button>
            ))}
          </div>
        )}

        <div className="pet-pilot-action-row">
          <button
            type="button"
            className="lucky-lab-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            上传 .glb 试玩
          </button>
          <a
            href={TIGER_PET_ASSETS.idle}
            download="tiger-softclay.jpg"
            className="lucky-lab-btn is-secondary pet-link-btn"
          >
            下载底图去生成 3D
          </a>
          <button
            type="button"
            className="pet-tool-btn"
            onClick={() => {
              sceneHandleRef.current?.triggerBounce(1.1);
              spawnParticles(160, 130, ['✨', '💛', '🐾']);
            }}
          >
            捏一下弹跳
          </button>
          <button
            type="button"
            className={`pet-tool-btn${clayFinish ? ' is-active' : ''}`}
            onClick={() => {
              const next = !clayFinish;
              setClayFinish(next);
              sceneHandleRef.current?.setClayFinish(next);
            }}
          >
            软陶微磨砂：{clayFinish ? '开' : '原材质'}
          </button>
          {tiger?.callUrl && onPlayAudio && (
            <button
              type="button"
              className={`pet-tool-btn${activeAudioKind === 'call' ? ' is-active' : ''}`}
              onClick={() => onPlayAudio(tiger.callUrl!, 'call', '东北虎叫声')}
            >
              {activeAudioKind === 'call' ? '虎啸律动中…' : '声音联动'}
            </button>
          )}
          {meta.source !== 'placeholder' && (
            <button
              type="button"
              className="pet-tool-btn"
              onClick={() => sceneHandleRef.current?.restorePlaceholder()}
            >
              恢复浮雕占位
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
