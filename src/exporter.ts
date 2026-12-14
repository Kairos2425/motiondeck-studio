import PptxGenJS from "pptxgenjs";
import JSZip from "jszip";

export type DeckTheme = {
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  accent: string;
  accentSecondary: string;
};

export type DeckSlide = {
  title: string;
  eyebrow?: string;
  body?: string;
  bullets?: string[];
  speakerNotes?: string;
};

export type DeckExportData = {
  title: string;
  subtitle?: string;
  author?: string;
  slides: DeckSlide[];
  theme?: Partial<DeckTheme>;
};

export const DEFAULT_DECK_THEME: DeckTheme = {
  background: "09111F",
  surface: "111D31",
  text: "F7F9FC",
  mutedText: "9BAAC0",
  accent: "4EE6D3",
  accentSecondary: "9B8CFF",
};

const SLIDE_WIDTH = 13.333;
const SLIDE_HEIGHT = 7.5;
const FONT_HEADING = "Aptos Display";
const FONT_BODY = "Aptos";

function normalizeFileName(value: string): string {
  const sanitized = value
    .trim()
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return sanitized || "motiondeck-presentation";
}

function toBodyLines(slide: DeckSlide): string[] {
  const paragraphs = slide.body
    ? slide.body
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    : [];

  return [...paragraphs, ...(slide.bullets ?? []).map((item) => item.trim()).filter(Boolean)];
}

function addPageDecoration(
  slide: PptxGenJS.Slide,
  pageNumber: number,
  theme: DeckTheme,
): void {
  slide.addShape("line", {
    x: 0.55,
    y: 6.93,
    w: 12.23,
    h: 0,
    line: { color: theme.accent, transparency: 45, width: 0.65 },
  });

  slide.addText("MOTIONDECK STUDIO", {
    x: 0.55,
    y: 7.04,
    w: 2.8,
    h: 0.18,
    fontFace: FONT_BODY,
    fontSize: 5.8,
    color: theme.mutedText,
    charSpacing: 1.4,
    margin: 0,
  });

  slide.addText(String(pageNumber).padStart(2, "0"), {
    x: 11.86,
    y: 7.0,
    w: 0.9,
    h: 0.2,
    fontFace: FONT_BODY,
    fontSize: 8,
    bold: true,
    color: theme.text,
    align: "right",
    margin: 0,
  });
}

function addTitleSlide(
  pptx: PptxGenJS,
  data: DeckExportData,
  theme: DeckTheme,
): void {
  const slide = pptx.addSlide();
  slide.background = { color: theme.background };

  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 0.18,
    h: SLIDE_HEIGHT,
    fill: { color: theme.accent },
    line: { color: theme.accent, transparency: 100 },
  });
  slide.addShape("rect", {
    x: 9.3,
    y: 0,
    w: 4.033,
    h: SLIDE_HEIGHT,
    fill: { color: theme.surface, transparency: 18 },
    line: { color: theme.surface, transparency: 100 },
  });
  slide.addShape("ellipse", {
    x: 10.63,
    y: 1.05,
    w: 1.72,
    h: 1.72,
    fill: { color: theme.accentSecondary, transparency: 22 },
    line: { color: theme.accentSecondary, transparency: 100 },
  });
  slide.addShape("ellipse", {
    x: 9.78,
    y: 3.27,
    w: 2.55,
    h: 2.55,
    fill: { color: theme.accent, transparency: 28 },
    line: { color: theme.accent, transparency: 100 },
  });

  slide.addText("RESEARCH-ALIGNED DECK", {
    x: 0.75,
    y: 1.22,
    w: 5.25,
    h: 0.28,
    fontFace: FONT_BODY,
    fontSize: 9,
    bold: true,
    color: theme.accent,
    charSpacing: 1.6,
    margin: 0,
  });
  slide.addText(data.title, {
    x: 0.75,
    y: 1.7,
    w: 7.95,
    h: 2.45,
    fontFace: FONT_HEADING,
    fontSize: 35,
    bold: true,
    color: theme.text,
    breakLine: false,
    fit: "shrink",
    margin: 0,
    valign: "middle",
  });

  if (data.subtitle) {
    slide.addText(data.subtitle, {
      x: 0.78,
      y: 4.38,
      w: 6.8,
      h: 0.65,
      fontFace: FONT_BODY,
      fontSize: 15,
      color: theme.mutedText,
      breakLine: false,
      fit: "shrink",
      margin: 0,
      valign: "middle",
    });
  }

  slide.addText(data.author ?? "MotionDeck Studio", {
    x: 0.78,
    y: 6.34,
    w: 3.4,
    h: 0.25,
    fontFace: FONT_BODY,
    fontSize: 8.5,
    color: theme.mutedText,
    margin: 0,
  });
  addPageDecoration(slide, 1, theme);
}

function addContentSlide(
  pptx: PptxGenJS,
  content: DeckSlide,
  pageNumber: number,
  theme: DeckTheme,
): void {
  const slide = pptx.addSlide();
  const bodyLines = toBodyLines(content);
  const hasBullets = (content.bullets?.length ?? 0) > 0;

  slide.background = { color: theme.background };
  slide.addShape("rect", {
    x: 0.55,
    y: 0.58,
    w: 0.1,
    h: 1.65,
    fill: { color: theme.accent },
    line: { color: theme.accent, transparency: 100 },
  });

  if (content.eyebrow) {
    slide.addText(content.eyebrow.toUpperCase(), {
      x: 0.84,
      y: 0.62,
      w: 7.5,
      h: 0.24,
      fontFace: FONT_BODY,
      fontSize: 8.5,
      bold: true,
      color: theme.accent,
      charSpacing: 1.4,
      margin: 0,
    });
  }

  slide.addText(content.title, {
    x: 0.82,
    y: content.eyebrow ? 1.04 : 0.74,
    w: 10.85,
    h: 0.84,
    fontFace: FONT_HEADING,
    fontSize: 25,
    bold: true,
    color: theme.text,
    fit: "shrink",
    margin: 0,
    valign: "middle",
  });

  slide.addShape("rect", {
    x: 10.93,
    y: 0.72,
    w: 1.38,
    h: 1.38,
    fill: { color: theme.surface },
    line: { color: theme.accentSecondary, transparency: 15, width: 0.8 },
  });
  slide.addText(String(pageNumber).padStart(2, "0"), {
    x: 11.1,
    y: 1.04,
    w: 1.04,
    h: 0.34,
    fontFace: FONT_HEADING,
    fontSize: 16,
    bold: true,
    color: theme.accentSecondary,
    align: "center",
    margin: 0,
  });

  slide.addShape("rect", {
    x: 0.82,
    y: 2.15,
    w: 11.68,
    h: 3.94,
    fill: { color: theme.surface, transparency: 18 },
    line: { color: theme.mutedText, transparency: 78, width: 0.6 },
  });

  if (bodyLines.length === 0) {
    slide.addText("Add research findings, evidence, or key messages here.", {
      x: 1.18,
      y: 3.8,
      w: 8.8,
      h: 0.34,
      fontFace: FONT_BODY,
      fontSize: 15,
      italic: true,
      color: theme.mutedText,
      margin: 0,
    });
  } else if (hasBullets) {
    const firstParagraphs = content.body
      ? content.body
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];
    const bullets = (content.bullets ?? []).map((text) => ({
      text,
      options: { bullet: { indent: 16 }, hanging: 4 },
    }));

    if (firstParagraphs.length > 0) {
      slide.addText(firstParagraphs.join("\n"), {
        x: 1.18,
        y: 2.64,
        w: 10.6,
        h: 0.9,
        fontFace: FONT_BODY,
        fontSize: 14.5,
        color: theme.mutedText,
        breakLine: false,
        fit: "shrink",
        margin: 0,
      });
    }

    slide.addText(bullets, {
      x: 1.18,
      y: firstParagraphs.length > 0 ? 3.62 : 2.7,
      w: 10.45,
      h: firstParagraphs.length > 0 ? 2.0 : 2.95,
      fontFace: FONT_BODY,
      fontSize: 17,
      color: theme.text,
      breakLine: false,
      fit: "shrink",
      margin: 0,
      paraSpaceAfter: 11,
      valign: "top",
    });
  } else {
    slide.addText(bodyLines.join("\n"), {
      x: 1.18,
      y: 2.72,
      w: 10.42,
      h: 2.82,
      fontFace: FONT_BODY,
      fontSize: 18,
      color: theme.text,
      breakLine: false,
      fit: "shrink",
      margin: 0,
      paraSpaceAfter: 10,
      valign: "top",
    });
  }

  if (content.speakerNotes) {
    slide.addNotes(content.speakerNotes);
  }

  addPageDecoration(slide, pageNumber, theme);
}

export function createPptxPresentation(data: DeckExportData): PptxGenJS {
  const theme = { ...DEFAULT_DECK_THEME, ...data.theme };
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE";
  pptx.author = data.author ?? "MotionDeck Studio";
  pptx.company = "MotionDeck Studio";
  pptx.subject = data.subtitle ?? data.title;
  pptx.title = data.title;
  pptx.theme = {
    headFontFace: FONT_HEADING,
    bodyFontFace: FONT_BODY,
  };

  addTitleSlide(pptx, data, theme);
  data.slides.forEach((slide, index) => {
    addContentSlide(pptx, slide, index + 2, theme);
  });

  return pptx;
}

export async function exportDeckAsBlob(data: DeckExportData): Promise<Blob> {
  const output = await createPptxPresentation(data).write({
    outputType: "blob",
    compression: true,
  });

  if (!(output instanceof Blob)) {
    throw new Error("PPTX export did not return a Blob.");
  }

  return output;
}

export async function downloadDeckAsPptx(
  data: DeckExportData,
  fileName = `${normalizeFileName(data.title)}.pptx`,
): Promise<string> {
  const normalizedFileName = fileName.toLowerCase().endsWith(".pptx")
    ? fileName
    : `${fileName}.pptx`;

  return createPptxPresentation(data).writeFile({
    fileName: normalizedFileName,
    compression: true,
  });
}

type ProjectBlock = { title: string; text: string; metric?: string; sourceIds?: number[] };

type ProjectSource = {
  id: number;
  title: string;
  text?: string;
  url?: string;
  provider?: string;
};

type ProjectSlide = {
  title: string;
  subtitle?: string;
  kicker?: string;
  label?: string;
  type?: string;
  note?: string;
  accent?: string;
  blocks?: ProjectBlock[];
  sourceIds?: number[];
};

export type PptxProject = {
  topic: string;
  slides: ProjectSlide[];
  sources?: ProjectSource[];
  theme?: string;
  motion?: string;
};

type Frame = { x: number; y: number; w: number; h: number };
type ProjectText = Omit<PptxGenJS.TextPropsOptions, keyof Frame>;

const PAPER = "F8F6EF";
const WHITE = "FFFDF8";
const INK = "11110F";
const INK_MUTED = "56544C";
const LIME = "C9F360";
const ORANGE = "FF9D64";
const BODY: Frame = { x: 0.76, y: 2.82, w: 11.81, h: 3.76 };
const ACCENTS = new Map([
  ["green", LIME], ["lime", LIME], ["orange", ORANGE],
  ["yellow", "F9DB4A"], ["pink", "FF9AB9"], ["blue", "9ED7FF"],
]);
const PROJECT_THEMES = new Map([
  ["paper", { paper: "FFFEFA", accents: new Map([["green", "AEE750"], ["orange", "FFB554"], ["yellow", "FFDD60"], ["pink", "FFB7C4"], ["blue", "B6DAFE"]]) }],
  ["amber", { paper: "FFF8EB", accents: new Map([["green", "FFD36A"], ["yellow", "FFEAA4"], ["pink", "FBBEA0"], ["blue", "F2CC8F"]]) }],
  ["blue", { paper: "F8FBFF", accents: new Map([["green", "A1C9FF"], ["yellow", "CADBFF"], ["orange", "AEF1DF"], ["pink", "D8C2FF"]]) }],
]);

function cleanText(value: string): string {
  // These controls are not legal XML characters and can arrive in imported notes.
  return value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "");
}

function projectText(
  slide: PptxGenJS.Slide,
  value: string | PptxGenJS.TextProps[],
  frame: Frame,
  options: ProjectText = {},
): void {
  const contents = typeof value === "string" ? cleanText(value) : value;
  if (!contents.length) return;
  slide.addText(contents, {
    ...frame,
    fontFace: "Microsoft YaHei",
    fontSize: 14,
    color: INK,
    margin: 0,
    fit: "shrink",
    valign: "middle",
    lang: "zh-CN",
    ...options,
  });
}

function panel(slide: PptxGenJS.Slide, frame: Frame, fill: string, width = 2): void {
  slide.addShape("roundRect", {
    ...frame,
    rectRadius: Math.min(0.19, frame.h / 3),
    fill: { color: fill },
    line: { color: INK, width },
  });
}

function stroke(slide: PptxGenJS.Slide, x: number, y: number, w: number, h = 0, width = 1.5): void {
  slide.addShape("line", { x, y, w, h, line: { color: INK, width } });
}

function accentOf(name = "green"): string {
  return ACCENTS.get(name) ?? LIME;
}

function sourceLink(source?: ProjectSource): PptxGenJS.HyperlinkProps | undefined {
  if (!source?.url) return;
  try {
    const url = new URL(source.url);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return { url: url.href, tooltip: cleanText(source.title) };
    }
  } catch {
    return;
  }
}

function citationRuns(ids: number[], sources: Map<number, ProjectSource>): PptxGenJS.TextProps[] {
  return ids.map((id) => ({ text: `[${id}] `, options: { hyperlink: sourceLink(sources.get(id)) } }));
}

function slideSourceIds(slide: ProjectSlide): number[] {
  return [...new Set([...(slide.sourceIds ?? []), ...(slide.blocks ?? []).flatMap((block) => block.sourceIds ?? [])])];
}

function blockHeading(block: ProjectBlock): string {
  return [block.title, ...(block.sourceIds ?? []).map((id) => `[${id}]`)].filter(Boolean).join(" ");
}

function noteText(note: string | undefined, ids: number[], sources: Map<number, ProjectSource>): string {
  const references = ids.flatMap((id) => {
    const source = sources.get(id);
    if (!source) return [];
    return [[`[${id}] ${source.title}`, source.provider, source.url, source.text].filter(Boolean).join("\n")];
  });
  const bibliography = references.length ? ["资料来源", ...references].join("\n\n") : "";
  return cleanText([note, bibliography].filter(Boolean).join("\n\n"));
}

function addProjectFrame(
  slide: PptxGenJS.Slide,
  content: ProjectSlide,
  index: number,
  count: number,
  ids: number[],
  sources: Map<number, ProjectSource>,
  paper: string,
): void {
  slide.background = { color: paper };
  panel(slide, { x: 0.26, y: 0.24, w: SLIDE_WIDTH - 0.52, h: SLIDE_HEIGHT - 0.48 }, paper, 2.7);
  stroke(slide, 0.76, 6.80, 11.81);
  projectText(slide, content.label || "MOTIONDECK STUDIO", { x: 0.76, y: 6.89, w: 3.5, h: 0.20 }, {
    fontSize: 9, color: INK_MUTED,
  });
  projectText(slide, citationRuns(ids, sources), { x: 4.30, y: 6.89, w: 7.3, h: 0.20 }, {
    fontSize: 9, color: INK_MUTED, align: "right",
  });
  projectText(slide, `${String(index + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`, {
    x: 11.65, y: 6.88, w: 0.92, h: 0.22,
  }, { fontSize: 10, bold: true, align: "right" });
}

function addKicker(slide: PptxGenJS.Slide, kicker: string | undefined, accent: string): void {
  if (!kicker) return;
  // Scale the highlight with the text while leaving room for mixed CJK and Latin characters.
  const characterWidth = [...kicker].reduce((width, character) => width + (character.charCodeAt(0) < 128 ? 0.105 : 0.18), 0);
  const w = Math.min(6.70, Math.max(1.25, characterWidth + 0.40));
  panel(slide, { x: 0.76, y: 0.68, w, h: 0.40 }, accent, 1.45);
  projectText(slide, kicker, { x: 0.94, y: 0.72, w: w - 0.36, h: 0.30 }, { fontSize: 11, bold: true });
}

function addCover(slide: PptxGenJS.Slide, content: ProjectSlide, accent: string): void {
  projectText(slide, content.title, { x: 0.76, y: 1.35, w: 7.20, h: 2.96 }, {
    fontSize: 55, bold: true, valign: "bottom",
  });
  stroke(slide, 0.79, 4.52, 2.33, 0, 4.5);
  projectText(slide, content.subtitle ?? "", { x: 0.78, y: 4.85, w: 7.05, h: 1.13 }, {
    fontSize: 22, valign: "top", color: INK_MUTED,
  });

  const art = { x: 8.24, y: 0.88, w: 4.19, h: 5.60 };
  panel(slide, { ...art, x: art.x + 0.12, y: art.y + 0.12 }, INK, 2.4);
  panel(slide, art, accent, 2.4);
  const blocks = content.blocks ?? [];
  if (blocks.length) {
    addRows(slide, blocks, { x: art.x + 0.24, y: art.y + 0.25, w: art.w - 0.48, h: art.h - 0.50 }, accent);
    return;
  }

  // Editable geometric illustration on the cover.
  slide.addShape("ellipse", {
    x: 8.88, y: 1.65, w: 2.90, h: 2.90, fill: { color: WHITE }, line: { color: INK, width: 2.4 },
  });
  panel(slide, { x: 9.22, y: 3.33, w: 2.67, h: 2.12 }, ORANGE, 2.4);
  stroke(slide, 9.54, 3.89, 1.82, 0, 2.6);
  stroke(slide, 9.54, 4.31, 1.29, 0, 2.6);
  stroke(slide, 9.54, 4.73, 0.99, 0, 2.6);
  stroke(slide, 11.46, 2.28, 0.60, 0, 2.2);
  stroke(slide, 11.76, 1.98, 0, 0.60, 2.2);
}

function addHeader(slide: PptxGenJS.Slide, content: ProjectSlide): void {
  projectText(slide, content.title, { x: 0.76, y: 1.19, w: 11.81, h: 1.08 }, {
    fontSize: 36, bold: true,
  });
  projectText(slide, content.subtitle ?? "", { x: 0.79, y: 2.34, w: 11.72, h: 0.34 }, {
    fontSize: 15, color: INK_MUTED,
  });
}

function addCard(
  slide: PptxGenJS.Slide,
  block: ProjectBlock,
  frame: Frame,
  accent: string,
  marker: string,
): void {
  const { x, y, w, h } = frame;
  const metric = block.metric && h >= 2.5 ? block.metric : undefined;
  const step = metric ? 1.22 : 0.66;
  panel(slide, frame, WHITE);
  const badge = { x: x + 0.19, y: y + 0.18, w: metric ? w - 0.38 : 0.55, h: metric ? 0.85 : 0.35 };
  panel(slide, badge, accent, 1.35);
  projectText(slide, metric || marker, { x: badge.x + 0.04, y: badge.y + 0.02, w: badge.w - 0.08, h: badge.h - 0.04 }, {
    fontSize: metric ? 29 : 11, bold: true, align: "center",
  });
  const titleHeight = Math.min(0.78, h * 0.26);
  const heading = metric ? blockHeading(block) : [block.metric, blockHeading(block)].filter(Boolean).join(" ");
  projectText(slide, heading, { x: x + 0.19, y: y + step, w: w - 0.38, h: titleHeight }, {
    fontSize: h < 2 ? 14 : 22, bold: true, valign: "top",
  });
  projectText(slide, block.text, { x: x + 0.19, y: y + step + 0.10 + titleHeight, w: w - 0.38, h: h - step - 0.29 - titleHeight }, {
    fontSize: h < 2 ? 10 : 16, color: INK_MUTED, valign: "top",
  });
}

function addCards(
  slide: PptxGenJS.Slide,
  blocks: ProjectBlock[],
  columns: number,
  accent: string,
  variant: "chain" | "compare" | "cards",
): void {
  const rows = Math.ceil(blocks.length / columns);
  const gap = variant === "chain" ? 0.39 : 0.23;
  const w = (BODY.w - gap * (columns - 1)) / columns;
  const h = (BODY.h - 0.25 * (rows - 1)) / rows;
  blocks.forEach((block, index) => {
    const column = index % columns;
    const x = BODY.x + column * (w + gap);
    const y = BODY.y + Math.floor(index / columns) * (h + 0.25);
    const fill = variant === "compare" && index % 2 === 0 ? ORANGE : accent;
    addCard(slide, block, { x, y, w, h }, fill, String(index + 1).padStart(2, "0"));
    if (variant === "chain" && column + 1 < columns && index + 1 < blocks.length) {
      projectText(slide, "→", { x: x + w, y: y + h / 2 - 0.19, w: gap, h: 0.38 }, {
        fontSize: 18, bold: true, align: "center",
      });
    }
  });
}

function addRows(
  slide: PptxGenJS.Slide,
  blocks: ProjectBlock[],
  frame: Frame,
  accent: string,
  sources?: Map<number, ProjectSource>,
): void {
  const columns = Math.max(1, Math.ceil(blocks.length / 5));
  const rows = Math.ceil(blocks.length / columns);
  const gap = 0.17;
  const w = (frame.w - (columns - 1) * gap) / columns;
  const h = Math.min(1.28, (frame.h - (rows - 1) * gap) / rows);
  blocks.forEach((block, index) => {
    const x = frame.x + Math.floor(index / rows) * (w + gap);
    const y = frame.y + (index % rows) * (h + gap);
    const wide = w >= 7;
    panel(slide, { x, y, w, h }, WHITE, 1.65);
    panel(slide, { x: x + 0.13, y: y + (h - 0.29) / 2, w: 0.42, h: 0.29 }, accent, 1.15);
    projectText(slide, sources ? String(index + 1) : "✓", { x: x + 0.13, y: y + (h - 0.28) / 2, w: 0.42, h: 0.28 }, {
      fontSize: 11, bold: true, align: "center",
    });
    const source = sources && block.sourceIds?.map((id) => sources.get(id)).find((entry) => entry?.url);
    projectText(slide, blockHeading(block), { x: x + 0.68, y: y + 0.08, w: wide ? w * 0.33 : w - 0.83, h: wide ? h - 0.16 : h * 0.40 }, {
      fontSize: wide ? 17 : 12, bold: true, hyperlink: sourceLink(source),
    });
    projectText(slide, block.text, wide
      ? { x: x + w * 0.45, y: y + 0.08, w: w * 0.52, h: h - 0.16 }
      : { x: x + 0.68, y: y + h * 0.49, w: w - 0.83, h: h * 0.41 },
    { fontSize: wide ? 14 : 10, color: INK_MUTED });
  });
}

function addStatement(slide: PptxGenJS.Slide, content: ProjectSlide, accent: string, blocks: ProjectBlock[]): void {
  panel(slide, { x: 0.76, y: 1.29, w: 11.81, h: 5.24 }, WHITE, 2.4);
  panel(slide, { x: 1.12, y: 1.67, w: 1.21, h: 0.22 }, accent, 1.35);
  projectText(slide, content.title, { x: 1.14, y: 2.07, w: 10.96, h: 1.95 }, {
    fontSize: 43, bold: true,
  });
  const body = [content.subtitle, ...blocks.map((block) => [blockHeading(block), block.text].filter(Boolean).join("\n"))]
    .filter(Boolean).join("\n");
  projectText(slide, body, { x: 1.17, y: 4.20, w: 10.69, h: 1.85 }, {
    fontSize: 20, color: INK_MUTED, valign: "top",
  });
}

function addProjectBody(
  slide: PptxGenJS.Slide,
  content: ProjectSlide,
  accent: string,
  blocks: ProjectBlock[],
  sources: Map<number, ProjectSource>,
): void {
  if (content.type === "cover") {
    addCover(slide, content, accent);
    return;
  }
  if (!blocks.length || content.type === "quote" || content.type === "qa") {
    addStatement(slide, content, accent, blocks);
    return;
  }

  addHeader(slide, content);
  if (content.type === "resources") {
    addRows(slide, blocks, BODY, accent, sources);
  } else if (blocks.length > 6 || ["checklist", "risks", "design"].includes(content.type ?? "")) {
    addRows(slide, blocks, BODY, accent);
  } else if (content.type === "compare") {
    addCards(slide, blocks, Math.min(2, blocks.length), accent, "compare");
  } else if (["chain", "timeline", "roadmap", "mechanism", "case"].includes(content.type ?? "")) {
    addCards(slide, blocks, Math.min(3, blocks.length), accent, "chain");
  } else {
    addCards(slide, blocks, Math.min(3, blocks.length), accent, "cards");
  }
}

function resourceBlocks(content: ProjectSlide, ids: number[], sources: Map<number, ProjectSource>): ProjectBlock[] {
  const blocks = content.blocks ?? [];
  if (content.type !== "resources") return blocks;
  const coveredIds = new Set(blocks.flatMap((block) => block.sourceIds ?? []));
  const references = ids.flatMap((id) => {
    const source = sources.get(id);
    if (!source || coveredIds.has(id)) return [];
    return [{ title: source.title, text: source.provider || source.url || "", sourceIds: [id] }];
  });
  return [...blocks, ...references];
}

export async function exportProjectAsPptx(project: PptxProject): Promise<Blob> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "MotionDeck Studio";
  pptx.title = cleanText(project.topic);
  pptx.subject = cleanText(project.topic);
  pptx.theme = { headFontFace: "Microsoft YaHei", bodyFontFace: "Microsoft YaHei" };

  const sources = new Map((project.sources ?? []).map((source) => [source.id, source]));
  const slides = project.slides.length ? project.slides : [{ title: project.topic, type: "cover" }];
  const citedIds = slides.map((content) => {
    const ids = slideSourceIds(content);
    return content.type === "resources" && !ids.length ? [...sources.keys()] : ids;
  });
  const cited = new Set(citedIds.flat());
  const uncited = [...sources.keys()].filter((id) => !cited.has(id));
  const theme = PROJECT_THEMES.get(project.theme ?? "paper");
  slides.forEach((content, index) => {
    const slide = pptx.addSlide();
    const accent = theme?.accents.get(content.accent ?? "green") ?? accentOf(content.accent);
    const ids = citedIds[index];
    const blocks = resourceBlocks(content, ids, sources);
    addProjectFrame(slide, content, index, slides.length, ids, sources, theme?.paper ?? PAPER);
    addKicker(slide, content.kicker, accent);
    addProjectBody(slide, content, accent, blocks, sources);
    const notesIds = index === slides.length - 1 ? [...ids, ...uncited] : ids;
    const notes = noteText(content.note, notesIds, sources);
    if (notes) slide.addNotes(notes);
  });

  const bytes = await pptx.write({ outputType: "uint8array" });
  const zip = await JSZip.loadAsync(bytes as Uint8Array);
  const fade = '<p:transition spd="med" advClick="1"><p:fade/></p:transition>';
  if (project.motion !== "still") {
    await Promise.all(zip.file(/^ppt\/slides\/slide\d+\.xml$/).map(async (part) => {
      const xml = await part.async("string");
      // PresentationML orders the transition after clrMapOvr and before timing/extLst.
      zip.file(part.name, xml.replace(/(<\/p:clrMapOvr>)(?=\s*<\/p:sld>)/, `$1${fade}`));
    }));
  }
  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    compression: "DEFLATE",
  });
}

export async function downloadPptx(project: PptxProject): Promise<string> {
  const blob = await exportProjectAsPptx(project);
  const name = `${normalizeFileName(project.topic)}.pptx`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return name;
}
