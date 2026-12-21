# Study Buddy

Run `python bot.py` from this folder. For the browser version, follow the [shared setup](../README.md#quick-start) and open [Chat](http://127.0.0.1:8765/chatbot).

![A Python function example in Study Buddy](screenshot.png)

| Topic | Try asking about |
| --- | --- |
| Python | Functions, loops, lists and variables |
| Studying | Revision, exam preparation and focus |
| Careers | Interviews, resumes and internships |
| Hobbies | Reading, music and creative activities |

Ask "How do Python functions work?" and then choose **Example**, **Quiz me** and **Show answer**. Compare your own answer with the explanation. The bot uses fixed rules and does not grade free-form answers.

The first matching keyword pattern selects a lesson. Follow-ups use the current lesson until you switch subjects. **Change topic** keeps the transcript, while **New chat** clears it. The terminal version supports the same prompts. Type **bye** to exit.

## Checking a quiz answer

Study Buddy explains why index 1 selects the second item in a Python list.

![Study Buddy explains why index 1 selects the second item in a Python list.](quiz.png)
