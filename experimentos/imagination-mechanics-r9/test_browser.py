from playwright.sync_api import sync_playwright
from pathlib import Path
import json
d=Path(__file__).resolve().parent
x=json.loads((d/'R9B_playable_path.json').read_text())
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True)
  page=browser.new_page(viewport={'width':1000,'height':850})
  exceptions=[]
  page.on('pageerror',lambda e:exceptions.append(str(e)))
  page.goto((d/'R9B_PLAYABLE.html').as_uri())
  body=page.locator('body')
  assert int(body.get_attribute('data-cell'))==x['q']['start']
  page.screenshot(path=str(d/'R9B_inicio.png'))
  for a,b in zip(x['path'],x['path'][1:]):
    key={-1:'ArrowLeft',1:'ArrowRight',-9:'ArrowUp',9:'ArrowDown'}[b['cell']-a['cell']]
    page.keyboard.press(key)
    assert int(body.get_attribute('data-cell'))==b['cell']
    assert int(body.get_attribute('data-mask'))==b['mask']
  assert body.get_attribute('data-won')=='true'
  assert int(body.get_attribute('data-moves'))==x['steps']
  page.screenshot(path=str(d/'R9B_vitoria.png'))
  page.locator('#reset').click()
  assert body.get_attribute('data-won')=='false' and body.get_attribute('data-moves')=='0'
  assert int(body.get_attribute('data-cell'))==x['q']['start']
  assert not exceptions,exceptions
  browser.close()
(d/'R9B_browser_proof.json').write_text(json.dumps({'seed':x['seed'],'real_keyboard_steps':x['steps'],'key_relaxed':x['keyRelax'],'switch_relaxed':x['switchRelax'],'win':True,'reset':True,'exceptions':exceptions,'entrypoint':'R9B_PLAYABLE.html'},indent=2))
print('Browser proof passed')

