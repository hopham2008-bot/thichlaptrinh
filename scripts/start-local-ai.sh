#!/bin/bash
set -euo pipefail

project_dir="$(cd "$(dirname "$0")/.." && pwd)"
cd "$project_dir"

ollama_bin="$HOME/.local/share/codebuoc-ollama/ollama"
if [[ ! -x "$ollama_bin" ]]; then
  echo "Chưa tìm thấy Ollama tại $ollama_bin" >&2
  exit 1
fi

export PATH="$project_dir/.local-node/node-v24.22.3-darwin-arm64/bin:$PATH"
export npm_config_cache="$project_dir/.local-node/npm-cache"
export OLLAMA_NO_CLOUD=1

ollama_pid=""
if ! curl -fsS --max-time 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  "$ollama_bin" serve >/tmp/codebuoc-ollama.log 2>&1 &
  ollama_pid=$!
  trap 'kill "$ollama_pid" 2>/dev/null || true' EXIT
  for _ in {1..30}; do
    if curl -fsS --max-time 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi

if ! "$ollama_bin" list | grep -q '^qwen2\.5-coder:1\.5b '; then
  echo "Chưa có mô hình. Chạy: $ollama_bin pull qwen2.5-coder:1.5b" >&2
  exit 1
fi

npm run dev
