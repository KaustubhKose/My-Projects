# Handwritten digit classifier

Run `python train.py` from this folder. For the browser version, follow the [shared setup](../README.md#quick-start) and open [/digits](http://127.0.0.1:8765/digits).

![Handwritten digit classifier running in Chrome](screenshot.png)

Each row contains 64 pixel values and a digit label. Dividing by 16 scales the inputs to the range 0 to 1. The network passes these values through 48 ReLU units and a softmax layer with ten outputs. The largest probability determines the predicted digit.

Training uses NumPy for all calculations. Backpropagation computes the gradients of cross-entropy loss. Gradient descent updates both layers after each batch of up to 64 examples. The learning rate is 0.1 and the random seed is 42. Matplotlib saves the chart to results.png. Each run trains from scratch.

| Split | Samples | Cross-entropy after 40 epochs | Accuracy |
| --- | ---: | ---: | ---: |
| Training | 3,823 | 0.0718 | 98.33% |
| Test | 1,797 | 0.1654 | 94.82% |

The lower test accuracy shows a gap of 3.51 percentage points on unseen examples. The bottom row deliberately selects mistakes so you can compare similar shapes. It does not represent the overall error rate.

![Training curves and sample predictions](results.png)

Data credit and license information are available from [E. Alpaydin and C. Kaynak, Optical Recognition of Handwritten Digits, UCI Machine Learning Repository (1998)](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits). The original training and test files are included unchanged with their metadata. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Inspecting an error

The network predicts 1 for a handwritten 2.

![The network predicts 1 for a handwritten 2.](misclassification.png)
