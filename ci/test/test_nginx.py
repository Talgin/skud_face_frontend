"""ci/nginx.conf in the real nginx image, with stand-ins for the services. Needs Docker: python3 ci/test/test_nginx.py"""

import json
import subprocess
import time
import unittest
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CI = Path(__file__).resolve().parent.parent
NET = "nginx-conf-test"
URL = "http://127.0.0.1:18088"
# service -> the names and ports nginx looks for
STUBS = {
    "backend": (["skud_face_app"], ["8000"]),
    "chat": (["trt-chat"], ["8080"]),
    "journal": (["trt-journal"], ["8080"]),
    "rest": (["trt-minio", "trt-api", "trt-broker", "search-api", "skud-live"],
             ["9000", "9999", "6666", "50040", "8888", "8889"]),
}


def docker(*args, check=True):
    return subprocess.run(["docker", *args], check=check, capture_output=True, text=True).stdout


def names():
    return [f"{NET}-{n}" for n in (*STUBS, "nginx")]


def ask(path, token=None, cookie=None, method="GET", data=None):
    """(status, body as JSON if it is, headers)"""
    headers = {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if cookie:
        headers["Cookie"] = f"skud_media={cookie}"
    try:
        r = urllib.request.urlopen(urllib.request.Request(URL + path, data, headers, method=method), timeout=40)
    except urllib.error.HTTPError as e:
        r = e
    text = r.read().decode()
    return r.status, json.loads(text) if text.startswith("{") else text, r.headers


def setUpModule():
    tearDownModule()
    docker("network", "create", NET)
    for name, (aliases, ports) in STUBS.items():
        docker("run", "-d", "--name", f"{NET}-{name}", "--network", NET,
               *(x for a in aliases for x in ("--network-alias", a)),
               "-v", f"{CI}/test/stub.py:/stub.py:ro", "python:3.12-alpine", "python", "/stub.py", *ports)
    docker("run", "-d", "--name", f"{NET}-nginx", "--network", NET, "-p", "127.0.0.1:18088:80",
           "-v", f"{CI}/nginx.conf:/etc/nginx/nginx.conf:ro", "nginx:alpine")
    for _ in range(60):
        try:
            if ask("/api/v1/role/", "good")[0] == 200 and ask("/api/chat/x")[0] == 200:
                return
        except OSError:
            pass
        time.sleep(0.5)
    raise RuntimeError(docker("logs", f"{NET}-nginx", check=False) or "nginx did not start")


def tearDownModule():
    docker("rm", "-f", *names(), check=False)
    docker("network", "rm", NET, check=False)


class Routes(unittest.TestCase):
    def test_services_without_logins_are_not_reachable(self):
        for path in ("/api/monitoring/history/", "/api/monitoring/delete_face/", "/api/events/events",
                     "/api/search/settings", "/api/search/search", "/api/search/events/face:a.jpg",
                     "/api/search/events/face:a.jpg/attributes", "/api/chat/media-auth", "/api/chat/health",
                     "/api/journal/health", "/api/nothing"):
            for method in ("GET", "POST", "DELETE"):
                self.assertEqual(ask(path, "good", "good", method)[0], 404, f"{method} {path}")

    def test_a_newline_in_the_address_opens_nothing(self):
        for path in ("/api/chat/health%0a", "/api/journal/health%0A", "/api/chat/media-auth%0a%0a",
                     "/api/v1/role%0a", "/media/face-crops-bucket%0a"):
            self.assertEqual(ask(path, "good", "good")[0], 400, path)

    def test_the_other_services_get_their_requests_as_before(self):
        for path, port, inside in (("/api/v1/role/", 8000, "/api/v1/role/"),
                                   ("/api/journal/events?limit=1", 8080, "/events?limit=1"),
                                   ("/api/chat/conversations", 8080, "/conversations"),
                                   ("/live/cam23/whep", 8889, "/cam23/whep"),
                                   ("/live-hls/cam23/index.m3u8", 8888, "/cam23/index.m3u8")):
            status, body, _ = ask(path, "good")
            self.assertEqual((status, body["port"], body["path"], body["auth"]), (200, port, inside, "Bearer good"))

    def test_a_photo_to_search_by_fits(self):
        photo = lambda mb: ask("/api/journal/search/photo", "good", method="POST", data=bytes(mb * 2**20))  # noqa: E731
        self.assertEqual((photo(9)[0], photo(9)[1]["path"]), (200, "/search/photo"))
        self.assertEqual(photo(12)[0], 413)

    def test_the_web_page_needs_no_login(self):
        self.assertEqual(ask("/events")[0], 200)


class Pictures(unittest.TestCase):
    FACE = "/media/face-crops-bucket/a_crop_0.jpg"

    def test_need_a_login(self):
        self.assertEqual(ask(self.FACE)[0], 403)
        self.assertEqual(ask(self.FACE, cookie="expired")[0], 401)
        status, body, headers = ask(self.FACE, cookie="good")
        self.assertEqual((status, body["port"], body["path"]), (200, 9000, "/face-crops-bucket/a_crop_0.jpg"))
        # MinIO would read a token as its own login; a shared cache must not keep the picture
        self.assertEqual((body["auth"], body["cookie"]), ("", ""))
        self.assertEqual(headers["Cache-Control"], "private, max-age=3600")

    def test_cannot_be_listed_or_changed(self):
        self.assertEqual(ask("/media/face-crops-bucket/", cookie="good")[0], 404)
        self.assertEqual(ask("/media/face-crops-bucket?list-type=2", cookie="good")[0], 404)
        self.assertEqual(ask(self.FACE, cookie="good", method="DELETE")[0], 403)

    def test_a_token_is_asked_about_once_for_a_page_of_pictures(self):
        before = ask("/api/v1/role/", "good")[1]["checks"]
        for i in range(20):
            self.assertEqual(ask(f"/media/face-crops-bucket/{i}.jpg", cookie="other")[0], 200)
        self.assertEqual(ask("/api/v1/role/", "good")[1]["checks"], before + 1)

    def test_a_page_of_refusals_is_quick(self):
        started = time.monotonic()
        with ThreadPoolExecutor(40) as pool:
            answers = list(pool.map(lambda i: ask(f"/media/face-crops-bucket/{i}.jpg", cookie="expired")[0], range(40)))
        self.assertEqual(set(answers), {401})
        self.assertLess(time.monotonic() - started, 3)

    def test_of_the_assistants_search_go_through_the_chat_service(self):
        status, body, _ = ask("/api/search/events/face%3Aa_frame.jpg/thumb?size=200", cookie="good")
        self.assertEqual((status, body["port"], body["auth"]), (200, 8080, "Bearer good"))
        self.assertIn(body["path"], ("/search-images/face:a_frame.jpg/thumb?size=200",
                                     "/search-images/face%3Aa_frame.jpg/thumb?size=200"))
        # without a cookie the chat service gets no token, and refuses
        self.assertEqual(ask("/api/search/events/face%3Aa_frame.jpg/thumb")[1]["auth"], "")

    def test_the_cookie_comes_with_an_accepted_request_only(self):
        cookies = ask("/api/v1/role/", "good")[2].get_all("Set-Cookie")
        self.assertEqual(cookies, ["skud_media=good; Path=/media/; HttpOnly; SameSite=Strict",
                                   "skud_media=good; Path=/api/search/; HttpOnly; SameSite=Strict"])
        self.assertEqual(len(ask("/api/chat/conversations", "good")[2].get_all("Set-Cookie")), 2)
        self.assertIsNone(ask("/api/v1/role/", "expired")[2].get_all("Set-Cookie"))
        self.assertIsNone(ask("/api/v1/auth/open", "good")[2].get_all("Set-Cookie"))
        self.assertIsNone(ask("/api/v1/open")[2].get_all("Set-Cookie"))


class WithoutTheBackend(unittest.TestCase):
    """Runs last (alphabetical order): stops the backend."""

    def test_no_answer_is_a_refusal(self):
        started = time.monotonic()
        self.assertEqual(ask(Pictures.FACE, cookie="slow")[0], 500)
        self.assertLess(time.monotonic() - started, 15)
        docker("stop", "-t", "0", f"{NET}-backend")
        self.assertEqual(ask(Pictures.FACE, cookie="never-seen")[0], 500)
        self.assertEqual(ask("/events")[0], 200)


if __name__ == "__main__":
    unittest.main(verbosity=2)
