const $ = selector => document.querySelector(selector);
const panel = $("#panel");
const page = location.pathname.slice(1);
document.body.className = page;

function heading(title, subtitle, tag) {
  document.title = title + " | Prism AI";
  $("h1").textContent = title;
  $("#intro").textContent = subtitle;
  $("#tag").textContent = tag;
}

async function api(path, value) {
  $("#error").textContent = "";
  const options = value === undefined ? {} : {method:"POST", body:JSON.stringify(value)};
  const response = await fetch(path, options);
  if (!response.ok) throw Error("Request failed");
  return response.json();
}
window.onunhandledrejection = () => {
  $("#error").textContent = "Could not reach the project. Check the local server and reload.";
};

async function digits() {
  heading("Digit explorer", "Explore handwritten samples and see how the network ranks each digit.", "01 / Neural network");
  panel.textContent = "Loading predictions...";
  const data = await api("/samples");
  const total = data.labels.length;
  panel.innerHTML = `
    <div class="stats"><div><b>${(100*data.accuracy).toFixed(2)}%</b>Test accuracy</div>
    <div><b>${data.loss.toFixed(4)}</b>Test loss</div><div><b>${total}</b>Samples</div></div>
    <div class="split"><div><canvas width="8" height="8"></canvas><div id="answer" aria-live="polite"></div></div>
    <div><div class="label">Model confidence</div><div id="bars"></div></div></div>
    <div class="row"><button id="miss">Next mistake</button><small id="number"></small>
    <button class="primary" id="next">Next sample &rarr;</button></div>`;
  const ctx = $("canvas").getContext("2d");
  const guess = row => row.indexOf(Math.max(...row));
  let index = 0;
  function show() {
    data.images[index].forEach((pixel, i) => {
      ctx.fillStyle = "rgb(" + [8+110*pixel,8+230*pixel,36+219*pixel].join(",") + ")";
      ctx.fillRect(i%8, Math.floor(i/8), 1, 1);
    });
    const scores = data.probabilities[index];
    $("#number").textContent = (index+1) + " / " + total;
    $("#answer").textContent = "Actual " + data.labels[index] + "    |    Predicted " + guess(scores);
    $("#bars").innerHTML = scores.map((p,i) =>
      `<div>${i}<aside class="track"><b style="width:${100*p}%"></b></aside><span>${(100*p).toFixed(2)}%</span></div>`).join("");
  }
  $("#next").onclick = () => { index = (index+1)%total; show(); };
  $("#miss").onclick = () => {
    for (let n=0; n<total; n++) {
      index = (index+1)%total;
      if (guess(data.probabilities[index]) !== data.labels[index]) break;
    }
    show();
  };
  show();
}

function chatbot() {
  heading("Study Buddy", "Ask a question or pick a topic to get started.", "02 / Rule-based chat");
  panel.innerHTML = `<div id="log" role="log"></div><div class="chips"></div>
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
  bubble("Hi! I'm Study Buddy. I can share tips on Python, studying, careers and hobbies.");
  async function send(text) {
    if (!text || input.disabled) return;
    input.disabled = true;
    input.value = "";
    bubble(text, true);
    try {
      const reply = await api("/chat", text);
      bubble(reply.answer);
    } finally {
      input.disabled = false;
      input.focus();
    }
  }
  for (const topic of ["Python", "Study tips", "Career", "Hobbies"]) {
    const button = document.createElement("button");
    button.textContent = topic;
    button.onclick = () => send(topic);
    $(".chips").append(button);
  }
  $("form").onsubmit = e => { e.preventDefault(); send(input.value.trim()); };
}

function game() {
  heading("Tic-tac-toe", "Take on Minimax. Choose your side to begin.", "03 / Strategy game");
  panel.innerHTML = `<div class="stats"></div><div class="row"><div>
    <button id="x">Play X</button> <button id="o">Play O</button></div>
    <button id="restart">New round</button></div>
    <div id="board"></div><div id="status" role="status"></div>`;
  let human = "X", board, busy, outcome;
  const scores = {Wins:0, Draws:0, Losses:0};
  function render() {
    $(".stats").innerHTML = Object.entries(scores).map(([name,n]) => `<div><b>${n}</b>${name}</div>`).join("");
    $("#status").textContent = outcome ? (outcome==="Draw" ? "Draw!" : outcome===human ? "You win!" : "Computer wins!") :
      busy ? "Computer is thinking..." : "Your turn  /  " + human;
    $("#board").replaceChildren();
    [...board].forEach((mark,i) => {
      const tile = document.createElement("button");
      tile.disabled = busy || !!outcome || mark!==".";
      tile.textContent = mark==="." ? "" : mark;
      tile.className = mark.toLowerCase();
      tile.setAttribute("aria-label", "Square " + (i+1) + " " + tile.textContent);
      tile.onclick = () => {
        board = board.slice(0,i) + human + board.slice(i+1);
        respond();
      };
      $("#board").append(tile);
    });
    for (const btn of document.querySelectorAll(".row button")) btn.disabled = busy;
  }
  async function respond() {
    busy = true;
    render();
    try {
      const reply = await api("/turn", board);
      board = reply.board;
      outcome = reply.outcome;
      if (outcome) scores[outcome==="Draw" ? "Draws" : outcome===human ? "Wins" : "Losses"]++;
    } catch (error) {
      outcome = "offline";
      throw error;
    } finally {
      busy = false;
      render();
      if (outcome==="offline") $("#status").textContent = "Round interrupted";
    }
  }
  function start(mark) {
    human = mark;
    board = ".........";
    outcome = null;
    busy = false;
    $("#x").className = human==="X" ? "active" : "";
    $("#o").className = human==="O" ? "active" : "";
    if (human==="O") respond();
    else render();
  }
  $("#x").onclick = () => start("X");
  $("#o").onclick = () => start("O");
  $("#restart").onclick = () => start(human);
  start("X");
}

({digits, chatbot, game})[page]();
