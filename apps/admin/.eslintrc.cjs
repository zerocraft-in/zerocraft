module.exports = {
  extends: ['next/core-web-vitals'],
  rules: {
    'react/no-unescaped-entities': 'off',
    '@next/next/no-img-element': 'warn',
    'no-console': 'warn',
  },
  ignorePatterns: ['.next/', 'node_modules/', '*.config.ts', '*.config.js'],
}
