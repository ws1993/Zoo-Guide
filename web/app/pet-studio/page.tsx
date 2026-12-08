'use client';

import { useEffect, useMemo, useState } from 'react';
import { TigerPet25D } from '@/components/zoo/TigerPet25D';
import {
  listRenderableCustomPets,
  parseCustomPetManifest,
  type CustomPetManifest,
} from '@/lib/zoo/customPet';
import type { InteractivePetSpec } from '@/lib/zoo/petPilot';

const MANIFEST_URL = '/assets/pets/_custom/pets.json';

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#F5F0E4',
  color: '#3A342B',
  fontFamily: 'var(--font-zoo-body, system-ui, sans-serif)',
  padding: '32px 20px 64px',
};

const shellStyle: React.CSSProperties = {
  maxWidth: 1080,
  margin: '0 auto',
  display: 'grid',
  gap: 20,
  gridTemplateColumns: 'minmax(0, 1fr)',
};

const cardStyle: React.CSSProperties = {
  background: '#FFFDF7',
  border: '1px solid #E4DAC6',
  borderRadius: 18,
  padding: 20,
  boxShadow: '0 2px 0 #E9E0CE',
};

const monoStyle: React.CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 12.5,
  lineHeight: 1.7,
  background: '#F3EDDE',
  border: '1px solid #E1D6BF',
  borderRadius: 10,
  padding: '10px 12px',
  overflowX: 'auto',
  whiteSpace: 'pre',
  margin: '8px 0 0',
};

/**
 * 萌宠工坊（/pet-studio）：把「用户上传自己的宠物照片 → 生成专属 2.5D 萌宠」这条路
 * 的实际产物渲染出来。
 *
 * 与 /lucky-3d 的分工：
 * - /lucky-3d 是"物种萌宠"实验台，物种写死在 data.ts；
 * - /pet-studio 是"用户自定义萌宠"，形象来自 `public/assets/pets/_custom/<petId>/`，
 *   由 `scripts/petgen/generate.mjs` + `register.mjs` 生成，不与物种清单耦合。
 */
export default function PetStudioPage() {
  const [manifest, setManifest] = useState<CustomPetManifest | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(MANIFEST_URL, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((raw) => {
        if (!alive) return;
        const parsed = parseCustomPetManifest(raw);
        setManifest(parsed);
        setActiveId(parsed?.pets[0]?.id ?? null);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        // 404 是正常状态：还没生成过任何自定义萌宠，走空态而不是报错
        setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      alive = false;
    };
  }, []);

  const specs = useMemo<InteractivePetSpec[]>(() => listRenderableCustomPets(manifest), [manifest]);
  const activeSpec = specs.find((s) => s.animalId === activeId) ?? specs[0] ?? null;

  return (
    <main style={pageStyle}>
      <div style={shellStyle}>
        <header>
          <h1 style={{ fontSize: 26, margin: 0, letterSpacing: '-0.01em' }}>萌宠工坊</h1>
          <p style={{ margin: '8px 0 0', color: '#6C6355', fontSize: 14.5, lineHeight: 1.7 }}>
            上传一张自家宠物的照片，生成只属于它的 2.5D 互动萌宠 —— 桌面里那只，不再是动物园的物种，
            而是你自己的毛孩子。技术路线：照片 → 生图（保留花色/瞳色/斑纹）→ 四态像素锁定 →
            无断崖深度图 → WebGL 深度视差渲染。
          </p>
        </header>

        {specs.length > 1 && (
          <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {specs.map((spec) => (
              <button
                key={spec.animalId}
                type="button"
                onClick={() => setActiveId(spec.animalId)}
                style={{
                  cursor: 'pointer',
                  borderRadius: 999,
                  padding: '7px 15px',
                  fontSize: 13.5,
                  border: `1px solid ${spec.animalId === activeSpec?.animalId ? '#8C6F3F' : '#DED3BD'}`,
                  background: spec.animalId === activeSpec?.animalId ? '#8C6F3F' : '#FFFDF7',
                  color: spec.animalId === activeSpec?.animalId ? '#FFFDF7' : '#5A5145',
                }}
              >
                {spec.name}
              </button>
            ))}
          </nav>
        )}

        {activeSpec ? (
          <section style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            <div style={{ ...cardStyle, display: 'grid', placeItems: 'center', minHeight: 420 }}>
              <TigerPet25D spec={activeSpec} variant="lab" />
            </div>
            <div style={cardStyle}>
              <h2 style={{ fontSize: 16, margin: '0 0 10px' }}>这只萌宠是怎么来的</h2>
              <dl style={{ margin: 0, fontSize: 13.5, lineHeight: 1.9, color: '#5A5145' }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <dt style={{ minWidth: 72, color: '#8C8172' }}>形象 ID</dt>
                  <dd style={{ margin: 0 }}>{activeSpec.animalId}</dd>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <dt style={{ minWidth: 72, color: '#8C8172' }}>底板色</dt>
                  <dd style={{ margin: 0, fontFamily: 'ui-monospace, monospace' }}>{activeSpec.bgColor}</dd>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <dt style={{ minWidth: 72, color: '#8C8172' }}>素材</dt>
                  <dd style={{ margin: 0 }}>idle / happy / roar / cozy / depth 五槽齐全</dd>
                </div>
              </dl>
              <p style={{ fontSize: 13, color: '#7A7060', lineHeight: 1.8, margin: '14px 0 0' }}>
                鼠标划过画面会看到 2.5D 深度视差；点额头 / 鼻头 / 肚皮 / 尾巴 / 小爪各有不同反应，
                下方四个表情按钮可强制切换四态。全部效果由既有的 <code>TigerPet25D</code> 渲染器提供，
                自定义萌宠没有改动一行着色器代码。
              </p>
            </div>
          </section>
        ) : (
          <section style={cardStyle}>
            <h2 style={{ fontSize: 16, margin: '0 0 8px' }}>还没有自定义萌宠</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: '#6C6355', lineHeight: 1.8 }}>
              清单 <code>{MANIFEST_URL}</code> 尚不存在{loadError ? `（${loadError}）` : ''}。按下面三步生成第一只：
            </p>
            <pre style={monoStyle}>{`# 1) 照片 → 合规底板（自动抠图 + 构图归一 + 像素锁定变换）
python scripts/petgen/prep-plate.py ~/Downloads/mycat.jpg \\
  --out public/assets/pets/_custom/mycat/idle.jpg \\
  --write-transform public/assets/pets/_custom/mycat/plate-transform.json

# 2) 生图：以 idle 为唯一参考图出三态，再生成深度图（需 GEMINI_API_KEY）
node scripts/petgen/generate.mjs --id mycat --photo ~/Downloads/mycat.jpg

# 3) 登记 + 构建
node scripts/petgen/register.mjs --id mycat --name "我家的猫"`}</pre>
            <p style={{ margin: '12px 0 0', fontSize: 12.5, color: '#8C8172', lineHeight: 1.7 }}>
              详细规范见 <code>web/docs/custom-pet-pipeline.md</code>；
              四态与深度图的硬约束沿用 <code>web/docs/interactive-pet-guide.md</code>。
            </p>
          </section>
        )}

        <section style={cardStyle}>
          <h2 style={{ fontSize: 16, margin: '0 0 10px' }}>与小米 SU7 座舱萌宠的对应关系</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: '#8C8172' }}>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #E4DAC6', fontWeight: 500 }}>小米官方做法</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #E4DAC6', fontWeight: 500 }}>本站对应实现</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #E4DAC6', fontWeight: 500 }}>状态</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['上传一张宠物照片', 'petgen/generate.mjs 的 --photo 输入', '已实现'],
                  ['提取花色/斑纹/瞳色（高还原）', '生图模型图生图 + 特征锁提示词', '依赖生图凭据'],
                  ['风格化「构图师」', '软陶纯底母模板（interactive-pet-guide §2.1/2.2）', '已实现'],
                  ['眨眼/摇尾/点击回应（高灵动）', '四态交叉淡入 + 深度视差 + 粒子', '已实现'],
                  ['高精度抠图融合（高自然度）', 'prep-plate.py 抠图 → 纯底合成', '演示级（GrabCut）'],
                  ['毛根分明 alpha 边缘', '需 BiRefNet / RMBG ONNX 模型', '未实现（见文档边界）'],
                  ['一键 Pin 到桌面', '/pet-studio 清单驱动展示', '已实现'],
                ].map(([a, b, c]) => (
                  <tr key={a}>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid #F0E8D8' }}>{a}</td>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid #F0E8D8', color: '#5A5145' }}>{b}</td>
                    <td style={{ padding: '8px 10px', borderBottom: '1px solid #F0E8D8', color: c === '已实现' ? '#4E7A4E' : '#A0762F' }}>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}