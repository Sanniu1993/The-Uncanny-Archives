#!/bin/sh
# 生成本地试玩页 dev.html：给 index.html 套上发布时平台自动加的 <head>（编码、视口）
cd "$(dirname "$0")"
{ printf '<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}img{max-width:100%%}[hidden]{display:none!important}</style></head><body>\n'; sed "s/\.js\"/.js?v=$(date +%s)\"/" index.html; printf '\n</body></html>\n'; } > dev.html
