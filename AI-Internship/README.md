# AI internship projects

The Week 1 brief asks for one task. All three are included here. Each folder contains the Python program, its browser interface, a screenshot and a guide.

| Project | What to try |
| --- | --- |
| [01 · Digit explorer](digits/) | Inspect the NumPy network's confidence, loss and accuracy. Compare a correct prediction with a mistake. |
| [02 · Study Buddy](chatbot/) | Choose one of four topics, ask for an example, then try a quiz and reveal the answer. |
| [03 · Tic-tac-toe](tictactoe/) | Try Adaptive for a winnable match or Expert for optimal Minimax. Check the scoreboard after a round. |

## Quick start

From this directory in PowerShell, use Python 3.12 to set up the browser apps and tests. Skip the first two commands if the environment is already configured.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe browser.py
```

The launcher trains the classifier and opens three tabs on port 8765. Keep the terminal open and press Ctrl+C to stop. To use another port, pass its number after browser.py. The web folder contains the shared page, styles and request helpers.

## Run one project in the terminal

```powershell
.\.venv\Scripts\python.exe digits/train.py
.\.venv\Scripts\python.exe chatbot/bot.py
.\.venv\Scripts\python.exe tictactoe/game.py
```

The chatbot and game only need Python. The digit classifier uses NumPy and Matplotlib. Run `.\.venv\Scripts\python.exe -m unittest -v` to verify all three projects.

## Browser previews

### [Digit explorer](digits/)

![Training curves and prediction confidence](digits/screenshot.png)

**Inspecting an error**

![The network predicts 1 for a handwritten 2.](digits/misclassification.png)

### [Study Buddy](chatbot/)

![A Python function and its output](chatbot/screenshot.png)

**Checking a quiz answer**

![Study Buddy explains why index 1 selects the second item in a Python list.](chatbot/quiz.png)

### [Tic-tac-toe](tictactoe/)

![Adaptive play with move counts and a hint](tictactoe/screenshot.png)

**Winning an Adaptive round**

![The board highlights the winning line and records the player victory.](tictactoe/player-win.png)
