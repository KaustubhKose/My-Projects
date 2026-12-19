"""Tic-tac-toe against a Minimax opponent."""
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


def display(board):
    cells = [str(i + 1) if mark == "." else mark for i, mark in enumerate(board)]
    rows = [" " + " | ".join(cells[i:i + 3]) for i in (0, 3, 6)]
    print("\n" + "\n---+---+---\n".join(rows) + "\n")


def play(human):
    board, turn = "." * 9, "X"
    while not result(board):
        if turn == human:
            display(board)
            answer = input("Square 1-9 or Q to quit > ").strip().upper()
            if answer == "Q":
                return None
            if answer not in list("123456789") or board[int(answer) - 1] != ".":
                print("Choose an open numbered square.")
                continue
            square = int(answer) - 1
        else:
            _, square = minimax(board, turn)
            print(f"Computer plays {square + 1}.")
        board = move(board, square, turn)
        turn = "O" if turn == "X" else "X"

    display(board)
    if result(board) == "Draw":
        return "Draws"
    return "Wins" if result(board) == human else "Losses"


def main():
    scores = {"Wins": 0, "Losses": 0, "Draws": 0}
    print("Tic-tac-toe | X goes first")
    while True:
        human = input("Play as X or O (Q to quit) > ").strip().upper()
        if human == "Q":
            break
        if human not in ("X", "O"):
            print("Enter X, O or Q.")
            continue
        outcome = play(human)
        if outcome is None:
            break
        scores[outcome] += 1
        print({"Wins": "You win!", "Losses": "Computer wins.", "Draws": "Draw!"}[outcome])
        print(" | ".join(f"{key} {value}" for key, value in scores.items()))


if __name__ == "__main__":
    main()
