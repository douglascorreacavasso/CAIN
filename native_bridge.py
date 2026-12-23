"""CAIN desktop transport: direct Python calls, no loopback HTTP server."""
import json
import re
import server

def reply(data,status=200):
    return {'status':status,'data':data}

class NativeBridge:
    def request(self,path,method='GET',body=''):
        if method=='GET' and path in ('/api/session','/api/previous','/api/models'):
            try:
                if path=='/api/models':
                    try:
                        models=server.ollama('/api/tags',timeout=3).get('models',[])
                        return reply({'models':[m['name'] for m in models if isinstance(m.get('name'),str)]})
                    except Exception:
                        return reply({'models':[],'error':'Ollama local indisponível'})
                return reply({'session':server.read_session(path=='/api/previous')})
            except Exception as exc:
                return reply({'error':str(exc)[:180]},500)
        if method!='POST' or path not in ('/api/save','/api/chat','/api/create','/api/vision','/api/archive'):
            return reply({'error':'Operação não permitida'},403)
        limit=server.MAX_SAVE if path=='/api/save' else server.MAX_BODY
        if not isinstance(body,str) or not 0<len(body.encode('utf-8'))<=limit:
            return reply({'error':'Tamanho inválido'},413)
        try:
            data=json.loads(body)
            if path=='/api/save':
                archive=server.save_session(data)
                return reply({'saved':True,'archive':archive})
            if path=='/api/archive':return reply(server.cognitive_store.query(server.DATA,data))
            return server.model_request(path,data)
        except Exception as exc:
            return reply({'error':str(exc)[:180]},500 if path=='/api/save' else 502)

def build_html():
    """Embed only trusted application assets; no external network is needed."""
    root=server.ROOT
    html=(root/'lab.html').read_text(encoding='utf-8')
    def asset(name):
        return (root/name).read_text(encoding='utf-8')
    def script(text):
        return '<script>'+re.sub(r'</script',lambda _:r'<\/script',text,flags=re.I)+'</script>'
    worker=asset('core.js')+'\n'+asset('brain.js')+'\n'+asset('train.js').replace("importScripts('core.js','brain.js');",'',1)
    worker_json=json.dumps(worker,ensure_ascii=True).replace('<',r'\u003c')
    transport=asset('native_transport.js')+'\nwindow.CAIN_WORKER_URL=URL.createObjectURL(new Blob(['+worker_json+'],{type:"text/javascript"}));'
    html,count=re.subn(r'<link rel="stylesheet" href="style\.css[^"]*">',lambda _:'<style>'+asset('style.css')+'</style>',html)
    if count!=1:raise RuntimeError('CSS do laboratório não localizado')
    html,count=re.subn(r'<script src="(core\.js|brain\.js|app\.js|imagination\.js|imagination_ui\.js|imagination_niches\.js|imagination_repertoire\.js)(?:\?[^"]*)?"></script>',lambda m:script(asset(m[1])),html)
    if count!=7:raise RuntimeError('Scripts do laboratório não localizados')
    html=html.replace('<head>','<head>'+script(transport),1)
    if 'id="world"' not in html or 'id="run"' not in html:
        raise RuntimeError('Interface do laboratório incompleta')
    return html
