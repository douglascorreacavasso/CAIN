"""Independent local historical graph index. No model calls or code execution."""
import json
import math
import re
import sqlite3
from contextlib import contextmanager

KEY = re.compile(r'[a-f0-9]{32}')

@contextmanager
def connect(directory):
    directory.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(directory / 'cognitive.sqlite3', timeout=15)
    try:
        db.execute('PRAGMA journal_mode=WAL')
        db.execute('PRAGMA synchronous=FULL')
        db.executescript("""
        CREATE TABLE IF NOT EXISTS timelines (
          timeline TEXT NOT NULL, agent INTEGER NOT NULL, name TEXT NOT NULL,
          saved TEXT NOT NULL, PRIMARY KEY(timeline,agent));
        CREATE TABLE IF NOT EXISTS knowledge (
          timeline TEXT NOT NULL, agent INTEGER NOT NULL, kind TEXT NOT NULL,
          id TEXT NOT NULL, label TEXT NOT NULL, payload TEXT NOT NULL,
          PRIMARY KEY(timeline,agent,kind,id));
        """)
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

def index_session(directory, session):
    timeline = session.get('archiveTimeline')
    if not isinstance(timeline, str) or not KEY.fullmatch(timeline):
        return {'indexed':False,'reason':'Sessão sem identificador de arquivo'}
    with connect(directory) as db:
        count = 0
        for agent in session['agents']:
            if not isinstance(agent, dict):
                continue
            aid = agent.get('id')
            if type(aid) is not int or not 1 <= aid <= 2**53-1:
                continue
            brain = (agent.get('state') or {}).get('brain') or {}
            if not isinstance(brain, dict):
                continue
            db.execute("""INSERT INTO timelines VALUES(?,?,?,?)
                ON CONFLICT(timeline,agent) DO UPDATE SET name=excluded.name,saved=excluded.saved""",
                (timeline,aid,str(agent.get('name','CAIN'))[:160],str(session.get('savedAt',''))[:80]))
            for kind, keys in [('node',('coldNodes','nodes')),('edge',('coldEdges','edges'))]:
                merged = {}
                for key in keys:
                    values = brain.get(key,{})
                    if isinstance(values,dict):
                        merged.update(values)
                rows = []
                for ident,item in merged.items():
                    if not isinstance(ident,str) or len(ident)>1000 or not isinstance(item,dict):
                        continue
                    label = item.get('label',ident) if kind=='node' else item.get('type',ident)
                    rows.append((timeline,aid,kind,ident,str(label)[:200],json.dumps(item,ensure_ascii=False,allow_nan=False,sort_keys=True,separators=(',',':'))))
                db.executemany("""INSERT INTO knowledge VALUES(?,?,?,?,?,?)
                    ON CONFLICT(timeline,agent,kind,id) DO UPDATE SET label=excluded.label,payload=excluded.payload
                    WHERE knowledge.payload<>excluded.payload OR knowledge.label<>excluded.label""",rows)
                count += len(rows)
        return {'indexed':True,'records':count}

def query(directory, request):
    if not isinstance(request,dict):
        raise ValueError('Consulta inválida')
    with connect(directory) as db:
        if request.get('action')=='catalog':
            rows=db.execute("""SELECT timeline,agent,name,saved FROM timelines ORDER BY saved DESC,timeline,agent LIMIT 1000""").fetchall()
            return {'timelines':[dict(zip(('timeline','agent','name','saved'),r)) for r in rows]}
        timeline,agent,kind=request.get('timeline'),request.get('agent'),request.get('kind','node')
        if not isinstance(timeline,str) or not KEY.fullmatch(timeline) or type(agent) is not int or not 1<=agent<=2**53-1 or kind not in ('node','edge'):
            raise ValueError('Entidade ou tipo inválido')
        if request.get('action')=='recall':
            source=request.get('source')
            if not isinstance(source,str) or not re.fullmatch(r'input:[a-zA-Z0-9_-]{0,80}',source):
                raise ValueError('Estímulo inválido')
            modes=('constellation','orbit','architecture','swarm','fracture','garden','rhythm','sculpture')
            keys=[source+'|inspirou|mode:'+m for m in modes]
            rows=db.execute("SELECT id,payload FROM knowledge WHERE timeline=? AND agent=? AND kind='edge' AND id IN (?,?,?,?,?,?,?,?)",(timeline,agent,*keys)).fetchall()
            associations=[]
            for ident,payload in rows:
                item=json.loads(payload)
                mode=modes[keys.index(ident)]
                weight=item.get('weight')
                if item.get('a')!=source or item.get('b')!='mode:'+mode or item.get('type')!='inspirou' or type(weight) not in (int,float) or not math.isfinite(weight):
                    continue
                associations.append({'mode':mode,'weight':max(-100,min(100,weight))})
            return {'source':source,'associations':associations}
        term=request.get('term','')
        offset=request.get('offset',0)
        if not isinstance(term,str) or len(term)>160 or type(offset) is not int or not 0<=offset<=10_000_000:
            raise ValueError('Filtro inválido')
        pattern='%'+term.replace('!','!!').replace('%','!%').replace('_','!_')+'%'
        args=(timeline,agent,kind,pattern,pattern)
        where="timeline=? AND agent=? AND kind=? AND (label LIKE ? ESCAPE '!' OR id LIKE ? ESCAPE '!')"
        total=db.execute('SELECT COUNT(*) FROM knowledge WHERE '+where,args).fetchone()[0]
        rows=db.execute('SELECT id,label,payload FROM knowledge WHERE '+where+' ORDER BY id LIMIT 50 OFFSET ?',(*args,offset)).fetchall()
        return {'total':total,'offset':offset,'items':[{'id':i,'label':l,'data':json.loads(p)} for i,l,p in rows]}
