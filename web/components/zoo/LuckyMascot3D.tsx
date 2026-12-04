'use client';

import { useEffect, useRef, useState } from 'react';
import { LuckyMascot } from '@/components/zoo/art';

export interface LuckyMascot3DProps {
  size?: number;
  /** 每次递增触发一次开心挥手 + 小跳 + 摇尾互动。 */
  waveToken?: number;
  /** 开启后支持水平拖拽 360° 旋转检视模型。 */
  allowOrbit?: boolean;
  /** 拖拽松手后是否自动回正朝向正面（适合右下角浮窗；大图检视页设为 false）。 */
  autoReturnOrbit?: boolean;
  /** 设为色值时填充画布底色；默认透明以透出父容器背景。 */
  backgroundColor?: string | null;
  className?: string;
}

/**
 * Lucky 3D 软陶程序化原型（Three.js WebGL）。
 * - 默认加载期与 WebGL 不可用时无缝降级到 SVG `LuckyMascot`
 * - 支持全局鼠标跟随转头、悬停竖耳、拖拽 360° 旋转、呼吸、眨眼、尾巴轻摇与点击挥手小跳
 * - 注意：即使用户系统开启了减少动效（如 Windows MinAnimate=0），仍保留响应式的互动动效
 */
export function LuckyMascot3D({
  size = 76,
  waveToken = 0,
  allowOrbit = false,
  autoReturnOrbit = false,
  backgroundColor = null,
  className = '',
}: LuckyMascot3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const waveStartRef = useRef<number>(-10);
  const waveTokenRef = useRef<number>(waveToken);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // 外部点击触发挥手与小跳
  useEffect(() => {
    if (waveToken !== waveTokenRef.current) {
      waveTokenRef.current = waveToken;
      waveStartRef.current = performance.now() / 1000;
    }
  }, [waveToken]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let cleanupScene: (() => void) | null = null;

    const init = async () => {
      try {
        const [THREE, { RoomEnvironment }, { buildLuckyModel }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
          import('@/lib/zoo/lucky3d'),
        ]);
        if (cancelled) return;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: backgroundColor === null,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(size, size, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        if (backgroundColor !== null) {
          renderer.setClearColor(new THREE.Color(backgroundColor), 1);
        }

        const canvas = renderer.domElement;
        canvas.className = 'lucky-3d-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        host.appendChild(canvas);

        const scene = new THREE.Scene();

        // 柔和摄影棚环境反射（零外部 HDRI 贴图依赖）
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new RoomEnvironment();
        const envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = 0.56;
        envScene.dispose();
        pmrem.dispose();

        // 柔光三点布光：暖主光 + 暖米底反光 + 轮廓边缘光
        const hemi = new THREE.HemisphereLight(0xfffaf0, 0xe7d2b8, 0.78);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.38);
        keyLight.position.set(2.3, 3.8, 3.5);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xffdca8, 1.48);
        rimLight.position.set(-2.6, 2.3, -3.0);
        scene.add(rimLight);

        const fillLight = new THREE.DirectionalLight(0xf6f3ff, 0.36);
        fillLight.position.set(-2.8, 0.9, 2.0);
        scene.add(fillLight);

        const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 20);
        camera.position.set(0, 0.24, 5.15);
        camera.lookAt(0, 0.06, 0);

        const rig = buildLuckyModel();
        scene.add(rig.root);

        const baseRootY = rig.root.position.y;
        const baseHeadY = rig.headGroup.position.y;

        // 指针追踪与悬停状态
        let targetLookX = 0;
        let targetLookY = 0;
        let currentLookX = 0;
        let currentLookY = 0;
        let isHovered = false;
        let hoverEnergy = 0;

        // 360° 拖拽旋转状态（区分点击与拖拽，避免拖完误触按钮）
        let isDragging = false;
        let dragDistance = 0;
        let suppressNextClick = false;
        let lastPointerX = 0;
        let lastDragEndAt = -10;
        let targetOrbitY = 0;
        let currentOrbitY = 0;

        const onGlobalPointerMove = (e: PointerEvent) => {
          if (isDragging) {
            const dx = e.clientX - lastPointerX;
            lastPointerX = e.clientX;
            dragDistance += Math.abs(dx);
            targetOrbitY += dx * 0.015;
            if (dragDistance > 6) {
              suppressNextClick = true;
            }
            return;
          }
          const rect = host.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const spanX = Math.max(window.innerWidth * 0.5, 240);
          const spanY = Math.max(window.innerHeight * 0.5, 220);
          targetLookX = Math.max(-1, Math.min(1, (e.clientX - cx) / spanX));
          targetLookY = Math.max(-1, Math.min(1, (e.clientY - cy) / spanY));
        };

        const onPointerEnter = () => {
          isHovered = true;
        };

        const onPointerLeave = () => {
          isHovered = false;
        };

        const onPointerDown = (e: PointerEvent) => {
          if (!allowOrbit || e.button !== 0) return;
          isDragging = true;
          dragDistance = 0;
          suppressNextClick = false;
          lastPointerX = e.clientX;
          try {
            host.setPointerCapture(e.pointerId);
          } catch {
            // 某些触控/合成事件不支持 pointer capture，安全忽略
          }
        };

        let clearSuppressTimer: number | null = null;
        const suppressClickOnce = (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
        };

        const onPointerUp = (e: PointerEvent) => {
          if (!isDragging) return;
          isDragging = false;
          lastDragEndAt = performance.now() / 1000;
          try {
            if (host.hasPointerCapture(e.pointerId)) {
              host.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
          if (suppressNextClick) {
            suppressNextClick = false;
            window.addEventListener('click', suppressClickOnce, { capture: true, once: true });
            if (clearSuppressTimer !== null) window.clearTimeout(clearSuppressTimer);
            clearSuppressTimer = window.setTimeout(() => {
              window.removeEventListener('click', suppressClickOnce, true);
              clearSuppressTimer = null;
            }, 60);
          }
        };

        const onDoubleClick = () => {
          if (allowOrbit) targetOrbitY = 0;
        };

        const onWindowBlur = () => {
          targetLookX = 0;
          targetLookY = 0;
          isHovered = false;
          isDragging = false;
        };

        window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
        window.addEventListener('blur', onWindowBlur);
        host.addEventListener('pointerenter', onPointerEnter);
        host.addEventListener('pointerleave', onPointerLeave);
        if (allowOrbit) {
          host.addEventListener('pointerdown', onPointerDown);
          host.addEventListener('pointerup', onPointerUp);
          host.addEventListener('pointercancel', onPointerUp);
          host.addEventListener('dblclick', onDoubleClick);
        }

        // 自然眨眼节拍
        let nextBlinkAt = performance.now() / 1000 + 2.2;
        const blinkDuration = 0.16;

        let isVisible = true;
        let inViewport = true;
        const onVisibilityChange = () => {
          isVisible = document.visibilityState === 'visible';
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        let observer: IntersectionObserver | null = null;
        if (typeof IntersectionObserver !== 'undefined') {
          observer = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (entry) inViewport = entry.isIntersecting;
            },
            { threshold: 0.01 },
          );
          observer.observe(host);
        }

        let lastFrameSec = performance.now() / 1000;
        let wavePhase = 0;
        let tailPhase = 0;

        const renderFrame = (nowSec: number) => {
          const dt = Math.min(0.05, Math.max(0, nowSec - lastFrameSec));
          lastFrameSec = nowSec;

          // 自动回正：浮窗拖拽松手 1.8 秒后柔和转回正面（与刷新率无关的指数衰减）
          if (autoReturnOrbit && !isDragging && nowSec - lastDragEndAt > 1.8) {
            targetOrbitY *= Math.exp(-4.5 * dt);
            if (Math.abs(targetOrbitY) < 0.002) targetOrbitY = 0;
          }

          // 指针与悬停平滑阻尼追踪（统一按 dt 积分，60Hz/144Hz 手感一致）
          const lookAlpha = 1 - Math.exp(-6.5 * dt);
          const orbitAlpha = 1 - Math.exp(-9.0 * dt);
          const hoverAlpha = 1 - Math.exp(-5.5 * dt);

          currentLookX += (targetLookX - currentLookX) * lookAlpha;
          currentLookY += (targetLookY - currentLookY) * lookAlpha;
          currentOrbitY += (targetOrbitY - currentOrbitY) * orbitAlpha;
          hoverEnergy += ((isHovered ? 1 : 0) - hoverEnergy) * hoverAlpha;

          // 按 dt 积分摆动相位，避免改变频率时因 nowSec * freq 产生相位突变狂抖
          wavePhase += dt * (2.6 + hoverEnergy * 1.4);
          tailPhase += dt * (2.4 + hoverEnergy * 1.2);

          // 呼吸微动
          const breath = Math.sin(nowSec * 2.2);

          // 点击挥手与小跳爆发（1.35 秒）
          const waveElapsed = nowSec - waveStartRef.current;
          let waveEnv = 0;
          let waveProgress = 0;
          if (waveElapsed >= 0 && waveElapsed <= 1.35) {
            waveProgress = waveElapsed / 1.35;
            waveEnv = Math.sin(waveProgress * Math.PI);
          }

          const hopOffset = waveEnv > 0 ? Math.abs(Math.sin(waveProgress * Math.PI * 2)) * 0.16 * waveEnv : 0;
          const happyBounceSpin = waveEnv > 0 ? Math.sin(waveProgress * Math.PI * 2) * 0.24 * waveEnv : 0;

          // 整体位置与旋转
          rig.root.position.y = baseRootY + breath * 0.022 + hopOffset + hoverEnergy * 0.03;
          rig.root.rotation.y = currentOrbitY + currentLookX * 0.14 + happyBounceSpin;

          // 阴影随呼吸与小跳微缩放
          const shadowScale = Math.max(0.72, 1 - hopOffset * 1.15 - breath * 0.025);
          rig.shadowMesh.scale.set(shadowScale, shadowScale, 1);

          // 身体微呼吸起伏 + 悬停微挺身
          rig.bodyGroup.scale.set(
            1 + breath * 0.014 - hopOffset * 0.18,
            1 - breath * 0.014 + hopOffset * 0.22,
            1 + breath * 0.012,
          );

          // 头部跟随鼠标柔和转头与微歪头（幅度加大，小尺寸下也清晰可见）
          rig.headGroup.position.y = baseHeadY + breath * 0.012 + hoverEnergy * 0.015;
          rig.headGroup.rotation.y = currentLookX * 0.46;
          rig.headGroup.rotation.x = currentLookY * 0.24 - hopOffset * 0.5 - hoverEnergy * 0.06;
          rig.headGroup.rotation.z =
            -currentLookX * 0.1 +
            Math.sin(nowSec * 1.4) * 0.03 +
            Math.sin(waveProgress * Math.PI * 4) * 0.12 * waveEnv;

          // 耳朵俏皮微颤 + 悬停竖耳
          const earWiggle =
            Math.sin(nowSec * 3.0) * 0.028 +
            hoverEnergy * -0.07 +
            Math.sin(waveProgress * Math.PI * 6) * 0.14 * waveEnv;
          rig.earLeft.rotation.z = 0.44 + earWiggle;
          rig.earRight.rotation.z = -0.44 - earWiggle;

          // 抬起的小爪子：待机轻摆 + 悬停平滑加速招手 + 点击热情大幅挥手
          const idleWave = Math.sin(wavePhase) * (0.1 + hoverEnergy * 0.12);
          const burstWave = Math.sin(waveProgress * Math.PI * 6) * 0.62 * waveEnv;
          rig.waveArm.rotation.z = idleWave + burstWave;
          rig.waveArm.rotation.x = -0.1 * waveEnv - hoverEnergy * 0.06;

          // 另一只小爪轻随呼吸与小跳
          rig.restArm.rotation.z = Math.sin(nowSec * 2.2 + 0.6) * 0.035 - 0.15 * waveEnv;

          // 九节蓬松大尾巴自然轻摇
          const tailWag =
            Math.sin(tailPhase) * (0.12 + hoverEnergy * 0.07) +
            Math.sin(waveProgress * Math.PI * 6) * 0.28 * waveEnv;
          rig.tailGroup.rotation.y = tailWag;
          rig.tailGroup.rotation.z = tailWag * 0.38;

          // 眨眼动效
          let eyeScaleY = 1;
          if (nowSec >= nextBlinkAt) {
            const blinkT = (nowSec - nextBlinkAt) / blinkDuration;
            if (blinkT <= 1) {
              eyeScaleY = 1 - Math.sin(blinkT * Math.PI) * 0.9;
            } else {
              nextBlinkAt = nowSec + 2.6 + Math.random() * 2.4;
            }
          }
          rig.eyeLeft.scale.y = eyeScaleY;
          rig.eyeRight.scale.y = eyeScaleY;

          renderer.render(scene, camera);
        };

        // 先绘制一帧并淡入，避免首帧闪烁
        renderFrame(performance.now() / 1000);
        setReady(true);

        const tick = () => {
          rafId = window.requestAnimationFrame(tick);
          if (!isVisible || !inViewport) return;
          renderFrame(performance.now() / 1000);
        };

        rafId = window.requestAnimationFrame(tick);

        cleanupScene = () => {
          window.cancelAnimationFrame(rafId);
          if (clearSuppressTimer !== null) window.clearTimeout(clearSuppressTimer);
          window.removeEventListener('click', suppressClickOnce, true);
          window.removeEventListener('pointermove', onGlobalPointerMove);
          window.removeEventListener('blur', onWindowBlur);
          host.removeEventListener('pointerenter', onPointerEnter);
          host.removeEventListener('pointerleave', onPointerLeave);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          if (allowOrbit) {
            host.removeEventListener('pointerdown', onPointerDown);
            host.removeEventListener('pointerup', onPointerUp);
            host.removeEventListener('pointercancel', onPointerUp);
            host.removeEventListener('dblclick', onDoubleClick);
          }
          observer?.disconnect();
          rig.dispose();
          envRT.dispose();
          renderer.dispose();
          if (canvas.parentNode === host) {
            host.removeChild(canvas);
          }
        };
      } catch (err) {
        console.error('[LuckyMascot3D] WebGL init failed:', err);
        if (!cancelled) setFailed(true);
      }
    };

    void init();

    return () => {
      cancelled = true;
      cleanupScene?.();
    };
  }, [size, allowOrbit, autoReturnOrbit, backgroundColor]);

  return (
    <div
      className={`lucky-pet-visual lucky-3d-shell${ready ? ' is-3d-ready' : ''}${allowOrbit ? ' is-orbitable' : ''}${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      data-mascot-slot="lucky"
      data-mascot-engine={ready && !failed ? 'threejs' : 'svg-fallback'}
    >
      {(!ready || failed) && <LuckyMascot size={size} />}
      {!failed && <div ref={hostRef} className="lucky-3d-host" />}
    </div>
  );
}
