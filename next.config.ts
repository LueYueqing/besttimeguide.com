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
      { source: '/best-time-to-visit-lyon-france', destination: '/best-time-to-visit-lyon', statusCode: 301 },
      { source: '/best-time-to-visit-moscow-russia', destination: '/best-time-to-visit-moscow', statusCode: 301 },
      { source: '/best-time-to-see-northern-lights-in-iceland', destination: '/best-time-to-see-the-northern-lights-in-iceland', statusCode: 301 },
      { source: '/best-place-and-time-to-see-northern-lights-in-iceland', destination: '/best-time-to-see-the-northern-lights-in-iceland', statusCode: 301 },
      { source: '/iceland-best-time-to-visit-for-northern-lights', destination: '/best-time-to-see-the-northern-lights-in-iceland', statusCode: 301 },
      { source: '/best-time-to-visit-iceland-to-see-northern-lights', destination: '/best-time-to-see-the-northern-lights-in-iceland', statusCode: 301 },
      { source: '/best-time-topost-on-instagram-wednesday', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/best-days-and-times-to-post-on-instagram', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/best-times-to-post-on-instagram', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/when-is-the-best-time-to-post-on-instagram', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/whens-the-best-time-to-post-on-instagram', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-for-likes', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-today', destination: '/best-time-to-post-on-instagram', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-friday', destination: '/best-time-to-post-on-instagram-on-friday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-monday', destination: '/best-time-to-post-on-instagram-on-monday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-tuesday', destination: '/best-time-to-post-on-instagram-on-tuesday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday', statusCode: 301 },
      { source: '/best-time-to-post-in-instagram-on-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday', statusCode: 301 },
      { source: '/best-time-to-post-instagram-on-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-wednesday', destination: '/best-time-to-post-on-instagram-on-wednesday', statusCode: 301 },
      { source: '/best-time-to-post-on-wednesday-instagram', destination: '/best-time-to-post-on-instagram-on-wednesday', statusCode: 301 },
      { source: '/best-time-to-post-on-wednesday-on-instagram', destination: '/best-time-to-post-on-instagram-on-wednesday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-thursday', destination: '/best-time-to-post-on-instagram-on-thursday', statusCode: 301 },
      { source: '/best-time-to-post-on-a-thursday-instagram', destination: '/best-time-to-post-on-instagram-on-thursday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-saturday', destination: '/best-time-to-post-on-instagram-on-saturday', statusCode: 301 },
      { source: '/best-time-to-post-in-instagram-on-saturday', destination: '/best-time-to-post-on-instagram-on-saturday', statusCode: 301 },
      { source: '/best-time-to-upload-on-instagram-on-saturday', destination: '/best-time-to-post-on-instagram-on-saturday', statusCode: 301 },
      { source: '/best-time-to-post-on-instagram-on-a-sunday', destination: '/best-time-to-post-on-instagram-on-sunday', statusCode: 301 },
      { source: '/best-time-to-post-in-instagram-on-sunday', destination: '/best-time-to-post-on-instagram-on-sunday', statusCode: 301 },
      { source: '/best-time-to-upload-on-instagram-on-sunday', destination: '/best-time-to-post-on-instagram-on-sunday', statusCode: 301 },
      { source: '/best-time-to-visit-yellowstone', destination: '/best-time-to-visit-yellowstone-national-park', statusCode: 301 },
      { source: '/when-is-the-best-time-to-take-creatine', destination: '/best-time-to-take-creatine', statusCode: 301 },
      { source: '/best-time-to-go-to-japan', destination: '/best-time-to-visit-japan', statusCode: 301 },
      { source: '/china-best-time-to-visit', destination: '/best-time-to-visit-china', statusCode: 301 },
      { source: '/what-is-the-best-time-to-visit-china', destination: '/best-time-to-visit-china', statusCode: 301 },
      { source: '/what-is-the-best-time-to-go-to-china', destination: '/best-time-to-visit-china', statusCode: 301 },
      { source: '/what-is-the-best-time-of-year-to-visit-china', destination: '/best-time-to-visit-china', statusCode: 301 },
      { source: '/best-time-to-visit-tibet-china-90', destination: '/best-time-to-visit-tibet', statusCode: 301 },
      // Legacy / alternate slugs → primary keyword URLs
      {
        source: '/best-time-to-go-to-thailand',
        destination: '/best-time-to-visit-thailand',
        permanent: true,
      },
      {
        source: '/best-times-to-post-on-tiktok',
        destination: '/best-time-to-post-on-tiktok',
        permanent: true,
      },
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
