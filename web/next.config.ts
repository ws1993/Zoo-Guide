import type { NextConfig } from 'next';

/**
 * 站点为纯静态内容型应用（数据在构建期固化，无服务端运行时需求），
 * 采用 static export：产物是 out/ 下的静态文件，可直接被 Vercel / 任意
 * 静态托管（Nginx、S3、GitHub Pages）承载，零冷启动、零运行时依赖。
 */
const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // 静态导出不支持 Next 图片优化服务；设计稿使用固定尺寸 <img>，无需优化管线。
    unoptimized: true,
  },
};

export default nextConfig;