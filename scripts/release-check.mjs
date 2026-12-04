import { readFile } from 'node:fs/promises'

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const version = packageJson.version

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`Invalid root package version: ${version}`)
}

const changelog = await readFile(new URL('../CHANGELOG.md', import.meta.url), 'utf8')
if (!changelog.includes(`## [${version}]`)) {
  throw new Error(`CHANGELOG.md has no entry for version ${version}`)
}

console.log(`Version ${version} is documented in CHANGELOG.md.`)
