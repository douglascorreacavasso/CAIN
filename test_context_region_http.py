"""Exercise regional state and rollback through the real CAIN Lab loopback server."""
import json
import pathlib
import subprocess
import tempfile
import threading
from urllib.request import Request, urlopen
import server
from desktop import verify_startup

producer=r"""
const C=require('./core'),B=require('./brain'),s=C.state(),room=C.roomShape({x:8,y:8,z:8});
let d=B.decide(s,C.rng(3));d.auditLive={worldOtherCount:0};
const p=C.procedural(s,d,'rede');
d.regionPlacement=B.chooseContextRegion(s,room,3,p,C.rng(7));
B.commit(s,p,d,'procedural');B.feedback(s,1);
const enabled={version:2,agents:[{id:1,state:s}],settings:{regionalbuild:true,contextregion:true}};
console.log(JSON.stringify(enabled));
d=B.decide(s,C.rng(4));d.auditLive={worldOtherCount:0};
d.regionPlacement=B.chooseRegion(s,room,3,C.rng(7));
B.commit(s,C.procedural(s,d,'ondas'),d,'procedural');
console.log(JSON.stringify({...enabled,settings:{regionalbuild:true,contextregion:false}}));
"""
with tempfile.TemporaryDirectory() as t:
    server.DATA=pathlib.Path(t)
    snapshots=[json.loads(s) for s in subprocess.check_output(["node","-e",producer],text=True).splitlines()]
    with server.make_server() as http:
        threading.Thread(target=http.serve_forever,daemon=True).start()
        base=server.server_base(http)
        def get(path):
            with urlopen(base+path,timeout=10) as r: return json.load(r)
        try:
            assert get('/api/health')['service']=='CAIN_Lab'
            assert verify_startup(http)==base+server.LAB_PATH
            assert 'id="contextregion"' in urlopen(base+'/lab.html',timeout=10).read().decode()
            for snapshot in snapshots:
                request=Request(base+'/api/save',json.dumps(snapshot).encode(),headers={'Content-Type':'application/json'})
                with urlopen(request,timeout=10) as r: assert json.load(r)['saved']
                assert get('/api/session')['session']==snapshot
            assert get('/api/previous')['session']==snapshots[0]
            first,second=(p['agents'][0]['state'] for p in snapshots)
            original=first['last']['audit']['regionPlacement']
            assert original['applied'] and original['contextLearning']['used'] is False
            assert 'contextLearning' not in second['last']['audit']['regionPlacement']
            assert second['brain']['contextRegionLearning']==first['brain']['contextRegionLearning']
            print('HTTP real + arquivo temporário: health, lab, criação, feedback, salvar/recarregar, rollback/backup — OK')
        finally:
            http.shutdown()

