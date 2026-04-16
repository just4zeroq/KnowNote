import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === 'production';
const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  /* config options here */
  output: "export",
  images: {
    unoptimized: true,
  },
  // 强制使用绝对地址
  assetPrefix: isProd ? undefined : 'http://43.167.210.79:3456',
  publicRuntimeConfig: {
    apiUrl: 'http://43.167.210.79:3456',
  },
  sassOptions: {
    silenceDeprecations: ['legacy-js-api'],
  },
  reactStrictMode: false,
  turbopack: {},
  devIndicators: false,
  webpack: (config) => {
    // 过滤掉 flushSync 警告 - 来自 Tiptap 编辑器的已知问题
    config.stats = {
      ...config.stats,
      warningsFilter: (warning: string) => {
        return !warning.includes('flushSync');
      }
    };
    return config;
  }
};

export default withNextIntl(nextConfig);
