# Tic-tac-toe

Run `python game.py` from this folder. For the browser version, follow the [shared setup](../README.md#quick-start) and open [/game](http://127.0.0.1:8765/game).

![Tic-tac-toe running in Chrome](screenshot.png)

Choose X to start or O to let the computer open. Enter a displayed number to move. Choose a side again after each round, or enter Q to quit. Wins, losses and draws are recorded from the player's perspective until the program closes.

### Playing and learning

| Mode | Computer strategy |
| --- | --- |
| Practice | Uses Minimax with 15% probability and otherwise chooses uniformly among legal moves. |
| Adaptive (default) | Starts at 45% Minimax. A human win raises that probability by 15 percentage points and a loss lowers it by 15, bounded between 15% and 75%. Draws leave it unchanged. |
| Expert | Uses optimal Minimax every turn. A draw is the best possible human result. |

On other Adaptive turns the computer favors open squares you took often, with weight 1 plus the number of times you used each square, capped at 7. This is a simple frequency model. It cannot predict an entire strategy or guarantee alternating wins. The browser shows your counts in a 3 by 3 grid. Counts include moves from all modes, while each mode has its own browser scoreboard. The CLI combines scores. Memory lasts for the current page or CLI session. Use Reset scores & memory to start over.

Use Get hint or press H at the CLI square prompt for Minimax advice. Squares are numbered left to right, starting at 1 in the top left.

Minimax explores legal moves until a win or draw. X chooses the highest score and O the lowest. A draw scores zero. Weighting wins by remaining spaces favors quicker victories. Caching reuses the answer whenever different moves reach the same position.

## Winning an Adaptive round

The board highlights the winning line and records the player victory.

![The board highlights the winning line and records the player victory.](player-win.png)
