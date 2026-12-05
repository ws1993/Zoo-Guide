/**
 * 从原型数据层（design-demos/lucky-data.js）生成强类型内容模块 lib/zoo/data.ts。
 *
 * 内容与原型保持一处来源，避免手工誊抄 57 条物种档案时引入偏差。
 * 运行：npm run gen:data
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const SRC = resolve(root, '../design-demos/lucky-data.js');
const OUT = resolve(root, 'lib/zoo/data.ts');

const DERIVED = ['zoneName', 'clusterId', 'zoneAccent', 'cardTheme', 'hasArt', 'artUrl'];

const sandbox = { window: {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(SRC, 'utf8'), sandbox, { filename: 'lucky-data.js' });

const Z = sandbox.LUCKY_ZOO;
if (!Z) throw new Error('未能从原型数据层读取 LUCKY_ZOO');

const q = (v) => JSON.stringify(v);
const arr = (list) => '[' + list.map(q).join(', ') + ']';

const clusterBlock = Z.CLUSTERS.map(
  (c) =>
    `  {\n` +
    `    id: ${q(c.id)}, name: ${q(c.name)}, color: ${q(c.color)}, soft: ${q(c.soft)},\n` +
    `    desc: ${q(c.desc)},\n` +
    `    zones: ${arr(c.zones)},\n` +
    `  },`,
).join('\n');

const zoneBlock = Z.ZONES.map(
  (z) =>
    `  {\n` +
    `    id: ${q(z.id)}, name: ${q(z.name)}, cluster: ${q(z.cluster)}, zoneNo: ${z.zoneNo},\n` +
    `    landmark: ${q(z.landmark)}, x: ${z.x}, y: ${z.y}, r: ${z.r},\n` +
    `    accent: ${q(z.accent)}, tint: ${q(z.tint)}, weather: ${q(z.weather)},\n` +
    `    sound: ${q(z.sound)},\n` +
    `    slogan: ${q(z.slogan)},\n` +
    `    desc: ${q(z.desc)},\n` +
    `    tip: ${q(z.tip)}, coverId: ${q(z.coverId)},\n` +
    `  },`,
).join('\n');

const zoneNameById = new Map(Z.ZONES.map((z) => [z.id, z.name]));
const animalBlock = Z.ANIMALS.map((a) => {
  const base = {};
  for (const k of Object.keys(a)) if (!DERIVED.includes(k)) base[k] = a[k];
  const zoneName = zoneNameById.get(a.zone) ?? '';
  return (
    `  {\n` +
    `    id: ${q(base.id)}, name: ${q(base.name)}, en: ${q(base.en)}, zone: ${q(base.zone)}, zoneName: ${q(zoneName)},\n` +
    `    cls: ${q(base.cls)}, order: ${q(base.order)}, family: ${q(base.family)},\n` +
    `    habitat: ${q(base.habitat)}, status: ${q(base.status)}, dietType: ${q(base.dietType)},\n` +
    `    food: ${q(base.food)}, active: ${q(base.active)}, heightCm: ${base.heightCm}, sizeLabel: ${q(base.sizeLabel)},\n` +
    `    pattern: ${q(base.pattern)}, palette: ${arr(base.palette)}, traits: ${arr(base.traits)},\n` +
    `    tag: ${q(base.tag)},\n` +
    `    intro: ${q(base.intro)},\n` +
    `    fact: ${q(base.fact)},\n` +
    `    luckyTip: ${q(base.luckyTip)},\n` +
    `  },`
  );
}).join('\n');

const file = `/* eslint-disable */
/**
 * 自动生成文件，请勿手工编辑。
 * 由 scripts/gen-data.mjs 从 design-demos/lucky-data.js 生成（npm run gen:data）。
 * 修改内容请改原型数据层后重新生成，或直接改本文件并同步上游。
 */
import type { AnimalRecord, Cluster, Zone } from './types';

/** 4 大自然地貌群落。 */
export const CLUSTERS = [
${clusterBlock}
] as const satisfies readonly Cluster[];

/** 12 个生态区（完全虚拟化园区，不含任何现实地名）。 */
export const ZONES = [
${zoneBlock}
] as const satisfies readonly Zone[];

/** ${Z.ANIMALS.length} 条物种档案的基础字段（派生字段在 lib/zoo/model.ts 计算）。 */
export const ANIMALS = [
${animalBlock}
] as const satisfies readonly AnimalRecord[];
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, file, 'utf8');
console.log(
  `✓ 生成 ${OUT}\n  clusters=${Z.CLUSTERS.length} zones=${Z.ZONES.length} animals=${Z.ANIMALS.length}`,
);