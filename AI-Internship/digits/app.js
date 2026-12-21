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
  const errors = data.labels.filter((label,i) => guess(data.probabilities[i]) !== label).length;
  const chart = document.createElement("details");
  chart.innerHTML = `<summary>Training curves &middot; ${data.history.length} epochs &middot; ${errors} test errors</summary>
    <div class="graphs"></div><small>64 inputs &rarr; 48 ReLU units &rarr; 10 softmax probabilities</small>`;
  panel.append(chart);
  for (const [column, name] of ["Loss", "Accuracy"].entries()) {
    const values = data.history.map(row => row[column]);
    const max = Math.max(...values), min = Math.min(...values);
    const points = values.map((v,i) => (4+292*i/(values.length-1)) + "," + (84-78*(v-min)/(max-min || 1)));
    const format = v => column ? (100*v).toFixed(2)+"%" : v.toFixed(3);
    $(".graphs").insertAdjacentHTML("beforeend", `<div>${name} &middot; ${format(values[0])} &rarr; ${format(values.at(-1))}
      <svg viewBox="0 0 300 90" role="img" aria-label="Training ${name} by epoch"><polyline fill="none" stroke="currentColor" stroke-width="3" points="${points.join(" ")}"/></svg></div>`);
  }
  function show() {
    data.images[index].forEach((pixel, i) => {
      ctx.fillStyle = "rgb(" + [8+110*pixel,8+230*pixel,36+219*pixel].join(",") + ")";
      ctx.fillRect(i%8, Math.floor(i/8), 1, 1);
    });
    const scores = data.probabilities[index];
    $("#number").textContent = (index+1) + " / " + total;
    $("#answer").textContent = "Actual " + data.labels[index] + "    |    Predicted " + guess(scores);
    $("canvas").setAttribute("aria-label", "Handwritten " + data.labels[index]);
    $("#answer").classList.toggle("wrong", guess(scores) !== data.labels[index]);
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

digits();
