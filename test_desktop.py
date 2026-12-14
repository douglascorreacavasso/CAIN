import pathlib
import tempfile
import unittest
from unittest.mock import Mock
import server
from desktop import CloseGuard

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
