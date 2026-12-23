"""Actual Edge DOM/canvas pilot smoke; all API endpoints mocked in-memory."""
import os, json, pathlib, re, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).parent
OUT=pathlib.Path(os.environ["CAIN_PROOF"])
PROFILE=OUT/"edge-profile"
html=(ROOT/"lab.html").read_text(encoding="utf-8")
html=re.sub(r'<link rel="stylesheet" href="style.css[^"]*">',lambda _: '<style>'+(ROOT/"style.css").read_text(encoding="utf-8")+'</style>',html)
html=re.sub(r'<script src="([^"?]+)(?:\?[^"]+)?"></script>',lambda m:'<script>'+(ROOT/m[1]).read_text(encoding="utf-8")+'</script>',html)
fixture="""<script>window.saved=null;window.fetch=async (path, options={})=>{let result=path==='/api/models'?{models:[]}:path==='/api/save'?(window.saved=JSON.parse(options.body),{saved:true}):{session:null};return new Response(JSON.stringify(result),{status:200});};</script>"""
html=html.replace("<head>","<head>"+fixture,1)
with sync_playwright() as p:
    context=p.chromium.launch_persistent_context(str(PROFILE),executable_path=os.environ["EDGE_PATH"],headless=True,chromium_sandbox=True,viewport={"width":1440,"height":900},accept_downloads=True,downloads_path=str(OUT),args=["--disable-gpu","--disable-background-networking","--disable-component-update","--no-first-run"])
    context.route("**/*",lambda route:route.abort())
    page=context.pages[0];errors=[];page.on("pageerror",lambda error:errors.append(str(error)))
    page.set_content(html,wait_until="domcontentloaded")
    page.wait_for_function('document.getElementById("run").disabled===false && document.getElementById("status").textContent==="EM PAUSA"',timeout=15000)
    assert not page.locator("#lab-imagine-dialog").evaluate("(d)=>d.open")
    before=page.locator("#cycles").text_content(),page.locator("#objects").text_content()
    page.click("#im-open");assert page.locator("#lab-imagine-dialog").evaluate("(d)=>d.open")
    page.click("#im-generate");assert "PCM" in page.locator("#im-audio").text_content()
    page.screenshot(path=str(OUT/"imaginacao.png"))
    page.click("#im-run");assert page.locator("#im-test").is_visible();assert page.locator("#im-metrics tr").count()==8
    assert "24 propostas" in page.locator("#im-status").text_content()
    page.screenshot(path=str(OUT/"experimentacao.png"))
    assert not page.locator("#im-preview-c").is_visible()
    page.click("#im-tab-imagine");page.click("#im-run-niches");assert page.locator("#im-preview-c").is_visible();assert page.locator("#im-head-c").is_visible();assert "36 propostas" in page.locator("#im-status").text_content()
    page.screenshot(path=str(OUT/"nichos-abc.png"))
    page.click("#im-tab-critique");assert page.locator("#im-critique").is_visible();assert page.locator("#im-rejections li").count()>0;assert page.locator("#im-niche-archive").is_visible()
    page.screenshot(path=str(OUT/"critica.png"))
    with page.expect_download() as download:
        page.click("#im-export")
    d=download.value;target=OUT/"ui-export.json";d.save_as(str(target));doc=json.loads(target.read_text(encoding="utf-8"))
    assert doc["schema"]=="cain-lab-imagination-niches/1" and doc["arms"]["A"]["attempts"]==doc["arms"]["B"]["attempts"]==doc["arms"]["C"]["attempts"]==12
    assert (page.locator("#cycles").text_content(),page.locator("#objects").text_content())==before
    page.click("#im-close");assert not page.locator("#lab-imagine-dialog").evaluate("(d)=>d.open")
    page.click("#more");page.wait_for_function('document.querySelector("#cycles").textContent==="1"',timeout=10000)
    assert not errors,errors
    receipt={"schema":"cain-lab-imagination-ui/1","browser":"Microsoft Edge headless","api":"in-memory synthetic fixture only","checks":{"default_closed":True,"donor_preview":True,"three_tabs":True,"native_ab_24":True,"native_abc_36":True,"niche_archive_visible":True,"metrics_rows":8,"rejections":True,"export_json":True,"live_unchanged":True,"default_more_after_close":True,"js_errors":errors},"screens":["imaginacao.png","experimentacao.png","critica.png","nichos-abc.png"]}
    (OUT/"ui-proof.json").write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(receipt));context.close()
