import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRight, LayoutGrid, Play, Printer, X } from 'lucide-react'
import { DeckSlide } from './deck.jsx'
import mountPlayback from './playback-controller.js'
import './player.css'

function Control({ action, label, Icon, children, disabled = false }) {
  return (
    <button type="button" className="md-player-control" data-md-action={action} title={label} aria-label={label} disabled={disabled}>
      <Icon size={17} aria-hidden="true" />{children}
    </button>
  )
}

export function PlaybackSurface({ project, startIndex = 0, canClose = false, rootRef }) {
  const { slides, topic } = project
  const index = Number.isInteger(startIndex) ? Math.max(0, Math.min(startIndex, slides.length - 1)) : 0

  return (
    <div ref={rootRef} className="md-player" data-md-player="" data-md-start={index} tabIndex={-1}
      role={canClose ? 'dialog' : 'main'} aria-modal={canClose ? 'true' : undefined} aria-label={`${topic} · 演示`}>
      <section className="md-player-presentation" data-md-presentation="" aria-label="幻灯片放映">
        <header className="md-player-top">
          <Control action="overview" label="目录" Icon={LayoutGrid}>目录</Control>
          <span className="md-player-label">{topic}</span>
          {canClose && <Control action="close" label="退出放映" Icon={X} />}
        </header>

        <div className="md-player-stage" data-md-stage="">
          {slides.length === 0 && <p className="md-player-empty">此演示没有幻灯片</p>}
          {slides.map((slide, position) => (
            <div key={slide.id ?? position} className="md-player-frame" data-md-frame="" hidden={position !== index}>
              <DeckSlide slide={slide} index={position} project={project} animate />
            </div>
          ))}
        </div>

        <footer className="md-player-bottom">
          <div className="md-player-steps" aria-label="翻页控制">
            <Control action="previous" label="上一页" Icon={ArrowLeft} disabled={index === 0} />
            <output className="md-player-counter" data-md-counter="" aria-live="polite">{slides.length > 0 ? index + 1 : 0} / {slides.length}</output>
            <Control action="next" label="下一页" Icon={ArrowRight} disabled={index >= slides.length - 1} />
          </div>
          <Control action="print" label="打印幻灯片" Icon={Printer} />
        </footer>
      </section>

      <section className="md-player-overview" data-md-overview="" aria-label="幻灯片目录" hidden>
        <header className="md-player-overview-top">
          <div className="md-player-overview-title"><p>目录</p><h2>{topic}</h2></div>
          <div className="md-player-overview-actions">
            <Control action="resume" label="继续放映" Icon={Play} disabled={slides.length === 0}>继续放映</Control>
            <Control action="print" label="打印幻灯片" Icon={Printer} />
            {canClose && <Control action="close" label="退出放映" Icon={X} />}
          </div>
        </header>
        <div className="md-player-wall">
          {slides.map((slide, position) => (
            <div className="md-player-card" key={slide.id ?? position}>
              <div className="md-player-thumb" aria-hidden="true" inert><DeckSlide slide={slide} index={position} project={project} /></div>
              <button type="button" className="md-player-card-button" data-md-slide={position} aria-current={position === index ? 'page' : undefined}>
                <span className="md-player-card-caption"><span>{String(position + 1).padStart(2, '0')}</span><span>{slide.title}</span></span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function Player({ project, startIndex = 0, onClose }) {
  const rootRef = useRef(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => mountPlayback(rootRef.current, { onClose: () => closeRef.current?.() }), [])

  return createPortal(<PlaybackSurface project={project} startIndex={startIndex} canClose rootRef={rootRef} />, document.body)
}
