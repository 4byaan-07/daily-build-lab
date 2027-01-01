#!/usr/bin/env python3
"""Split index.html into deploy/ loader + part-*.txt with matching SHA-256.
Run after every index.html change, before Vercel deploy. Prevents stale-hash
'Could not load' (loader hash must equal concatenated parts hash)."""
import hashlib, pathlib, shutil
ROOT=pathlib.Path(__file__).parent
data=(ROOT/"index.html").read_bytes()
h=hashlib.sha256(data).hexdigest()
deploy=ROOT/"deploy"; deploy.mkdir(exist_ok=True)
for old in deploy.glob("part-*.txt"): old.unlink()
CH=48000; parts=[data[i:i+CH] for i in range(0,len(data),CH)]
for i,p in enumerate(parts): (deploy/f"part-{i}.txt").write_bytes(p)
loader=f"""<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recall Garden</title><style>body{{font-family:Georgia,serif;background:#fff8ec;color:#173a5e;display:grid;place-items:center;min-height:100dvh;margin:0}}</style></head><body><p>🌻 Growing your garden…</p><script>
(async()=>{{try{{const n={len(parts)};const bufs=await Promise.all([...Array(n).keys()].map(async i=>{{const r=await fetch('part-'+i+'.txt?v={h[:12]}');if(!r.ok)throw 0;return r.arrayBuffer()}}));
const bytes=new Uint8Array(bufs.reduce((a,b)=>a+b.byteLength,0));let o=0;for(const b of bufs){{bytes.set(new Uint8Array(b),o);o+=b.byteLength}}
if(crypto.subtle){{const hh=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');if(hh!=='{h}')throw 0}}
document.open();document.write(new TextDecoder().decode(bytes));document.close();
try{{if(/^#[A-Za-z][\\w-]*$/.test(location.hash))document.querySelector(location.hash)?.scrollIntoView()}}catch(_){{}}
}}catch(e){{document.body.innerHTML='<p>Could not load. <button id="rg-retry">Try again</button></p>';document.getElementById('rg-retry').addEventListener('click',()=>location.reload())}}}})();
</script></body></html>"""
(deploy/"index.html").write_text(loader)
(deploy/"vercel.json").write_text('{"headers":[{"source":"/(.*)","headers":['
  '{"key":"X-Content-Type-Options","value":"nosniff"},'
  '{"key":"X-Frame-Options","value":"DENY"},'
  '{"key":"Referrer-Policy","value":"strict-origin-when-cross-origin"},'
  '{"key":"Permissions-Policy","value":"camera=(), microphone=(), geolocation=(), payment=()"},'
  '{"key":"Cache-Control","value":"public, max-age=0, must-revalidate"}]}]}')
assert hashlib.sha256(b"".join((deploy/f"part-{i}.txt").read_bytes() for i in range(len(parts)))).hexdigest()==h
print(f"deploy ready: {len(parts)} parts, sha256 {h}")
