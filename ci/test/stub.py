"""Stands in for every service behind nginx: answers with what it was asked."""

import json
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

LOGINS = {"Bearer good", "Bearer other"}
checks = 0


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def answer(self):
        global checks
        self.rfile.read(int(self.headers.get("content-length") or 0))
        auth = self.headers.get("authorization", "")
        status = 200
        if self.path.endswith("/check-role"):
            checks += 1
            if auth == "Bearer slow":
                time.sleep(30)
            status = 200 if auth in LOGINS else 401 if auth else 403
        elif self.path.startswith("/api/v1/") and "/open" not in self.path:
            status = 200 if auth in LOGINS else 401
        body = json.dumps({"port": self.server.server_port, "path": self.path, "auth": auth, "checks": checks,
                           "cookie": self.headers.get("cookie", "")}).encode()
        self.send_response(status)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    do_GET = do_HEAD = do_POST = do_PATCH = do_DELETE = answer


servers = [ThreadingHTTPServer(("", int(p)), Handler) for p in sys.argv[1:]]
for s in servers[1:]:
    Thread(target=s.serve_forever, daemon=True).start()
servers[0].serve_forever()
