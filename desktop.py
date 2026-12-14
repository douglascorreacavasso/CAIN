"""CAIN Lab v0.4.3: janela desktop, servidor loopback e encerramento protegido."""
import sys
import threading
import time
import json
import urllib.request
from http.server import ThreadingHTTPServer
import server

URL = server.LAB_URL

def verify_startup(base='http://127.0.0.1:8765'):
    """Do not show a storefront or unrelated service in the desktop window."""
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(base+'/api/health', timeout=5) as response:
        health = json.load(response)
    if health != {'service':'CAIN_Lab','version':'0.4.3','entry':'/lab.html'}:
        raise RuntimeError('Servidor CAIN incorreto; feche versões antigas e tente novamente.')
    with opener.open(base+'/lab.html?v=043', timeout=5) as response:
        page = response.read(100000).decode('utf-8')
    if 'id="world"' not in page or 'id="run"' not in page or 'app.js?v=043' not in page:
        raise RuntimeError('Interface do laboratório ausente ou incorreta. Extraia o pacote completo.')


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
    http = ThreadingHTTPServer(('127.0.0.1', 8765), server.Handler)
    thread = None
    try:
        server.configure_data()
        thread = threading.Thread(target=http.serve_forever, daemon=True)
        thread.start()
        verify_startup()
        webview.settings['ALLOW_DOWNLOADS'] = True
        window = webview.create_window('CAIN Lab — Laboratório Criativo', URL, width=1440, height=900, min_size=(960, 640))
        guard = CloseGuard(window)
        window.events.closing += guard.request
        webview.start(gui='edgechromium' if sys.platform == 'win32' else None, debug=False)
    finally:
        if thread is not None:
            http.shutdown()
            thread.join()
        http.server_close()

if __name__ == '__main__':
    main()
