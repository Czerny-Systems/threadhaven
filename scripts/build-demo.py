#!/usr/bin/env python3
"""Purpose: animated SVG demo tour of every Threadhaven screen (SMIL, plays on GitHub mobile)."""
import base64, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
VIEWS = ["home","mannequin","clients","patterns","inventory","orders","appointments","pricing","notifications","settings"]
W,H,SLOT = 390,844,2.6
frames=[]
for i,v in enumerate(VIEWS):
    png=(ROOT/"docs/screenshots"/f"{v}-phone.png").read_bytes()
    b64=base64.b64encode(png).decode()
    begin=i*SLOT; total=len(VIEWS)*SLOT
    frames.append(f'''<g opacity="0"><image width="{W}" height="{H}" href="data:image/png;base64,{b64}"/>
<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.04;0.92;1" dur="{SLOT}s" begin="{begin}s;tour.end+{begin}s" fill="freeze"/></g>''')
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<rect width="{W}" height="{H}" rx="36" fill="#1d0a18"/>
<animate id="tour" attributeName="opacity" values="1;1" dur="{len(VIEWS)*SLOT}s" begin="0s" fill="freeze"/>
{''.join(frames)}
<rect x="10" y="10" width="{W-20}" height="{H-20}" rx="30" fill="none" stroke="#e8b4a0" stroke-width="3" opacity="0.7"/>
</svg>'''
out=ROOT/"docs/demo.svg"; out.write_text(svg)
print("demo.svg", len(svg)//1024, "KB,", len(VIEWS), "screens")
