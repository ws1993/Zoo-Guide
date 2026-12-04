import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

/**
 * ESLint 扁平配置：沿用 Next 官方规则集（core-web-vitals + TypeScript），
 * 仅忽略构建产物与两个自动生成的文件。
 */
const config = [
  {
    ignores: [
      '.next/**',
      'out/**',
      'node_modules/**',
      'next-env.d.ts',
      'lib/zoo/data.ts',
      'lib/zoo/assets.generated.ts',
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
];

export default config;