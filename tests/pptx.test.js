import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { DEMO } from '../src/demo.js'
import { exportProjectAsPptx } from '../src/exporter.ts'

async function unzipProject(project) {
  const blob = await exportProjectAsPptx(project)
  expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation')
  return JSZip.loadAsync(await blob.arrayBuffer())
}

describe('PPTX export', () => {
  it('keeps demo slides editable and adds a native fade to each slide', async () => {
    const deck = await unzipProject(DEMO)
    const slides = deck.file(/^ppt\/slides\/slide\d+\.xml$/)
    expect(slides).toHaveLength(DEMO.slides.length)

    const first = await deck.file('ppt/slides/slide1.xml').async('string')
    const metric = await deck.file('ppt/slides/slide2.xml').async('string')
    const chain = await deck.file('ppt/slides/slide3.xml').async('string')
    expect(first).toContain(DEMO.slides[0].title)
    expect(first).toContain('prst="roundRect"')
    expect(metric).toContain(DEMO.slides[1].blocks[0].metric)
    expect(chain).toContain('→')

    for (const slide of slides) {
      const xml = await slide.async('string')
      expect(xml).toContain('</p:clrMapOvr><p:transition spd="med" advClick="1"><p:fade/></p:transition>')
      expect(xml).toContain('<p:sp>')
      expect(xml).not.toContain('<p:pic>')
    }
  })

  it('retains block citations, source hyperlinks, and speaker notes', async () => {
    const project = {
      ...DEMO,
      slides: [DEMO.slides[2], { title: '资料来源', type: 'resources' }],
    }
    const deck = await unzipProject(project)
    const speakerNotes = await deck.file('ppt/notesSlides/notesSlide1.xml').async('string')
    const resources = await deck.file('ppt/slides/slide2.xml').async('string')
    const relationships = await deck.file('ppt/slides/_rels/slide2.xml.rels').async('string')
    expect(speakerNotes).toContain(DEMO.slides[2].note)
    for (const source of DEMO.sources) {
      expect(speakerNotes).toContain(source.url)
      expect(speakerNotes).toContain(source.text)
      expect(resources).toContain(source.title)
      expect(relationships).toContain(`Target="${source.url}" TargetMode="External"`)
    }
  })

  it('honors the selected theme and disables fades for the static preset', async () => {
    const deck = await unzipProject({ ...DEMO, theme: 'blue', motion: 'still', slides: [DEMO.slides[0]] })
    const slide = await deck.file('ppt/slides/slide1.xml').async('string')
    expect(slide).toContain('val="F8FBFF"')
    expect(slide).toContain('val="A1C9FF"')
    expect(slide).not.toContain('<p:transition')
  })
})
