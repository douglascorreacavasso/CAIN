"""Real Edge in isolated temporary profile; network blocked; demo synthetic fixture."""
import os,json,pathlib,re
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).parent
OUT=pathlib.Path(os.environ["CAIN_PROOF"]);OUT.mkdir(parents=True,exist_ok=True)
html=(ROOT/"lab.html").read_text(encoding="utf-8")
html=re.sub(r'<link rel="stylesheet" href="style.css[^"]*">',lambda _: '<style>'+(ROOT/"style.css").read_text(encoding="utf-8")+'</style>',html)
html=re.sub(r'<script src="([^"?]+)(?:\?[^"]+)?"></script>',lambda m:'<script>'+(ROOT/m[1]).read_text(encoding="utf-8")+'</script>',html)
fixture="""<script>window.saved=null;window.fetch=async (path, options={})=>{let result=path==='/api/models'?{models:[]}:path==='/api/save'?(window.saved=JSON.parse(options.body),{saved:true}):{session:null};return new Response(JSON.stringify(result),{status:200});};</script>"""
html=html.replace("<head>","<head>"+fixture,1)
with sync_playwright() as p:
 context=p.chromium.launch_persistent_context(str(OUT/"edge-profile"),executable_path=os.environ["EDGE_PATH"],headless=True,chromium_sandbox=True,viewport={"width":1440,"height":900},accept_downloads=True,downloads_path=str(OUT),args=["--disable-gpu","--disable-background-networking","--disable-component-update","--no-first-run"])
 context.route("**/*",lambda route:route.abort())
 page=context.pages[0];errors=[];page.on("pageerror",lambda error:errors.append(str(error)))
 page.set_content(html,wait_until="domcontentloaded")
 page.wait_for_function('document.getElementById("run").disabled===false && document.getElementById("status").textContent==="EM PAUSA"',timeout=15000)
 assert not page.locator("#lab-imagine-dialog").evaluate("(d)=>d.open")
 before=page.locator("#cycles").text_content(),page.locator("#objects").text_content()
 page.click("#im-open")
 page.click("#im-run");assert not page.locator("#im-preview-c").is_visible();assert not page.locator("#im-preview-d").is_visible()
 assert "24 propostas" in page.locator("#im-status").text_content()
 page.click("#im-tab-imagine");page.click("#im-run-niches");assert page.locator("#im-preview-c").is_visible();assert not page.locator("#im-preview-d").is_visible()
 assert "36 propostas" in page.locator("#im-status").text_content()
 page.click("#im-tab-imagine");page.locator("#im-seed").fill("302827");page.click("#im-run-repertoire")
 assert page.locator("#im-preview-d0").is_visible() and page.locator("#im-preview-d").is_visible()
 assert "432 + 60" in page.locator("#im-status").text_content()
 assert page.locator("#im-metrics tr").count()==8 and page.locator("#im-metrics tr").first.locator("td").count()==6
 assert page.locator("#im-r3-gallery .im-card").count()==12
 page.screenshot(path=str(OUT/"r3-comparacao.png"))
 page.locator("#im-r3-gallery-section").scroll_into_view_if_needed()
 page.locator("#im-r3-gallery-section").screenshot(path=str(OUT/"r3-galeria.png"))
 page.click("#im-tab-critique");assert page.locator("#im-r3-details").is_visible()
 assert "abaixo do mínimo" in page.locator("#im-r3-summary").text_content()
 page.click("#im-r3-feedback-abstain");assert "1 avaliação" in page.locator("#im-r3-review").text_content()
 page.screenshot(path=str(OUT/"r3-critica.png"))
 with page.expect_download() as download:
  page.click("#im-export")
 target=OUT/"r3-ui-export.json";download.value.save_as(str(target));doc=json.loads(target.read_text(encoding="utf-8"))
 assert doc["schema"]=="cain-lab-repertoire-report/1";assert all(x["attempts"]==12 for x in doc["arms"].values())
 assert doc["training"]["worlds"]==36 and doc["training"]["proposals"]==432
 assert len(doc["interactiveReview"])==1 and doc["interactiveReview"][0]["action"]=="abstain"
 assert (page.locator("#cycles").text_content(),page.locator("#objects").text_content())==before
 page.click("#im-tab-imagine");page.locator("#im-seed").fill("164003");page.click("#im-run-repertoire")
 assert "Training seed cannot be reused" in page.locator("#im-status").text_content()
 assert page.locator("#im-export").is_disabled()
 page.click("#im-close");assert not page.locator("#lab-imagine-dialog").evaluate("(d)=>d.open")
 page.click("#more");page.wait_for_function('document.querySelector("#cycles").textContent==="1"',timeout=12000)
 assert not errors,errors
 rec={"schema":"cain-lab-r3-ui/1","scope":"Edge local synthetic fixture; mocked API; no external calls; no real human evaluation","defaultClosed":True,"ab":True,"abc":True,"abcD0D":True,"training432":True,"reviewReceiptAbstain":True,"trainingLeakRejected":True,"export":True,"liveNotChanged":True,"defaultMoreAfterClose":True,"errors":errors}
 (OUT/"r3-ui-proof.json").write_text(json.dumps(rec,ensure_ascii=False,indent=2),encoding="utf-8");print(json.dumps(rec));context.close()

