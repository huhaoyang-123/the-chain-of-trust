#!/bin/bash

cd -- "$(dirname -- "$0")" || exit 1

# Finder may start Terminal without Homebrew's bin directory.
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  printf '%s\n' '请先安装 Node.js 22.12 或更新的 22 系列，或 Node.js 24 及以上。'
  printf '%s\n' '安装地址：https://nodejs.org/'
  exit 1
fi

exec npm start -- "$@"
