# 灵异档案（haunt-archive）

图文惊悚 + 解谜网页游戏。玩法：查资料（谎言层）→ 问灵（真相碎片）→ 指出谎言、推理真相 → 结局。

## 文件
- `index.html` 页面与样式（文件里没有 doctype/head：Artifact 发布时平台自动补，GitHub Pages 由 `build.sh` 补）
- `engine.js` 游戏引擎，只认节点类型，不含剧情
- `archive.js` 档案库索引：“封存中”的占位档案
- `story-zoucuomen.js` 002《走错门》：民俗驱邪纪实，带幽默。案子开头可配 `ghost`（灵体称呼，默认“她”）、`meter`/`meterOut`（问灵计数物，默认蜡烛）、`seanceScene`、`scareScene`、`coverScene`；文本行写 `{ doc: '资料id' }` 可直接摊开一份资料
- `story-hongtousheng.js` 故事数据：卡片信息（省简称 prov、市区代号 city、流水号 no、诡异等级 weird——合成事件编号如 [贵]H05000001；地点、保密等级）、资料 `clues`、流程 `nodes`、推理题与结局
- `scenes.js` SVG 场景插画；换成真实图片时，在故事里把 `scene` 写成 `{ img: 'xxx.jpg' }`

## 线上地址
https://sanniu1993.github.io/The-Uncanny-Archives/ （push 到 main 后由 `.github/workflows/pages.yml` 调 `build.sh` 自动部署，约 1 分钟生效）

访客统计：打开 https://sanniu1993.github.io/The-Uncanny-Archives/?stats ，左下角显示独立访客数和打开次数（不蒜子，只统计线上 Pages 版）。

## 本地试玩
```
./dev.sh && python3 -m http.server 8781
```
打开 http://localhost:8781/dev.html ，进入档案库总览；加 `?case=hongtousheng&node=seance` 之类可直接跳到某个档案的某个节点。

## 加新故事
复制 `story-hongtousheng.js` 改内容（id、no、卡片字段都要改），在 `index.html` 里 engine.js 之前加一行 `<script>` 引用，再删掉 archive.js 里对应编号的封存占位即可。
