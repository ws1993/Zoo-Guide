'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LuckyMascot } from '@/components/zoo/art';
import { LuckyMascotArt } from '@/components/zoo/LuckyMascotArt';
import { ZONES, zoneBadgeThumbUrl, zoneBadgeUrl } from '@/lib/zoo/model';

/**
 * 萌宠与 12 展区 3D 软陶徽章检视页。
 * 说明：Three.js 程序化 3D 原型（lib/zoo/lucky3d.ts + components/zoo/LuckyMascot3D.tsx）
 * 已按需保留代码但暂停启用，当前全站统一走轻量的软陶渲染图 + 微动效路线。
 */
export default function Lucky3DShowcasePage() {
  const [artBounceToken, setArtBounceToken] = useState(0);

  return (
    <main className="lucky-lab-page">
      <header className="lucky-lab-header">
        <div>
          <h1 className="lucky-lab-title">Lucky 软陶盲盒形象与 12 展区徽章一览</h1>
          <p className="lucky-lab-sub">路线 1（软陶渲染图 + 轻量微动效）已启用 · Three.js 代码建模原型已禁用并保留代码</p>
        </div>
        <Link href="/" className="lucky-lab-back">
          返回动物园地图
        </Link>
      </header>

      <section className="lucky-lab-compare-grid">
        <article className="lucky-lab-stage-card is-recommended">
          <div className="lucky-lab-card-head">
            <span className="lucky-lab-tag is-primary">当前启用 · 路线 1</span>
            <h2 className="lucky-lab-card-title">Lucky 软陶盲盒渲染图 + 呼吸/轻摇动效</h2>
          </div>

          <div
            className="lucky-lab-canvas-frame is-clickable"
            role="button"
            tabIndex={0}
            aria-label="点击触发 Lucky 软陶图弹跳互动"
            onClick={() => setArtBounceToken((n) => n + 1)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setArtBounceToken((n) => n + 1);
              }
            }}
          >
            <LuckyMascotArt size={312} bounceToken={artBounceToken} />
          </div>

          <div className="lucky-lab-actions">
            <button type="button" className="lucky-lab-btn" onClick={() => setArtBounceToken((n) => n + 1)}>
              点一下弹跳打招呼
            </button>
          </div>

          <div className="lucky-lab-hint">
            零 WebGL 体积与 GPU 负担 · 首页右下角与地图 12 展区圆徽已自动接入同系列资产
          </div>
        </article>

        <article className="lucky-lab-stage-card is-disabled-card">
          <div className="lucky-lab-card-head">
            <span className="lucky-lab-tag">已禁用 · 代码保留</span>
            <h2 className="lucky-lab-card-title">Three.js 纯代码程序化 3D 原型</h2>
          </div>

          <div className="lucky-lab-disabled-box">
            <div className="lucky-lab-badge-frame">
              <LuckyMascot size={64} />
            </div>
            <p className="lucky-lab-disabled-title">Three.js 实时渲染已停用</p>
            <p className="lucky-lab-hint">
              已保留 <code>lib/zoo/lucky3d.ts</code>、<code>LuckyMascot3D.tsx</code> 与依赖包未删；
              运行时不再初始化 WebGL 上下文，右下角浮窗与检视页均以零负担静态图 + SVG 降级运行。
            </p>
          </div>
        </article>
      </section>

      <section className="lucky-lab-dock-strip">
        <div className="lucky-lab-dock-strip-head">
          <h2 className="lucky-lab-section-title">12 个生态区 3D 软陶微缩徽章（自动映射地图圆徽）</h2>
          <span className="lucky-lab-strip-note">目录：web/public/assets/mascot/badge-&lt;zoneId&gt;.jpg</span>
        </div>

        <div className="lucky-lab-zone-grid">
          {ZONES.map((zone) => {
            const url = zoneBadgeThumbUrl(zone.id) ?? zoneBadgeUrl(zone.id);
            return (
              <div key={zone.id} className="lucky-lab-zone-item">
                <div className="lucky-lab-zone-medallion" style={{ borderColor: zone.accent, background: zone.tint }}>
                  {url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={url} alt={`${zone.name} 3D 软陶徽章`} className="lucky-lab-zone-img" decoding="async" />
                  ) : (
                    <span className="lucky-lab-zone-empty">{zone.name.slice(0, 2)}</span>
                  )}
                </div>
                <strong className="lucky-lab-zone-name">{zone.name}</strong>
                <span className="lucky-lab-zone-id">badge-{zone.id}</span>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
