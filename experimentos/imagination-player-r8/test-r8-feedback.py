from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,chromium_sandbox=True)
 ctx=browser.new_context(viewport={'width':1100,'height':950})
 ctx.route('http**/*',lambda r:r.abort());page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'R8_AVALIACAO_OPCIONAL.html').as_uri())
 assert set(page.locator('a').evaluate_all('(aa)=>aa.map(a=>a.getAttribute("href"))'))=={'jardim-A.html','jardim-B.html'}
 assert page.locator('select').count()==7 and page.locator('select').evaluate_all('(ss)=>ss.every(s=>s.value==="")')
 assert not page.locator('form').evaluate('(f)=>f.checkValidity()')
 assert not errors
 page.screenshot(path=str(root/'R8-feedback.png'),full_page=True)
 (root/'r8-feedback-proof.json').write_text(json.dumps({'edge':True,'links':2,'blankRequiredSelects':7,'submitted':False,'errors':errors,'scope':'interface verification only; no simulated human feedback'},indent=2))
 browser.close();print('R8 feedback panel PASS')
