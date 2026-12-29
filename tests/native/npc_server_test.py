"""Offline tests with no credentials and no external network calls."""
import json
import os
from pathlib import Path
import sys
from threading import Thread
from http.client import HTTPConnection
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools/native'))
import npc_server as api

class ServerTests(unittest.TestCase):
    def setUp(self):
        self.sample = {'name':'Mei','text':'What do you like about South Gate?'}
        self.budget = api.Budget()

    def test_missing_key(self):
        with patch.dict(os.environ,{},clear=True), patch.object(api,'complete') as provider:
            self.assertIsNone(self.budget.reply(self.sample))
            provider.assert_not_called()
            self.assertEqual(self.budget.remaining,60)

    def test_failure_and_cooldown(self):
        for result in (None,TimeoutError(),ConnectionError()):
            with patch.object(api,'read_key',return_value='test'),patch.object(api,'complete',side_effect=[result]) as provider:
                budget=api.Budget()
                self.assertIsNone(budget.reply(self.sample))
                self.assertIsNone(budget.reply(self.sample))
                self.assertEqual(provider.call_count,1)

    def test_rate_limit(self):
        with patch.object(api,'read_key',return_value='test'),patch.object(api,'complete',return_value='Hi!') as provider:
            for _ in range(6):
                self.assertEqual(self.budget.reply(self.sample),'Hi!')
            self.assertIsNone(self.budget.reply(self.sample))
            self.assertEqual(provider.call_count,6)
            self.budget.recent.clear()
            self.budget.remaining=0
            self.assertIsNone(self.budget.reply(self.sample))

    def test_invalid_input(self):
        for bad in ({},{'text':'a'*321},{'text':'hi','turns':[{}]*3},{'text':'hi','name':[]},
                    {'text':'sk-'+'x'*28}):
            with self.assertRaises(ValueError):
                api.messages(bad)

    def test_loopback_http(self):
        server=api.LocalServer(('127.0.0.1',0),api.Campus)
        server.budget=self.budget
        thread=Thread(target=server.serve_forever,daemon=True)
        thread.start()
        for enabled in [False,True]:
            with patch.object(api,'read_key',return_value='example' if enabled else ''):
                conn=HTTPConnection(*server.server_address,timeout=3)
                conn.request('GET','/api/npc/status',headers={'Host':api.HOST})
                response=conn.getresponse()
                self.assertEqual(response.status,200)
                self.assertEqual(json.loads(response.read()),{'enabled':enabled})
                conn.close()
        def send(**override):
            conn=HTTPConnection(*server.server_address,timeout=3)
            try:
                headers={'Host':api.HOST,'Origin':api.ORIGIN,'Content-Type':'application/json','X-DKU-NPC':'1'}
                headers.update(override)
                conn.request('POST','/api/npc/chat',json.dumps(self.sample),headers)
                res=conn.getresponse()
                return res.status,res.read()
            finally:
                conn.close()
        try:
            with patch.object(api,'read_key',return_value='test'),patch.object(api,'complete',return_value='Hello!') as provider:
                self.assertEqual(send(Origin='https://example.org')[0],403)
                self.assertEqual(send(Host='other.invalid')[0],403)
                self.assertEqual(send(**{'X-DKU-NPC':''})[0],403)
                self.assertEqual(send(**{'Content-Type':'text/plain'})[0],403)
                provider.assert_not_called()
                status,body=send()
                self.assertEqual(status,200)
                self.assertEqual(json.loads(body),{'reply':'Hello!'})
                self.assertEqual(provider.call_count,1)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()

if __name__=='__main__':
    unittest.main()
