import json
import pathlib
import tempfile
import unittest
from unittest.mock import patch
import server
import native_bridge

class NativeTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.old=server.DATA
        server.DATA=pathlib.Path(self.tmp.name)
        self.api=native_bridge.NativeBridge()
    def tearDown(self):
        server.DATA=self.old
        self.tmp.cleanup()
    def test_local_memory(self):
        a={'version':2,'agents':[{'id':1}]}
        b={'version':2,'agents':[{'id':2}]}
        self.assertIsNone(self.api.request('/api/session')['data']['session'])
        for item in (a,b):
            self.assertEqual(self.api.request('/api/save','POST',json.dumps(item))['status'],200)
        self.assertEqual(self.api.request('/api/session')['data']['session'],b)
        self.assertEqual(self.api.request('/api/previous')['data']['session'],a)
        self.assertNotEqual(self.api.request('/api/save','POST','{}')['status'],200)
        self.assertEqual(self.api.request('/api/session')['data']['session'],b)
    def test_allowlist_and_models(self):
        self.assertEqual(self.api.request('/server.py')['status'],403)
        self.assertEqual(self.api.request('/api/save','GET')['status'],403)
        with patch('server.ollama',return_value={'models':[{'name':'local'}]}):
            self.assertEqual(self.api.request('/api/models')['data']['models'],['local'])
        with patch('server.ollama',return_value={'message':{'content':'Olá!'}}):
            result=self.api.request('/api/chat','POST',json.dumps({'model':'local','text':'oi'}))
            self.assertEqual(result,{'status':200,'data':{'reply':'Olá!'}})
        with patch('server.ollama',return_value={'message':{'content':'{"objects":[]}'}}):
            result=self.api.request('/api/create','POST',json.dumps({'model':'local','context':{}}))
            self.assertEqual(result['status'],200)
    def test_vision(self):
        request={'model':'local','image':'YWJj'}
        with patch('server.ollama',return_value={'message':{'content':'{"concepts":["árvore","folhas","árvore"]}'}}) as model:
            result=self.api.request('/api/vision','POST',json.dumps(request))
            self.assertEqual(result['status'],200)
            self.assertEqual(result['data']['concepts'],['árvore','folhas'])
            self.assertEqual(model.call_args.args[1]['messages'][1]['images'],['YWJj'])
        self.assertNotEqual(self.api.request('/api/vision','POST',json.dumps({'model':'local','image':'invalid image'}))['status'],200)
    def test_html(self):
        html=native_bridge.build_html()
        self.assertIn('id="world"',html)
        self.assertIn('id="run"',html)
        self.assertIn('CAIN_WORKER_URL',html)
        self.assertNotIn('<script src=',html)
        self.assertNotIn('archive/refs/heads/main.zip',html)

if __name__=='__main__':unittest.main()
