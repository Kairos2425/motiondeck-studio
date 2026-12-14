# MotionDeck Studio

输入主题和听众，生成一套可编辑、可离线播放的动态演示。

[打开工作台](https://kairos2425.github.io/motiondeck-studio/)

1. 选择总页数，填写主题和听众。打开公开检索，或粘贴、导入 UTF-8 的 TXT / Markdown 资料。
2. 点击「调研并生成大纲」。在「研究资料」中打开引用来源，然后在大纲里改标题、版式、卡片和备注。可增删页面、调整顺序。重新生成会替换当前大纲。
3. 用「模板和动效」选择纸面颜色与入场节奏。点击「播放演示」。方向键、空格、滚轮和手机滑动都可翻页，按 Esc 打开目录，再按 Esc 回到工作台。
4. 选择「动态 HTML」即可下载独立文件，断网时也能放映。选择「PPTX」可在 PowerPoint 中编辑文字和图形，保留演讲者备注、来源链接和基础淡入转场。浏览器逐字和逐卡动画保留在 HTML 中。放映时可以打印或另存 PDF。

检索使用维基百科与 Crossref，按相关性筛选摘录，再依据主题、听众和页数组织大纲。当前版本使用规则排版与资料摘录。正式对外使用前，请打开引用核对原文、口径和适用条件。检索失败或资料不足时，产物会标为待验证草稿。

公开检索会把主题或检索关键词送至检索服务。导入资料、修改和演示保存在当前浏览器，同一浏览器刷新可恢复。动态 HTML 与 PPTX 导出可用于备份和分享演示。工作台的完整编辑状态目前保存在浏览器内。

## 本地开发

需要 Node.js 24。

```powershell
npm ci
npm run dev
```

访问 [本地工作台](http://localhost:5173/)。

```powershell
npm test
npm run build
```

GitHub Actions 在推送及拉取请求时执行测试和构建。在 GitHub 仓库的 Pages 设置里选择 GitHub Actions 后，`main` 分支的构建会发布到 Pages。

## 项目导航

- `src/research.js` 公开资料检索、摘录和大纲生成。
- `src/main.jsx` 工作台、内容编辑和本地持久化。
- `src/deck.jsx`、`src/deck.css` 版式、纸面主题和入场动画。
- `src/player.jsx`、`src/playback-controller.js` 放映控制、目录和打印。
- `src/html-export.jsx` 自包含 HTML 导出。
- `src/exporter.ts` 可编辑 PowerPoint 导出。

视觉参考为 [AI 夜话动态演示](https://xmcourse.com/openclass/ai-yehua-fde/#1)。平台使用独立实现的版式、动效、插画和示例内容。
