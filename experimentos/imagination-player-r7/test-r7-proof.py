from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).parent; html=(root/'R7_PROVA_NATIVA.html').read_text(encoding='utf-8')
edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
with sync_playwright() as p:
 ctx=p.chromium.launch_persistent_context(str(root/'edge-profile'),executable_path=str(edge),headless=True,chromium_sandbox=True,viewport={'width':1440,'height':1100},args=['--disable-gpu','--disable-background-networking','--disable-component-update','--no-first-run'])
 ctx.route('**/*',lambda r:r.abort());page=ctx.pages[0];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html);assert page.locator('section').count()==3;assert page.locator('article').count()==9;assert page.locator('svg').count()==8;assert page.locator('.empty').count()==1;assert not errors
 page.screenshot(path=str(root/'r7-proof.png'),full_page=True)
 (root/'r7-ui-proof.json').write_text(json.dumps({'realEdge':True,'examples':3,'panels':9,'maps':8,'abstention':1,'errors':errors,'networkBlocked':True,'scope':'static trace proof, not a playable export'},indent=2))
 ctx.close(); print('R7 native trace visual PASS')
