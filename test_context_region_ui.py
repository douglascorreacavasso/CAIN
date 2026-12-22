"""Opt-in/feedback/rollback via Chromium + real loopback CAIN HTTP and temp files."""
import pathlib
import os
import tempfile
import threading
from playwright.sync_api import sync_playwright
import server

with tempfile.TemporaryDirectory() as temp:
    server.DATA = pathlib.Path(temp)
    with server.make_server() as http:
        threading.Thread(target=http.serve_forever, daemon=True).start()
        url = server.server_base(http)
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),args=['--no-sandbox'])
                page=browser.new_page()
                errors=[]
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(url+'/lab.html')
                page.wait_for_function("document.querySelector('#status').textContent==='EM PAUSA'")
                assert not page.locator('#contextregion').is_checked()
                page.check('#regionalbuild')
                page.check('#contextregion')
                page.click('#more')
                page.wait_for_function("document.querySelector('#cycles').textContent==='1'")
                page.click('#like')
                with page.expect_response(lambda r:r.url.endswith('/api/save') and r.ok):
                    page.click('#save')
                session=page.request.get(url+'/api/session').json()['session']
                assert session['settings']['contextregion'] is True
                brain=session['agents'][0]['state']['brain']
                assert brain['contextRegionLearning']['version']==1
                region=session['agents'][0]['state']['last']['audit']['regionPlacement']
                assert region['applied'] and not region['contextLearning']['used']
                page.reload()
                page.wait_for_function("document.querySelector('#status').textContent==='EM PAUSA'")
                assert page.locator('#contextregion').is_checked()
                page.uncheck('#contextregion')
                page.click('#more')
                page.wait_for_function("document.querySelector('#cycles').textContent==='2'")
                with page.expect_response(lambda r:r.url.endswith('/api/save') and r.ok):
                    page.click('#save')
                rolled=page.request.get(url+'/api/session').json()['session']
                assert rolled['settings']['contextregion'] is False
                assert 'contextLearning' not in rolled['agents'][0]['state']['last']['audit']['regionPlacement']
                assert rolled['agents'][0]['state']['brain']['contextRegionLearning']==brain['contextRegionLearning']
                assert not errors,errors
                browser.close()
            print('Chromium + HTTP real: opt-in, abstenção, feedback, salvar, reabrir, rollback e memória preservada — OK')
        finally:
            http.shutdown()

