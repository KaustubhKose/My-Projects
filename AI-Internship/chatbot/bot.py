"""A rule-based study assistant shared by the terminal and browser."""
import re

# Key, broad topic, keywords, explanation, example, exercise and answer.
LESSONS = [
    ("interview", "career", r"interviews?|tell me about yourself",
     "Pick one project and explain the problem, your contribution and how you checked the result.",
     "I built a digit classifier with NumPy. It reached 94.82% accuracy on 1,797 unseen samples. I reviewed the errors to see which digits it confused.",
     "How would you explain a technical project to someone outside your field?",
     "Start with the problem in everyday language, show one example and finish with a measurable result."),
    ("resume", "career", r"resumes?|cv|r[ée]sum[ée]s?",
     "Start a resume bullet with an action verb. Include your tool and a result you can verify.",
     "Built a NumPy digit classifier and measured 94.82% accuracy on 1,797 test images.",
     "How could you improve the bullet 'Worked on a chatbot'?",
     "Built a Python chatbot that recognizes four topics using regular expressions and handles unknown questions."),
    ("functions", "python", r"functions?|def|return value",
     "A function gives a reusable block of code a name. Parameters receive inputs and return sends a result back to the caller.",
     "def double(n):\n    return n * 2\n\nprint(double(4))  # 8",
     "What does double(7) return if double(n) returns n * 2?",
     "14. The argument 7 replaces n, so the function returns 7 * 2."),
    ("loops", "python", r"loops?|range|iteration",
     "A for loop visits each item in a sequence. A while loop repeats while a condition stays true.",
     "for n in range(3):\n    print(n * n)\n\n# Output on separate lines: 0, 1, 4",
     "Which numbers does range(2, 8, 2) produce?",
     "2, 4 and 6. Start at 2, step by 2 and stop before 8."),
    ("lists", "python", r"lists?|append|indexing",
     "A Python list stores items in order. Index 0 selects the first item and -1 selects the last.",
     "colors = ['blue', 'red']\ncolors.append('green')\nprint(colors[-1])  # green",
     "What is [10, 20, 30][1]?", "20. Python starts counting positions at zero."),
    ("revision", "study", r"exams?|revision|revise|memorize|remember|flashcards?",
     "Turn each heading into a question. Answer from memory, check your notes and revisit missed questions tomorrow.",
     "For Minimax, hide the diagram and draw a game tree with one winning move. Check it against your notes.",
     "How can you check whether you remember a definition?",
     "Close the book, write the definition in your own words and compare it with the original."),
    ("reading", "hobbies", r"books?|reading|stories",
     "Try a short story in a genre you already enjoy. Read one scene and predict what happens next.",
     "Read the opening of a mystery and list two clues before turning the page.",
     "Can you rewrite a scene from another character's point of view?",
     "Keep the events the same and change what the narrator notices or misunderstands."),
    ("music", "hobbies", r"music|songs?|guitar|piano",
     "Choose a favorite song and listen once for the rhythm and once for the melody.",
     "Clap along to a chorus, then hum the melody without the recording.",
     "Can you find the repeating rhythm in a song?",
     "Tap a steady beat and notice where the same pattern of accents returns."),
    ("career", "career", r"internships?|jobs?|careers?|portfolio",
     "Pick a role and compare its requirements with your projects. Choose one missing skill to practice this week.",
     "For a Python internship, link a small working project with a screenshot, setup instructions and tests.",
     "What belongs at the top of a project README?",
     "State the problem, show the result and give the shortest steps to run it."),
    ("python", "python", r"python|coding|programming|variables?",
     "Start with variables, loops and functions. Try a tiny program that prints a greeting using your name.",
     "name = 'Asha'\nprint('Hello, ' + name)",
     "What does print(2 ** 3) display?", "8. The ** operator raises 2 to the power of 3."),
    ("study", "study", r"study|studying|focus|concentrat(?:e|ion)|distract(?:ed|ions?)?|procrastinat\w*|time management",
     "Set one goal for the next 25 minutes. Put your phone out of reach and finish by writing down what you learned.",
     "Spend 5 minutes reviewing loops, 15 writing a program and 5 explaining the result without notes.",
     "How can you make 'study Python' easier to start?",
     "Make the goal specific. Write a loop that prints the first five squares in ten minutes."),
    ("hobbies", "hobbies", r"hobb(?:y|ies)|sports?|free time|bored|drawing|sketch\w*",
     "Try a short creative break. Sketch an everyday object, take a photo walk or make a playlist.",
     "Photograph the same object from three angles and choose the shot with the clearest outline.",
     "How could you practice drawing with only a pencil and paper?",
     "Draw a mug for one minute, then repeat with three minutes and add shadows."),
]

BY_KEY = {lesson[0]: lesson for lesson in LESSONS}
FOLLOWUPS = [
    (r"examples?|sample code|show me code", 4),
    (r"quiz|test me|practice|exercise|challenge", 5),
    (r"answer|solution|reveal", 6),
]
FALLBACK = "I didn't understand that. Try 'Explain lists', 'Study tips', 'Interview tips' or 'Suggest a hobby'."


def reply(message, context=""):
    text = " ".join(message.lower().split())
    if context not in BY_KEY:
        context = ""
    if re.fullmatch(r"(bye|goodbye|exit|quit)[.!?]*", text):
        return "exit", "Goodbye!", ""
    column = next((index for pattern, index in FOLLOWUPS
                   if re.search(rf"\b(?:{pattern})\b", text)), 3)
    lesson = next((row for row in LESSONS if re.search(rf"\b(?:{row[2]})\b", text)), None)
    if lesson is None and column != 3:
        if not context:
            return "help", "Which topic? Try 'Python loops', 'Exams', 'Resume' or 'Music'.", ""
        lesson = BY_KEY[context]
    if lesson:
        return lesson[1], lesson[column], lesson[0]
    for intent, pattern, answer in [
        ("thanks", r"thanks|thank you", "You're welcome!"),
        ("hello", r"hi|hello|hey|good morning", "Hello! What would you like to work on?"),
        ("help", r"help|topics|what can you do", "Ask about Python, studying, careers or hobbies. Then try 'Example' or 'Quiz me'."),
    ]:
        if re.search(rf"\b(?:{pattern})\b", text):
            return intent, answer, context
    return "unknown", FALLBACK, context


def respond(message, topic=""):
    return reply(message, topic)[:2]


def main():
    print("Study Buddy | Python, study tips, careers and hobbies | Type bye to leave.")
    context = ""
    while True:
        intent, answer, context = reply(input("You > "), context)
        print("Bot >", answer)
        if intent == "exit":
            break


if __name__ == "__main__":
    main()
