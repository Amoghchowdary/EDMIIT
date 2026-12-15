"""Original academic motion graphic. Build-time only; no Python needed to run site."""
import io, math, subprocess, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import cairosvg
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'static'
W,H=1440,1080
FPS=30
# Hand-drawn outline artwork in a normalized 100x100 coordinate system.
icons={
'plus':'<path d="M50 21v58M21 50h58"/>',
'minus':'<path d="M21 50h58"/>',
'multiply':'<path d="M27 27l46 46m0-46L27 73"/>',
'divide':'<path d="M23 50h54"/><circle cx="50" cy="30" r="3"/><circle cx="50" cy="70" r="3"/>',
'equal':'<path d="M23 40h54M23 60h54"/>',
'pi':'<path d="M20 36q4-8 14-8h48M38 29v34q0 12-8 17M65 29v40q0 10 13 10"/>',
'root':'<path d="M10 56l13-10 15 33 20-57h32M65 54h19m-9-10v20"/>',
'geometry':'<path d="M14 78L51 15l35 63ZM51 15v63M14 78l37-19 35 19"/><path d="M51 69h9v9"/>',
'graph':'<path d="M17 13v70h71M20 74c12 0 17-48 34-48 14 0 14 32 34 32M17 52h71"/><path d="M83 78l5 5-5 5M12 18l5-5 5 5"/>',
'atom':'<ellipse cx="50" cy="50" rx="39" ry="15"/><ellipse cx="50" cy="50" rx="39" ry="15" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="39" ry="15" transform="rotate(-60 50 50)"/><circle cx="50" cy="50" r="4"/>',
'wave':'<path d="M8 50h84M9 50q10-54 21 0t21 0 21 0 20 0"/>',
'magnet':'<path d="M19 17v42a31 31 0 0062 0V17H64v42a14 14 0 01-28 0V17ZM19 34h17m28 0h17"/>',
'flask':'<path d="M40 12h20M43 12v30L20 77q-6 12 8 12h44q14 0 8-12L57 42V12M30 65h40"/><circle cx="47" cy="73" r="3"/><circle cx="59" cy="80" r="2"/>',
'molecule':'<path d="M31 32l35 14M31 32l-8 35m43-21 9 30M23 67l52 9"/><circle cx="31" cy="32" r="11"/><circle cx="66" cy="46" r="10"/><circle cx="23" cy="67" r="8"/><circle cx="75" cy="76" r="10"/>',
'dna':'<path d="M27 8c0 32 46 52 46 84M73 8c0 32-46 52-46 84M28 15h44M34 29h32M38 42h24M38 58h24M34 71h32M28 85h44"/>',
'globe':'<circle cx="50" cy="50" r="39"/><ellipse cx="50" cy="50" rx="17" ry="39"/><path d="M11 50h78M18 29h64M18 71h64M50 11v78"/>',
'compass':'<circle cx="50" cy="50" r="38"/><path d="M64 29L56 56 29 71l15-27zM50 12v8m38 30h-8M50 88v-8M12 50h8"/>',
'mountains':'<path d="M8 82l30-54 17 29 13-42 24 67ZM29 44l9-16 10 17M61 39l7-24 10 28"/>',
'computer':'<rect x="10" y="17" width="80" height="52" rx="5"/><path d="M50 69v13M32 83h36M24 35l9 9-9 9m52-18-9 9 9 9M57 29L43 59"/>',
'chip':'<rect x="27" y="27" width="46" height="46" rx="5"/><rect x="40" y="40" width="20" height="20"/><path d="M36 12v15m14-15v15m14-15v15M36 73v15m14-15v15m14-15v15M12 36h15m-15 14h15m-15 14h15M73 36h15m-15 14h15m-15 14h15"/>',
'code':'<path d="M33 27L10 50l23 23m34-46 23 23-23 23M60 15L40 85"/>',
'book':'<path d="M50 25Q28 12 9 22v57q21-10 41 2 20-12 41-2V22Q72 12 50 25v56M20 36l19 4M20 49l19 4M61 40l19-4M61 53l19-4"/>',
'microscope':'<path d="M44 12l12 12-24 27-12-12zM31 51l-7 9M56 26q30 8 24 32-5 20-30 20H25M17 78h66v10H17M46 58h22"/>',
'music':'<path d="M35 73V24l41-10v47M35 36l41-10"/><ellipse cx="25" cy="76" rx="11" ry="8" transform="rotate(-15 25 76)"/><ellipse cx="66" cy="64" rx="11" ry="8" transform="rotate(-15 66 64)"/>',
'architecture':'<path d="M9 35L50 12l41 23ZM15 41h70M20 41v37m20-37v37m20-37v37m20-37v37M10 79h80v9H10Z"/>',
'engineering':'<path d="M50 12l9 10 14-2 5 14 10 7-4 14 4 14-10 7-5 14-14-2-9 10-9-10-14 2-5-14-10-7 4-14-4-14 10-7 5-14 14 2z" transform="translate(0 -4) scale(1 .95)"/><circle cx="50" cy="50" r="17"/>',
'economics':'<path d="M15 13v73h73M25 75V57h13v18m10 0V43h13v32m10 0V24h13v51M25 42l22-13 13 3 24-17"/>',
'graduation':'<path d="M7 39l43-22 43 22-43 22ZM25 48v22q25 22 50 0V48M88 42v29"/><circle cx="88" cy="74" r="3"/>'
}
# math numerals and formulas drawn with font glyphs, hollow strokes.
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def glyph(name):
    if name in icons:
        data=f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100"><g fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">{icons[name]}</g></svg>'
        return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=data.encode()))).convert('RGBA')
    im=Image.new('RGBA',(256,256)); d=ImageDraw.Draw(im);f=ImageFont.truetype(font,74 if len(name)>3 else 112)
    d.text((128,128),name,font=f,anchor='mm',fill=(0,0,0,0),stroke_width=2,stroke_fill='white');return im
items=['plus','minus','multiply','divide','equal','1 2 3','pi','root','geometry','graph','x²+y²','atom','wave','magnet','E=mc²','flask','molecule','dna','H₂O','globe','compass','mountains','computer','chip','code','book','microscope','music','architecture','engineering','economics','graduation']
# 8×4 layout, alternating larger/smaller graphics. All objects remain in a safe area.
random.seed(23); cells=[(c,r) for r in range(4) for c in range(8)];random.shuffle(cells)
# Gradient background is constant, so quick cuts never produce whole-screen flashes.
y,x=np.mgrid[:H,:W]; rad=np.clip(1-np.sqrt(((x-W*.46)/(W*.8))**2+((y-H*.40)/(H*.85))**2),0,1)
base=np.empty((H,W,3),np.uint8)
for i,(a,b) in enumerate([(5,15),(19,37),(39,66)]):base[:,:,i]=a+(b-a)*rad
bg=Image.fromarray(base); d=ImageDraw.Draw(bg)
for gx in range(32,W,48):
 for gy in range(30,H,48): d.point((gx,gy),fill=(40,55,75))
assets=[]
for i,(name,(c,r)) in enumerate(zip(items,cells)):
 cx=118+c*(W-236)/7;cy=115+r*(H-230)/3
 size=130 if name in ['1 2 3','E=mc²','x²+y²','H₂O'] else 102+(i%4)*9
 # 10 clips: rapid small clusters, continuously accumulating.
 start=.08+i*0.276
 assets.append((glyph(name),cx,cy,size,start,i))
def render(t,poster=False):
 im=bg.copy().convert('RGBA'); dr=ImageDraw.Draw(im)
 # understated top/bottom fine lines; no card chrome.
 dr.line((55,35,W-55,35),fill=(53,72,99),width=1);dr.line((55,H-35,W-55,H-35),fill=(53,72,99),width=1)
 for art,cx,cy,size,start,i in assets:
  age=t-start
  if not poster and age<0:continue
  p=1 if poster else min(1,max(0,age/.19));ease=1-(1-p)**3
  opacity=0.82 if poster else ease*(.70+.30*max(0,1-age/.8))
  scale=1 if poster else (.68+.32*ease+.17*math.sin(p*math.pi))
  # soften reset near the loop end; retain completed composition until the final quarter-second.
  if not poster and t>9.75:opacity*=max(0,(10-t)/.25)
  n=max(1,int(size*scale)); icon=art.resize((n,n),Image.Resampling.LANCZOS); icon.putalpha(icon.getchannel('A').point(lambda v:int(v*opacity)))
  px=int(cx-n/2);py=int(cy-n/2)
  if not poster and age<.38:
   # restrained local highlight, never a full-screen flash.
   gl=icon.getchannel('A').filter(ImageFilter.GaussianBlur(6)); halo=Image.new('RGBA',(n,n),(201,221,255,0));halo.putalpha(gl.point(lambda v:int(v*.48))); im.alpha_composite(halo,(px,py))
  im.alpha_composite(icon,(px,py))
 return im.convert('RGB')
render(9.4,True).save(ROOT/'academic-poster.webp',quality=93,method=6)
p=subprocess.Popen(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart','-threads','4',str(ROOT/'academic-motion.mp4')],stdin=subprocess.PIPE)
for i in range(300):p.stdin.write(render(i/FPS).tobytes())
p.stdin.close();assert p.wait()==0
print('Rendered 300 frames, 10 seconds, 1440×1080')
