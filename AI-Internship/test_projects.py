import unittest

import numpy as np

from chatbot.bot import respond
from digits.train import forward, load_data, metrics, train
from tictactoe.game import choose_square, minimax, move, result


class DigitTests(unittest.TestCase):
    def test_metrics(self):
        loss, accuracy = metrics(np.array([[.8, .2], [.6, .4]]), np.array([0, 1]))
        self.assertAlmostEqual(loss, -np.log(.8 * .4) / 2)
        self.assertEqual(accuracy, .5)

    def test_learning(self):
        model, history = train(*load_data("optdigits.tra"), epochs=5)
        self.assertLess(history[-1, 0], history[0, 0])
        x, labels = load_data("optdigits.tes")
        _, prob = forward(x, model)
        np.testing.assert_allclose(prob.sum(axis=1), 1)
        self.assertGreater(metrics(prob, labels)[1], .85)


class BotTests(unittest.TestCase):
    def test_topics_and_commands(self):
        cases = {"Hi, PYTHON tips?": "python", "Studying": "study",
                 "interviews!": "career", "free time": "hobbies",
                 "this": "unknown", "": "unknown", "Bye!": "exit"}
        for message, intent in cases.items():
            with self.subTest(message=message):
                self.assertEqual(respond(message)[0], intent)


class GameTests(unittest.TestCase):
    def test_results(self):
        self.assertEqual(result("X...X...X"), "X")
        self.assertEqual(result("OOOXX...."), "O")
        self.assertEqual(result("XOXXOOOXX"), "Draw")
        self.assertIsNone(result("." * 9))

    def test_win_and_block(self):
        self.assertEqual(minimax("XX.OO....", "X")[1], 2)
        self.assertEqual(minimax("XX..O....", "O")[1], 2)

    def test_ai_never_loses(self):
        def explore(board, turn, human):
            if result(board):
                self.assertNotEqual(result(board), human)
                return
            if turn == human:
                squares = [i for i in range(9) if board[i] == "."]
            else:
                squares = [choose_square(board, turn, "expert", [0]*9, 0)]
                self.assertEqual(board[squares[0]], ".")
            for square in squares:
                explore(move(board, square, turn), "O" if turn == "X" else "X", human)

        for mark in ("X", "O"):
            explore("." * 9, "X", mark)

class AdaptiveTests(unittest.TestCase):
    def test_both_sides_can_win(self):
        import random
        from tictactoe.game import choose_square

        outcomes = set()
        rng = random.Random(42)
        counts = [0] * 9
        for _ in range(200):
            board = "." * 9
            while not result(board):
                square = rng.choice([i for i in range(9) if board[i] == "."])
                counts[square] += 1
                board = move(board, square, "X")
                if not result(board):
                    reply = choose_square(board, "O", "adaptive", counts, 0, rng)
                    self.assertEqual(board[reply], ".")
                    board = move(board, reply, "O")
            outcomes.add(result(board))
        self.assertEqual(outcomes, {"X", "O", "Draw"})

    def test_pattern_and_level(self):
        from unittest.mock import Mock
        from tictactoe.game import choose_square
        rng = Mock()
        rng.random.return_value = .5
        rng.choices.return_value = [0]
        counts = [4] + [0] * 8
        board = "....X...."
        choose_square(board, "O", "adaptive", counts, 0, rng)
        self.assertEqual(rng.choices.call_args.kwargs["weights"], [5] + [1] * 7)
        choose_square(board, "O", "adaptive", counts, 1, rng)
        rng.choices.assert_called_once()

    def test_hint_and_final_move(self):
        from browser import computer_turn
        self.assertIn("square 3", computer_turn("XX.OO....", advice=True)["hint"])
        final = computer_turn("XXXOO....")
        self.assertEqual(final["line"], (0, 1, 2))
        self.assertEqual(final["board"], "XXXOO....")

    def test_example(self):
        self.assertEqual(respond("Example", "career")[0], "career")
        self.assertNotEqual(respond("Example", "python")[1], respond("Example", "study")[1])


class ConversationTests(unittest.TestCase):
    def test_lesson_sequence(self):
        from chatbot.bot import reply
        _, _, topic = reply("How do Python functions work?")
        self.assertEqual(topic, "functions")
        self.assertIn("def double", reply("Example please", topic)[1])
        self.assertIn("double(7)", reply("Quiz me", topic)[1])
        self.assertIn("14", reply("Show answer", topic)[1])
        self.assertEqual(reply("thanks", topic)[2], topic)
        self.assertEqual(reply("interview tips", topic)[2], "interview")
        self.assertEqual(reply("bye", topic)[2], "")

    def test_lessons(self):
        from chatbot.bot import BY_KEY, reply
        for key in BY_KEY:
            with self.subTest(key=key):
                self.assertEqual(reply(key)[2], key)
                answers = {reply(prompt, key)[1] for prompt in ("Example", "Quiz me", "Show answer")}
                self.assertEqual(len(answers), 3)
        self.assertEqual(reply("Example")[0], "help")
        self.assertEqual(reply("weather", "study")[0], "unknown")
