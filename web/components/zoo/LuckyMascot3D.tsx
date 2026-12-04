'use client';

import { useEffect, useRef, useState } from 'react';
import { LuckyMascot } from '@/components/zoo/art';

export interface LuckyMascot3DProps {
  size?: number;
  /** 每次递增触发一次开心挥手与小跳动效。 */
  waveToken?: number;
  /** 开启后支持水平拖拽 360° 旋转检视模型（原型预览页使用）。 */
  allowOrbit?: boolean;
  /** 设为色值时填充画布底色；默认透明以透出父容器背景。 */
  backgroundColor?: string | null;
  className?: string;
}

/**
 * Lucky 3D 软陶程序化原型（Three.js WebGL）。
 * - 默认加载期与 WebGL 不可用时无缝降级到 SVG `LuckyMascot`
 * - 支持鼠标跟随转头、呼吸、眨眼、尾巴轻摇与点击挥手
 * - 遵循 prefers-reduced-motion 与页面隐藏自动暂停，避免空转耗电
 */
export function LuckyMascot3D({
  size = 76,
  waveToken = 0,
  allowOrbit = false,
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
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // 指针追踪状态（相对画布中心归一化）
        let targetLookX = 0;
        let targetLookY = 0;
        let currentLookX = 0;
        let currentLookY = 0;

        // 预览模式 360° 拖拽旋转状态
        let isDragging = false;
        let lastPointerX = 0;
        let targetOrbitY = 0;
        let currentOrbitY = 0;

        const onGlobalPointerMove = (e: PointerEvent) => {
          if (isDragging) {
            const dx = e.clientX - lastPointerX;
            lastPointerX = e.clientX;
            targetOrbitY += dx * 0.012;
            return;
          }
          const rect = host.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const span = Math.max(window.innerWidth * 0.42, 260);
          targetLookX = Math.max(-1, Math.min(1, (e.clientX - cx) / span));
          targetLookY = Math.max(-1, Math.min(1, (e.clientY - cy) / span));
        };

        const onPointerDown = (e: PointerEvent) => {
          if (!allowOrbit) return;
          isDragging = true;
          lastPointerX = e.clientX;
          host.setPointerCapture(e.pointerId);
        };

        const onPointerUp = (e: PointerEvent) => {
          if (!isDragging) return;
          isDragging = false;
          if (host.hasPointerCapture(e.pointerId)) {
            host.releasePointerCapture(e.pointerId);
          }
        };

        const onDoubleClick = () => {
          if (allowOrbit) targetOrbitY = 0;
        };

        const onWindowBlur = () => {
          targetLookX = 0;
          targetLookY = 0;
          isDragging = false;
        };

        window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
        window.addEventListener('blur', onWindowBlur);
        if (allowOrbit) {
          host.addEventListener('pointerdown', onPointerDown);
          host.addEventListener('pointerup', onPointerUp);
          host.addEventListener('pointercancel', onPointerUp);
          host.addEventListener('dblclick', onDoubleClick);
        }

        // 自然眨眼节拍
        let nextBlinkAt = performance.now() / 1000 + 2.4;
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

        const renderFrame = (nowSec: number) => {
          // 指针平滑阻尼追踪
          currentLookX += (targetLookX - currentLookX) * 0.085;
          currentLookY += (targetLookY - currentLookY) * 0.085;
          currentOrbitY += (targetOrbitY - currentOrbitY) * 0.12;

          // 呼吸微动
          const breath = reducedMotion ? 0 : Math.sin(nowSec * 2.1);

          // 点击挥手与小跳爆发（1.25 秒）
          const waveElapsed = nowSec - waveStartRef.current;
          let waveEnv = 0;
          let waveProgress = 0;
          if (!reducedMotion && waveElapsed >= 0 && waveElapsed <= 1.25) {
            waveProgress = waveElapsed / 1.25;
            waveEnv = Math.sin(waveProgress * Math.PI);
          }

          const hopOffset = waveEnv > 0 ? Math.abs(Math.sin(waveProgress * Math.PI * 2)) * 0.1 * waveEnv : 0;

          // 整体位置与旋转
          rig.root.position.y = baseRootY + breath * 0.018 + hopOffset;
          rig.root.rotation.y = currentOrbitY + currentLookX * 0.09;

          // 阴影随呼吸与小跳微缩放
          const shadowScale = 1 - hopOffset * 1.1 - breath * 0.02;
          rig.shadowMesh.scale.set(shadowScale, shadowScale, 1);

          // 身体微呼吸起伏
          rig.bodyGroup.scale.set(1 + breath * 0.012, 1 - breath * 0.012, 1 + breath * 0.01);

          // 头部跟随鼠标柔和转头与微歪头
          rig.headGroup.position.y = baseHeadY + breath * 0.01;
          rig.headGroup.rotation.y = currentLookX * 0.34;
          rig.headGroup.rotation.x = currentLookY * 0.18 - hopOffset * 0.55;
          rig.headGroup.rotation.z = -currentLookX * 0.07 + Math.sin(nowSec * 1.2) * (reducedMotion ? 0 : 0.025);

          // 耳朵俏皮微颤
          const earWiggle =
            (reducedMotion ? 0 : Math.sin(nowSec * 2.8) * 0.022) +
            Math.sin(waveProgress * Math.PI * 6) * 0.11 * waveEnv;
          rig.earLeft.rotation.z = 0.44 + earWiggle;
          rig.earRight.rotation.z = -0.44 - earWiggle;

          // 抬起的小爪子：待机轻摆 + 点击热情挥手
          const idleWave = reducedMotion ? 0 : Math.sin(nowSec * 2.6) * 0.09;
          const burstWave = Math.sin(waveProgress * Math.PI * 5.5) * 0.44 * waveEnv;
          rig.waveArm.rotation.z = idleWave + burstWave;
          rig.waveArm.rotation.x = -0.06 * waveEnv;

          // 另一只小爪轻随呼吸
          rig.restArm.rotation.z = reducedMotion ? 0 : Math.sin(nowSec * 2.1 + 0.6) * 0.03;

          // 九节蓬松大尾巴自然轻摇
          const tailWag =
            (reducedMotion ? 0 : Math.sin(nowSec * 2.3) * 0.11) +
            Math.sin(waveProgress * Math.PI * 5) * 0.2 * waveEnv;
          rig.tailGroup.rotation.y = tailWag;
          rig.tailGroup.rotation.z = tailWag * 0.35;

          // 眨眼动效
          let eyeScaleY = 1;
          if (!reducedMotion && nowSec >= nextBlinkAt) {
            const blinkT = (nowSec - nextBlinkAt) / blinkDuration;
            if (blinkT <= 1) {
              eyeScaleY = 1 - Math.sin(blinkT * Math.PI) * 0.9;
            } else {
              nextBlinkAt = nowSec + 2.8 + Math.random() * 2.6;
            }
          }
          rig.eyeLeft.scale.y = eyeScaleY;
          rig.eyeRight.scale.y = eyeScaleY;

          renderer.render(scene, camera);
        };

        // 先绘制一帧并淡入，避免首帧闪烁
        renderFrame(performance.now() / 1000);
        setReady(true);

        const tick = (ms: number) => {
          rafId = window.requestAnimationFrame(tick);
          if (!isVisible || !inViewport) return;
          renderFrame(ms / 1000);
        };

        if (!reducedMotion || allowOrbit) {
          rafId = window.requestAnimationFrame(tick);
        }

        cleanupScene = () => {
          window.cancelAnimationFrame(rafId);
          window.removeEventListener('pointermove', onGlobalPointerMove);
          window.removeEventListener('blur', onWindowBlur);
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
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    void init();

    return () => {
      cancelled = true;
      cleanupScene?.();
    };
  }, [size, allowOrbit, backgroundColor]);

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
