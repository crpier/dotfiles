"""Offline tests: no real API requests or credentials required."""
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import urllib.error

spec = importlib.util.spec_from_file_location("transcript", Path(__file__).parents[1] / "scripts/transcript.py")
t = importlib.util.module_from_spec(spec)
spec.loader.exec_module(t)


class Tests(unittest.TestCase):
    def test_key_environment_and_file_fallback(self):
        with tempfile.TemporaryDirectory() as directory:
            file = Path(directory) / "api-key"
            file.write_text("file-secret\n")
            with patch.object(t, "KEY_FILE", file), patch.dict(os.environ, {"SUPADATA_API_KEY": "env-secret"}):
                self.assertEqual(t.load_key(), "env-secret")
                with patch.dict(os.environ, {"SUPADATA_API_KEY": ""}):
                    self.assertEqual(t.load_key(), "file-secret")
                    file.write_text("")
                    with self.assertRaises(t.TranscriptError):
                        t.load_key()

    def test_text_and_timestamps(self):
        self.assertEqual(t.render({"content": "hello"}), "hello\n")
        data = {"content": [{"offset": 3661000, "text": "hello"}], "lang": "en"}
        self.assertEqual(t.render(data), "[01:01:01] hello\n")
        self.assertEqual(json.loads(t.render(data, True)), data)

    def test_polling_and_wrapped_result(self):
        for result in ({"status": "completed", "content": "done"},
                       {"status": "completed", "result": {"content": "done"}}):
            with patch.object(t, "request_json", side_effect=[{"status": "queued"}, result]), patch.object(t.time, "sleep"):
                self.assertEqual(t.wait_for_job("id", "secret")["content"], "done")

    def test_poll_failure_and_timeout(self):
        with patch.object(t, "request_json", return_value={"status": "failed"}):
            with self.assertRaises(t.TranscriptError):
                t.wait_for_job("id", "secret")
        with self.assertRaisesRegex(t.TranscriptError, "--job-id id"):
            t.wait_for_job("id", "secret", max_wait=0)

    def test_request_encoding_header_and_unavailable(self):
        from unittest.mock import MagicMock
        response = MagicMock()
        response.__enter__.return_value = response
        response.status = 200
        response.read.return_value = b'{"content":"ok"}'
        opener = MagicMock()
        opener.open.return_value = response
        with patch.object(t.urllib.request, "build_opener", return_value=opener):
            t.request_json("/transcript", "secret", {"url": "https://youtu.be/id?a=1&b=2"})
            req = opener.open.call_args.args[0]
            self.assertEqual(req.get_header("X-api-key"), "secret")
            self.assertIn("%26b%3D2", req.full_url)
            response.status = 206
            with self.assertRaisesRegex(t.TranscriptError, "No native transcript"):
                t.request_json("/transcript", "secret")
            opener.open.side_effect = urllib.error.HTTPError("url", 401, "oops", {}, None)
            with self.assertRaisesRegex(t.TranscriptError, "Authentication failed"):
                t.request_json("/transcript", "secret")

    def test_cli_native_default_and_output(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / "transcript.txt"
            with patch.object(t, "load_key", return_value="secret"), patch.object(t, "request_json", return_value={"content": "hello"}) as request, patch.object(t.sys, "argv", ["transcript", "https://youtu.be/id", "--output", str(output)]), patch.object(t.sys, "stderr", io.StringIO()):
                self.assertEqual(t.main(), 0)
                self.assertEqual(request.call_args.args[2]["mode"], "native")
                self.assertEqual(output.read_text(), "hello\n")

    def test_direct_file_requires_generation_opt_in(self):
        with patch.object(t.sys, "argv", ["transcript", "https://example.com/media"]), patch.object(t.sys, "stderr", io.StringIO()):
            with self.assertRaises(SystemExit) as error:
                t.main()
            self.assertEqual(error.exception.code, 2)

    def test_error_redacts_secret(self):
        with patch.object(t, "load_key", return_value="private-key"), patch.object(t, "request_json", side_effect=t.TranscriptError("oops private-key")), patch.object(t.sys, "argv", ["transcript", "https://youtu.be/id"]), patch.object(t.sys, "stderr", io.StringIO()) as stderr:
            self.assertEqual(t.main(), 1)
            self.assertNotIn("private-key", stderr.getvalue())
            self.assertIn("[REDACTED]", stderr.getvalue())

    def test_redirects_disabled(self):
        self.assertIsNone(t.NoRedirect().redirect_request(None, None, 302, "", {}, "https://elsewhere.test"))


if __name__ == "__main__":
    unittest.main()
