from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
cfg=json.loads((root/'r8-selection.json').read_text(encoding='utf-8'))
edge=Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
dirs={(1,0):'ArrowRight',(-1,0):'ArrowLeft',(0,1):'ArrowDown',(0,-1):'ArrowUp'}
state_js="""()=>{const g=window.PLAYER_GAME,s=g.estado,j=s.j,T=g.tile;let overlap=false;for(let y=Math.floor(j.y/T);y<=Math.floor((j.y+j.h-.001)/T);y++)for(let x=Math.floor(j.x/T);x<=Math.floor((j.x+j.w-.001)/T);x++)if('#BDW'.includes(g.grade.l[y]?.[x]??'#'))overlap=true;return {x:j.x,y:j.y,cx:Math.floor((j.x+j.w/2)/T),cy:Math.floor((j.y+j.h/2)/T),overlap,coins:s.moedas,ticks:s.quadros,finish:s.fim,paused:s.pausa,log:s.registro,keys:{...g.entrada}};}"""
def state(page):return page.evaluate(state_js)
def press(page,key,n):
 page.keyboard.down(key)
 k={'ArrowRight':'dir','ArrowLeft':'esq','ArrowDown':'baixo','ArrowUp':'cima'}[key]
 assert state(page)['keys'][k],('keyboard event did not reach game',key)
 page.evaluate('(n)=>{for(let i=0;i<n;i++)PLAYER_GAME.passo();PLAYER_GAME.desenhar();}',n)
 page.keyboard.up(key)
 assert not state(page)['keys'][k]
 s=state(page);assert not s['overlap'],s
 return s
def start(page):
 page.locator('#play-start').click()
 assert page.locator('#play-status').inner_text()=='Jogando'
 page.evaluate('()=>PLAYER_GAME.desenhar()')
 return press(page,'ArrowUp',1) # Native spawn is y+8; one 4px frame centres avatar, no teleport.
def run_path(page,trace,stopidx=None):
 actual=[]
 for i in range(1,len(trace) if stopidx is None else stopidx+1):
  a,b=trace[i-1],trace[i];d=(b['x']-a['x'],b['y']-a['y'])
  s=press(page,dirs[d],8);actual.append([s['cx'],s['cy']])
  if s['finish'] and i==len(trace)-1:break
  assert (s['cx'],s['cy'])==(b['x'],b['y']),('path divergence',i,b,s)
 return actual
with sync_playwright() as p:
 ctx=p.chromium.launch_persistent_context(str(root/'edge-profile'),executable_path=str(edge),headless=True,chromium_sandbox=True,viewport={'width':1280,'height':800},args=['--disable-gpu','--disable-background-networking','--disable-component-update','--no-first-run'])
 ctx.route('http**/*',lambda r:r.abort())
 out={}
 for label,arm in cfg['arms'].items():
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  # Step only the native fixed-timestep engine with authentic keyboard events; suppress frame clock for determinism.
  page.add_init_script("window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}")
  page.goto((root/f'jardim-{label}.html').as_uri());trace=arm['trace'];m=json.loads((root/f'jardim-{label}.json').read_text(encoding='utf-8'))['fases'][0]['mapa']
  s=start(page);assert (s['cx'],s['cy'])==(trace[0]['x'],trace[0]['y']);page.screenshot(path=str(root/f'{label}-inicio.png'))
  page.locator('#play-pause').click();f=state(page);assert f['paused'];s=press(page,'ArrowRight',8);assert s['x']==f['x'] and s['y']==f['y'] and s['ticks']==f['ticks'];page.locator('#play-pause').click()
  wall=None
  for i,a in enumerate(trace[:-1]):
   for dv,key in dirs.items():
    if m[a['y']+dv[1]][a['x']+dv[0]]=='#':wall=(i,key);break
   if wall:break
  assert wall
  start(page);run_path(page,trace,wall[0]);pre=state(page);blocked=press(page,wall[1],16);assert (pre['cx'],pre['cy'])==(blocked['cx'],blocked['cy']);assert not blocked['overlap']
  start(page);actual=run_path(page,trace);s=state(page)
  assert s['finish'] and s['finish']['venceu'] and s['coins']==2, s
  assert sum(1 for x in s['log'] if x['ev']=='moeda')==2
  page.wait_for_timeout(1100);assert page.locator('#play-status').inner_text().startswith('Vit')
  page.screenshot(path=str(root/f'{label}-vitoria.png'))
  result={'victory':s['finish'],'nativeTicks':s['ticks'],'actualPathCells':actual,'collisionPrevented':True,'pickupEvents':2,'pausePreventedMotion':True,'status':page.locator('#play-status').inner_text()}
  start(page);fresh=state(page);assert fresh['coins']==0 and fresh['finish'] is None;page.locator('#play-stop').click();assert page.evaluate('window.PLAYER_GAME===null') and page.locator('#play-status').inner_text()=='Parado'
  result.update(restartClearedInventory=True,stopReleasedGame=True,errors=errors);assert not errors,errors;out[label]=result;page.close()
 (root/'r8-browser-proof.json').write_text(json.dumps({'realEdge':True,'keyboardEvents':True,'fixedStepManualClock':True,'networkBlocked':True,'arms':out},indent=2),encoding='utf-8')
 ctx.close();print('R8 real native exported browser tests passed',[(k,v['victory']) for k,v in out.items()])


