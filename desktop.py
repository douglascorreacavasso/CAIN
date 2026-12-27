"""CAIN Lab v0.6.12: janela desktop, servidor loopback e encerramento protegido."""
# Janela do Windows • infraestrutura Codex, 27/12/2026
def janela_desktop(win):
    """Windows. Reutiliza o cabeçalho do aplicativo, sem título duplicado."""
    import sys
    if sys.platform != 'win32' or not hasattr(win.events, 'before_show'):
        return win

    def comando_janela_v2(action):
        import ctypes as c
        from ctypes import wintypes as w
        u = c.WinDLL('user32')
        h = w.HWND(win.native.Handle.ToInt64())
        if action in ('min', 'max', 'close'):
            cmd = {'min':0xf020,'max':0xf120 if u.IsZoomed(h) else 0xf030,'close':0xf060}
            u.PostMessageW(h, 0x112, cmd[action], 0)
        elif action == 'move':
            u.PostMessageW(h, 0xA1, 2, 0)
        elif win.resizable and not u.IsZoomed(h):
            hit = {'w':10,'e':11,'n':12,'nw':13,'ne':14,'s':15,'sw':16,'se':17}
            if action in hit:
                u.PostMessageW(h, 0xA1, hit[action], 0)

    attached = False
    def attach():
        nonlocal attached
        if attached:
            return
        from System.Drawing import Region
        from System.Drawing.Drawing2D import GraphicsPath
        from System.Windows.Forms import FormWindowState, FormBorderStyle, Screen
        form = win.native
        def resize(*args):
            if form.IsDisposed or form.WindowState == FormWindowState.Minimized:
                return
            w, h = int(form.Width), int(form.Height)
            if min(w, h) < 64:
                return
            if form.WindowState == FormWindowState.Maximized:
                form.Region = None
                return
            r = min(30, round(14 * int(getattr(form, 'DeviceDpi', 96)) / 96))
            shape = GraphicsPath()
            try:
                shape.AddArc(0, 0, 2*r, 2*r, 180, 90)
                shape.AddArc(w-2*r, 0, 2*r, 2*r, 270, 90)
                shape.AddLine(w, r, w, h)
                shape.AddLine(w, h, 0, h)
                shape.CloseFigure()
                form.Region = Region(shape)
            finally:
                shape.Dispose()
        def monitor(*args):
            if form.WindowState == FormWindowState.Normal:
                form.MaximizedBounds = Screen.FromControl(form).WorkingArea
        form.FormBorderStyle = getattr(FormBorderStyle, 'None')
        attached = True
        form.Resize += resize
        form.LocationChanged += monitor
        monitor()
        resize()

    def loaded():
        if not win.evaluate_js(r"""
(() => {
 if (document.getElementById('desktop-controls-v2')) return true;
 const api = window.pywebview?.api;
 if (!api?.comando_janela_v2) return false;
 const send = action => api.comando_janela_v2(action);
 const box = document.createElement('div');
 box.id = 'desktop-controls-v2';
 box.setAttribute('role','group');
 box.setAttribute('aria-label','Janela');
 box.style.cssText='display:flex;align-items:center;gap:4px;position:fixed;right:10px;top:8px;z-index:2147483646;color:#fff;user-select:none';
 const grip=document.createElement('span');
 grip.textContent='⠿';
 grip.title='Arrastar janela';
 grip.style.cssText='cursor:move;font:20px/28px Segoe UI Symbol,sans-serif;padding:0 4px;color:inherit';
 box.append(grip);
 for (const [act,icon,label] of [['min','−','Minimizar'],['max','□','Maximizar ou restaurar'],['close','×','Fechar']]) {
   const b=document.createElement('button');
   b.type='button'; b.title=label; b.setAttribute('aria-label',label);
   b.textContent=icon;
   b.style.cssText='all:initial;box-sizing:border-box;display:grid;place-items:center;width:30px;height:30px;cursor:pointer;font:16px/1 Segoe UI,sans-serif;color:inherit;border:1px solid #8886;border-radius:8px;background:#8882';
   b.onmouseenter=()=>b.style.background=act==='close'?'#c03232':'#8885';
   b.onmouseleave=()=>b.style.background='#8882';
   b.onfocus=()=>b.style.outline='2px solid currentColor';
   b.onblur=()=>b.style.outline='';
   b.onclick=e=>{e.stopPropagation();send(act)};
   box.append(b);
 }
 document.body.append(box);
 let head;
 function sync(){
   const next=document.querySelector('header') || document.querySelector('header,.topbar,.topo,.top,.titulo');
   if(next && next!==head){
     head=next;
     head.style.setProperty('padding-right','148px','important');
     head.style.setProperty('box-sizing','border-box','important');
     if(getComputedStyle(head).display==='flex') head.style.flexWrap='wrap';
   }
   const bounds=head?.getBoundingClientRect();
   box.style.top=(bounds && bounds.top>=-1 && bounds.top<32 ? Math.max(5,bounds.top+(Math.min(62,bounds.height)-30)/2):7)+'px';
   box.style.color=head?getComputedStyle(head).color:'white';
   box.style.background=(!bounds || bounds.bottom<34 || bounds.top>32)?'#202329':'transparent';
   if(box.style.background==='#202329'||box.style.background==='rgb(32, 35, 41)') box.style.color='white';
   box.style.borderRadius='8px';
   box.hidden=!!document.fullscreenElement;
   box.style.display=box.hidden?'none':'flex';
 }
 sync();
 window.addEventListener('resize',sync);
 document.addEventListener('fullscreenchange',sync);
 window.addEventListener('scroll',sync,{passive:true});
 new MutationObserver(()=>{if(!head?.isConnected)sync();if(!box.isConnected)document.body.append(box)}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('mousedown',e=>{
   if(e.button!==0 || e.target.closest('button,input,textarea,a,select,[role=button],[onclick],[contenteditable],label,canvas,svg,.chip,[data-action]'))return;
   if(e.target===grip || e.target===head || (head?.contains(e.target)&&e.target.matches('h1,h2,.brand,.marca,strong,small'))){
     e.preventDefault();send(e.detail===2?'max':'move');
   }
 });
 for(const [edge,style] of Object.entries({n:'top:0;left:6px;right:6px;height:4px',s:'bottom:0;left:6px;right:6px;height:4px',w:'left:0;top:6px;bottom:6px;width:4px',e:'right:0;top:6px;bottom:6px;width:4px',sw:'left:0;bottom:0',se:'right:0;bottom:0',nw:'left:0;top:0',ne:'right:0;top:0'})){
   const el=document.createElement('div');
   el.style.cssText='position:fixed;z-index:2147483647;cursor:'+edge+'-resize;'+style+(edge.length===2?';width:9px;height:9px':'');
   el.onmousedown=e=>{if(!e.button){e.preventDefault();send(edge)}};
   document.body.append(el);
 }
 return true;
})()

"""):
            return
        from System import Action
        win.native.Invoke(Action(attach))

    win.expose(comando_janela_v2)
    win.events.loaded += loaded
    return win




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
