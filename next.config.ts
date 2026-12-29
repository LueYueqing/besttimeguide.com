import canonicalRedirects from './lib/canonical-redirects.json'

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  async redirects() {
    return [
      ...canonicalRedirects.map((redirect) => ({ ...redirect, statusCode: 301 })),
      // /blog/<slug> duplicated every guide under a second URL
      { source: '/blog/:slug', destination: '/:slug', statusCode: 301 },
      { source: '/pricing', destination: '/help/faq', statusCode: 301 },
      { source: '/docs/api', destination: '/help', statusCode: 301 },
      { source: '/features', destination: '/about', statusCode: 301 },
      { source: '/tutorials', destination: '/help', statusCode: 301 },
      // Template leftover from QR-code product
      {
        source: '/url-qr-code-generator',
        destination: '/help',
        permanent: true,
      },
    ]
  },
  // 优化 SWC 编译器配置，减少不必要的 polyfill
  swcMinify: true,
  compiler: {
    // 移除 console.log（生产环境）
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  images: {
    // 允许的图片域名，根据实际需要配置
    domains: [
      'lh3.googleusercontent.com', // Google OAuth 头像
      'lh4.googleusercontent.com',
      'lh5.googleusercontent.com',
      'lh6.googleusercontent.com',
      // 添加你的 CDN 或图片服务域名
      // process.env.NEXT_PUBLIC_IMAGE_DOMAIN?.split(',') || []
    ],
    formats: ['image/webp', 'image/avif'],
  },
  // experimental: {
  //   optimizeCss: true,
  // },
  output: 'standalone',
}

module.exports = nextConfig
