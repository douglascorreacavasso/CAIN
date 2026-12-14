"""Real Chromium DOM regression, with in-memory HTTP fixtures (no real Ollama). Optional: pip install playwright."""
import pathlib, re, base64, json, struct, zlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).parent
html=(ROOT/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="style.css[^" ]*">',lambda _: '<style>'+(ROOT/'style.css').read_text()+'</style>',html)
html=re.sub(r'<script src="([^"?]+)(?:\?[^" ]+)?"></script>',lambda m:'<script>'+ (ROOT/m[1]).read_text()+'</script>',html)
fixture='''<script>window.saved=null;window.fetch=async (path, options={})=>{let result=path==='/api/models'?{models:[]}:path==='/api/save'?(window.saved=JSON.parse(options.body),{saved:true}):{session:null};return new Response(JSON.stringify(result),{status:200});};</script>'''
html=html.replace('<head>','<head>'+fixture)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    page.set_content(html)
    page.wait_for_function('document.getElementById("run").disabled===false && document.getElementById("status").textContent==="EM PAUSA"')
    page.fill('#chattext','oi');page.click('#sendchat');page.wait_for_function('document.querySelector("#chatlog").textContent.includes("OI!")')
    # Seeded tiny PNG; set image processing even where crypto.subtle is unavailable in set_content.
    def chunk(k,v): return struct.pack('>I',len(v))+k+v+struct.pack('>I',zlib.crc32(k+v)&0xffffffff)
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',2,2,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b'\x00\xff\x00\x00\x00\xff\x00\x00\x00\x00\xff\xff\xff\x00'))+chunk(b'IEND',b'')
    page.evaluate('''()=>{if(!crypto.subtle)Object.defineProperty(crypto,'subtle',{value:{digest:async()=>new Uint8Array(32).buffer}})}''')
    page.locator('#files').set_input_files({'name':'foto.png','mimeType':'image/png','buffer':png})
    page.wait_for_function('document.querySelector("#receipts").textContent.includes("foto.png")');page.wait_for_function('document.querySelector(".receipt-thumb")?.naturalWidth>0')
    page.wait_for_function('document.querySelector("#receipts").textContent.match(/UTILIZADO|IGNORADO/)')
    page.fill('#stimulus','flor');page.click('#sendstim');page.wait_for_function('document.querySelector("#receipts").textContent.includes("flor")')
    page.wait_for_function('document.querySelector("#cycles").textContent==="2"')
    page.locator('#receipts button').first.click();assert page.locator('#worldresult').text_content().startswith('Revisão:');page.click('#returnlive')
    page.click('#viewlast');assert page.locator('#worldresult').text_content().startswith('Revisão:');page.click('#returnlive')
    page.click('#more');page.wait_for_function('document.querySelector("#cycles").textContent==="3"');page.click('#like')
    page.click('#fork');assert page.locator('#agent option').count()==2
    page.click('#run');page.wait_for_function('document.querySelector("#status").textContent==="EXPLORAÇÃO LIVRE"');page.click('#stop');assert page.locator('#run').is_enabled();assert page.locator('#sendstim').is_enabled()
    page.click('#d2');page.click('#d3');page.click('#zoomin');page.click('[data-view="top"]');page.click('#home')
    page.wait_for_function('document.querySelector("#save").disabled===false');page.click('#save');page.wait_for_function('window.saved && window.saved.agents.length===2');assert page.evaluate('window.saved.receipts.length')==2;assert page.evaluate('window.saved.agents[0].state.inputs.find(a=>a.name==="foto.png").cells.length')==36;assert page.evaluate('window.saved.agents[0].state.brain.recipeStats!==undefined');assert page.evaluate('window.saved.receipts.every(r=>r.history.length>=2&&r.result)')
    assert not errors,errors
    print('UI: chat, foto, ideia, decisões, MAIS, feedback, descendente, pausa, câmera, gravação fixture — OK')
    page.select_option('#agent','1');page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(200);page.screenshot(path='/mnt/data/CAIN_Lab_v040_interface.png',full_page=False)
    browser.close()
