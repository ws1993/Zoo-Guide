import { describe, expect, it } from 'vitest';
import { CUSTOM_PETS } from '@/lib/zoo/assets.generated';
import {
  createCustomPetSpec,
  listRenderableCustomPets,
  parseCustomPetManifest,
  resolveGenericHitZone,
  type CustomPetManifestEntry,
} from '@/lib/zoo/customPet';

const STAMP = /\?v=[0-9a-f]{8}$/;
const customIds = Object.keys(CUSTOM_PETS);

function firstEntry(): CustomPetManifestEntry | null {
  const id = customIds[0];
  if (!id) return null;
  return { id, name: '测试萌宠', bgColor: '#FFFFFF' };
}

describe('自定义萌宠：通用热区', () => {
  it('五个部位都能被命中', () => {
    expect(resolveGenericHitZone(0.05, 0.5)).toBe('tail'); // 左侧外缘
    expect(resolveGenericHitZone(0.95, 0.5)).toBe('tail'); // 右侧外缘
    expect(resolveGenericHitZone(0.5, 0.15)).toBe('head'); // 头顶
    expect(resolveGenericHitZone(0.5, 0.46)).toBe('snout'); // 面部中线
    expect(resolveGenericHitZone(0.08 + 0.02, 0.46)).toBe('tail'); // 外缘优先于面部
    expect(resolveGenericHitZone(0.5, 0.7)).toBe('belly'); // 肚皮
    expect(resolveGenericHitZone(0.5, 0.93)).toBe('paw'); // 小爪
  });

  it('越界坐标被夹紧而不是抛错', () => {
    expect(() => resolveGenericHitZone(-3, 9)).not.toThrow();
    // x 被夹到 0 → 先命中左外缘分支（tail）
    expect(resolveGenericHitZone(-3, 9)).toBe('tail');
    expect(resolveGenericHitZone(0.5, 9)).toBe('paw');
  });

  it('面部band左右两侧回落到 head（不长耳/不越界）', () => {
    expect(resolveGenericHitZone(0.2, 0.46)).toBe('head');
    expect(resolveGenericHitZone(0.8, 0.46)).toBe('head');
  });
});

describe('自定义萌宠：spec 工厂', () => {
  it('资产缺失时返回 null，不渲染半成品', () => {
    expect(createCustomPetSpec({ id: '__definitely_missing__', name: 'x', bgColor: '#000' })).toBeNull();
  });
  it('五槽齐全时产出可直接喂给渲染器的 spec', () => {
    const entry = firstEntry();
    if (!entry) return; // 仓库里还没有自定义萌宠时跳过，不影响门禁
    const spec = createCustomPetSpec(entry);
    expect(spec).not.toBeNull();
    expect(spec!.animalId).toBe(entry.id);
    expect(Object.keys(spec!.assets)).toEqual(['idle', 'happy', 'roar', 'cozy', 'depth']);
    for (const [slot, url] of Object.entries(spec!.assets)) {
      expect(url, `${entry.id}.${slot} 缺少内容指纹版本戳`).toMatch(STAMP);
    }
    // 五热区齐全，且点鼻头绑定叫声（与既有物种契约一致）
    expect(Object.keys(spec!.reactions).sort()).toEqual(['belly', 'head', 'paw', 'snout', 'tail']);
    expect(spec!.reactions.snout.playCall).toBe(true);
    for (const reaction of Object.values(spec!.reactions)) {
      expect(reaction.bubble.length).toBeGreaterThan(0);
      expect(reaction.holdMs).toBeGreaterThan(0);
    }
  });

  it('缺省文案可被清单覆盖', () => {
    const entry = firstEntry();
    if (!entry) return;
    const spec = createCustomPetSpec({ ...entry, callStatusLabel: '喵喵', lines: { head: '自定义台词' } });
    expect(spec!.callStatusLabel).toBe('喵喵');
    expect(spec!.reactions.head.bubble).toBe('自定义台词');
  });
});

describe('自定义萌宠：清单解析', () => {
  it('坏数据被丢弃而不是让页面崩掉', () => {
    expect(parseCustomPetManifest(null)).toBeNull();
    expect(parseCustomPetManifest({})).toBeNull();
    expect(parseCustomPetManifest({ pets: 'nope' })).toBeNull();
    const parsed = parseCustomPetManifest({
      pets: [
        { id: 'ok', name: '好', bgColor: '#fff' },
        { id: '', name: '缺 id', bgColor: '#fff' },
        { name: '没 id', bgColor: '#fff' },
        null,
      ],
    });
    expect(parsed!.pets).toHaveLength(1);
    expect(parsed!.pets[0]!.id).toBe('ok');
  });

  it('能从磁盘清单里挑出可渲染的萌宠', () => {
    const entry = firstEntry();
    if (!entry) return;
    const specs = listRenderableCustomPets({ version: 1, pets: [entry] });
    expect(specs).toHaveLength(1);
    expect(specs[0]!.animalId).toBe(entry.id);
  });
});

describe('自定义萌宠：命名空间隔离', () => {
  it('_custom 不会混进物种资产清单 ANIMAL_PETS', async () => {
    const { ANIMAL_PETS } = await import('@/lib/zoo/assets.generated');
    expect(Object.keys(ANIMAL_PETS)).not.toContain('_custom');
    expect(Object.keys(CUSTOM_PETS)).not.toContain('_custom');
  });
});