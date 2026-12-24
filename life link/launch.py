"""Start the local demo or open the running instance."""
import threading
import time
import webbrowser
from urllib.request import urlopen

import uvicorn

URL = "http://127.0.0.1:8787/"


def running():
    try:
        with urlopen(URL + "api/health", timeout=.4) as res:
            return b'"online"' in res.read(100)
    except OSError:
        return False


def open_when_ready():
    for _ in range(30):
        if running():
            webbrowser.open_new_tab(URL)
            return
        time.sleep(.25)


if __name__ == "__main__":
    if running():
        webbrowser.open_new_tab(URL)
    else:
        threading.Thread(target=open_when_ready, daemon=True).start()
        uvicorn.run("server:app", host="127.0.0.1", port=8787)
