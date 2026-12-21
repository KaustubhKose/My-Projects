"""Tic-tac-toe against a Minimax opponent."""
import random
from functools import cache

LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8),
         (0, 3, 6), (1, 4, 7), (2, 5, 8),
         (0, 4, 8), (2, 4, 6)]


def result(board):
    for a, b, c in LINES:
        if board[a] != "." and board[a] == board[b] == board[c]:
            return board[a]
    return "Draw" if "." not in board else None


def move(board, index, mark):
    return board[:index] + mark + board[index + 1:]


@cache
def minimax(board, turn):
    """Return (score, square). X maximizes and O minimizes."""
    outcome = result(board)
    if outcome:
        value = board.count(".") + 1  # Favor faster wins.
        return {"X": value, "O": -value, "Draw": 0}[outcome], None

    other = "O" if turn == "X" else "X"
    choices = []
    for square in (4, 0, 2, 6, 8, 1, 3, 5, 7):
        if board[square] == ".":
            score, _ = minimax(move(board, square, turn), other)
            choices.append((score, square))
    choose = max if turn == "X" else min
    return choose(choices, key=lambda choice: choice[0])


def choose_square(board, turn, mode, counts, level, rng=random):
    """Use perfect play or mix it with a prediction of the player's next square."""
    best = minimax(board, turn)[1]
    if mode == "expert":
        return best
    # A win raises the chance of perfect play. A loss lowers it.
    chance = 0.15 if mode == "practice" else 0.45 + 0.15 * level
    if rng.random() < chance:
        return best
    free = [i for i, cell in enumerate(board) if cell == "."]
    # Give every legal move a chance, even when few observations are available.
    weights = [1 + min(counts[i], 6) if mode == "adaptive" else 1 for i in free]
    return rng.choices(free, weights=weights)[0]


def hint(board, turn):
    other = "O" if turn == "X" else "X"
    square = minimax(board, turn)[1]
    if result(move(board, square, turn)) == turn:
        reason = "Complete your line."
    elif result(move(board, square, other)) == other:
        reason = "Block your opponent's line."
    elif square == 4:
        reason = "The center belongs to four possible lines."
    else:
        reason = "This is the best continuation under perfect play."
    return f"Try square {square + 1}. {reason}"


def display(board):
    cells = [str(i + 1) if mark == "." else mark for i, mark in enumerate(board)]
    rows = [" " + " | ".join(cells[i:i + 3]) for i in (0, 3, 6)]
    print("\n" + "\n---+---+---\n".join(rows) + "\n")


def play(human, mode="adaptive", counts=None, level=0):
    if counts is None:
        counts = [0] * 9
    board, turn = "." * 9, "X"
    while not result(board):
        if turn == human:
            display(board)
            answer = input("Square 1-9, H for hint or Q to quit > ").strip().upper()
            if answer == "Q":
                return None
            if answer == "H":
                print(hint(board, turn))
                continue
            if answer not in list("123456789") or board[int(answer) - 1] != ".":
                print("Choose an open numbered square.")
                continue
            square = int(answer) - 1
            counts[square] += 1
        else:
            square = choose_square(board, turn, mode, counts, level)
            print(f"Computer plays {square + 1}.")
        board = move(board, square, turn)
        turn = "O" if turn == "X" else "X"

    display(board)
    if result(board) == "Draw":
        return "Draws"
    return "Wins" if result(board) == human else "Losses"


def main():
    scores = {"Wins": 0, "Losses": 0, "Draws": 0}
    counts = [0] * 9
    level = 0
    print("Tic-tac-toe | X goes first")
    while True:
        human = input("Play as X or O (Q to quit) > ").strip().upper()
        if human == "Q":
            break
        if human not in ("X", "O"):
            print("Enter X, O or Q.")
            continue
        mode = input("Adaptive (Enter), practice or expert > ").strip().lower() or "adaptive"
        if mode not in ("adaptive", "practice", "expert"):
            print("Unknown difficulty.")
            continue
        outcome = play(human, mode, counts, level)
        if outcome is None:
            break
        scores[outcome] += 1
        if mode == "adaptive":
            change = {"Wins": 1, "Draws": 0, "Losses": -1}[outcome]
            level = max(-2, min(2, level + change))
        print({"Wins": "You win!", "Losses": "Computer wins.", "Draws": "Draw!"}[outcome])
        print(" | ".join(f"{key} {value}" for key, value in scores.items()))


if __name__ == "__main__":
    main()
