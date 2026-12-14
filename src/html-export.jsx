import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server.browser'
import { PlaybackSurface } from './player.jsx'
import deckCss from './deck.css?inline'
import playerCss from './player.css?inline'
import controllerSource from './playback-controller.js?raw'

const controllerScript = controllerSource.replace(/^export default /, '')

export function createHtml(project) {
  const title = renderToStaticMarkup(<title>{project.topic}</title>)
  const presentation = renderToStaticMarkup(<PlaybackSurface project={project} />)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${title}
<style>body { margin: 0; background: #10100e; }
${deckCss}
${playerCss}</style>
</head>
<body>
${presentation}
<script>
(() => {
${controllerScript}
mountPlayback(document.querySelector('[data-md-player]'), { useHashOnStart: true })
})()
</script>
</body>
</html>`
}

export function downloadHtml(project) {
  const base = [...project.topic.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_').trim()].slice(0, 96).join('').replace(/[. ]+$/, '')
  const name = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(base) ? `演示-${base}` : base
  const url = URL.createObjectURL(new Blob([createHtml(project)], { type: 'text/html;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name || '演示'}.html`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
