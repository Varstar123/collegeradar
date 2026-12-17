import type { NextConfig } from 'next';
const config: NextConfig = {
  experimental: { agentUpgrade: 'security' },
  allowedDevOrigins: ['127.0.0.1'],
  outputFileTracingExcludes: {'/*':['./testcredentials.txt','./.local/**/*']},
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/gec-kozhikode.html', destination: '/colleges/geck', permanent: true },
    ];
  },
};
export default config;
