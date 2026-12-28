"""Exercise the execution-time handoff without touching a GPU or a running server."""
import math
import runpy
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, call, patch


Prepare = runpy.run_path(str(Path(__file__).resolve().parents[1] / "tela_prepare.py"))["InfiniteStudioPrepareTela"]


class TelaPrepareTests(unittest.TestCase):
    def setUp(self):
        self.calls = Mock()
        self.args = SimpleNamespace(max_concurrent_workflows=1)
        self.url = "http://127.0.0.1:18888/"
        modules = patch.dict(sys.modules, {
            "comfy": SimpleNamespace(model_management=self.calls),
            "comfy.cli_args": SimpleNamespace(args=self.args),
            "gc": SimpleNamespace(collect=self.calls.collect),
        })
        modules.start()
        self.addCleanup(modules.stop)

    def test_repeated_url_releases_weights_before_emptying_cache(self):
        node = Prepare()
        self.assertEqual(node.INPUT_TYPES()["required"]["server_url"][0], "STRING")
        self.assertEqual(node.RETURN_TYPES, ("STRING",))
        for _ in range(2):
            self.assertTrue(math.isnan(node.IS_CHANGED(server_url=self.url)))
            self.assertEqual(getattr(node, node.FUNCTION)(server_url=self.url), (self.url,))
        self.assertEqual(self.calls.mock_calls, [
            call.unload_all_models(), call.collect(), call.soft_empty_cache(),
        ] * 2)

    def test_concurrent_workflows_preserve_resident_weights(self):
        self.args.max_concurrent_workflows = 2
        self.assertEqual(Prepare().prepare(self.url), (self.url,))
        self.assertEqual(self.calls.mock_calls, [])

    def test_older_serial_comfyui(self):
        del self.args.max_concurrent_workflows
        self.assertEqual(Prepare().prepare(self.url), (self.url,))
        self.calls.unload_all_models.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
