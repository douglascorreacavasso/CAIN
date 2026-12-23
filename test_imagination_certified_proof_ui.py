from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
root=Path(os.environ["CAIN_PROOF"]);html=(root/'R5_PROVA_CERTIFICADA.html').read_text(encoding='utf-8')
with sync_playwright() as p:
 context=p.chromium.launch_persistent_context(str(root/'edge-profile'),executable_path=os.environ['EDGE_PATH'],headless=True,chromium_sandbox=True,viewport={'width':1440,'height':900},args=['--disable-gpu','--disable-background-networking','--disable-component-update','--no-first-run'])
 context.route('**/*',lambda r:r.abort());page=context.pages[0];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='domcontentloaded');assert page.locator('section.example').count()==3
 assert page.locator('svg').count()==6;assert page.get_by_text('Contraprova de utilidade com rota preservada (seleção posterior)').is_visible();assert "sem rota válida" not in page.locator('section.example').nth(1).inner_text()
 page.screenshot(path=str(root/'r5-proof.png'),full_page=True)
 assert not errors,errors
 (root/'r5-ui-proof.json').write_text(json.dumps({'screens':1,'realEdge':True,'examples':3,'maps':6,'utilityLossCaseShown':True,'errors':errors,'networkBlocked':True,'scope':'static proof of frozen simulator; no CAIN live state or game'},indent=2),encoding='utf-8')
 context.close();print('R5 real Edge proof PASS')

