import nextConfig from 'eslint-config-next'

const config = [
  ...nextConfig,
  {
    ignores: ['.next/', 'node_modules/', '*.config.ts', '*.config.js'],
  },
]

export default config
