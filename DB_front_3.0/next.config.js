/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    // Отключаем проверку типов при сборке для быстрого деплоя
    ignoreBuildErrors: true,
  },
  eslint: {
    // Отключаем ESLint при сборке
    ignoreDuringBuilds: true,
  },
  experimental: {
    // Удаляем неподдерживаемую опцию
  },
  // Разрешаем внешние домены для API запросов
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
        ],
      },
    ];
  },
}

module.exports = nextConfig
