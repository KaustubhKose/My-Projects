"""A small study assistant. Specific questions take priority over greetings."""
import re

EXAMPLES = {
    "career": "Try this interview opener. 'I built a digit classifier using NumPy. I tested it on unseen handwriting and reviewed the mistakes.' Add one challenge you solved.",
    "python": "Try this loop in Python. for n in range(3): print(n * n)  It prints 0, 1 and 4.",
    "study": "After learning Minimax, draw a board with two open squares. Predict each outcome before checking your code.",
    "hobbies": "Take three photos of the same object from different angles. Pick the one that tells the clearest story.",
}

RULES = [
    ("career", r"interviews?", "Prepare a 60-second story about a project. Explain the problem, what you built and how you tested it."),
    ("python", r"loops?", "A for loop visits each item in a sequence. Try asking for an example."),
    ("python", r"functions?", "A function groups reusable steps. Define one with def, pass in a value and return the result."),
    ("study", r"exams?|revision", "Write three questions from your notes. Answer them tomorrow without looking, then revisit only the ones you missed."),
    ("hobbies", r"books?|reading", "Choose a short story and write a different ending in five sentences."),
    ("python", r"python|coding|programming|loops?|functions?",
     "Try writing a Python function that counts vowels. Test it with an empty string and mixed case."),
    ("study", r"study|studying|exams?|revision|focus",
     "Pick one topic, study for 25 minutes, then close your notes and explain it from memory."),
    ("career", r"internships?|jobs?|interviews?|resume|cv|career",
     "Choose one project for your resume. Describe the problem, your contribution and a result you measured."),
    ("hobbies", r"hobb(?:y|ies)|music|books?|sports?|free time",
     "For a short creative break, try sketching something on your desk or making a playlist."),
    ("hello", r"hi|hello|hey|good morning", "Hello! Ask me about Python, studying, careers or hobbies."),
    ("thanks", r"thanks|thank you", "You're welcome!"),
    ("help", r"help|topics", "Try 'How can I focus?' or 'Any interview tips?'"),
]
FALLBACK = "I didn't understand that. Try Python, study tips, careers or hobbies."


def respond(message, topic=""):
    if topic in EXAMPLES and re.fullmatch(r"\s*(?:another |give me an |show me an |an )?example[.!?\s]*", message, re.I):
        return topic, EXAMPLES[topic]
    if re.fullmatch(r"\s*(bye|goodbye|exit|quit)[.!?\s]*", message, re.I):
        return "exit", "Goodbye!"
    for intent, keywords, answer in RULES:
        if re.search(rf"\b(?:{keywords})\b", message, re.I):
            return intent, answer
    return "unknown", FALLBACK


def main():
    print("Study Buddy | Python, study tips, careers and hobbies | Type bye to leave.")
    topic = ""
    while True:
        intent, answer = respond(input("You > "), topic)
        if intent in EXAMPLES:
            topic = intent
        print("Bot >", answer)
        if intent == "exit":
            break


if __name__ == "__main__":
    main()
