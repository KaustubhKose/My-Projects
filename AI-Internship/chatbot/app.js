function chatbot() {
  heading("Study Buddy", "Ask a question or pick a topic to get started.", "02 / Rule-based chat");
  panel.innerHTML = `<div class="row chathead"><span class="label" id="topic">Four topics</span><button id="clear">New chat</button></div><div id="log" role="log"></div><div class="chips"></div>
    <form><input aria-label="Message" placeholder="Type a message..." maxlength="500" autocomplete="off">
    <button class="primary">Send &uarr;</button></form>`;
  const input = $("input");
  function bubble(text, mine=false) {
    const item = document.createElement("div");
    item.className = mine ? "bubble me" : "bubble";
    item.textContent = text;
    $("#log").append(item);
    $("#log").scrollTop = $("#log").scrollHeight;
  }
  let topic = "";
  function welcome() {
    bubble("Hi! I'm Study Buddy. I can share tips on Python, studying, careers and hobbies. Ask for an example after choosing a topic.");
  }
  welcome();
  $("#clear").onclick = () => {
    topic = "";
    $("#topic").textContent = "Four topics";
    $("#log").replaceChildren();
    input.value = "";
    welcome();
  };
  async function send(text) {
    if (!text || input.disabled) return;
    input.disabled = $("#clear").disabled = true;
    input.value = "";
    bubble(text, true);
    try {
      const reply = await api("/chat", {text, topic});
      if (["python","study","career","hobbies"].includes(reply.intent)) topic = reply.intent;
      if (reply.intent === "exit") topic = "";
      $("#topic").textContent = "Matched intent / " + reply.intent;
      bubble(reply.answer);
    } finally {
      input.disabled = $("#clear").disabled = false;
      input.focus();
    }
  }
  for (const topic of ["Python", "Study tips", "Career", "Hobbies", "Example"]) {
    const button = document.createElement("button");
    button.textContent = topic;
    button.onclick = () => send(topic);
    $(".chips").append(button);
  }
  $("form").onsubmit = e => { e.preventDefault(); send(input.value.trim()); };
}

chatbot();
