// Lists what is still missing from content/: placeholders and files that don't exist.
// `--strict` also fails, so an unfinished site is never deployed.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

const files = readdirSync('content', { recursive: true }).map((name) => join('content', name)).filter((name) => /\.(ya?ml|md)$/.test(name))
const problems = []

for (const file of files)
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    // Lines that explain the mark are comments, not placeholders.
    if (line.includes('TODO:') && !line.trimStart().startsWith('#')) problems.push(`${file}:${i + 1}  ${line.slice(line.indexOf('TODO:') + 5).replace(/["']\s*$/, '').trim()}`)
  })

const { resume } = parse(readFileSync('content/profile.yaml', 'utf8')).contact
if (resume && !existsSync(join('public', resume))) problems.push(`content/profile.yaml  resume is "${resume}", but public/${resume} does not exist`)

if (!problems.length) console.log('Everything in content/ is filled in.')
else {
  console.log(`${problems.length} ${problems.length === 1 ? 'thing' : 'things'} left to fill in:\n`)
  for (const problem of problems) console.log(`  ${problem}`)
  if (process.argv.includes('--strict')) process.exitCode = 1
}
