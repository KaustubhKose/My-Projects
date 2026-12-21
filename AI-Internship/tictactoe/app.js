function game() {
  heading("Tic-tac-toe", "Play a round, spot your patterns and try a new strategy.", "03 / Strategy game");
  panel.innerHTML = `
    <div class="stats"></div>
    <div class="arena">
      <div>
        <div id="status" role="status"></div>
        <div id="board"></div>
        <div class="actions"><button id="hint">Get hint</button>
        <button class="primary" id="restart">New round</button></div>
        <div id="advice" aria-live="polite"></div>
      </div>
      <aside class="controls">
        <div class="row"><span class="label">Your side</span><div>
          <button id="x">X</button> <button id="o">O</button></div></div>
        <label for="mode" class="label">Opponent</label>
        <select id="mode"><option value="adaptive">Adaptive</option>
        <option value="practice">Practice</option><option value="expert">Expert</option></select>
        <p id="description"></p>
        <div class="row"><span class="label">Your moves</span><small id="count"></small></div>
        <div id="heat"></div>
        <small>Counts by square across rounds. Changing sides or modes starts a new round.</small>
        <button id="reset">Reset scores &amp; memory</button>
      </aside>
    </div>`;
  const modes = ["practice","adaptive","expert"];
  let human = "X", board, busy, outcome, line, level, counts, scores, advice;
  const mode = () => $("#mode").value;
  const payload = () => ({board, mode:mode(), counts, level});

  function render() {
    const score = scores[mode()];
    $(".stats").innerHTML = Object.entries(score).map(([name,n]) =>
      `<div><b>${n}</b>${name}</div>`).join("");
    $("#status").textContent = outcome === "offline" ? "Round interrupted" :
      outcome ? (outcome==="Draw" ? "Draw!" : outcome===human ? "You win!" : "Computer wins!") :
      busy ? "Thinking..." : "Your turn  /  " + human;
    $("#description").textContent = {
      practice:"Mostly random moves. Look for an open line of three.",
      adaptive:`Perfect play on ${45+15*level}% of turns on average. Otherwise I favor squares you use often. Wins raise the challenge and losses lower it.`,
      expert:"Full Minimax on every turn. Aim for a draw against perfect play."
    }[mode()];
    $("#count").textContent = counts.reduce((a,b)=>a+b,0) + " played";
    $("#heat").replaceChildren();
    $("#board").replaceChildren();
    [...board].forEach((mark,i) => {
      const cell = document.createElement("div");
      cell.textContent = counts[i];
      cell.title = "Square " + (i+1);
      cell.style.background = "rgba(255,144,215," + (.06+.4*counts[i]/Math.max(...counts,1)) + ")";
      $("#heat").append(cell);
      const tile = document.createElement("button");
      tile.disabled = busy || !!outcome || mark!==".";
      tile.textContent = mark==="." ? i+1 : mark;
      tile.className = mark==="." ? "empty" : mark.toLowerCase();
      if (line.includes(i)) tile.classList.add("winner");
      tile.setAttribute("aria-label", "Square " + (i+1) + " " + (mark==="." ? "empty" : mark));
      tile.onclick = () => {
        board = board.slice(0,i) + human + board.slice(i+1);
        counts[i]++;
        requestMove(false);
      };
      $("#board").append(tile);
    });
    $("#advice").textContent = advice;
    for (const control of panel.querySelectorAll(".controls button, select, .actions button")) control.disabled = busy;
    $("#hint").disabled = busy || !!outcome;
    for (const mark of ["X","O"]) {
      const button = $("#"+mark.toLowerCase());
      button.className = human===mark ? "active" : "";
      button.setAttribute("aria-pressed",human===mark);
    }
  }

  async function requestMove(askHint) {
    busy = true;
    advice = "";
    render();
    try {
      const reply = await api("/turn", {...payload(), advice:askHint});
      if (askHint) {
        advice = reply.hint;
        return;
      }
      ({board, outcome, line} = reply);
      if (outcome) {
        const change = outcome==="Draw" ? 0 : outcome===human ? 1 : -1;
        scores[mode()][change===0 ? "Draws" : change===1 ? "Wins" : "Losses"]++;
        if (mode()==="adaptive") level = Math.min(2,Math.max(-2,level+change));
      }
    } catch (error) {
      outcome = "offline";
      throw error;
    } finally {
      busy = false;
      render();
    }
  }

  function start(mark) {
    human = mark;
    board = ".........";
    outcome = null;
    line = [];
    advice = "";
    busy = false;
    if (human==="O") requestMove(false);
    else render();
  }
  function reset() {
    scores = {};
    for (const name of modes) scores[name] = {Wins:0, Draws:0, Losses:0};
    level = 0;
    counts = Array(9).fill(0);
    start(human);
  }
  $("#x").onclick = () => start("X");
  $("#o").onclick = () => start("O");
  $("#hint").onclick = () => requestMove(true);
  $("#restart").onclick = $("#mode").onchange = () => start(human);
  $("#reset").onclick = reset;
  reset();
}

game();
