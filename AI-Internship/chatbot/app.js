function chatbot() {
  heading("Study Buddy", "Explore a topic, see an example or test yourself.", "02 / Rule-based chat");
  panel.innerHTML = `<div class="row chathead"><span class="label" id="topic"></span>
    <button id="clear">New chat</button></div><div id="log" role="log"></div>
    <div class="chips"></div><form>
    <input aria-label="Message" placeholder="Ask a question..." maxlength="500" autocomplete="off">
    <button class="primary">Send &uarr;</button></form>`;
  const input = $("input");
  let topic = "";

  function bubble(text, mine=false) {
    const code = !mine && text.includes("\n");
    const item = document.createElement(code ? "pre" : "div");
    item.className = mine ? "bubble me" : "bubble";
    item.textContent = text;
    $("#log").append(item);
    $("#log").scrollTop = $("#log").scrollHeight;
  }

  function suggestions(quiz=false) {
    $("#topic").textContent = topic ? "Current topic / " + topic : "Choose a topic";
    const prompts = topic ? ["Example", "Quiz me", ...(quiz ? ["Show answer"] : []), "Change topic"]
                          : ["Python loops", "Study tips", "Interview tips", "Hobbies"];
    $(".chips").replaceChildren();
    for (const prompt of prompts) {
      const button = document.createElement("button");
      button.textContent = prompt;
      button.onclick = () => {
        if (input.disabled) return;
        if (prompt === "Change topic") {
          topic = "";
          suggestions();
          input.focus();
        } else send(prompt);
      };
      $(".chips").append(button);
    }
  }

  function reset() {
    topic = "";
    $("#log").replaceChildren();
    input.value = "";
    bubble("Hi! What would you like to learn about today? I can help with Python, studying, careers and hobbies.");
    suggestions();
  }

  async function send(text) {
    if (!text || input.disabled) return;
    input.disabled = $("#clear").disabled = true;
    input.value = "";
    bubble(text, true);
    try {
      const result = await api("/chat", {text, topic});
      topic = result.context;
      bubble(result.answer);
      suggestions(/\b(quiz|test me|practice|exercise|challenge)\b/i.test(text));
    } finally {
      input.disabled = $("#clear").disabled = false;
      input.focus();
    }
  }
  $("#clear").onclick = reset;
  $("form").onsubmit = e => { e.preventDefault(); send(input.value.trim()); };
  reset();
}

chatbot();
