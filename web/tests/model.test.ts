import { describe, expect, it } from 'vitest';
import {
  ANIMAL_ART,
  ANIMAL_ART_THUMBS,
  ANIMAL_CALLS,
  ANIMAL_PETS,
  ANIMAL_TTS,
  MASCOT_ASSETS,
  MASCOT_THUMBS,
} from '@/lib/zoo/assets.generated';
import { INTERACTIVE_PETS } from '@/lib/zoo/petPilot';
import { CLUSTERS, ZONES } from '@/lib/zoo/data';
import {
  ANIMALS,
  ANIMAL_BY_ID,
  CLASSES,
  FAMILIES,
  STATS,
  animalsInZone,
  heightCompare,
  matchesQuery,
  normalizeAssetKey,
  zoneBadgeThumbUrl,
  zoneCoverAnimal,
  ZONE_BY_ID,
} from '@/lib/zoo/model';

/** 去掉版本戳查询串后取文件名（清单断言用，避免每处重复剥 query）。 */
function urlStem(url: string): string {
  return url.split('?')[0]!.split('/').pop()!;
}

/**
 * 内容层不变量测试：数据是站点的地基，任何一条坏数据都应在 CI 阶段被拦住。
 */
describe('内容数据不变量', () => {
  it('群落 / 生态区 / 物种数量符合内容设计', () => {
    expect(CLUSTERS).toHaveLength(4);
    expect(ZONES).toHaveLength(12);
    expect(ANIMALS).toHaveLength(62);
  });

  it('物种 id 唯一', () => {
    expect(new Set(ANIMALS.map((a) => a.id)).size).toBe(ANIMALS.length);
  });

  it('每个生态区 id 唯一，且都归属于某个已知群落', () => {
    expect(new Set(ZONES.map((z) => z.id)).size).toBe(ZONES.length);
    for (const zone of ZONES) {
      expect(CLUSTERS.some((cluster) => cluster.id === zone.cluster)).toBe(true);
    }
  });

  it('群落声明的展区与实际展区一一对应（无遗漏、无重复、无幽灵条目）', () => {
    const declared = CLUSTERS.flatMap((cluster) => [...cluster.zones]);
    expect(new Set(declared).size).toBe(declared.length);
    expect(new Set(declared)).toEqual(new Set(ZONES.map((z) => z.id)));
    for (const cluster of CLUSTERS) {
      for (const zoneId of cluster.zones) {
        expect(ZONE_BY_ID[zoneId]?.cluster).toBe(cluster.id);
      }
    }
  });

  it('每只动物的展区与纲都合法', () => {
    const validClasses = new Set(['哺乳纲', '鸟纲', '爬行纲', '两栖纲']);
    for (const animal of ANIMALS) {
      expect(ZONE_BY_ID[animal.zone], `${animal.id} 的展区不存在`).toBeTruthy();
      expect(validClasses.has(animal.cls), `${animal.id} 的纲非法`).toBe(true);
      expect(animal.specimenNo).toMatch(/^\d{2}$/);
      expect(animal.zoneShortName.length).toBeGreaterThanOrEqual(2);
      expect(animal.zoneTint).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(['lvl-1', 'lvl-2', 'lvl-other']).toContain(animal.statusTier);
      expect(animal.namePinyin, `${animal.id}（${animal.name}）拼音音节数与字数不一致`).toHaveLength(
        Array.from(animal.name).length,
      );
      for (const syllable of animal.namePinyin) {
        expect(syllable.trim().length, `${animal.id} 存在空拼音音节`).toBeGreaterThan(0);
      }
      expect(animal.palette).toHaveLength(3);
      for (const color of animal.palette) expect(color).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('每个生态区至少有一位居民，且地图封面动物可解析', () => {
    for (const zone of ZONES) {
      expect(animalsInZone(zone.id).length, `${zone.name} 没有动物`).toBeGreaterThan(0);
      expect(zoneCoverAnimal(zone), `${zone.name} 缺封面动物`).toBeTruthy();
    }
  });

  it('纲与科的统计与动物清单一致', () => {
    expect(CLASSES.reduce((sum, entry) => sum + entry.count, 0)).toBe(ANIMALS.length);
    expect(FAMILIES.reduce((sum, entry) => sum + entry.count, 0)).toBe(ANIMALS.length);
  });
});

describe('搜索与身高对比', () => {
  it('支持中文名、英文名、展区与标签检索', () => {
    const crane = ANIMAL_BY_ID['crane']!;
    expect(matchesQuery(crane, '丹顶鹤')).toBe(true);
    expect(matchesQuery(crane, 'red-crowned')).toBe(true);
    expect(matchesQuery(crane, '彩羽天空林')).toBe(true);
    expect(matchesQuery(crane, '   ')).toBe(true);
    expect(matchesQuery(crane, '长颈鹿')).toBe(false);
  });

  it('高于小朋友的动物，其条形比例不短于小朋友本身', () => {
    const giraffe = ANIMALS.find((a) => a.name.includes('长颈鹿'));
    if (!giraffe) return;
    const compare = heightCompare(giraffe);
    expect(compare.aniPct).toBeGreaterThanOrEqual(compare.kidPct);
    expect(compare.label.length).toBeGreaterThan(0);
  });

  it('比例永远落在 (0, 100] 区间，避免条形溢出', () => {
    for (const animal of ANIMALS) {
      const compare = heightCompare(animal);
      expect(compare.kidPct).toBeGreaterThan(0);
      expect(compare.kidPct).toBeLessThanOrEqual(100);
      expect(compare.aniPct).toBeGreaterThan(0);
      expect(compare.aniPct).toBeLessThanOrEqual(100);
    }
  });
});

describe('资产清单与语音资源绑定', () => {
  it('资产键归一化规则：忽略大小写与分隔符', () => {
    expect(normalizeAssetKey('red_panda')).toBe('redpanda');
    expect(normalizeAssetKey('Red-Panda')).toBe('redpanda');
    expect(normalizeAssetKey('redpanda')).toBe('redpanda');
  });

  it('插图清单里的文件都能对上至少一只动物', () => {
    const animalKeys = new Set(ANIMALS.map((a) => normalizeAssetKey(a.id)));
    for (const key of Object.keys(ANIMAL_ART)) {
      expect(animalKeys.has(normalizeAssetKey(key)), `${key} 没有对应动物`).toBe(true);
    }
  });

  it('hasArt 与 artUrl 严格一致，且 URL 指向站点内资源', () => {
    for (const animal of ANIMALS) {
      expect(animal.hasArt).toBe(animal.artUrl !== null);
      if (animal.artUrl) expect(animal.artUrl.startsWith('/assets/animals/')).toBe(true);
    }
  });

  it('叫声资源同样按清单绑定；缺失的物种必须显式为 null（降级态依据）', () => {
    expect(STATS.callAssets).toBe(Object.keys(ANIMAL_CALLS).length);
    expect(STATS.withCall).toBe(ANIMALS.filter((a) => a.callUrl !== null).length);

    for (const animal of ANIMALS) {
      const key = normalizeAssetKey(animal.id);
      const listed = Object.keys(ANIMAL_CALLS).some((k) => normalizeAssetKey(k) === key);
      expect(animal.callUrl !== null).toBe(listed);
      if (animal.callUrl) expect(animal.callUrl.startsWith('/assets/sounds/')).toBe(true);
    }
  });

  it('统计值与清单一致', () => {
    expect(STATS.animals).toBe(ANIMALS.length);
    expect(STATS.zones).toBe(ZONES.length);
    expect(STATS.illustrated).toBe(ANIMALS.filter((a) => a.hasArt).length);
  });
});

describe('缩略图清单（列表性能契约）', () => {
  it('缩略图与原图清单逐物种对齐，URL 指向 thumb 子目录且带 258 规格', () => {
    const artKeys = Object.keys(ANIMAL_ART).map(normalizeAssetKey).sort();
    const thumbKeys = Object.keys(ANIMAL_ART_THUMBS).map(normalizeAssetKey).sort();
    expect(thumbKeys).toEqual(artKeys);

    for (const url of Object.values(ANIMAL_ART_THUMBS)) {
      expect(url.startsWith('/assets/animals/thumb/')).toBe(true);
      expect(url).toMatch(/-258\.webp\?v=[0-9a-f]{8}$/);
    }
  });

  it('每只动物的 thumbUrl 都指向自己的缩略图；有原图就必须有缩略图', () => {
    for (const animal of ANIMALS) {
      expect(animal.thumbUrl !== null).toBe(animal.artUrl !== null);
      if (!animal.thumbUrl || !animal.artUrl) continue;

      // 同一物种的两档资源主干一致，只有目录与规格后缀不同。
      const stem = normalizeAssetKey(animal.id);
      expect(normalizeAssetKey(urlStem(animal.thumbUrl).replace('-258.webp', ''))).toBe(stem);
    }
    expect(STATS.withThumb).toBe(STATS.illustrated);
    expect(STATS.thumbAssets).toBe(Object.keys(ANIMAL_ART_THUMBS).length);
  });
});

describe('萌宠/徽章缩略图', () => {
  it('徽章缩略图与原图清单逐张对齐，URL 指向 mascot/thumb', () => {
    const artKeys = Object.keys(MASCOT_ASSETS).map(normalizeAssetKey).sort();
    const thumbKeys = Object.keys(MASCOT_THUMBS).map(normalizeAssetKey).sort();
    expect(thumbKeys).toEqual(artKeys);
    for (const url of Object.values(MASCOT_THUMBS)) {
      expect(url).toMatch(/-258\.webp\?v=[0-9a-f]{8}$/);
    }
  });

  it('每个展区有徽章时必有徽章缩略图', () => {
    for (const zone of ZONES) {
      const hasBadge = Object.keys(MASCOT_ASSETS).some(
        (key) => normalizeAssetKey(key) === normalizeAssetKey(`badge-${zone.id}`),
      );
      expect(zoneBadgeThumbUrl(zone.id) !== null).toBe(hasBadge);
    }
    expect(STATS.mascotThumbAssets).toBe(Object.keys(MASCOT_THUMBS).length);
  });
});

describe('资源缓存失效契约（内容指纹版本戳）', () => {
  const STAMP = /\?v=[0-9a-f]{8}$/;

  it('所有图片、叫声与拟人语音的 URL 都带内容指纹版本戳', () => {
    const maps: readonly Readonly<Record<string, string>>[] = [
      ANIMAL_ART,
      ANIMAL_ART_THUMBS,
      ANIMAL_CALLS,
      MASCOT_ASSETS,
      MASCOT_THUMBS,
      ...Object.values(ANIMAL_TTS),
    ];
    for (const map of maps) {
      for (const [key, url] of Object.entries(map)) {
        expect(url, `${key} 缺少版本戳`).toMatch(STAMP);
      }
    }
  });

  it('版本戳只追加一次，不会重复拼接查询串', () => {
    for (const url of [...Object.values(ANIMAL_ART), ...Object.values(ANIMAL_CALLS)]) {
      expect(url.split('?')).toHaveLength(2);
    }
  });

  it('剥掉版本戳后仍是正常的资源路径（缓存键变化不影响取图/取音）', () => {
    for (const animal of ANIMALS) {
      if (!animal.artUrl) continue;
      expect(urlStem(animal.artUrl)).toMatch(/\.(jpg|jpeg|png|webp|avif)$/i);
    }
    for (const animal of ANIMALS) {
      if (animal.callUrl) expect(urlStem(animal.callUrl)).toMatch(/\.(mp3|m4a|ogg|wav|opus|aac)$/i);
    }
  });
});

describe('2.5D 互动萌宠资产与注册表契约', () => {
  const STAMP = /\?v=[0-9a-f]{8}$/;

  it('磁盘扫描到的每套 pets 目录都能对上一只合法动物', () => {
    const animalKeys = new Set(ANIMALS.map((a) => normalizeAssetKey(a.id)));
    for (const key of Object.keys(ANIMAL_PETS)) {
      expect(animalKeys.has(normalizeAssetKey(key)), `pets/${key} 没有对应动物`).toBe(true);
    }
  });

  it('已注册的每只 2.5D 互动萌宠都对应合法物种，且四态图与深度图齐全并带内容指纹', () => {
    for (const pet of INTERACTIVE_PETS) {
      expect(ANIMAL_BY_ID[pet.animalId], `注册萌宠 ${pet.animalId} 不在物种清单里`).toBeTruthy();
      for (const [slot, url] of Object.entries(pet.assets)) {
        expect(url, `${pet.animalId}.${slot} 缺少内容指纹版本戳`).toMatch(STAMP);
      }
    }
  });
});