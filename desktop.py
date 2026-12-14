"""CAIN Lab v0.6.11: janela desktop, servidor loopback e encerramento protegido."""
import sys
import threading
import time
import json
import urllib.request
import server
import native_bridge
import traceback

def verify_startup(http):
    """Validate the exact server just created and return its laboratory URL."""
    base=server.server_base(http)
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(base+'/api/health',timeout=5) as response:
            health=json.load(response)
        if health != {'service':'CAIN_Lab','version':server.VERSION,'entry':'/lab.html','instance':http.instance_id}:
            raise RuntimeError('Identidade do servidor local não confere.')
        url=base+server.LAB_PATH
        with opener.open(url,timeout=5) as response:
            page=response.read(100000).decode('utf-8')
        if 'id="world"' not in page or 'id="run"' not in page or 'app.js?v=0611' not in page:
            raise RuntimeError('Interface do laboratório incorreta. Atualize todos os arquivos.')
        return url
    except (OSError,ValueError) as exc:
        raise RuntimeError(f'Falha de comunicação com o servidor iniciado em {base}: {exc}') from exc


class CloseGuard:
    def __init__(self, window):
        self.window = window
        self.allowed = False
        self.pending = False
        self.lock = threading.Lock()

    def request(self):
        with self.lock:
            if self.allowed:
                return True
            if not self.pending:
                self.pending = True
                threading.Thread(target=self.finish, daemon=True).start()
        return False

    def finish(self):
        try:
            deadline = time.monotonic() + 15
            while time.monotonic() < deadline:
                state = self.window.evaluate_js("typeof window.cainCloseState === 'function' ? window.cainCloseState() : 'loading'")
                if state == 'saved':
                    self.allowed = True
                    self.window.destroy()
                    return
                if state == 'blocked':
                    break
                time.sleep(.3)
        except Exception:
            pass
        try:
            if self.window.create_confirmation_dialog('CAIN Lab — memória', 'Não foi possível confirmar o último salvamento. Fechar mesmo assim? Alterações não gravadas podem ser perdidas.'):
                self.allowed = True
                self.window.destroy()
        finally:
            with self.lock:
                self.pending = False


def http_main():
    import webview
    server.configure_data()
    with server.data_lease(), server.make_server() as http:
        thread=threading.Thread(target=http.serve_forever,daemon=True)
        thread.start()
        try:
            url=verify_startup(http)
            print('Laboratório local verificado:',url,flush=True)
            webview.settings['ALLOW_DOWNLOADS']=True
            window=webview.create_window('CAIN Lab — Laboratório Criativo',url,width=1440,height=900,min_size=(960,640))
            guard=CloseGuard(window)
            window.events.closing+=guard.request
            webview.start(gui='edgechromium' if sys.platform=='win32' else None,debug=False)
        finally:
            http.shutdown()
            thread.join()

def native_main():
    import webview
    server.configure_data()
    with server.data_lease():
        html=native_bridge.build_html()
        print('CAIN',server.VERSION,'— janela nativa, sem servidor HTTP.',flush=True)
        webview.settings['ALLOW_DOWNLOADS']=True
        window=webview.create_window('CAIN Lab — Laboratório Criativo',html=html,js_api=native_bridge.NativeBridge(),width=1440,height=900,min_size=(960,640))
        guard=CloseGuard(window)
        window.events.closing+=guard.request
        webview.start(gui='edgechromium' if sys.platform=='win32' else None,debug=False)

def self_test():
    import tempfile
    from pathlib import Path
    old=server.DATA
    try:
        with tempfile.TemporaryDirectory() as tmp:
            server.DATA=Path(tmp)
            api=native_bridge.NativeBridge()
            session={'version':2,'agents':[{'id':1}]}
            assert api.request('/api/save','POST',json.dumps(session))['status']==200
            assert api.request('/api/session')['data']['session']==session
            assert api.request('/server.py')['status']==403
            html=native_bridge.build_html()
            assert 'id="world"' in html and 'CAIN_WORKER_URL' in html
            print('Diagnóstico: interface, ponte nativa e gravação temporária OK.')
            print('Python:',sys.version)
            try:
                import webview
                print('pywebview:',webview.__file__)
            except Exception as exc:
                print('Falha ao importar pywebview:',exc)
                raise
    finally:
        server.DATA=old

if __name__ == '__main__':
    try:
        if '--self-test' in sys.argv:self_test()
        elif '--http' in sys.argv:http_main()
        else:native_main()
    except Exception:
        traceback.print_exc()
        try:
            import pathlib,os
            logdir=pathlib.Path(os.environ.get('LOCALAPPDATA') or pathlib.Path.home())/'CAIN_Lab'
            logdir.mkdir(parents=True,exist_ok=True)
            log=logdir/'startup.log'
            log.write_text('CAIN '+server.VERSION+'\nPython '+sys.version+'\n'+traceback.format_exc(),encoding='utf-8')
            print('Diagnóstico salvo em:',log,flush=True)
        except Exception:
            pass
        sys.exit(1)
