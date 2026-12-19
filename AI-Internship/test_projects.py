import unittest

import numpy as np

from chatbot.bot import respond
from digits.train import forward, load_data, metrics, train
from tictactoe.game import minimax, move, result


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
                squares = [minimax(board, turn)[1]]
                self.assertEqual(board[squares[0]], ".")
            for square in squares:
                explore(move(board, square, turn), "O" if turn == "X" else "X", human)

        for mark in ("X", "O"):
            explore("." * 9, "X", mark)
