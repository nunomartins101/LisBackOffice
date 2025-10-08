import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pgupjxuwxsqvlaleixrw.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'example.com',
        port: '',
        pathname: '/**',
      },
    ],
    // Adicionar configurações para melhorar o processamento de imagens
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Desabilitar otimização para imagens externas se necessário
    unoptimized: false,
    // Configurar domínios adicionais se necessário
    domains: [],
    // Adicionar configurações para resolver problemas com Supabase
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Configurar loader personalizado se necessário
    loader: 'default',
    // Adicionar configurações de cache
    minimumCacheTTL: 60,
    // Permitir que a otimização falhe sem crashar o servidor
    // Isso evita que imagens 404 quebrem a aplicação
    disableStaticImages: false,
  },
  // Configurar headers para melhorar a segurança e cache
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
      // Headers específicos para imagens do Supabase
      {
        source: '/_next/image',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  webpack: (config, { isServer }) => {
    // Disable libflacjs completely since we're not using audio conversion
    if (!isServer) {
      config.resolve = config.resolve || {}
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        'libflacjs': false as unknown as string,
        'libflacjs/lib/encoder': false as unknown as string,
        'libflacjs/lib/utils': false as unknown as string,
        'libflacjs/dist': false as unknown as string,
      }
    }
    
    return config
  },
};

export default nextConfig;
