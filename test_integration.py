"""Offline HTTP integration tests; no Ollama, browser or user data required."""
import http.client
import json
import pathlib
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
import server

class Integration(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.old = server.DATA
        server.DATA = pathlib.Path(self.tmp.name)
        self.http = ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
    def tearDown(self):
        self.http.shutdown()
        self.http.server_close()
        self.thread.join()
        server.DATA = self.old
        self.tmp.cleanup()
    def request(self, path, data=None, host='127.0.0.1:8765'):
        c = http.client.HTTPConnection('127.0.0.1', self.http.server_port, timeout=5)
        try:
            c.request('GET' if data is None else 'POST', path,
                      body=None if data is None else json.dumps(data),
                      headers={'Host':host,'Content-Type':'application/json'})
            r = c.getresponse()
            return r.status, r.read()
        finally:
            c.close()
    def test_assets(self):
        for path in ('/', '/index.html','/core.js','/brain.js','/app.js','/train.js','/style.css'):
            status, body = self.request(path)
            self.assertEqual(status, 200, path)
            self.assertTrue(body)
    def test_startup_entry_is_lab_not_storefront(self):
        for path in ('/', '/index.html', '/lab.html?v=043'):
            status, body = self.request(path)
            self.assertEqual(status,200,path)
            self.assertIn(b'id="world"',body)
            self.assertIn(b'id="run"',body)
            self.assertIn(b'app.js?v=043',body)
            self.assertNotIn(b'archive/refs/heads/main.zip',body)
        status,body=self.request('/api/health')
        self.assertEqual(status,200)
        self.assertEqual(json.loads(body),{'service':'CAIN_Lab','version':'0.4.3','entry':'/lab.html'})
        self.assertTrue(server.LAB_URL.endswith('/lab.html?v=043'))

    def test_persistence(self):
        a={'version':2,'agents':[{'id':1}]}
        b={'version':2,'agents':[{'id':1},{'id':2}]}
        self.assertEqual(json.loads(self.request('/api/session')[1])['session'], None)
        self.assertEqual(self.request('/api/save',a)[0],200)
        self.assertEqual(self.request('/api/save',b)[0],200)
        self.assertEqual(json.loads(self.request('/api/session')[1])['session'],b)
        self.assertEqual(json.loads(self.request('/api/previous')[1])['session'],a)
        self.assertNotEqual(self.request('/api/save',{'version':2,'agents':[]})[0],200)
        self.assertEqual(json.loads(self.request('/api/session')[1])['session'],b)
    def test_isolation(self):
        self.assertEqual(self.request('/',host='external.example')[0],403)
        self.assertEqual(self.request('/data/session.json')[0],404)
        self.assertEqual(self.request('/server.py')[0],404)
        self.assertEqual(self.request('/api/create',{'model':'invalid model'})[0],502)

if __name__=='__main__':
    unittest.main()
