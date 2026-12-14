import tempfile
import pathlib
import unittest
import cognitive_store as store

class CognitiveTests(unittest.TestCase):
    def test_historical_retention(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp)
            key='a'*32
            def session(nodes,cold=None,timeline=key):
                return {'archiveTimeline':timeline,'agents':[{'id':1,'name':'CAIN','state':{'brain':{'nodes':nodes,'coldNodes':cold or {},'edges':{}}}}]}
            self.assertTrue(store.index_session(root,session({'a':{'label':'100% real','visits':1}},{'b':{'label':'antigo'}}))['indexed'])
            store.index_session(root,session({'a':{'label':'100% real','visits':2}}))
            q={'timeline':key,'agent':1,'kind':'node'}
            self.assertEqual(store.query(root,q)['total'],2)
            self.assertEqual(store.query(root,{**q,'term':'100%'})['items'][0]['data']['visits'],2)
            self.assertEqual(store.query(root,{**q,'term':'_'})['total'],0)
            store.index_session(root,session({'a':{'label':'outro'}},timeline='b'*32))
            self.assertEqual(store.query(root,q)['total'],2)
            self.assertEqual(len(store.query(root,{'action':'catalog'})['timelines']),2)
            self.assertTrue((root/'cognitive.sqlite3').is_file())
    def test_recall_isolation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp)
            key='a'*32
            source='input:abc'
            edge=source+'|inspirou|mode:garden'
            good={'a':source,'b':'mode:garden','type':'inspirou','weight':4}
            store.index_session(root,{'archiveTimeline':key,'agents':[{'id':1,'state':{'brain':{'edges':{edge:good}}}}]})
            store.index_session(root,{'archiveTimeline':key,'agents':[{'id':1,'state':{'brain':{'edges':{}}}}]})
            q={'action':'recall','timeline':key,'agent':1,'source':source}
            self.assertEqual(store.query(root,q)['associations'],[{'mode':'garden','weight':4}])
            self.assertEqual(store.query(root,{**q,'agent':2})['associations'],[])
            self.assertEqual(store.query(root,{**q,'source':'input:other'})['associations'],[])
            self.assertEqual(store.query(root,{**q,'timeline':'b'*32})['associations'],[])
            with self.assertRaises(ValueError):store.query(root,{**q,'source':'input:bad%'})
    def test_paging_edges_and_rejection(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=pathlib.Path(tmp)
            key='c'*32
            edges={str(i):{'a':'a','b':'b','type':'relação','weight':1} for i in range(123)}
            store.index_session(root,{'archiveTimeline':key,'agents':[{'id':2,'state':{'brain':{'edges':edges}}}]})
            q={'timeline':key,'agent':2,'kind':'edge'}
            self.assertEqual(len(store.query(root,q)['items']),50)
            self.assertEqual(len(store.query(root,{**q,'offset':100})['items']),23)
            self.assertEqual(store.query(root,{**q,'agent':1})['total'],0)
            with self.assertRaises(ValueError):store.query(root,{**q,'offset':-1})
            with self.assertRaises(ValueError):store.query(root,{**q,'timeline':"'; DROP TABLE knowledge;"})
            self.assertEqual(store.query(root,q)['total'],123)

if __name__=='__main__':unittest.main()
