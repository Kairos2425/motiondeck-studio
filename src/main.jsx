import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Download, FileText, Play, Plus, Search, Sparkles, Trash2 } from 'lucide-react'
import { DeckSlide, LAYOUTS, THEMES } from './deck'
import { DEMO } from './demo'
import { Player } from './player'
import { generateDeck } from './research'
import './styles.css'

const STORAGE_KEY = 'motiondeck.workspace.v1'
const FALLBACK = { project: DEMO, selected: 0, topic: DEMO.topic, audience: '', count: 9, notes: '', online: true }
const MOTIONS = { sketch: '手绘入场', build: '逐段入场', still: '静态' }
const ACCENTS = { green: '荧光绿', yellow: '柠檬黄', orange: '杏橙', pink: '浅粉', blue: '天空蓝' }

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!Array.isArray(data?.project?.slides) || !data.project.slides.length) return FALLBACK
    return { ...FALLBACK, ...data, selected: Math.max(0, Math.min(Number(data.selected) || 0, data.project.slides.length - 1)) }
  } catch {
    return FALLBACK
  }
}

function App() {
  const [workspace, setWorkspace] = useState(restore)
  const [view, setView] = useState('editor')
  const [playing, setPlaying] = useState(false)
  const [replay, setReplay] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [exporting, setExporting] = useState('')
  const [message, setMessage] = useState('')
  const [storageOk, setStorageOk] = useState(true)
  const fileInput = useRef(null)
  const busy = useRef(false)
  const { project, selected, topic, audience, count, notes, online } = workspace
  const current = project.slides[selected]

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
      setStorageOk(true)
    } catch {
      setStorageOk(false)
    }
  }, [workspace])

  function updateWorkspace(patch) {
    setWorkspace(previous => ({ ...previous, ...patch }))
  }

  function updateProject(patch) {
    setWorkspace(previous => ({ ...previous, project: { ...previous.project, ...patch } }))
  }

  function editSlide(patch) {
    setWorkspace(previous => ({
      ...previous,
      project: {
        ...previous.project,
        slides: previous.project.slides.map((slide, index) => index === previous.selected ? { ...slide, ...patch } : slide),
      },
    }))
  }

  function selectSlide(index) {
    updateWorkspace({ selected: Math.min(project.slides.length - 1, Math.max(0, index)) })
  }

  function moveSlide(offset) {
    const target = selected + offset
    if (target < 0 || target >= project.slides.length) return
    const slides = [...project.slides]
    const moved = slides[selected]
    slides[selected] = slides[target]
    slides[target] = moved
    setWorkspace(previous => ({ ...previous, selected: target, project: { ...previous.project, slides } }))
  }

  function addSlide() {
    const slide = { title: '新页面', kicker: '', label: '新页面', subtitle: '', type: 'triad', accent: 'green', note: '', blocks: [] }
    setWorkspace(previous => ({
      ...previous,
      selected: previous.selected + 1,
      project: {
        ...previous.project,
        slides: previous.project.slides.toSpliced(previous.selected + 1, 0, slide),
      },
    }))
  }

  function removeSlide() {
    if (project.slides.length <= 1) return
    const slides = project.slides.filter((_, index) => index !== selected)
    setWorkspace(previous => ({ ...previous, selected: Math.min(selected, slides.length - 1), project: { ...previous.project, slides } }))
    setMessage('已删除当前页')
  }

  async function research(event) {
    event.preventDefault()
    if (busy.current) return
    busy.current = true
    setIsGenerating(true)
    setMessage('')
    try {
      const next = await generateDeck({ topic, audience, count, notes, online })
      setWorkspace(previous => ({
        ...previous,
        selected: 0,
        project: { ...previous.project, ...next, topic: topic.trim(), audience: audience.trim() },
      }))
      setView('research')
      setMessage(next.status === 'grounded'
        ? `已生成 ${next.slides.length} 页，检索或导入 ${next.sources.length} 条资料。请核对引用并调整大纲。`
        : '已生成待验证草稿。可以补充资料，再重新生成。')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '生成失败，请稍后重试。')
    } finally {
      busy.current = false
      setIsGenerating(false)
    }
  }

  async function importNotes(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!/\.(?:txt|md)$/i.test(file.name) || file.size > 100_000) {
      setMessage('请导入 100 KB 以内的 UTF-8 TXT 或 Markdown 文件。')
      return
    }
    try {
      const text = await file.text()
      if (!text.trim()) throw new Error()
      setWorkspace(previous => ({ ...previous, notes: [previous.notes, text].filter(Boolean).join('\n\n').slice(0, 18000) }))
      setMessage(`已导入 ${file.name}。下次生成大纲时会使用这份资料。`)
    } catch {
      setMessage('未能读取资料，请检查文件内容。')
    }
  }

  async function exportFile(kind) {
    if (exporting) return
    setExporting(kind)
    try {
      if (kind === 'html') {
        const { downloadHtml } = await import('./html-export')
        await downloadHtml(project)
      } else {
        const { downloadPptx } = await import('./exporter')
        await downloadPptx(project)
      }
      setMessage(kind === 'html' ? '动态 HTML 已导出。双击文件即可打开。' : '可编辑 PPTX 已导出。')
    } catch (error) {
      console.error(error)
      setMessage('导出失败。请刷新后重试。')
    } finally {
      setExporting('')
    }
  }

  return (
    <>
      <header className="topbar">
        <a href="./" className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span><span>MotionDeck <small>STUDIO</small></span></a>
        <span className="save-indicator">{storageOk ? <><Check size={15} /> 已保存在此浏览器</> : '本地保存不可用'}</span>
        <button className="button button-bright" onClick={() => setPlaying(true)}><Play size={15} fill="currentColor" /> 播放演示</button>
      </header>

      <main className="workspace">
        <section className="generator">
          <div className="generator-heading">
            <div><p className="overline">RESEARCH TO SLIDES</p><h1>动态演示工作台</h1></div>
            <div className="example-mark" aria-hidden="true">↗</div>
          </div>
          <form onSubmit={research}>
            <div className="generator-fields">
              <label className="field topic-field">演示主题<input autoComplete="off" required maxLength={100} value={topic} placeholder="例如：社区如何应对城市热岛？" onChange={event => updateWorkspace({ topic: event.target.value })} /></label>
              <label className="field">听众<input maxLength={60} value={audience} placeholder="例如：项目组" onChange={event => updateWorkspace({ audience: event.target.value })} /></label>
              <label className="field">总页数<select value={count} onChange={event => updateWorkspace({ count: Number(event.target.value) })}>{[5, 7, 9, 11, 13].map(number => <option key={number}>{number}</option>)}</select></label>
              <button className="button button-bright" disabled={isGenerating || !topic.trim()}><Sparkles size={16} /> {isGenerating ? '正在检索…' : '调研并生成大纲'}</button>
            </div>
            <div className="generator-options">
              <label className="checkbox"><input type="checkbox" checked={online} onChange={event => updateWorkspace({ online: event.target.checked })} /> 检索公开资料</label>
              <button type="button" className="quiet" onClick={() => fileInput.current?.click()}><FileText size={14} /> 导入 TXT / MD</button>
              <input ref={fileInput} type="file" accept=".txt,.md,text/plain,text/markdown" hidden onChange={importNotes} />
              <span>{online ? '主题将发送给公开检索服务，补充资料仅在本机处理。' : '仅使用本机补充资料。'}</span>
            </div>
            <details className="materials">
              <summary>补充资料 {notes.trim() && '· 已添加'}</summary>
              <textarea aria-label="补充资料" value={notes} maxLength={18000} onChange={event => updateWorkspace({ notes: event.target.value })} placeholder="粘贴调研摘要、访谈笔记或报告要点。不同来源可分别空一行。" />
            </details>
          </form>
          <div className="feedback" role="status">{message}</div>
        </section>

        <section className="studio">
          <nav className="workspace-tabs" aria-label="工作台视图">
            {[['editor', '演示与大纲', FileText], ['research', '研究资料', Search], ['templates', '模板和动效', BookOpen]].map(([id, label, Icon]) => (
              <button key={id} className={view === id ? 'active' : ''} aria-pressed={view === id} onClick={() => setView(id)}><Icon size={15} /> {label}{id === 'research' && project.sources.length > 0 && <small>{project.sources.length}</small>}</button>
            ))}
          </nav>

          {view === 'research' && <ResearchView project={project} onReview={() => setView('editor')} />}
          {view === 'templates' && <TemplateView project={project} updateProject={updateProject} />}
          {view === 'editor' && (
            <div className="editor-grid">
              <aside className="outline-panel">
                <div className="panel-title"><h2>演示大纲</h2><span>{project.slides.length} 页</span></div>
                <ol className="outline">
                  {project.slides.map((slide, index) => (
                    <li key={index}><button aria-current={selected === index ? 'page' : undefined} onClick={() => selectSlide(index)}>
                      <span className="folio">{String(index + 1).padStart(2, '0')}</span>
                      <span><small>{LAYOUTS[slide.type]}</small><strong title={slide.title}>{slide.title}</strong></span>
                    </button></li>
                  ))}
                </ol>
                <button className="button button-neutral add-slide" onClick={addSlide} disabled={project.slides.length >= 40}><Plus size={15} /> 添加页面</button>
              </aside>
              <section className="preview-panel" aria-label="幻灯片预览">
                <div className="preview-toolbar"><span>16:9 预览</span><button className="quiet" onClick={() => setReplay(value => value + 1)} disabled={project.motion === 'still'}><Play size={13} /> 重播动效</button></div>
                <div className="canvas"><DeckSlide key={`${selected}:${replay}`} slide={current} index={selected} project={project} animate /></div>
                <div className="preview-toolbar bottom">
                  <div className="inline-actions">
                    <button className="icon-button" aria-label="上一页" disabled={!selected} onClick={() => selectSlide(selected - 1)}><ArrowLeft size={16} /></button>
                    <span>{selected + 1} / {project.slides.length}</span>
                    <button className="icon-button" aria-label="下一页" disabled={selected === project.slides.length - 1} onClick={() => selectSlide(selected + 1)}><ArrowRight size={16} /></button>
                  </div>
                  <div className="inline-actions">
                    <button className="button button-neutral" disabled={!!exporting} onClick={() => exportFile('pptx')}><Download size={14} /> {exporting === 'pptx' ? '导出中…' : 'PPTX'}</button>
                    <button className="button button-dark" disabled={!!exporting} onClick={() => exportFile('html')}><Download size={14} /> {exporting === 'html' ? '导出中…' : '动态 HTML'}</button>
                  </div>
                </div>
                <p className="format-note">动态 HTML 保留浏览器动效，PPTX 保留可编辑文字和基础转场。</p>
              </section>
              <SlideEditor slide={current} editSlide={editSlide} selected={selected} length={project.slides.length} moveSlide={moveSlide} removeSlide={removeSlide} />
            </div>
          )}
        </section>
      </main>
      {playing && <Player project={project} startIndex={selected} onClose={() => setPlaying(false)} />}
    </>
  )
}

function SlideEditor({ slide, editSlide, selected, length, moveSlide, removeSlide }) {
  function editBlock(index, patch) {
    editSlide({ blocks: slide.blocks.map((block, i) => index === i ? { ...block, ...patch } : block) })
  }

  return (
    <aside className="slide-editor">
      <div className="panel-title"><h2>编辑第 {selected + 1} 页</h2><div className="inline-actions">
        <button className="icon-button" aria-label="向前移动本页" disabled={!selected} onClick={() => moveSlide(-1)}><ArrowUp size={15} /></button>
        <button className="icon-button" aria-label="向后移动本页" disabled={selected === length - 1} onClick={() => moveSlide(1)}><ArrowDown size={15} /></button>
      </div></div>
      <label className="field">标题<input value={slide.title} maxLength={100} onChange={event => editSlide({ title: event.target.value })} /></label>
      <label className="field">副标题<textarea rows="2" value={slide.subtitle} maxLength={140} onChange={event => editSlide({ subtitle: event.target.value })} /></label>
      <div className="editor-fields">
        <label className="field">版式<select value={slide.type} onChange={event => editSlide({ type: event.target.value })}>{Object.entries(LAYOUTS).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
        <label className="field">强调色<select value={slide.accent} onChange={event => editSlide({ accent: event.target.value })}>{Object.entries(ACCENTS).map(([key, name]) => <option value={key} key={key}>{name}</option>)}</select></label>
      </div>
      <details className="edit-cards">
        <summary>内容卡片（{slide.blocks.length}）</summary>
        {slide.blocks.map((block, index) => (
          <fieldset key={index}>
            <legend>卡片 {index + 1}</legend>
            <label className="field">卡片标题<input maxLength={100} value={block.title} onChange={event => editBlock(index, { title: event.target.value })} /></label>
            <label className="field">卡片内容<textarea rows="2" maxLength={200} value={block.text} onChange={event => editBlock(index, { text: event.target.value })} /></label>
            {slide.type === 'metric' && <label className="field">带单位的数据<input value={block.metric ?? ''} maxLength={14} onChange={event => editBlock(index, { metric: event.target.value })} /></label>}
            <button className="quiet" onClick={() => editSlide({ blocks: slide.blocks.filter((_, i) => i !== index) })}>移除卡片</button>
          </fieldset>
        ))}
        <button className="quiet" disabled={slide.blocks.length >= 4} onClick={() => editSlide({ blocks: [...slide.blocks, { title: '新要点', text: '' }] })}><Plus size={13} /> 添加卡片</button>
      </details>
      <label className="field">演讲者备注<textarea rows="3" value={slide.note} maxLength={1200} onChange={event => editSlide({ note: event.target.value })} /></label>
      <button className="quiet delete-slide" disabled={length <= 1} onClick={removeSlide}><Trash2 size={14} /> 删除当前页</button>
    </aside>
  )
}

function ResearchView({ project, onReview }) {
  return (
    <section className="secondary-view">
      <div className="panel-title"><h2>{project.topic}</h2><button className="button button-neutral" onClick={onReview}>检查大纲 <ArrowRight size={15} /></button></div>
      <p>{project.status === 'grounded' ? '点击资料标题可核对原文。卡片中的方括号数字对应下方资料编号。' : '当前大纲是待验证草稿。补充可核对的资料后可重新生成。'}</p>
      <div className="source-list">
        {project.sources.map(source => <article key={source.id}>
          <span className="overline">[{source.id}] {source.provider}</span>
          <h3>{source.url && /^https?:\/\//i.test(source.url) ? <a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a> : source.title}</h3>
          <p>{source.text}</p>
        </article>)}
      </div>
    </section>
  )
}

function TemplateView({ project, updateProject }) {
  return (
    <section className="secondary-view">
      <h2>选择纸面模板</h2>
      <div className="template-options">
        {Object.entries(THEMES).map(([key, theme]) => <button key={key} className="template-tile" aria-pressed={project.theme === key} onClick={() => updateProject({ theme: key })}>
          <span className="miniature"><DeckSlide slide={project.slides[0]} index={0} project={{ ...project, theme: key }} /></span>
          <span><strong>{theme.name}</strong><small>{theme.description}</small></span>
        </button>)}
      </div>
      <h2>入场动效</h2>
      <div className="inline-actions">
        {Object.entries(MOTIONS).map(([key, name]) => <button key={key} className="button button-neutral" aria-pressed={project.motion === key} onClick={() => updateProject({ motion: key })}>{name}</button>)}
      </div>
    </section>
  )
}

createRoot(document.getElementById('root')).render(<App />)
