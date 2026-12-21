# Study Buddy

Run `python bot.py` from this folder. For the browser version, follow the [shared setup](../README.md#quick-start) and open [/chatbot](http://127.0.0.1:8765/chatbot).

![Study Buddy running in Chrome](screenshot.png)

Try "Hi, any Python tips?", "How can I focus?", "Interview tips?" or "Suggest a hobby". Type bye to exit.

The chatbot checks case-insensitive regular expressions in order. Word boundaries keep "hi" from matching inside "this". The first matching rule supplies a fixed answer. Unsupported messages trigger a fallback. Ask for "Example" to use the last recognized topic. New chat clears that context. Add new topics to RULES above the greetings.
