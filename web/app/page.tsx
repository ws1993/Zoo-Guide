import { ZooApp } from '@/components/zoo/ZooApp';

/**
 * 首页：单页应用壳。
 * 全部数据在构建期由 lib/zoo/model.ts 固化为只读视图模型，页面无服务端依赖，
 * 可直接静态导出（next.config.ts 的 output: 'export'）。
 */
export default function Page() {
  return <ZooApp />;
}