"""Classify 8 by 8 handwritten digits using one hidden layer."""
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent


def load_data(filename):
    rows = np.loadtxt(ROOT / filename, delimiter=",")
    return rows[:, :-1] / 16, rows[:, -1].astype(int)


def forward(x, model):
    w1, b1, w2, b2 = model
    hidden = np.maximum(0, x @ w1 + b1)  # ReLU
    scores = hidden @ w2 + b2
    # Subtracting each row's maximum keeps softmax from overflowing.
    weights = np.exp(scores - scores.max(axis=1, keepdims=True))
    return hidden, weights / weights.sum(axis=1, keepdims=True)


def metrics(prob, labels):
    correct_prob = prob[np.arange(len(labels)), labels]
    loss = -np.log(correct_prob.clip(1e-15)).mean()
    accuracy = (prob.argmax(axis=1) == labels).mean()
    return loss, accuracy


def train(x, labels, epochs=40, rate=0.1):
    rng = np.random.default_rng(42)
    model = [rng.normal(0, np.sqrt(2 / 64), (64, 48)), np.zeros(48),
             rng.normal(0, np.sqrt(2 / 48), (48, 10)), np.zeros(10)]
    targets = np.eye(10)[labels]
    history = []
    for epoch in range(1, epochs + 1):
        order = rng.permutation(len(x))
        for start in range(0, len(x), 64):
            ids = order[start:start + 64]
            batch = x[ids]
            hidden, prob = forward(batch, model)

            # Backpropagate cross-entropy through softmax, then ReLU.
            output_error = (prob - targets[ids]) / len(ids)
            hidden_error = (output_error @ model[2].T) * (hidden > 0)
            gradients = [batch.T @ hidden_error, hidden_error.sum(axis=0),
                         hidden.T @ output_error, output_error.sum(axis=0)]
            for param, gradient in zip(model, gradients):
                param -= rate * gradient

        loss, accuracy = metrics(forward(x, model)[1], labels)
        history.append((loss, accuracy))
        if epoch == 1 or epoch % 10 == 0:
            print(f"Epoch {epoch:2} | loss {loss:.4f} | accuracy {accuracy:.2%}")
    return model, np.array(history)


def plot_results(history, images, labels, prob):
    import matplotlib.pyplot as plt

    loss, accuracy = metrics(prob, labels)
    fig = plt.figure(figsize=(11, 7), layout="constrained")
    fig.suptitle(f"Handwritten digits   /   Test accuracy {accuracy:.2%}   /   Loss {loss:.4f}")
    grid = fig.add_gridspec(3, 10, height_ratios=[2, 1, 1])
    epochs = np.arange(1, len(history) + 1)
    for i, title in enumerate(["Training loss", "Training accuracy (%)"]):
        ax = fig.add_subplot(grid[0, i * 5:i * 5 + 5])
        ax.plot(epochs, history[:, i] * (100 if i else 1), color="#007970")
        ax.set(title=title, xlabel="Epoch")
        ax.grid(alpha=0.2)

    predictions = prob.argmax(axis=1)
    # Include mistakes so the reader can inspect failures.
    examples = np.r_[0:10, np.flatnonzero(predictions != labels)[:10]]
    for i, index in enumerate(examples):
        ax = fig.add_subplot(grid[1 + i // 10, i % 10])
        ax.imshow(images[index].reshape(8, 8), cmap="gray")
        actual, guess = labels[index], predictions[index]
        ax.set_title(f"{actual} → {guess}", color="#007970" if actual == guess else "#bd3527")
        ax.axis("off")
    fig.supxlabel("Actual → Predicted     |     First ten test samples above, mistakes below")
    fig.savefig(ROOT / "results.png", dpi=150)
    plt.close(fig)


if __name__ == "__main__":
    model, history = train(*load_data("optdigits.tra"))
    x, labels = load_data("optdigits.tes")
    _, prob = forward(x, model)
    loss, accuracy = metrics(prob, labels)
    print(f"Test ({len(labels)} samples) | loss {loss:.4f} | accuracy {accuracy:.2%}")
    plot_results(history, x, labels, prob)
    print("Saved", ROOT / "results.png")
