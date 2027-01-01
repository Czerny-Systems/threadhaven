#!/usr/bin/env python3
"""Purpose: animated SVG demo tour of every Threadhaven screen (SMIL, plays on GitHub mobile)."""
import base64, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
VIEWS = ["home","mannequin","clients","patterns","inventory","orders","appointments","pricing","notifications","settings"]
W,H,SLOT = 390,844,2.6

# Scissors sweep the dashed stitch line at the start of every screen,
# mirroring the in-app page-cut transition.
def scissors_group(begin):
    return f'''<g opacity="0">
<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.03;0.3;0.34;1" dur="{SLOT}s" begin="{begin}s;tour.end+{begin}s" fill="freeze"/>
<line x1="0" y1="{H*0.42:.0f}" x2="{W}" y2="{H*0.42:.0f}" stroke="#e8b4a0" stroke-width="3" stroke-dasharray="10 8" opacity="0.85"/>
<g>
<animateTransform attributeName="transform" type="translate" values="-70 {H*0.42:.0f};{W+30} {H*0.42:.0f};{W+30} {H*0.42:.0f}" keyTimes="0;0.34;1" dur="{SLOT}s" begin="{begin}s;tour.end+{begin}s" fill="freeze"/>
<g fill="#f3d9cf" stroke="#8a4a38" stroke-width="1.4">
<path d="M-4 -3 L62 -10 L74 0 L62 8 L-4 4 Z">
<animateTransform attributeName="transform" type="rotate" values="18;0;18;0;18;0;18;0" dur="0.88s" begin="{begin}s;tour.end+{begin}s" fill="freeze"/></path>
<path d="M-4 -3 L62 -10 L74 0 L62 8 L-4 4 Z">
<animateTransform attributeName="transform" type="rotate" values="-18;0;-18;0;-18;0;-18;0" dur="0.88s" begin="{begin}s;tour.end+{begin}s" fill="freeze"/></path>
</g>
<g fill="none" stroke="#e8b4a0" stroke-width="7">
<ellipse cx="-43" cy="22" rx="15" ry="10.5" transform="rotate(24 -43 22)"/>
<ellipse cx="-43" cy="-22" rx="15" ry="10.5" transform="rotate(-24 -43 -22)"/>
</g>
<circle cx="0" cy="0" r="5" fill="#7b2d5b" stroke="#f3d9cf" stroke-width="2"/>
</g></g>'''

frames=[]
for i,v in enumerate(VIEWS):
    png=(ROOT/"docs/screenshots"/f"{v}-phone.png").read_bytes()
    b64=base64.b64encode(png).decode()
    begin=i*SLOT; total=len(VIEWS)*SLOT
    frames.append(f'''<g opacity="0"><image width="{W}" height="{H}" href="data:image/png;base64,{b64}"/>
<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.04;0.92;1" dur="{SLOT}s" begin="{begin}s;tour.end+{begin}s" fill="freeze"/></g>''' + scissors_group(begin))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<rect width="{W}" height="{H}" rx="36" fill="#1d0a18"/>
<animate id="tour" attributeName="opacity" values="1;1" dur="{len(VIEWS)*SLOT}s" begin="0s" fill="freeze"/>
{''.join(frames)}
<rect x="10" y="10" width="{W-20}" height="{H-20}" rx="30" fill="none" stroke="#e8b4a0" stroke-width="3" opacity="0.7"/>
</svg>'''
out=ROOT/"docs/demo.svg"; out.write_text(svg)
print("demo.svg", len(svg)//1024, "KB,", len(VIEWS), "screens")
