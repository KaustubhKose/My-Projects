"""A small study assistant. Specific questions take priority over greetings."""
import re

RULES = [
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


def respond(message):
    if re.fullmatch(r"\s*(bye|goodbye|exit|quit)[.!?\s]*", message, re.I):
        return "exit", "Goodbye!"
    for intent, keywords, answer in RULES:
        if re.search(rf"\b(?:{keywords})\b", message, re.I):
            return intent, answer
    return "unknown", FALLBACK


def main():
    print("Study Buddy | Python, study tips, careers and hobbies | Type bye to leave.")
    while True:
        intent, answer = respond(input("You > "))
        print("Bot >", answer)
        if intent == "exit":
            break


if __name__ == "__main__":
    main()
