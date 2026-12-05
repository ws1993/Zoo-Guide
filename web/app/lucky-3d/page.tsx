'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LuckyMascotArt } from '@/components/zoo/LuckyMascotArt';
import { PetModel3DStage } from '@/components/zoo/PetModel3DStage';
import { TigerPet25D } from '@/components/zoo/TigerPet25D';
import { ZONES, zoneBadgeThumbUrl, zoneBadgeUrl } from '@/lib/zoo/model';
import { CAPYBARA_PET_SPEC, GIRAFFE_PET_SPEC, PANDA_PET_SPEC, TIGER_PET_SPEC } from '@/lib/zoo/petPilot';

type PilotAudioKind = 'call' | 'name' | 'kid';

/**
 * 3D 萌宠双路线试点对比页（/lucky-3d）：
 * - 左列：路线 B（2.5D WebGL 深度视差 + 四态软陶微表情 + 分区摸头/点鼻/戳肚/声音口型联动），立即可玩。
 * - 右列：路线 A（Three.js GLB 真 3D 软陶互动舞台），默认展示 3D 浮雕立牌占位，支持直接拖入或放进
 *         public/assets/models/tiger.glb 立刻升级为真 360° 盲盒手办。
 * - 下方保留 Lucky 与 12 生态区既有软陶徽章一览。
 */
export default function Lucky3DShowcasePage() {
  const [artBounceToken, setArtBounceToken] = useState(0);
  const [labSpecies, setLabSpecies] = useState<'capybara' | 'giraffe' | 'panda' | 'tiger'>('capybara');
  const [activeAudioKind, setActiveAudioKind] = useState<PilotAudioKind | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const activeLabSpec =
    labSpecies === 'capybara'
      ? CAPYBARA_PET_SPEC
      : labSpecies === 'giraffe'
        ? GIRAFFE_PET_SPEC
        : labSpecies === 'panda'
          ? PANDA_PET_SPEC
          : TIGER_PET_SPEC;

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    activeUrlRef.current = null;
    setActiveAudioKind(null);
  }, []);

  const playAudio = useCallback(
    (url: string, kind: PilotAudioKind) => {
      // 单通道互斥：再次点击同一音频即停止，点击另一音频先停旧再播新
      if (activeUrlRef.current === url && activeAudioKind === kind) {
        stopAudio();
        return;
      }
      stopAudio();

      const audio = new Audio(url);
      const handleStop = () => {
        if (audioRef.current === audio) {
          activeUrlRef.current = null;
          setActiveAudioKind(null);
        }
      };
      audio.addEventListener('ended', handleStop, { once: true });
      audio.addEventListener('error', handleStop, { once: true });

      audioRef.current = audio;
      activeUrlRef.current = url;
      setActiveAudioKind(kind);
      void audio.play().catch(handleStop);
    },
    [activeAudioKind, stopAudio],
  );

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  return (
    <main className="lucky-lab-page">
      <header className="lucky-lab-header pet-pilot-header">
        <div>
          <h1 className="lucky-lab-title">小老虎 3D 萌宠试点 · 双路线实测对比</h1>
          <p className="lucky-lab-sub">
            复用现有软陶画风（badge-beast.jpg）并排验证：左列立即可玩 2.5D 多态萌宠，右列为真 3D .glb 盲盒舞台
          </p>
        </div>
        <Link href="/" className="lucky-lab-back">
          返回动物园地图
        </Link>
      </header>

      <section className="lucky-lab-compare-grid pet-pilot-grid" aria-label="3D 萌宠双路线对比">
        <article className="lucky-lab-stage-card is-recommended pet-pilot-card">
          <div className="lucky-lab-card-head">
            <span className="lucky-lab-tag is-primary">路线 B · 已集成进主站详情卡</span>
            <h2 className="lucky-lab-card-title">2.5D 深度视差 + 四态微表情萌宠（{activeLabSpec.name}）</h2>
            <div className="spread-mode-switch" role="tablist" aria-label="切换试点动物">
              <button
                type="button"
                role="tab"
                aria-selected={labSpecies === 'capybara'}
                className={`spread-mode-tab${labSpecies === 'capybara' ? ' is-active' : ''}`}
                onClick={() => {
                  stopAudio();
                  setLabSpecies('capybara');
                }}
              >
                🍊 水豚
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={labSpecies === 'giraffe'}
                className={`spread-mode-tab${labSpecies === 'giraffe' ? ' is-active' : ''}`}
                onClick={() => {
                  stopAudio();
                  setLabSpecies('giraffe');
                }}
              >
                🦒 长颈鹿
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={labSpecies === 'panda'}
                className={`spread-mode-tab${labSpecies === 'panda' ? ' is-active' : ''}`}
                onClick={() => {
                  stopAudio();
                  setLabSpecies('panda');
                }}
              >
                🐼 大熊猫
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={labSpecies === 'tiger'}
                className={`spread-mode-tab${labSpecies === 'tiger' ? ' is-active' : ''}`}
                onClick={() => {
                  stopAudio();
                  setLabSpecies('tiger');
                }}
              >
                🐯 东北虎
              </button>
            </div>
          </div>

          <TigerPet25D
            key={activeLabSpec.animalId}
            spec={activeLabSpec}
            onPlayAudio={playAudio}
            activeAudioKind={activeAudioKind}
          />

          <div className="lucky-lab-hint">
            已接入主站详情卡（清溪湿地湾 → 水豚 · 阳光大草原 → 长颈鹿 · 大熊猫竹谷 → 大熊猫 · 青岩虎豹岭 → 东北虎）· 支持分区触摸、眨眼打盹与全局语音口型联动
          </div>
        </article>

        <article className="lucky-lab-stage-card pet-pilot-card">
          <div className="lucky-lab-card-head">
            <span className="lucky-lab-tag is-amber">路线 A · 真 360° 盲盒手办舞台</span>
            <h2 className="lucky-lab-card-title">Three.js GLB 软陶互动舞台（支持拖入模型）</h2>
          </div>

          <PetModel3DStage onPlayAudio={playAudio} activeAudioKind={activeAudioKind} />

          <ol className="pet-pilot-recipe">
            <li>
              点「下载底图去生成 3D」保存 <code>tiger-softclay.jpg</code>
            </li>
            <li>
              丢进 <strong>混元 3D</strong>（3d.hunyuan.tencent.com）或 <strong>Tripo3D / Meshy</strong> 导出{' '}
              <code>.glb</code>
            </li>
            <li>
              把 <code>.glb</code> 直接拖进上方舞台立即试玩，或放入 <code>web/public/assets/models/tiger.glb</code> 自动加载
            </li>
          </ol>
        </article>
      </section>

      <section className="lucky-lab-dock-strip pet-pilot-wide">
        <div className="lucky-lab-dock-strip-head">
          <h2 className="lucky-lab-section-title">对照参考：全园导览 Lucky 与 12 生态区软陶徽章</h2>
          <span className="lucky-lab-strip-note">目录：web/public/assets/mascot/</span>
        </div>

        <div className="pet-pilot-mascot-row">
          <div
            className="pet-pilot-lucky-mini"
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
            <LuckyMascotArt size={120} bounceToken={artBounceToken} />
            <span className="pet-pilot-lucky-caption">现有单图微动效（点击弹跳）</span>
          </div>

          <div className="lucky-lab-zone-grid pet-pilot-zone-grid">
            {ZONES.map((zone) => {
              const url = zoneBadgeThumbUrl(zone.id) ?? zoneBadgeUrl(zone.id);
              return (
                <div key={zone.id} className="lucky-lab-zone-item">
                  <div
                    className="lucky-lab-zone-medallion"
                    style={{ borderColor: zone.accent, background: zone.tint }}
                  >
                    {url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={url}
                        alt={`${zone.name} 3D 软陶徽章`}
                        className="lucky-lab-zone-img"
                        decoding="async"
                      />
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
        </div>
      </section>
    </main>
  );
}
