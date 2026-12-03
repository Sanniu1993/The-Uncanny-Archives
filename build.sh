#!/bin/sh
# 生成静态站点到 _site/（GitHub Pages 用）：给 index.html 补上完整 <head>，脚本加版本号防缓存
cd "$(dirname "$0")"
V=${1:-$(date +%s)}
rm -rf _site && mkdir -p _site
{ printf '<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}img{max-width:100%%}[hidden]{display:none!important}</style></head><body>\n'; sed "s/\.js\"/.js?v=$V\"/" index.html; cat <<'STATS'

<!-- 访客统计（不蒜子，无需注册）：默认隐藏，网址加 ?stats 才显示 -->
<div id="hx-stats" hidden style="position:fixed;left:8px;bottom:8px;z-index:9999;padding:6px 10px;font:12px/1.5 monospace;color:#ece6d8;background:rgba(0,0,0,.75);border:1px solid #625d55;border-radius:4px">访客 <b id="busuanzi_value_site_uv">…</b> 人 · 打开 <b id="busuanzi_value_site_pv">…</b> 次</div>
<script>if(/[?&]stats\b/.test(location.search))document.getElementById('hx-stats').hidden=false</script>
<script async src="https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js"></script>
STATS
  printf '\n</body></html>\n'; } > _site/index.html
cp *.js _site/ && cp -R img _site/img
touch _site/.nojekyll
