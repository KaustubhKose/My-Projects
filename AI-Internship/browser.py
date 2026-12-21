"""Local browser interface for the three internship projects."""
import json
import os
import webbrowser
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from chatbot.bot import reply
from digits.train import train, load_data, forward, metrics
from tictactoe.game import choose_square, hint, move, result, LINES

WEB = Path(__file__).parent / "web"
PAGES = {"/digits": "digits", "/chatbot": "chatbot", "/game": "tictactoe"}


def predict_samples():
    model, history = train(*load_data("optdigits.tra"))
    images, labels = load_data("optdigits.tes")
    probabilities = forward(images, model)[1]
    loss, accuracy = metrics(probabilities, labels)
    return dict(history=history.tolist(), images=images.tolist(), labels=labels.tolist(),
                probabilities=probabilities.round(7).tolist(),
                accuracy=float(accuracy), loss=float(loss))


def computer_turn(board, mode="adaptive", counts=None, level=0, advice=False):
    if counts is None:
        counts = [0] * 9
    if not isinstance(board, str) or mode not in ("adaptive", "practice", "expert"):
        raise ValueError
    if not isinstance(counts, list) or len(counts) != 9 or any(type(c) != int or c < 0 for c in counts):
        raise ValueError
    if type(level) != int or abs(level) > 2:
        raise ValueError
    if len(board) != 9 or any(c not in ".XO" for c in board):
        raise ValueError
    if board.count("X") - board.count("O") not in (0, 1):
        raise ValueError
    if not result(board):
        turn = "X" if board.count("X") == board.count("O") else "O"
        if advice:
            return dict(hint=hint(board, turn))
        board = move(board, choose_square(board, turn, mode, counts, level), turn)
    winner = result(board)
    line = next((line for line in LINES if all(board[i] == winner for i in line)), [])
    return dict(board=board, outcome=winner, line=line)


class Handler(BaseHTTPRequestHandler):
    def send_data(self, data, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in PAGES:
            html = (WEB / "index.html").read_text(encoding="utf8")
            self.send_data(html.replace("PROJECT_SCRIPT", self.path + ".js").encode(), "text/html")
            return
        pages = {path + ".js": (WEB.parent / folder / "app.js", "text/javascript")
                 for path, folder in PAGES.items()}
        pages["/style.css"] = ("style.css", "text/css")
        pages["/app.js"] = ("app.js", "text/javascript")
        if self.path == "/samples":
            self.send_data(self.server.samples, "application/json")
        elif self.path in pages:
            filename, mime = pages[self.path]
            self.send_data((WEB / filename).read_bytes(), mime)
        else:
            self.send_error(404)

    def do_POST(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                raise ValueError
            value = json.loads(self.rfile.read(size))
            if isinstance(value, str):
                value = {"text": value, "board": value}
            if not isinstance(value, dict):
                raise ValueError
            if self.path == "/chat":
                text, topic = value.get("text"), value.get("topic", "")
                if not isinstance(text, str) or not isinstance(topic, str):
                    raise ValueError
                intent, answer, context = reply(text, topic)
                data = dict(intent=intent, answer=answer, context=context)
            elif self.path == "/turn":
                data = computer_turn(value.get("board"), value.get("mode", "adaptive"),
                                     value.get("counts"), value.get("level", 0),
                                     value.get("advice") is True)
            else:
                return self.send_error(404)
            self.send_data(json.dumps(data).encode(), "application/json")
        except ValueError:
            self.send_error(400)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        server.samples = json.dumps(predict_samples()).encode()
        for page in PAGES:
            url = f"http://127.0.0.1:{port}" + page
            print(url, flush=True)
            webbrowser.open_new_tab(url)
        server.serve_forever()
