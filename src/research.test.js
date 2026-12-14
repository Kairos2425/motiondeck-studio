import { describe, expect, it, vi } from 'vitest'
import { generateDeck } from './research.js'

const respond = (data) => ({ ok: true, json: async () => data })
const wikipedia = (title, extract, extra = {}) => ({
  title, extract, fullurl: 'https://en.wikipedia.org/wiki/Solar_energy', ...extra,
})

describe('generateDeck', () => {
  it('uses CORS requests and ties excerpts to their real source URLs', async () => {
    const fetcher = vi.fn(async (request) => {
      const url = new URL(request)
      if (url.hostname === 'en.wikipedia.org') {
        expect(url.searchParams.get('origin')).toBe('*')
        expect(url.searchParams.get('explaintext')).toBe('1')
        return respond({ query: { pages: [
          wikipedia('Solar energy (disambiguation)', 'Solar energy could mean many different things.', { pageprops: { disambiguation: '' } }),
          wikipedia('Solar energy', 'Solar energy is radiant light and heat from the Sun. It can be collected with the use of solar panels.'),
          wikipedia('Solar energy in pornography', 'Solar energy is the subject of this unrelated niche article.'),
          wikipedia('Bridge construction', 'Bridges can be built with various construction materials.'),
        ] } })
      }
      expect(url.searchParams.get('filter')).toBe('has-abstract:true')
      return respond({ message: { items: [{
        title: ['Solar energy &amp; storage'],
        abstract: '<jats:p>Solar energy generation and storage can be compared across technologies.</jats:p>',
        URL: 'https://doi.org/10.1234/example',
      }] } })
    })

    const deck = await generateDeck({ topic: 'Solar energy', audience: '城市规划团队', count: 3 }, { fetcher })
    expect(deck.status).toBe('grounded')
    expect(deck.slides).toHaveLength(3)
    expect(deck.slides[0]).toMatchObject({ type: 'cover', subtitle: expect.stringContaining('城市规划团队') })
    expect(deck.slides.at(-1)).toMatchObject({ type: 'checklist', label: '行动' })
    expect(deck.sources).toHaveLength(2)
    expect(deck.sources[0]).toMatchObject({ id: 1, url: 'https://en.wikipedia.org/wiki/Solar_energy' })
    expect(deck.sources[1]).toMatchObject({ id: 2, title: 'Solar energy & storage', url: 'https://doi.org/10.1234/example' })
    expect(deck.slides[1].sourceIds).toEqual([1, 2])
    expect(deck.slides[1].blocks).toEqual(deck.sources.map((source) => ({
      title: source.title, text: source.text, sourceIds: [source.id],
    })))
  })

  it('uses pasted text locally with or without a supplied link', async () => {
    const fetcher = vi.fn()
    const notes = '# 现场记录\n测试组说排队集中在换班时段。\n\n# 公开说明\n站点开放时段已更新。 https://example.org/report'
    const deck = await generateDeck({ topic: '服务窗口排队', count: 6, notes, online: false }, { fetcher })

    expect(fetcher).not.toHaveBeenCalled()
    expect(deck.status).toBe('grounded')
    expect(deck.sources).toEqual([
      { id: 1, title: '现场记录', text: '测试组说排队集中在换班时段。', provider: '用户提供资料', url: '' },
      { id: 2, title: '公开说明', text: '站点开放时段已更新。', provider: '用户提供资料', url: 'https://example.org/report' },
    ])
    expect(deck.slides.flatMap((slide) => slide.sourceIds ?? [])).toEqual([1, 2])
  })

  it('retains local notes when providers fail and never includes notes in the request', async () => {
    const fetcher = vi.fn(async () => { throw new Error('connection reset') })
    const deck = await generateDeck({ topic: '数据治理', notes: '内部观察显示数据定义尚未统一。' }, { fetcher })

    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher.mock.calls.every(([url]) => !decodeURIComponent(url).includes('内部观察'))).toBe(true)
    expect(fetcher.mock.calls.every(([, options]) => options.credentials === 'omit')).toBe(true)
    expect(deck.status).toBe('grounded')
    expect(deck.slides[0].note).toContain('公开检索失败')
    expect(deck.sources[0].text).toBe('内部观察显示数据定义尚未统一。')
  })

  it('labels the evidence gaps if results are empty or unrelated', async () => {
    const fetcher = vi.fn(async (request) => {
      if (request.includes('wikipedia.org')) return respond({ query: { pages: [] } })
      return respond({ message: { items: [{
        title: ['Totally unrelated material'], abstract: 'An unconnected abstract that should never appear in this deck.', URL: 'https://doi.org/10.1234/other',
      }] } })
    })
    const deck = await generateDeck({ topic: '滨海防洪适应', count: 8, audience: '社区居民', notes: 'https://example.org/report' }, { fetcher })

    expect(deck.sources).toEqual([])
    expect(deck.status).toBe('draft')
    expect(deck.slides).toHaveLength(8)
    expect(deck.slides[0].note).toContain('未找到足够相关的可引用内容')
    expect(deck.slides.slice(1, -1).every((slide) => slide.kicker.includes('待验证') && slide.title.includes('滨海防洪适应'))).toBe(true)
    expect(deck.slides[1].blocks.some(({ text }) => text.includes('社区居民'))).toBe(true)
    expect(deck.slides.every((slide) => !slide.sourceIds)).toBe(true)
  })

  it('limits per-slide excerpt density and maintains references at short deck sizes', async () => {
    const notes = Array.from({ length: 8 }, (_, index) => `资料第 ${index + 1} 段正文有具体记录。`).join('\n\n')
    const { slides, sources } = await generateDeck({ topic: '太阳能', count: 3, notes, online: false })

    expect(slides[1].blocks).toHaveLength(3)
    expect(slides[1].sourceIds).toEqual(sources.map(({ id }) => id))
    expect(slides.at(-1).type).toBe('checklist')
  })
})
