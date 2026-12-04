import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..', '..')
const cli = process.env.SUPABASE_CLI || 'supabase'

const projects = [
  {
    name: 'platform',
    ref: process.env.SUPABASE_PLATFORM_REF || 'dmykyvgmhvhcjzostsjp',
    dir: resolve(root, 'infrastructure', 'platform', 'supabase'),
    intentional: [
      'auth_leaked_password_protection',
      'has_password',
      'list_user_sessions',
      'revoke_other_user_sessions',
      'revoke_user_session',
    ],
  },
  {
    name: 'commerce',
    ref: process.env.SUPABASE_COMMERCE_REF || 'kaadbsbcvcmcvzgbnjkz',
    dir: resolve(root, 'infrastructure', 'commerce', 'supabase'),
    intentional: [],
  },
]

function run(args, cwd) {
  const result = spawnSync(cli, args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
    shell: process.platform === 'win32',
  })
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`supabase ${args.join(' ')} failed (${result.status})\n${output}`)
  }
  return output
}

function assertAdvisors(project, output) {
  if (/no issues found/i.test(output)) return

  const unexpected = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !project.intentional.some((token) => line.includes(token)))

  if (unexpected.length > 0) {
    throw new Error(
      `${project.name} has unexpected security advisor output:\n${unexpected.join('\n')}`,
    )
  }
}

if (!process.env.SUPABASE_ACCESS_TOKEN) {
  throw new Error('SUPABASE_ACCESS_TOKEN is required for hosted Supabase security gates')
}

for (const project of projects) {
  if (!existsSync(project.dir)) throw new Error(`Missing Supabase directory: ${project.dir}`)

  console.log(`== ${project.name}: migration dry-run ==`)
  run(['db', 'push', '--dry-run', '--project-ref', project.ref, '--skip-vault'], project.dir)

  console.log(`== ${project.name}: migration history ==`)
  run(['migration', 'list', '--project-ref', project.ref], project.dir)

  console.log(`== ${project.name}: security advisors ==`)
  const advisors = run(['db', 'advisors', '--type', 'security', '--project-ref', project.ref], project.dir)
  assertAdvisors(project, advisors)
}

console.log('Supabase migration, history, and security advisor gates passed.')
