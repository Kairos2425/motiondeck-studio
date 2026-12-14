import React from 'react'
import './deck.css'

export const THEMES = {
  paper: { name: '手绘纸面', description: '白纸 · 荧光笔 · 墨线', color: '#aee750' },
  amber: { name: '暖黄讲义', description: '暖纸 · 黄橙色标注', color: '#ffd36a' },
  blue: { name: '蓝图笔记', description: '冷纸 · 蓝紫色标注', color: '#a1c9ff' },
}

export const LAYOUTS = {
  cover: '封面', timeline: '时间线', metric: '数据卡', triad: '观点卡',
  compare: '对照', chain: '因果链', diagram: '关系图', product: '方案',
  formula: '步骤', checklist: '检查表', trend: '趋势', qa: '提问', resources: '资料页',
}

function webLink(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

function SourceLinks({ ids, sources }) {
  const matches = [...new Set(ids ?? [])].map(id => sources.find(source => source.id === id)).filter(Boolean)
  return matches.map(source => {
    const url = webLink(source.url)
    return url
      ? <a key={source.id} href={url} target="_blank" rel="noreferrer" title={source.title}>[{source.id}]</a>
      : <span key={source.id} title={source.title}>[{source.id}]</span>
  })
}

function Metric({ value }) {
  const parts = /^(\d{1,6})(?:[–-](\d{1,6}))?([％%°a-zA-Z\s]*)$/u.exec(value)
  if (!parts) return <strong className="deck-metric">{value}</strong>
  const [, low, high, unit] = parts
  return <strong className="deck-metric" aria-label={value}>
    <span className="md-metric-original" aria-hidden="true">{value}</span>
    <span className="md-metric-counter" aria-hidden="true">
      <span className="md-count" style={{ '--end-value': Number(low) }} />
      {high && <>–<span className="md-count" style={{ '--end-value': Number(high) }} /></>}{unit}
    </span>
  </strong>
}

function Card({ block, index, slide, sources }) {
  const badge = slide.type === 'checklist' ? '✓' : String(index + 1).padStart(2, '0')
  return (
    <article className="deck-card md-reveal" style={{ '--beat': 3 + index, '--tilt': index % 2 ? '0.65deg' : '-0.4deg' }}>
      {block.metric ? <Metric value={block.metric} /> : <span className="deck-badge">{badge}</span>}
      <div className="card-text">
        <h4>{block.title}</h4>
        <p>{block.text} <SourceLinks ids={block.sourceIds} sources={sources} /></p>
      </div>
    </article>
  )
}

function CoverArt() {
  return (
    <div className="deck-art md-reveal" style={{ '--beat': 3 }} aria-hidden="true">
      <div className="ink-sheet sheet-back" />
      <div className="ink-sheet sheet-front"><i /><i /><i /><i /></div>
      <div className="ink-marker" />
      <span className="ink-spark spark-first">✦</span><span className="ink-spark spark-second">✧</span>
      <div className="ink-loop" />
    </div>
  )
}

function DeckTitle({ title, animated }) {
  const split = [...title]
  const cut = Math.min(split.length, Math.max(3, Math.round(split.length * 0.48)))
  const show = (chars, start) => (
    animated
      ? chars.map((letter, index) => <span key={index} className="md-letter" style={{ '--letter': Math.min(start + index, 32) }}>{letter === ' ' ? '\u00a0' : letter}</span>)
      : chars.join('')
  )
  const titleSize = split.length > 68 ? 'very-long-title' : split.length > 31 ? 'long-title' : undefined
  return <h3 aria-label={title} className={titleSize}><span aria-hidden="true"><mark>{show(split.slice(0, cut), 0)}</mark>{show(split.slice(cut), cut)}</span></h3>
}

export function DeckSlide({ slide, index, project, animate = false }) {
  const sources = project.sources ?? []
  const blocks = slide.blocks ?? []
  const special = ['cover', 'qa'].includes(slide.type)
  const animated = animate && project.motion !== 'still'
  const splitTitle = ['cover', 'qa'].includes(slide.type) && project.motion === 'sketch'
  const ids = [...new Set([...(slide.sourceIds ?? []), ...blocks.flatMap(block => block.sourceIds ?? [])])]
  return (
    <div className={`deck-slide theme-${project.theme} tone-${slide.accent} layout-${slide.type} motion-${project.motion}${animated ? ' is-animated' : ''}`}>
      <div className="sheet">
        <header className="sheet-top"><span><i />{slide.kicker || LAYOUTS[slide.type]}</span><span>{LAYOUTS[slide.type]}</span></header>
        <div className="slide-body">
          <div className="slide-head md-reveal" style={{ '--beat': 1 }}>
            <DeckTitle title={slide.title} animated={splitTitle} />
            {slide.subtitle && <p className="slide-description">{slide.subtitle}</p>}
          </div>
          {slide.type === 'cover' && <CoverArt />}
          {slide.type === 'qa' && <div className="qa-mark md-reveal" style={{ '--beat': 3 }} aria-hidden="true">?</div>}
          <div className={`deck-blocks count-${blocks.length}`}>
            {blocks.map((block, i) => <Card block={block} index={i} key={i} slide={slide} sources={sources} />)}
          </div>
          {slide.type === 'timeline' && blocks.length > 1 && <div className="timeline-stroke" aria-hidden="true" />}
        </div>
        <footer className="sheet-foot">
          <span>{ids.length > 0 ? <>资料 <SourceLinks ids={ids} sources={sources} /></> : special ? 'MotionDeck' : '讨论与建议'}</span>
          <span>{String(index + 1).padStart(2, '0')} / {String(project.slides.length).padStart(2, '0')}</span>
        </footer>
      </div>
    </div>
  )
}
