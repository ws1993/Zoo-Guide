'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getAnimal } from '@/lib/zoo/model';
import {
  TIGER_PET_SPEC,
  type InteractivePetSpec,
  type TigerExpression,
  type TigerHitZoneId,
} from '@/lib/zoo/petPilot';

interface FloatingParticle {
  id: number;
  x: number;
  y: number;
  glyph: string;
  dx: number;
}

export interface TigerPet25DProps {
  /** 萌宠素材与热区配置，默认使用小老虎试点配置。 */
  spec?: InteractivePetSpec;
  /** 展示形态：lab 为 /lucky-3d 实验台完整模式；modal 为对开博物详情卡紧凑集成模式。 */
  variant?: 'lab' | 'modal';
  /** 实验台模式使用的单通道音频回调。 */
  onPlayAudio?: (url: string, kind: 'call' | 'name' | 'kid', label: string) => void;
  /** 详情卡集成模式使用：点鼻头时直接接入全局 AudioProvider 的叫声播放。 */
  onTriggerCall?: (() => void) | undefined;
  /** 当前正在播放的音频类型，驱动口型/律动联动。 */
  activeAudioKind?: 'call' | 'name' | 'kid' | null;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform sampler2D uDepth;
  uniform float uBlend;
  uniform vec2 uParallax;
  uniform float uTime;
  uniform float uBreath;
  uniform float uBounce;
  uniform float uSquash;
  uniform vec2 uPokeCenter;
  uniform float uPokeEnergy;
  uniform float uPokePhase;
  uniform float uShowDepth;

  vec2 clampUv(vec2 uv) {
    return clamp(uv, vec2(0.002), vec2(0.998));
  }

  void main() {
    // 1. 整体连续形变（去掉静态 fgMask 裁剪框：纯色底板 #FDF2E7 随整体平移完全不可见，
    //    彻底解决弹跳或呼吸拉伸时头顶与耳朵超出隐形框被切掉的问题）
    vec2 pivot = vec2(0.5, 0.14);
    vec2 rel = vUv - pivot;

    // 随鼠标柔和微歪头（约 ±2.2°），让整只软陶手办自然转向
    float tiltAngle = -uParallax.x * 0.038;
    float ct = cos(tiltAngle);
    float st = sin(tiltAngle);
    vec2 tiltedRel = vec2(rel.x * ct - rel.y * st, rel.x * st + rel.y * ct);

    float sx = 1.0 + uSquash * 0.085 - uBreath * 0.008;
    float sy = 1.0 - uSquash * 0.075 + uBreath * 0.012;
    vec2 bodyUv = pivot + vec2(tiltedRel.x / sx, (tiltedRel.y - uBounce * 0.042) / sy);

    // 2. 点击局部硅胶果冻涟漪（光滑高斯衰减，无硬边断层）
    vec2 toPoke = bodyUv - uPokeCenter;
    float distPoke = length(toPoke);
    float rippleMask = exp(-distPoke * distPoke * 28.0) * uPokeEnergy;
    float rippleWave = sin(uPokePhase * 20.0 - distPoke * 14.0);
    bodyUv += normalize(toPoke + vec2(0.0001)) * rippleMask * rippleWave * 0.014;

    // 3. 在移动后的 bodyUv 上采样外扩平滑深度图，且单调向同一方向偏移（无 0.28 零点变号），
    //    保证耳廓与深棕耳缘始终作为一个整体移动，零脱节/零双影
    float d1 = texture2D(uDepth, clampUv(bodyUv)).r;
    vec2 shift1 = uParallax * d1 * 0.024;
    float d2 = texture2D(uDepth, clampUv(bodyUv - shift1 * 0.5)).r;
    float depth = mix(d1, d2, 0.5);
    vec2 finalUv = clampUv(bodyUv - uParallax * depth * 0.024);

    if (uShowDepth > 0.5) {
      float vis = texture2D(uDepth, finalUv).r;
      vec3 depthCol = mix(vec3(0.14, 0.12, 0.11), vec3(0.99, 0.82, 0.58), vis);
      gl_FragColor = vec4(depthCol, 1.0);
      return;
    }

    vec4 colA = texture2D(uTexA, finalUv);
    vec4 colB = texture2D(uTexB, finalUv);
    vec3 color = mix(colA.rgb, colB.rgb, uBlend);

    // 仅对前景动物像素叠加随视角的柔和暖光（用角点底色分离，避免背景泛白边）
    vec3 bgCol = texture2D(uTexA, vec2(0.02, 0.98)).rgb;
    float isTiger = smoothstep(0.03, 0.12, length(color - bgCol));

    float texel = 0.008;
    float dL = texture2D(uDepth, clampUv(finalUv - vec2(texel, 0.0))).r;
    float dR = texture2D(uDepth, clampUv(finalUv + vec2(texel, 0.0))).r;
    float dD = texture2D(uDepth, clampUv(finalUv - vec2(0.0, texel))).r;
    float dU = texture2D(uDepth, clampUv(finalUv + vec2(0.0, texel))).r;
    vec3 normal = normalize(vec3((dL - dR) * 2.2, (dD - dU) * 2.2, 0.48));
    vec3 lightDir = normalize(vec3(uParallax.x * 0.8 + 0.25, uParallax.y * 0.6 + 0.55, 1.0));
    float spec = pow(max(dot(normal, lightDir), 0.0), 8.0);
    float rim = pow(1.0 - max(normal.z, 0.0), 2.2);

    color += vec3(1.0, 0.96, 0.88) * (spec * 0.05 + rim * 0.026) * isTiger;

    gl_FragColor = vec4(color, 1.0);
    // 纹理以 SRGBColorSpace 采样时 GPU 已解码为线性空间；自定义 ShaderMaterial
    // 不会自动做输出色彩空间编码，必须补上 colorspace_fragment 转回 sRGB，否则整体变暗过饱和
    #include <colorspace_fragment>
  }
`;

export function TigerPet25D({
  spec = TIGER_PET_SPEC,
  variant = 'lab',
  onPlayAudio,
  onTriggerCall,
  activeAudioKind = null,
}: TigerPet25DProps) {
  const isModal = variant === 'modal';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);

  const [expression, setExpression] = useState<TigerExpression>('idle');
  const [bubble, setBubble] = useState<string>(isModal ? spec.modalDefaultBubble : spec.defaultBubble);
  const [lastZone, setLastZone] = useState<string>('待机中');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showDepth, setShowDepth] = useState(false);
  const [showZones, setShowZones] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);

  // 渲染循环实时状态（ref 避免高频 setState 触发 React 重渲染）
  const targetExprRef = useRef<TigerExpression>('idle');
  const manualLockUntilRef = useRef<number>(0);
  const lastInteractAtRef = useRef<number>(0);
  const showDepthRef = useRef<boolean>(false);
  const activeAudioRef = useRef<'call' | 'name' | 'kid' | null>(activeAudioKind);
  const pokeRef = useRef({
    cx: 0.5,
    cy: 0.5,
    startSec: -10,
    strength: 0,
  });
  const particleIdRef = useRef(1);
  // 待机自动层（眨眼）时钟。互动发生时由 triggerZone / triggerExpression 直接改写，
  // 保证「点击优先级永远高于自动眨眼」，两者不会在同一瞬间争抢表情。
  const autoLayerRef = useRef({ blinkEndAt: -1, nextBlinkAt: 0 });

  const petAnimal = getAnimal(spec.animalId) ?? null;

  useEffect(() => {
    showDepthRef.current = showDepth;
  }, [showDepth]);

  useEffect(() => {
    activeAudioRef.current = activeAudioKind;
    const now = performance.now() / 1000;
    if (activeAudioKind === 'call') {
      targetExprRef.current = 'roar';
      manualLockUntilRef.current = now + 2.6;
    } else if (activeAudioKind === 'kid' || activeAudioKind === 'name') {
      lastInteractAtRef.current = now;
    }
  }, [activeAudioKind]);

  const displayExpression: TigerExpression = activeAudioKind === 'call' ? 'roar' : expression;
  const displayStatus =
    activeAudioKind === 'call'
      ? spec.callStatusLabel
      : activeAudioKind === 'name'
        ? '读名字中'
        : activeAudioKind === 'kid'
          ? '科普播报中'
          : lastZone;

  const spawnParticles = useCallback((px: number, py: number, glyphs: readonly string[]) => {
    const created: FloatingParticle[] = glyphs.map((glyph, idx) => ({
      id: particleIdRef.current++,
      x: px + (idx - 1) * 16,
      y: py - 8,
      glyph,
      dx: (idx - 1) * 20 + (Math.random() - 0.5) * 14,
    }));
    setParticles((prev) => [...prev.slice(-10), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((p) => p.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 950);
  }, []);

  const triggerExpression = useCallback((next: TigerExpression, holdMs = 3000, statusText?: string) => {
    const now = performance.now() / 1000;
    // 同上：手动切表情同样压制眨眼，避免「切到乖巧立刻自己闭眼」
    autoLayerRef.current.blinkEndAt = -1;
    autoLayerRef.current.nextBlinkAt = Math.max(
      autoLayerRef.current.nextBlinkAt,
      now + 3.0,
    );
    targetExprRef.current = next;
    lastInteractAtRef.current = now;
    manualLockUntilRef.current = next === 'idle' ? 0 : now + holdMs / 1000;
    pokeRef.current = { cx: 0.5, cy: 0.52, startSec: now, strength: 0.85 };
    setHasInteracted(true);
    setExpression(next);
    if (statusText) setLastZone(statusText);
  }, []);

  const triggerZone = useCallback(
    (zone: TigerHitZoneId, clientX?: number, clientY?: number) => {
      const reaction = spec.reactions[zone];
      const now = performance.now() / 1000;
      // 互动优先级高于待机自动层：取消正在进行的眨眼，并把下一次眨眼推后 3 秒，
      // 否则点击瞬间（或锁定刚结束的那一帧）会被排到期的眨眼抢走表情
      autoLayerRef.current.blinkEndAt = -1;
      autoLayerRef.current.nextBlinkAt = Math.max(
        autoLayerRef.current.nextBlinkAt,
        now + 3.0,
      );
      const stage = stageRef.current;

      let px = stage ? stage.clientWidth / 2 : 130;
      let py = stage ? stage.clientHeight * 0.45 : 120;
      let glX = 0.5;
      let glY = 0.5;

      if (stage && clientX !== undefined && clientY !== undefined) {
        const rect = stage.getBoundingClientRect();
        px = clientX - rect.left;
        py = clientY - rect.top;
        glX = Math.max(0.05, Math.min(0.95, px / rect.width));
        glY = Math.max(0.05, Math.min(0.95, 1 - py / rect.height));
      }

      pokeRef.current = {
        cx: glX,
        cy: glY,
        startSec: now,
        strength: zone === 'belly' ? 1.15 : 0.92,
      };
      targetExprRef.current = reaction.expression;
      lastInteractAtRef.current = now;
      manualLockUntilRef.current = now + reaction.holdMs / 1000;

      setHasInteracted(true);
      setExpression(reaction.expression);
      setLastZone(reaction.label);
      setBubble(reaction.bubble);
      spawnParticles(px, py, reaction.particles);

      if (reaction.playCall) {
        if (onTriggerCall) {
          onTriggerCall();
        } else if (petAnimal?.callUrl && onPlayAudio) {
          onPlayAudio(petAnimal.callUrl, 'call', `${petAnimal.name}叫声`);
        }
      }
    },
    [onPlayAudio, onTriggerCall, petAnimal, spawnParticles, spec],
  );

  // 初始化轻量 Three.js WebGL 2.5D 深度视差着色器
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let disposeAll: (() => void) | null = null;
    const renderSize = isModal ? 280 : 320;

    const init = async () => {
      try {
        const THREE = await import('three');
        if (cancelled) return;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(renderSize, renderSize, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const canvas = renderer.domElement;
        canvas.className = 'pet-pilot-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(canvas);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        const loader = new THREE.TextureLoader();
        const loadTex = (url: string, isColor: boolean) =>
          new Promise<InstanceType<typeof THREE.Texture>>((resolve, reject) => {
            loader.load(
              url,
              (tex) => {
                tex.minFilter = THREE.LinearFilter;
                tex.magFilter = THREE.LinearFilter;
                tex.generateMipmaps = false;
                if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
                resolve(tex);
              },
              undefined,
              reject,
            );
          });

        const [idleTex, happyTex, roarTex, cozyTex, depthTex] = await Promise.all([
          loadTex(spec.assets.idle, true),
          loadTex(spec.assets.happy, true),
          loadTex(spec.assets.roar, true),
          loadTex(spec.assets.cozy, true),
          loadTex(spec.assets.depth, false),
        ]);

        if (cancelled) {
          idleTex.dispose();
          happyTex.dispose();
          roarTex.dispose();
          cozyTex.dispose();
          depthTex.dispose();
          renderer.dispose();
          return;
        }

        const textures: Record<TigerExpression, InstanceType<typeof THREE.Texture>> = {
          idle: idleTex,
          happy: happyTex,
          roar: roarTex,
          cozy: cozyTex,
        };

        const uniforms = {
          uTexA: { value: idleTex },
          uTexB: { value: idleTex },
          uDepth: { value: depthTex },
          uBlend: { value: 0 },
          uParallax: { value: new THREE.Vector2(0, 0) },
          uTime: { value: 0 },
          uBreath: { value: 0 },
          uBounce: { value: 0 },
          uSquash: { value: 0 },
          uPokeCenter: { value: new THREE.Vector2(0.5, 0.5) },
          uPokeEnergy: { value: 0 },
          uPokePhase: { value: 0 },
          uShowDepth: { value: 0 },
        };

        const geometry = new THREE.PlaneGeometry(2, 2);
        const material = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          uniforms,
        });
        const quad = new THREE.Mesh(geometry, material);
        scene.add(quad);

        // 指针追踪
        let targetX = 0;
        let targetY = 0;
        let currX = 0;
        let currY = 0;

        const onPointerMove = (e: PointerEvent) => {
          const rect = host.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const spanX = Math.max(window.innerWidth * 0.42, 240);
          const spanY = Math.max(window.innerHeight * 0.42, 220);
          targetX = Math.max(-1, Math.min(1, (e.clientX - cx) / spanX));
          targetY = Math.max(-1, Math.min(1, -(e.clientY - cy) / spanY));
        };

        const onWindowBlur = () => {
          targetX = 0;
          targetY = 0;
        };

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('blur', onWindowBlur);

        let currentExpr: TigerExpression = 'idle';
        let nextExpr: TigerExpression = 'idle';
        let blend = 0;
        // 1 = A→B 淡入；-1 = 被打断后反向退回 A（避免硬切闪跳）
        let blendDir: 1 | -1 = 1;
        let lastSec = performance.now() / 1000;
        lastInteractAtRef.current = lastSec;
        const auto = autoLayerRef.current;
        auto.nextBlinkAt = lastSec + 2.8;
        auto.blinkEndAt = -1;
        let talkToggleAt = 0;
        let talkMouthOpen = false;

        let isVisible = true;
        const onVisibility = () => {
          isVisible = document.visibilityState === 'visible';
          lastSec = performance.now() / 1000;
        };
        document.addEventListener('visibilitychange', onVisibility);

        const tick = () => {
          rafId = window.requestAnimationFrame(tick);
          if (!isVisible) return;

          const now = performance.now() / 1000;
          const dt = Math.min(0.05, Math.max(0, now - lastSec));
          lastSec = now;

          // 决定期望表情状态（音频播报口型 > 手动/触摸锁定 > 眨眼 > 久置打盹 > 待机）
          let desired: TigerExpression = targetExprRef.current;

          if (activeAudioRef.current === 'call') {
            desired = 'roar';
          } else if (activeAudioRef.current === 'kid' || activeAudioRef.current === 'name') {
            if (now >= talkToggleAt) {
              talkMouthOpen = !talkMouthOpen;
              talkToggleAt = now + (talkMouthOpen ? 0.19 : 0.15) + Math.random() * 0.08;
            }
            desired = talkMouthOpen ? 'roar' : 'idle';
          } else {
            if (manualLockUntilRef.current > 0 && now >= manualLockUntilRef.current) {
              manualLockUntilRef.current = 0;
              targetExprRef.current = 'idle';
              setExpression('idle');
              // 回落待机时眨眼的排期早已过期，不重置会立刻闪一次闭眼；
              // 这里强制冷静 3 秒再允许自动眨眼
              auto.blinkEndAt = -1;
              auto.nextBlinkAt = Math.max(auto.nextBlinkAt, now + 3.0);
            }
            desired = targetExprRef.current;

            if (desired === 'idle') {
              if (now - lastInteractAtRef.current > 16) {
                desired = 'cozy';
              } else {
                if (now >= auto.nextBlinkAt) {
                  auto.blinkEndAt = now + 0.165;
                  auto.nextBlinkAt = now + 3.0 + Math.random() * 2.5;
                }
                if (now <= auto.blinkEndAt) {
                  desired = 'cozy';
                }
              }
            }
          }

          if (desired !== nextExpr) {
            if (blend > 0.001 && blend < 0.999 && desired === currentExpr) {
              // 点击打断了正在进行的淡入（典型：眨眼到一半被点击）：
              // 反向退回 A，避免把画面钉死在某一侧再硬切过去产生闪跳
              blendDir = -1;
            } else {
              currentExpr = blend > 0.5 ? nextExpr : currentExpr;
              nextExpr = desired;
              blend = 0;
              blendDir = 1;
              uniforms.uTexA.value = textures[currentExpr];
              uniforms.uTexB.value = textures[nextExpr];
            }
          }
          if (blendDir < 0) {
            blend = Math.max(0, blend - dt * 16);
            if (blend <= 0.001) {
              blend = 0;
              nextExpr = currentExpr;
              uniforms.uTexB.value = textures[currentExpr];
              blendDir = 1;
            }
          } else if (blend < 1) {
            const speed = desired === 'cozy' && now <= auto.blinkEndAt ? 16 : 8.5;
            blend = Math.min(1, blend + dt * speed);
          }

          const idleDriftX = Math.sin(now * 0.85) * 0.14;
          const idleDriftY = Math.cos(now * 0.62) * 0.08;
          const alpha = 1 - Math.exp(-6.5 * dt);
          currX += (targetX + idleDriftX - currX) * alpha;
          currY += (targetY + idleDriftY - currY) * alpha;

          const pokeElapsed = now - pokeRef.current.startSec;
          let pokeEnergy = 0;
          let bounce = 0;
          let squash = 0;
          if (pokeElapsed >= 0 && pokeElapsed < 0.85) {
            const p = pokeElapsed / 0.85;
            const env = Math.exp(-4.2 * p);
            pokeEnergy = env * pokeRef.current.strength;
            bounce = Math.abs(Math.sin(p * Math.PI * 2.2)) * env * 0.9 * pokeRef.current.strength;
            squash = Math.sin(p * Math.PI * 3.5) * env * 0.85 * pokeRef.current.strength;
          }

          if (activeAudioRef.current) {
            const audioPulse = Math.abs(Math.sin(now * (activeAudioRef.current === 'call' ? 11.5 : 8.2)));
            bounce += audioPulse * 0.34;
            squash += Math.sin(now * 9.5) * 0.22;
          }

          uniforms.uBlend.value = blend;
          uniforms.uParallax.value.set(currX, currY);
          uniforms.uTime.value = now;
          uniforms.uBreath.value = Math.sin(now * 2.25);
          uniforms.uBounce.value = bounce;
          uniforms.uSquash.value = squash;
          uniforms.uPokeCenter.value.set(pokeRef.current.cx, pokeRef.current.cy);
          uniforms.uPokeEnergy.value = pokeEnergy;
          uniforms.uPokePhase.value = Math.max(0, pokeElapsed);
          uniforms.uShowDepth.value = !isModal && showDepthRef.current ? 1 : 0;

          renderer.render(scene, camera);
        };

        renderer.render(scene, camera);
        setWebglReady(true);
        rafId = window.requestAnimationFrame(tick);

        disposeAll = () => {
          window.cancelAnimationFrame(rafId);
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('blur', onWindowBlur);
          document.removeEventListener('visibilitychange', onVisibility);
          geometry.dispose();
          material.dispose();
          idleTex.dispose();
          happyTex.dispose();
          roarTex.dispose();
          cozyTex.dispose();
          depthTex.dispose();
          renderer.dispose();
          if (canvas.parentNode === host) host.removeChild(canvas);
        };
      } catch (err) {
        console.error('[TigerPet25D] WebGL init failed:', err);
        if (!cancelled) setWebglFailed(true);
      }
    };

    void init();

    return () => {
      cancelled = true;
      disposeAll?.();
    };
  }, [isModal, spec]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const zone = spec.resolveHitZone(nx, ny);
    triggerZone(zone, e.clientX, e.clientY);
  };

  const fallbackImgUrl = spec.assets[displayExpression];

  if (isModal) {
    return (
      <div className="spread-pet-wrap">
        <div
          ref={stageRef}
          className="spread-art spread-pet-stage"
          style={{ background: spec.bgColor }}
          role="button"
          tabIndex={0}
          aria-label={`点击与${spec.name} 3D 萌宠互动：摸额头、点鼻头、戳肚皮或逗尾巴`}
          onClick={handleStageClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerZone('head');
            }
          }}
        >
          {(!webglReady || webglFailed) && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fallbackImgUrl}
              alt={`${spec.name} 3D 萌宠`}
              className="pet-pilot-fallback-img"
              draggable={false}
            />
          )}
          {!webglFailed && <div ref={hostRef} className={`pet-pilot-gl-host${webglReady ? ' is-ready' : ''}`} />}

          {!hasInteracted && !activeAudioKind && (
            <span className="spread-pet-touch-hint" aria-hidden="true">
              摸摸我 ✨
            </span>
          )}

          {activeAudioKind && (
            <span className="spread-pet-live-pill" aria-hidden="true">
              {displayStatus}
            </span>
          )}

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

        <div className="spread-pet-moods" aria-label="切换萌宠表情">
          {(['idle', 'happy', 'roar', 'cozy'] as const).map((expr) => (
            <button
              key={expr}
              type="button"
              className={`spread-pet-mood-btn${displayExpression === expr ? ' is-active' : ''}`}
              onClick={() => triggerExpression(expr, expr === 'idle' ? 0 : 4200, spec.moodLabels[expr])}
            >
              {spec.shortMoodLabels[expr]}
            </button>
          ))}
        </div>

        <div className="spread-pet-bubble" role="status" aria-live="polite">
          <span className="spread-pet-bubble-tag">{displayStatus}</span>
          <p className="spread-pet-bubble-text">{bubble}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pet-pilot-body">
      <div className="pet-pilot-bubble" role="status" aria-live="polite">
        <span className="pet-pilot-bubble-badge">{displayStatus}</span>
        <p className="pet-pilot-bubble-text">{bubble}</p>
      </div>

      <div
        ref={stageRef}
        className="pet-pilot-stage is-interactive"
        style={{ background: spec.bgColor }}
        role="button"
        tabIndex={0}
        aria-label="点击小老虎不同部位进行互动：摸额头、点鼻头、戳肚皮或逗尾巴"
        onClick={handleStageClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerZone('head');
          }
        }}
      >
        {(!webglReady || webglFailed) && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={fallbackImgUrl}
            alt="小老虎软陶萌宠"
            className="pet-pilot-fallback-img"
            draggable={false}
          />
        )}
        {!webglFailed && <div ref={hostRef} className={`pet-pilot-gl-host${webglReady ? ' is-ready' : ''}`} />}

        {showZones && (
          <div className="pet-pilot-zone-overlay" aria-hidden="true">
            <span className="pet-zone-pin is-head">摸头 · 眯笑</span>
            <span className="pet-zone-pin is-snout">点鼻 · 嗷呜</span>
            <span className="pet-zone-pin is-belly">戳肚 · Q弹</span>
            <span className="pet-zone-pin is-tail">逗尾</span>
            <span className="pet-zone-pin is-paw">击掌</span>
          </div>
        )}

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

      <div className="pet-pilot-control-group">
        <div className="pet-pilot-chip-row" aria-label="切换表情状态">
          {(['idle', 'happy', 'roar', 'cozy'] as const).map((expr) => (
            <button
              key={expr}
              type="button"
              className={`pet-chip-btn${displayExpression === expr ? ' is-active' : ''}`}
              onClick={() => triggerExpression(expr, expr === 'idle' ? 0 : 4500, `表情：${spec.moodLabels[expr]}`)}
            >
              {spec.moodLabels[expr]}
            </button>
          ))}
        </div>

        <div className="pet-pilot-action-row">
          {petAnimal?.callUrl && onPlayAudio && (
            <button
              type="button"
              className={`lucky-lab-btn${activeAudioKind === 'call' ? ' is-playing' : ''}`}
              onClick={() => onPlayAudio(petAnimal.callUrl!, 'call', `${petAnimal.name}叫声`)}
            >
              {activeAudioKind === 'call' ? `${spec.callStatusLabel}…` : '听真声'}
            </button>
          )}
          {petAnimal?.kidAudioUrls.curious && onPlayAudio && (
            <button
              type="button"
              className={`lucky-lab-btn is-secondary${activeAudioKind === 'kid' ? ' is-playing' : ''}`}
              onClick={() => onPlayAudio(petAnimal.kidAudioUrls.curious!, 'kid', `${petAnimal.name}小科普`)}
            >
              {activeAudioKind === 'kid' ? '正在讲科普…' : '开口讲科普'}
            </button>
          )}
          <button
            type="button"
            className={`pet-tool-btn${showZones ? ' is-active' : ''}`}
            onClick={() => setShowZones((v) => !v)}
          >
            {showZones ? '隐藏热区' : '显示部位热区'}
          </button>
          <button
            type="button"
            className={`pet-tool-btn${showDepth ? ' is-active' : ''}`}
            onClick={() => setShowDepth((v) => !v)}
          >
            {showDepth ? '看原图' : '透视深度图'}
          </button>
        </div>
      </div>
    </div>
  );
}
