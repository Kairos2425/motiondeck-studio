const MAX_ONLINE_SOURCES = 6
const RESEARCH_TIMEOUT_MS = 6500
const ACCENTS = ['green', 'yellow', 'orange', 'blue', 'pink']
const COMMON_WORDS = new Set([
  'a', 'an', 'and', 'are', 'can', 'for', 'from', 'how', 'in', 'is', 'of', 'on', 'the', 'to', 'what', 'why', 'will', 'with',
  '一个', '与', '及', '和', '的', '从', '到', '对', '了', '在', '将', '如何', '什么', '怎么', '为什么', '是否', '分析', '研究', '介绍', '应用', '影响', '现状', '展望', '发展', '趋势', '方案', '真正', '变成', '可以', '价值', '背景', '实践', '挑战', '机会', '落地',
])
const WEB_ENTITIES = { amp: '&', apos: "'", gt: '>', lt: '<', nbsp: ' ', quot: '"' }
const ADULT_TOPIC = /色情|情色|pornograph|\bnsfw\b/i

function text(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

function clip(value, length) {
  return value.length > length ? `${value.slice(0, length).trimEnd()}…` : value
}

function plainMarkup(value) {
  return text(text(value).replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, name) => {
    if (name[0] !== '#') return Object.hasOwn(WEB_ENTITIES, name) ? WEB_ENTITIES[name] : entity
    const hexadecimal = name[1]?.toLowerCase() === 'x'
    const code = Number.parseInt(name.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity
  }))
}

function webUrl(value) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''
  } catch {
    return ''
  }
}

function searchTerms(topic) {
  const locale = /\p{Script=Han}/u.test(topic) ? 'zh' : 'en'
  const cleaned = topic.replace(/[^\p{L}\p{N}+#.\s]/gu, ' ')
  const words = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter(locale, { granularity: 'word' }).segment(cleaned), ({ segment, isWordLike }) => isWordLike ? segment : '')
    : cleaned.split(/\s+/)
  return [...new Set(words.map((word) => word.toLowerCase()).filter((word) => (word.length > 1 || /\p{Script=Han}/u.test(word)) && !COMMON_WORDS.has(word)))].slice(0, 12)
}

function matchesTopic(title, description, terms) {
  if (!terms.length) return false
  if (ADULT_TOPIC.test(title) && !terms.some(term => ADULT_TOPIC.test(term))) return false
  const heading = title.toLowerCase()
  const passage = description.toLowerCase()
  const inTitle = terms.filter((term) => heading.includes(term)).length
  const coverage = terms.filter((term) => heading.includes(term) || passage.includes(term)).length
  return coverage >= Math.max(1, Math.ceil(terms.length / 2)) && (inTitle > 0 || coverage === terms.length)
}

function extractExcerpt(value, terms) {
  const sentences = value.match(/[^。！？]+[。！？]+|[^。！？]+$/gu)?.flatMap((part) => part.split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}])/u)) ?? []
  const ranked = sentences.map((sentence) => {
    const words = sentence.trim().split(/\s+/)
    const matches = terms.filter((term) => sentence.toLowerCase().includes(term)).length
    const readable = words.length <= 23 && sentence.length <= 160 && sentence.length > 30
    return { sentence: sentence.trim(), score: matches + (readable ? 2 : 0) }
  }).sort((first, second) => second.score - first.score)
  const best = ranked[0]?.sentence || value
  if (/\p{Script=Han}/u.test(best)) return clip(best, 90)
  const words = best.split(/\s+/)
  return clip(words.length > 23 ? `${words.slice(0, 23).join(' ')}…` : best, 160)
}

async function getJson(fetcher, endpoint, query, signal) {
  const url = new URL(endpoint)
  url.search = new URLSearchParams(query)
  const response = await fetcher(url.href, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const result = await response.json()
  if (result.error) throw new Error('Research API rejected the request')
  return result
}

async function searchWikipedia(fetcher, topic, terms, signal) {
  const lang = /\p{Script=Han}/u.test(topic) ? 'zh' : 'en'
  const origin = `https://${lang}.wikipedia.org`
  const endpoint = `${origin}/w/api.php`
  const search = async (query) => {
    const result = await getJson(fetcher, endpoint, {
      action: 'query', generator: 'search', gsrsearch: query, gsrnamespace: 0, gsrlimit: 7,
      prop: 'extracts|info|pageprops', exintro: 1, exsentences: 5, explaintext: 1,
      exlimit: 7, inprop: 'url', ppprop: 'disambiguation', format: 'json', formatversion: 2, origin: '*',
    }, signal)
    return (result.query?.pages ?? [])
      .sort((first, second) => (first.index ?? 0) - (second.index ?? 0))
      .filter((page) => !Object.hasOwn(page.pageprops ?? {}, 'disambiguation'))
      .map((page) => ({ title: text(page.title), text: text(page.extract), url: webUrl(page.fullurl), provider: lang === 'zh' ? '中文维基百科' : 'Wikipedia' }))
      .filter((page) => page.title && page.url.startsWith(`${origin}/`) && page.text.length >= 25 && matchesTopic(page.title, page.text, terms))
  }

  const results = await search(topic)
  if (results.length || terms.length < 2 || signal.aborted) return results.slice(0, 4)
  return (await search(terms.slice(0, 4).join(' '))).slice(0, 4)
}

async function searchCrossref(fetcher, topic, terms, signal) {
  const query = /^[\p{Script=Han}]{2,16}$/u.test(topic) ? topic : terms.join(' ')
  const result = await getJson(fetcher, 'https://api.crossref.org/works', {
    'query.title': query || topic,
    filter: 'has-abstract:true', select: 'title,abstract,URL', rows: 9,
  }, signal)
  return (result.message?.items ?? [])
    .map((item) => ({ title: plainMarkup(item.title?.[0]), text: plainMarkup(item.abstract), url: webUrl(item.URL), provider: 'Crossref · 论文摘要' }))
    .filter((item) => item.title && item.url.startsWith('https://doi.org/') && item.text.length >= 35 && matchesTopic(item.title, item.text, terms))
    .slice(0, 4)
}

function readNotes(notes) {
  if (typeof notes !== 'string') return []
  return notes.split(/\r?\n(?:[\t ]*\r?\n)+|\r?\n(?=#{1,6}[\t ])/)
    .map((paragraph) => {
      const lines = paragraph.trim().split(/\r?\n/)
      const heading = lines[0]?.match(/^#{1,6}\s+(.+)$/)?.[1]
      const body = heading && lines.length > 1 ? lines.slice(1).join(' ') : paragraph
      const urlText = body.match(/https?:\/\/[^\s<>()\]，。；、]+/iu)?.[0]?.replace(/[,.!?;]+$/, '')
      const content = text(body.replace(/https?:\/\/[^\s<>()\]，。；、]+/giu, '').replace(/\[([^\]]+)\]\(\s*\)/g, '$1'))
      return { title: text(heading), text: content, url: webUrl(urlText), provider: '用户提供资料' }
    })
    .filter((item) => /[\p{L}\p{N}].*[\p{L}\p{N}]/u.test(item.text))
    .slice(0, 8)
    .map((item, index) => ({ ...item, title: item.title || `用户资料 ${index + 1}`, text: clip(item.text, 2000) }))
}

const questionPages = [
  ['研究问题', 'triad', '先界定「{topic}」要回答的事', [
    ['对象', '明确讨论的人群、地区、行业或具体场景。'],
    ['边界', '列出应纳入的定义和时间范围，标记暂时缺少资料的部分。'],
    ['交付', '请{audience}确认这次需要作出的判断。'],
  ]],
  ['概念与边界', 'diagram', '「{topic}」里的关键术语怎么定义？', [
    ['术语', '收集机构或原始论文采用的术语定义。'],
    ['差异', '找出哪些定义会改变抽样、统计或案例筛选。'],
  ]],
  ['现状与基线', 'metric', '用什么基线描述「{topic}」？', [
    ['指标', '确定分子、分母、对象和观察周期后再收集数值。'],
    ['数据入口', '优先核对统计机构、行业主管部门或原始调查。'],
  ]],
  ['作用过程', 'chain', '「{topic}」通过哪些环节产生影响？', [
    ['输入', '描述起点条件、涉及的角色与投入。'],
    ['过程', '找能解释中间环节的研究，并记录其他可能原因。'],
    ['结果', '写出可观察结果，核对资料是否区分相关性和因果关系。'],
  ]],
  ['历史与变化', 'timeline', '「{topic}」经历了哪些转折？', [
    ['事件', '找关键事件的正式日期和原始出处。'],
    ['口径', '对齐各时期的地区范围和统计定义，再讨论变化。'],
  ]],
  ['方案对照', 'compare', '讨论「{topic}」时，哪些方案值得比较？', [
    ['共同标准', '选定成本、效果、时间和风险的共同口径。'],
    ['比较对象', '为每个可选方案收集同一场景下的数据与前提。'],
  ]],
  ['案例与适用范围', 'product', '找一个能说明「{topic}」的真实案例', [
    ['原始记录', '查找发生地点、参与者、起止时间和出处。'],
    ['适用条件', '比较案例与{audience}的场景，记录无法直接借用的条件。'],
  ]],
  ['覆盖与缺口', 'checklist', '「{topic}」还有哪些证据缺口？', [
    ['代表性', '查找原始样本如何抽取，以及哪些人群、地区或时期未被覆盖。'],
    ['冲突', '存在相反发现时，核对定义、方法和样本差异。'],
  ]],
  ['趋势验证', 'trend', '什么数据能说明「{topic}」的趋势？', [
    ['时间序列', '查找同一来源、同一口径的连续观测值。'],
    ['异常期', '记录影响变化的政策、季节、技术更新或样本变动。'],
  ]],
  ['评估标准', 'formula', '怎样判断「{topic}」的后续方案是否有效？', [
    ['主指标', '选择与演示决策相关的结果指标，写下测量方法。'],
    ['约束指标', '约定可接受的风险或成本边界，记录谁来复核。'],
  ]],
  ['待补资料', 'resources', '继续查找「{topic}」的一手资料', [
    ['原始出处', '核对当前材料引用的研究、政策文件或统计表。'],
    ['证据台账', '记下每条判断对应的作者、发布日期、链接和适用条件。'],
  ]],
  ['现场讨论', 'qa', '把「{topic}」放回听众的场景', [
    ['选择', '请{audience}说明哪项决定最需要资料支持。'],
    ['反证', '如果现有方向不成立，先会在哪个指标或环节看到迹象？'],
  ]],
]

function questionSlide([label, type, title, blocks], topic, audience) {
  return {
    label, type, title: title.replace('{topic}', topic), kicker: '待验证 · 研究提纲',
    subtitle: '补齐资料后再写出结论。',
    note: `请${audience}按本页问题逐项补充证据。`,
    blocks: blocks.map(([heading, body]) => ({ title: heading, text: body.replace('{audience}', audience) })),
  }
}

function prioritizeQuestions(topic) {
  let priorities = []
  if (/趋势|未来|历程|演变|发展|\b(?:trends?|outlook|history|forecast)\b/i.test(topic)) {
    priorities = ['历史与变化', '现状与基线', '趋势验证']
  } else if (/对比|比较|优劣|选型|\b(?:versus|vs|compare|comparison)\b/i.test(topic)) {
    priorities = ['方案对照', '评估标准', '案例与适用范围']
  } else if (/怎么|如何|为什么|影响|原理|\b(?:how|why|impacts?|effects?)\b/i.test(topic)) {
    priorities = ['作用过程', '案例与适用范围', '覆盖与缺口']
  }

  return [questionPages[0], ...priorities.map((label) => questionPages.find((page) => page[0] === label)),
    ...questionPages.slice(1).filter((page) => !priorities.includes(page[0]))]
}

function evidenceSlide(sources, topic) {
  const multiple = sources.length > 1
  return {
    label: multiple ? '资料摘要' : '资料摘录', type: multiple ? 'triad' : 'diagram',
    title: multiple ? `「${topic}」的资料线索` : (sources[0].title.startsWith('用户资料 ') ? `「${topic}」的${sources[0].title}` : clip(sources[0].title, 66)),
    kicker: '按来源摘录', subtitle: '查看原文，核对摘录的口径和适用条件。',
    note: '明确每个出处能支持哪些说法，核对原文再用于正式演示。',
    blocks: sources.map((source) => ({ title: clip(source.title, 84), text: source.text, sourceIds: [source.id] })),
    sourceIds: sources.map(({ id }) => id),
  }
}

function deckSlides({ headline, topic, audience, count, sources, searchSummary }) {
  const opening = {
    label: '开场', type: 'cover', title: headline,
    kicker: sources.length ? '研究大纲 · 含资料摘录' : '研究大纲 · 待验证',
    subtitle: `面向${audience}的演示大纲`,
    note: `${searchSummary} 开场先确认听众要作出的判断。`,
    blocks: [{ title: sources.length ? '资料状态' : '待验证', text: searchSummary }],
  }
  const action = {
    label: '行动', type: 'checklist', title: `「${topic}」的下一步`,
    kicker: '行动与复盘', subtitle: `请${audience}选定优先验证的问题。`,
    note: '讨论结束前确认责任人、资料入口和下次复核时间。',
    blocks: [
      { title: '选定优先问题', text: '记录当前最需要证据支持的一个决定。' },
      { title: '约定验证方式', text: '确认资料入口、评估口径、责任人和复核日期。' },
    ],
  }

  const interior = []
  const evidenceCount = Math.min(sources.length, Math.ceil((count - 2) / 2))
  for (let index = 0; index < evidenceCount; index += 1) {
    const start = Math.floor(index * sources.length / evidenceCount)
    const end = Math.floor((index + 1) * sources.length / evidenceCount)
    interior.push(evidenceSlide(sources.slice(start, end), topic))
  }
  const spaces = count - 2 - interior.length
  const questions = prioritizeQuestions(headline).slice(0, spaces).map((page) => questionSlide(page, topic, audience))
  return [opening, ...interior, ...questions, action].map((slide, index) => ({
    ...slide,
    accent: ACCENTS[index % ACCENTS.length],
  }))
}

export async function generateDeck({ topic, audience, count, notes, online = true }, { fetcher = globalThis.fetch } = {}) {
  const query = text(topic).slice(0, 180)
  const headline = query || '未命名主题'
  const topicLabel = clip(headline.replace(/[？?！!。]+$/, ''), 45)
  const listeners = text(audience).slice(0, 55) || '目标听众'
  const requestedCount = Number(count)
  const pageCount = Number.isFinite(requestedCount) && requestedCount > 0 ? Math.min(14, Math.max(3, Math.round(requestedCount))) : 8
  const local = readNotes(notes)
  const terms = searchTerms(query)
  const canSearch = online && terms.length > 0
  let found = []
  let unavailable = 0
  let searchSummary = online ? '请补充可检索的主题或粘贴资料。' : '本次未开启公开检索。'

  if (canSearch) {
    const signal = AbortSignal.timeout(RESEARCH_TIMEOUT_MS)
    const results = await Promise.allSettled([
      searchWikipedia(fetcher, query, terms, signal),
      searchCrossref(fetcher, query, terms, signal),
    ])
    found = results.flatMap((result) => result.status === 'fulfilled' ? result.value : []).slice(0, MAX_ONLINE_SOURCES)
    unavailable = results.filter((result) => result.status === 'rejected').length
    searchSummary = unavailable === results.length ? '公开检索失败。' : '公开检索未找到足够相关的可引用内容。'
  }

  const sourceBudget = Math.ceil((pageCount - 2) / 2) * 3
  const localBudget = found.length ? Math.max(Math.ceil(sourceBudget / 2), sourceBudget - found.length) : sourceBudget
  const seen = new Set()
  const sources = [...local.slice(0, localBudget), ...found].filter((source) => {
    const key = source.provider === '用户提供资料' ? source.text : source.url
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, sourceBudget).map((source, index) => ({
    ...source, id: index + 1,
    text: source.provider === '用户提供资料' && source.text.length <= 180 ? source.text : extractExcerpt(source.text, terms),
  }))

  const onlineCount = sources.filter((source) => source.provider !== '用户提供资料').length
  if (onlineCount) searchSummary = `已收录 ${onlineCount} 条公开资料摘录。${unavailable ? '部分资料库未能完成检索。' : ''}`
  if (local.length) searchSummary = `${searchSummary} 已使用你提供的资料。`
  if (!sources.length) searchSummary = `${searchSummary} 当前为待验证的提纲。`

  return {
    slides: deckSlides({ headline, topic: topicLabel, audience: listeners, count: pageCount, sources, searchSummary }),
    sources,
    status: sources.length ? 'grounded' : 'draft',
  }
}
