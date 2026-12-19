# AI internship projects

Three independent Python projects. Each script runs from the terminal. The dataset and example chart are included.

## Quick start

Open PowerShell in the extracted folder. With Python 3.12 installed, create a local environment once.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

If you use uv, run `uv venv --python 3.12 .venv` followed by `uv pip install -r requirements.txt` instead. The original workspace already has this environment.

Run any of the following commands. The chatbot and game also run with standard Python alone.

```powershell
.\.venv\Scripts\python.exe digits/train.py
.\.venv\Scripts\python.exe chatbot/bot.py
.\.venv\Scripts\python.exe tictactoe/game.py
.\.venv\Scripts\python.exe -m unittest -v
```

## 1. Handwritten digit recognition

Each row contains 64 pixel values and a digit label. Dividing by 16 scales the inputs to the range 0 to 1. The network passes these values through 48 ReLU units and a softmax layer with ten outputs. The largest probability determines the predicted digit.

Training uses NumPy for all calculations. Backpropagation computes the gradients of cross-entropy loss. Gradient descent updates both layers after each batch of up to 64 examples. The learning rate is 0.1 and the random seed is 42. Matplotlib saves the chart to digits/results.png. Each run trains from scratch.

| Split | Samples | Cross-entropy after 40 epochs | Accuracy |
| --- | ---: | ---: | ---: |
| Training | 3,823 | 0.0718 | 98.33% |
| Test | 1,797 | 0.1654 | 94.82% |

The lower test accuracy shows a gap of 3.51 percentage points on unseen examples. The bottom row deliberately selects mistakes so you can compare similar shapes. It does not represent the overall error rate.

![Training curves and sample predictions](digits/results.png)

Data credit and license information are available from [E. Alpaydin and C. Kaynak, Optical Recognition of Handwritten Digits, UCI Machine Learning Repository (1998)](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits). The original training and test files are included unchanged with their metadata. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## 2. Study Buddy

Try "Hi, any Python tips?", "How can I focus?", "Interview tips?" or "Suggest a hobby". Type bye to exit.

The chatbot checks case-insensitive regular expressions in order. Word boundaries keep "hi" from matching inside "this". The first matching rule supplies a fixed answer. Unsupported messages trigger a fallback. Each message is independent, so follow-up questions need their own keywords. Add new topics to RULES above the greetings.

## 3. Tic-tac-toe

Choose X to start or O to let the computer open. Enter a displayed number to move. Choose a side again after each round, or enter Q to quit. Wins, losses and draws are recorded from the player's perspective until the program closes.

Minimax explores legal moves until a win or draw. X chooses the highest score and O the lowest. A draw scores zero. Weighting wins by remaining spaces favors quicker victories. Caching reuses the answer whenever different moves reach the same position.

## Verification

The six unittest cases check loss and accuracy against known values, learning over five epochs, probability sums, chatbot routing and fallback, board outcomes, tactical moves and every human response to the computer's strategy on both sides.

## Browser interface

After setup, run `.\.venv\Scripts\python.exe browser.py` once from PowerShell. It trains the network and opens three local tabs at http://127.0.0.1:8765 using /digits, /chatbot and /game. Keep the terminal open while using the apps. Press Ctrl+C there to stop the server. If already running, reopen the URLs directly.

The digit explorer cycles through real test images and can jump to mistakes. The chat shortcuts send example prompts. The scoreboard lasts until you refresh or close the game tab.

## Browser screenshots

### Digit explorer

![The network correctly classifies a handwritten 8 with 99.97% confidence](digits/screenshot.png)

### Study Buddy

![Study Buddy answers questions about studying and internship interviews](chatbot/screenshot.png)

### Tic-tac-toe

![A game against Minimax after six moves, with X to play](tictactoe/screenshot.png)
