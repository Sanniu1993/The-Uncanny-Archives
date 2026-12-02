#!/bin/sh
# 生成静态站点到 _site/（GitHub Pages 用）：给 index.html 补上完整 <head>，脚本加版本号防缓存
cd "$(dirname "$0")"
V=${1:-$(date +%s)}
rm -rf _site && mkdir -p _site
{ printf '<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}img{max-width:100%%}[hidden]{display:none!important}</style></head><body>\n'; sed "s/\.js\"/.js?v=$V\"/" index.html; printf '\n</body></html>\n'; } > _site/index.html
cp *.js _site/ && cp -R img _site/img
touch _site/.nojekyll
