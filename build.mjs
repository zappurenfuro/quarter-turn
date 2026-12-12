import {build} from 'esbuild'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'

const fontDir = 'node_modules/@fontsource/cormorant-garamond'
const result = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false
})
let html = readFileSync('src/view.html', 'utf8')
const assets = {
  BIRDICON: 'src/iconbird.png',
  HORSEICON: 'src/iconhorse.png',
  ROMAN: fontDir + '/files/cormorant-garamond-latin-500-normal.woff2',
  ITALIC: fontDir + '/files/cormorant-garamond-latin-500-italic.woff2',
  PROFILES: 'src/profiles.gz'
}
for (const [name, path] of Object.entries(assets)) {
  html = html.replaceAll(name, readFileSync(path, 'base64'))
}
const notices = ['node_modules/three/LICENSE', fontDir + '/LICENSE']
  .map(path => readFileSync(path, 'utf8')).join('\n')
html = html.replace('LICENSES', () => notices.replaceAll('--', '- -'))
  .replace('MAINJS', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'))
mkdirSync('docs', {recursive:true})
writeFileSync('docs/index.html',html)
