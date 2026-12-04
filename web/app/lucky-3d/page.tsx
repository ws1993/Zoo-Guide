'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LuckyMascot } from '@/components/zoo/art';
import { LuckyMascot3D } from '@/components/zoo/LuckyMascot3D';

export default function Lucky3DShowcasePage() {
  const [waveToken, setWaveToken] = useState(0);

  return (
    <main className="lucky-lab-page">
      <header className="lucky-lab-header">
        <div>
          <h1 className="lucky-lab-title">Lucky 3D 软陶代码建模原型</h1>
          <p className="lucky-lab-sub">Three.js 程序化软陶小熊猫 · 鼠标跟随抬头 · 拖拽 360° 检视</p>
        </div>
        <Link href="/" className="lucky-lab-back">
          返回动物园地图
        </Link>
      </header>

      <section className="lucky-lab-grid">
        <div className="lucky-lab-stage-card">
          <div className="lucky-lab-canvas-frame">
            <LuckyMascot3D size={320} waveToken={waveToken} allowOrbit />
          </div>

          <div className="lucky-lab-actions">
            <button type="button" className="lucky-lab-btn" onClick={() => setWaveToken((n) => n + 1)}>
              打个招呼（挥手 + 小跳）
            </button>
          </div>

          <div className="lucky-lab-hint">
            移动鼠标可让 Lucky 跟随转头 · 水平拖动画面可 360° 旋转 · 双击复位正面
          </div>
        </div>

        <aside className="lucky-lab-side-card">
          <h2 className="lucky-lab-section-title">实装尺寸对照（右下角 86×86 浮窗）</h2>
          <div className="lucky-lab-compare">
            <div className="lucky-lab-compare-item">
              <div className="lucky-lab-badge-frame">
                <LuckyMascot3D size={74} waveToken={waveToken} allowOrbit autoReturnOrbit />
              </div>
              <span>Three.js 3D 原型（可拖转）</span>
            </div>
            <div className="lucky-lab-compare-item">
              <div className="lucky-lab-badge-frame">
                <LuckyMascot size={64} />
              </div>
              <span>原 SVG 降级版</span>
            </div>
          </div>

          <h2 className="lucky-lab-section-title">本原型已实现项</h2>
          <ul className="lucky-lab-notes">
            <li>纯代码构建二头身 Q 版小熊猫：白边双耳、红栗泪纹、双高光黑眼、森林绿探险领巾与九节环纹大尾巴。</li>
            <li>零外部贴图：使用 RoomEnvironment 柔光摄影棚反射 + 暖主光 + 轮廓边缘光模拟盲盒软陶质感。</li>
            <li>自然互动：鼠标视线追踪、呼吸起伏、定时眨眼、尾巴轻摇、点击小跳挥手。</li>
            <li>自动降级：WebGL 不可用时无缝回退 SVG；页面切后台自动暂停渲染。</li>
          </ul>
        </aside>
      </section>
    </main>
  );
}
