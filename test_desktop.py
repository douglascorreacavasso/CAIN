import pathlib
import tempfile
import unittest
from unittest.mock import Mock
import server
from desktop import CloseGuard, verify_startup

class DesktopTests(unittest.TestCase):
    def test_migration_and_corruption(self):
        old = server.DATA
        try:
            with tempfile.TemporaryDirectory() as t:
                legacy = pathlib.Path(t)/'old'
                target = pathlib.Path(t)/'new'
                server.DATA = legacy
                a = {'version':2,'agents':[{'id':1}]}
                b = {'version':2,'agents':[{'id':2}]}
                server.save_session(a)
                server.save_session(b)
                server.configure_data(target,legacy)
                self.assertEqual(server.read_session(),b)
                self.assertEqual(server.read_session(True),a)
                (legacy/'session.json').write_text('invalid')
                server.configure_data(target,legacy)
                self.assertEqual(server.read_session(),b)
                (target/'session.json').write_text('invalid')
                server.save_session(b)
                self.assertEqual(server.read_session(True),a)
        finally:
            server.DATA = old

    def test_startup_verifies_actual_lab(self):
        import json
        from unittest.mock import patch
        from io import BytesIO
        http=Mock(server_port=54321,instance_id='test-instance')
        good={'service':'CAIN_Lab','version':server.VERSION,'entry':'/lab.html','instance':'test-instance'}
        with patch('desktop.urllib.request.build_opener') as make:
            make.return_value.open.side_effect=[BytesIO(json.dumps(good).encode()),BytesIO(b'<canvas id="world"></canvas><button id="run"></button><script src="app.js?v=0612"></script>')]
            self.assertEqual(verify_startup(http),'http://127.0.0.1:54321/lab.html?v=0612')
        with patch('desktop.urllib.request.build_opener') as make:
            make.return_value.open.side_effect=[BytesIO(json.dumps(good).encode()),BytesIO(b'<a>Baixar programa</a>')]
            with self.assertRaises(RuntimeError):
                verify_startup(http)
        with patch('desktop.urllib.request.build_opener') as make:
            make.return_value.open.return_value=BytesIO(json.dumps(dict(good,instance='different')).encode())
            with self.assertRaises(RuntimeError):
                verify_startup(http)

    def test_data_lease(self):
        old=server.DATA
        try:
            with tempfile.TemporaryDirectory() as t:
                server.DATA=pathlib.Path(t)
                with server.data_lease():
                    with self.assertRaises(RuntimeError):
                        with server.data_lease():
                            self.fail('duplicate writer')
                with server.data_lease():
                    pass
        finally:
            server.DATA=old

    def test_close_confirmed_save(self):
        window = Mock()
        window.evaluate_js.return_value = 'saved'
        guard = CloseGuard(window)
        guard.finish()
        window.destroy.assert_called_once()
        self.assertTrue(guard.request())

    def test_failed_save_needs_confirmation(self):
        window = Mock()
        window.evaluate_js.return_value = 'blocked'
        window.create_confirmation_dialog.return_value = False
        guard = CloseGuard(window)
        guard.finish()
        self.assertFalse(guard.allowed)
        window.destroy.assert_not_called()
        window.create_confirmation_dialog.assert_called_once()

if __name__ == '__main__':
    unittest.main()
