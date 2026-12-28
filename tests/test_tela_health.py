"""Run with python -B tests/test_tela_health.py. Only temporary loopback servers are used."""
import importlib
import sys
import unittest
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer


# Import the plugin module without running ComfyUI's registration entry point.
package = ModuleType("test_studio")
package.__path__ = [str(Path(__file__).resolve().parents[1])]
with patch.dict(sys.modules, {"test_studio": package}):
    health = importlib.import_module("test_studio.tela_health")


class TelaHealthTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.seen = []
        self.respond = lambda: web.json_response({"ok": True, "private": "local-only"})

        async def probe(request):
            self.seen.append((request.method, request.path_qs, request.headers.get("Authorization")))
            return self.respond()

        upstream = web.Application()
        upstream.router.add_get("/{path:.*}", probe)
        self.server = TestServer(upstream)
        await self.server.start_server()
        self.addAsyncCleanup(self.server.close)
        self.url = str(self.server.make_url("/"))
        node = SimpleNamespace(INPUT_TYPES=lambda: {
            "required": {"server_url": ("STRING", {"default": self.url})}
        })
        self.registry = {"TelaImageRender": node, "TelaVideoRender": node, "Other": node}
        modules = patch.dict(sys.modules, {"nodes": SimpleNamespace(NODE_CLASS_MAPPINGS=self.registry)})
        modules.start()
        self.addCleanup(modules.stop)

        api = SimpleNamespace(routes=web.RouteTableDef())
        health.install_tela_health(api)
        app = web.Application()
        app.add_routes(api.routes)
        self.client = TestClient(TestServer(app))
        await self.client.start_server()
        self.addAsyncCleanup(self.client.close)

    async def check(self, node="TelaImageRender", status=200, **kwargs):
        async with self.client.get("/infinite-studio/tela-health/" + node, **kwargs) as response:
            self.assertEqual(response.status, status)
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            data = await response.json()
            if data["ok"] is not True:
                self.assertIs(data["ok"], False)
                self.assertTrue(data["error"])
                self.assertNotIn("local-only", data["error"])
            return data["ok"]

    async def test_only_installed_address_and_no_forwarded_credentials(self):
        for node in self.registry.keys() - {"Other"}:
            self.assertTrue(await self.check(node + "?server_url=http://example.invalid/",
                                             headers={"Authorization": "Bearer local-only"}))
        self.assertEqual(self.seen, [("GET", "/health", None)] * 2)

    async def test_reject_foreign_origin_or_unapproved_node(self):
        self.assertFalse(await self.check(status=403, headers={"Origin": "https://example.invalid"}))
        self.assertFalse(await self.check("Other", status=400))
        del self.registry["TelaVideoRender"]
        self.assertFalse(await self.check("TelaVideoRender"))
        self.assertEqual(self.seen, [])

    async def test_reject_invalid_defaults(self):
        for self.url in ("https://example.invalid/", "http://127.0.0.1:65536", "http://localhost:0",
                         "http://local-only@localhost", "http://127.0.0.1/extra", "file:///tmp",
                         "http://[::1]?a", "http://127.0.0.1#local-only", "http://localhost.example.invalid"):
            self.assertFalse(await self.check())
        self.assertEqual(self.seen, [])

    async def test_reject_redirects_bad_json_and_false_health(self):
        for self.respond in (
            lambda: web.Response(status=302, headers={"Location": "/elsewhere"}),
            lambda: web.Response(status=503, text="local-only"),
            lambda: web.Response(text="not-json", content_type="application/json"),
            lambda: web.json_response({"ok": False, "error": "local-only"}),
            lambda: web.json_response({"ok": 1}),
            lambda: web.json_response([True]),
        ):
            self.assertFalse(await self.check())
        self.assertEqual(self.seen, [("GET", "/health", None)] * 6)

    async def test_service_down(self):
        await self.server.close()
        self.assertFalse(await self.check())


if __name__ == "__main__":
    unittest.main()
