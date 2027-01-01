#!/bin/zsh
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
blender=/Applications/Blender.app/Contents/MacOS/Blender
if [[ ! -x "$blender" ]]; then
  print -u2 'Blender Workshop needs Blender in /Applications/Blender.app.'
  exit 1
fi
if ! command -v node >/dev/null; then
  print -u2 'Blender Workshop needs Node.js on PATH. See vault/guide/start.md.'
  exit 1
fi
if ! node -e "for (const name of ['three/addons/exporters/GLTFExporter.js', 'vite', 'ws']) require.resolve(name)" 2>/dev/null; then
  print -u2 'Open Blender Workshop from the Velthrain development folder with Three.js, Vite and ws.'
  print -u2 'The web ZIP includes only runtime dependencies. See vault/guide/blender-workshop.md.'
  exit 1
fi
if [[ ${1:-} == --check ]]; then
  node tools/visual-preview.mjs --catalog >/dev/null
  print 'Velthrain workshop catalogue ready.'
  exit 0
fi
exec "$blender" --factory-startup --offline-mode --disable-autoexec --python tools/blender-visuals.py
