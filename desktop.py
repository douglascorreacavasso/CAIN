"""CAIN Lab v0.6.12: janela desktop, servidor loopback e encerramento protegido."""
# Janela do Windows • infraestrutura Codex, 27/12/2026
"""Moldura Windows para a janela principal. Mantém cliente, eventos e menu do sistema."""
def janela_desktop(app):
    import sys
    if sys.platform != "win32":
        return app
    if hasattr(app, "winfo_id"):
        def attach():
            import ctypes as c
            root = c.windll.user32.GetAncestor(app.winfo_id(), 2)
            if root:
                _moldura_windows(root, app)
        app.bind("<Map>", lambda e: attach() if e.widget is app else None, add="+")
        app.after(60, attach)
    elif hasattr(app.events, "before_show"):
        def attach():
            if hasattr(app.native, "Handle"):
                _moldura_windows(int(app.native.Handle.ToInt64()), app)
        app.events.before_show += attach
    return app


def _moldura_windows(hwnd, owner):
    import ctypes as c
    from ctypes import wintypes as w
    import logging
    if getattr(owner, "_desktop_frame_hwnd", None) == hwnd:
        return
    u, g, cc = (c.WinDLL(x) for x in ("user32", "gdi32", "comctl32"))
    ptr, num, uint, rect = c.c_void_p, c.c_ssize_t, c.c_size_t, w.RECT
    callback = c.WINFUNCTYPE(num, ptr, w.UINT, uint, num, uint, uint)
    def api(lib, name, out, *types):
        fn = getattr(lib, name)
        fn.restype, fn.argtypes = out, types
        return fn
    forward = api(cc, "DefSubclassProc", num, ptr, w.UINT, uint, num)
    install = api(cc, "SetWindowSubclass", w.BOOL, ptr, callback, uint, uint)
    remove = api(cc, "RemoveWindowSubclass", w.BOOL, ptr, callback, uint)
    region = api(u, "SetWindowRgn", c.c_int, ptr, ptr, w.BOOL)
    rounded = api(g, "CreateRoundRectRgn", ptr, *([c.c_int] * 6))
    box = api(g, "CreateRectRgn", ptr, *([c.c_int] * 4))
    union = api(g, "CombineRgn", c.c_int, ptr, ptr, ptr, c.c_int)
    delete = api(g, "DeleteObject", w.BOOL, ptr)
    zoom = api(u, "IsZoomed", w.BOOL, ptr)
    iconic = api(u, "IsIconic", w.BOOL, ptr)
    bounds = api(u, "GetWindowRect", w.BOOL, ptr, c.POINTER(rect))
    dc_for = api(u, "GetWindowDC", ptr, ptr)
    release = api(u, "ReleaseDC", c.c_int, ptr, ptr)
    paint = api(u, "FillRect", c.c_int, ptr, c.POINTER(rect), ptr)
    brush = api(g, "CreateSolidBrush", ptr, w.DWORD)
    font = api(g, "GetStockObject", ptr, c.c_int)
    select = api(g, "SelectObject", ptr, ptr, ptr)
    text = api(u, "DrawTextW", c.c_int, ptr, w.LPCWSTR, c.c_int, c.POINTER(rect), w.UINT)
    color = api(g, "SetTextColor", w.DWORD, ptr, w.DWORD)
    mode = api(g, "SetBkMode", c.c_int, ptr, c.c_int)
    title = api(u, "GetWindowTextW", c.c_int, ptr, w.LPWSTR, c.c_int)
    post = api(u, "PostMessageW", w.BOOL, ptr, w.UINT, uint, num)
    style = api(u, "GetWindowLongW", w.LONG, ptr, c.c_int)
    position = api(u, "SetWindowPos", w.BOOL, ptr, ptr, *([c.c_int] * 5))
    dpi = api(u, "GetDpiForWindow", w.UINT, ptr) if hasattr(u, "GetDpiForWindow") else lambda h: 96
    adjust = api(u, "AdjustWindowRectExForDpi", w.BOOL, c.POINTER(rect), w.DWORD, w.BOOL, w.DWORD, w.UINT) if hasattr(u, "AdjustWindowRectExForDpi") else None
    classic = api(u, "AdjustWindowRectEx", w.BOOL, c.POINTER(rect), w.DWORD, w.BOOL, w.DWORD)
    last = None

    def frame(h, msg, wp, lp, ident, data):
        nonlocal last
        try:
            if msg == 0x82:  # WM_NCDESTROY
                remove(h, proc, ident)
            elif msg in (0x83, 5, 0x85, 0x86, 0x84, 0xa1, 0xae, 0xaf):
                flags = style(h, -16)
                if flags & 0xc00000 != 0xc00000 or iconic(h) or u.GetMenu(w.HWND(h)):
                    return forward(h, msg, wp, lp)
                scale = (dpi(h) or 96) / 96
                full = bool(zoom(h))
                edge = round((8 if full else 3) * scale)
                bar, button, radius = round(27*scale), round(42*scale), round(14*scale)
                # Preserve native client margins. WinForms uses these to recover RestoreBounds.
                if not full:
                    margins = rect()
                    args = (c.byref(margins), flags, False, style(h, -20))
                    valid = adjust(*args, dpi(h) or 96) if adjust else classic(*args)
                    if valid and margins.right > 0 and -margins.top > margins.right:
                        edge = margins.right
                        bar = -margins.top - edge
                if msg == 0x83 and lp:  # WM_NCCALCSIZE
                    r = c.cast(lp, c.POINTER(rect)).contents
                    r.left += edge
                    r.right -= edge
                    r.top += edge + bar
                    r.bottom -= edge
                    return 0
                r = rect()
                bounds(h, c.byref(r))
                width, height = r.right-r.left, r.bottom-r.top
                if msg == 5 and width > 60 and height > 60:
                    key = (width, height, full, radius)
                    if last != key:
                        last = key
                        if full:
                            region(h, None, True)
                        else:
                            top = rounded(0, 0, width+1, height+1, radius*2, radius*2)
                            bottom = box(0, radius, width, height)
                            if top and bottom and union(top, top, bottom, 2) and region(h, top, True):
                                top = None  # Windows owns the region after success.
                            if top:
                                delete(top)
                            if bottom:
                                delete(bottom)
                elif msg in (0x85, 0x86, 0xae, 0xaf):
                    dc = dc_for(h)
                    if dc:
                        bg = brush(0x261a10)
                        old = select(dc, font(17))
                        try:
                            for band in ((0,0,width,edge+bar),(0,edge+bar,edge,height),
                                         (width-edge,edge+bar,width,height),(edge,height-edge,width-edge,height)):
                                paint(dc, c.byref(rect(*band)), bg)
                            mode(dc, 1)
                            color(dc, 0xefe5da)
                            caption = c.create_unicode_buffer(300)
                            title(h, caption, len(caption))
                            right = width-edge
                            text(dc, caption.value, -1, c.byref(rect(radius,edge,right-3*button,edge+bar)), 0x8824)
                            for i, label in enumerate(("×", "❐" if full else "□", "–")):
                                x = right-(i+1)*button
                                text(dc, label, -1, c.byref(rect(x,edge,x+button,edge+bar)), 0x25)
                        finally:
                            select(dc, old)
                            delete(bg)
                            release(h, dc)
                    return 1 if msg == 0x86 else 0
                elif msg == 0x84:  # WM_NCHITTEST
                    x, y = c.c_short(lp).value-r.left, c.c_short(lp >> 16).value-r.top
                    if not full and flags & 0x40000:
                        side = -1 if x < edge else 1 if x >= width-edge else 0
                        if y < edge:
                            return 13 if side < 0 else 14 if side > 0 else 12
                        if y >= height-edge:
                            return 16 if side < 0 else 17 if side > 0 else 15
                        if side:
                            return 10 if side < 0 else 11
                    if y < edge + bar:
                        slot = (width-edge-1-x) // button
                        if slot == 0:
                            return 20
                        if slot == 1 and flags & 0x10000:
                            return 9
                        if slot == 2 and flags & 0x20000:
                            return 8
                        return 2
                    return 1
                elif msg == 0xa1 and wp in (8,9,20):
                    post(h, 0x112, {8:0xf020, 9:0xf120 if full else 0xf030, 20:0xf060}[wp], 0)
                    return 0
        except Exception:
            logging.exception("Falha na moldura da janela")
        return forward(h, msg, wp, lp)

    proc = callback(frame)
    if install(hwnd, proc, 311, 0):
        owner._desktop_frame_ref = proc
        owner._desktop_frame_hwnd = hwnd
        position(hwnd, None, 0, 0, 0, 0, 0x37)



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
        if 'id="world"' not in page or 'id="run"' not in page or 'app.js?v=0612' not in page:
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
            window=janela_desktop(webview.create_window('CAIN Lab — Laboratório Criativo',url,width=1440,height=900,min_size=(960,640)))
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
        window=janela_desktop(webview.create_window('CAIN Lab — Laboratório Criativo',html=html,js_api=native_bridge.NativeBridge(),width=1440,height=900,min_size=(960,640)))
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
