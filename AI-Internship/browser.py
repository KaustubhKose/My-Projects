"""Local browser interface for the three internship projects."""
import json
import os
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
from chatbot.bot import respond
from digits.train import train, load_data, forward, metrics
from tictactoe.game import minimax, move, result

WEB = Path(__file__).parent / "web"
PAGES = ["/digits", "/chatbot", "/game"]


def predict_samples():
    model, _ = train(*load_data("optdigits.tra"))
    images, labels = load_data("optdigits.tes")
    probabilities = forward(images, model)[1]
    loss, accuracy = metrics(probabilities, labels)
    return dict(images=images.tolist(), labels=labels.tolist(),
                probabilities=probabilities.round(7).tolist(),
                accuracy=float(accuracy), loss=float(loss))


def computer_turn(board):
    if len(board) != 9 or any(c not in ".XO" for c in board):
        raise ValueError
    if board.count("X") - board.count("O") not in (0, 1):
        raise ValueError
    if not result(board):
        turn = "X" if board.count("X") == board.count("O") else "O"
        board = move(board, minimax(board, turn)[1], turn)
    return dict(board=board, outcome=result(board))


class Handler(BaseHTTPRequestHandler):
    def send_data(self, data, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        pages = {path: ("index.html", "text/html") for path in PAGES}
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
            if not isinstance(value, str):
                raise ValueError
            if self.path == "/chat":
                intent, answer = respond(value)
                data = dict(intent=intent, answer=answer)
            elif self.path == "/turn":
                data = computer_turn(value)
            else:
                return self.send_error(404)
            self.send_data(json.dumps(data).encode(), "application/json")
        except ValueError:
            self.send_error(400)


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        server.samples = json.dumps(predict_samples()).encode()
        for page in PAGES:
            url = "http://127.0.0.1:8765" + page
            print(url, flush=True)
            webbrowser.open_new_tab(url)
        server.serve_forever()
