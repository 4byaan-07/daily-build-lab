#!/usr/bin/env python3
"""Rebuild Recall Garden index.html.

Bundles garden3d.src.js (original procedural 3D garden) with Three.js via
esbuild, gzip+base64-embeds it in index.html (decompressed in-browser with
DecompressionStream), so the game stays a single offline file with zero
external requests. If WebGL/decompression is unavailable the flat SVG
garden fallback remains. Run: python3 build.py
"""
import base64, gzip, pathlib, re, subprocess

ROOT = pathlib.Path(__file__).parent
ESBUILD = pathlib.Path.home() / "workspace/tools/creative-stack/node_modules/.bin/esbuild"
THREE = pathlib.Path.home() / "workspace/tools/creative-stack/node_modules/three/build/three.module.js"

subprocess.run([str(ESBUILD), str(ROOT / "garden3d.src.js"), "--bundle", "--minify",
                "--format=iife", f"--alias:three={THREE}",
                "--outfile=/tmp/garden-bundle.js"], check=True)
bundle = pathlib.Path("/tmp/garden-bundle.js").read_text()
assert "RecallGarden3D" in bundle

gz_b64 = base64.b64encode(gzip.compress(bundle.encode(), 9)).decode()
loader = (
    "/* 3D garden bundle (Three.js MIT + original models) gzip-embedded; no external requests. */\n"
    "(async()=>{try{"
    'const bin=atob("' + gz_b64 + '");'
    "const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));"
    "const code=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();"
    "const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));"
    "const sc=document.createElement('script');sc.src=url;"
    "sc.onload=()=>URL.revokeObjectURL(url);document.head.appendChild(sc);"
    "}catch(e){console.warn('3D garden unavailable, SVG fallback stays',e);}})();"
)

main = ROOT / "index.html"
s = main.read_text()
pattern = re.compile(r"/\*__GARDEN3D_LOADER__\*/|/\* 3D garden bundle.*?SVG fallback stays',e\);.*?\}\);", re.S)
# simpler: replace the whole last <script>...</script> block (the loader)
scripts = list(re.finditer(r"<script>(.*?)</script>", s, re.S))
assert len(scripts) >= 2, len(scripts)
last = scripts[-1]
assert "GARDEN3D" in last.group(1) or "3D garden bundle" in last.group(1), last.group(1)[:120]
s = s[:last.start()] + "<script>\n" + loader + "\n</script>" + s[last.end():]
main.write_text(s)
print(f"index.html {len(s.encode())} bytes (bundle {len(bundle)} chars, gz+b64 {len(gz_b64)} chars)")
