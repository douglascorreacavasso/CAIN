"""CAIN Lab v0.4.4: janela desktop, servidor loopback e encerramento protegido."""
import sys
import threading
import time
import json
import urllib.request
import server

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
        if 'id="world"' not in page or 'id="run"' not in page or 'app.js?v=044' not in page:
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


def main():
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

if __name__ == '__main__':
    main()
