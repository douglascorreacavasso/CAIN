import tempfile,pathlib,server
with tempfile.TemporaryDirectory() as t:
    server.DATA=pathlib.Path(t)
    a={'version':2,'agents':[{'id':1}]}
    server.save_session(a)
    assert server.read_session()==a
    b={'version':2,'agents':[{'id':2}]}
    server.save_session(b)
    assert server.read_session()==b and server.read_session(True)==a
    try: server.save_session({'version':2,'agents':[]})
    except ValueError: pass
    else: raise AssertionError('Sessão vazia aceita')
    assert server.read_session()==b
print('Persistência e backup: OK')
