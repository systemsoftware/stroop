const params = new URLSearchParams(window.location.search);
const myid = params.has("customid")
  ? params.get("customid")
  : Math.random().toString(36).substring(8);
const peer = new Peer(myid);
let connections = {};
let correct;
let diff = 1;

if (params.has("id"))
  document.getElementById("peerid").value = params.get("id");

const colors = [
  "red",
  "blue",
  "green",
  "yellow",
  "purple",
  "orange",
  "pink",
  "brown",
  "black",
  "white",
];

peer.on("open", (id) => {
  document.getElementById("myid").textContent = id;
  sessionStorage.clear();
});

document.getElementById("difficulty").onchange = (e) => {
  diff = parseInt(e.target.value);
  if (diff >= 4) {
    document.getElementById("warn").innerHTML =
      "Warning: This difficulty level contains rapidly changing colors, play with caution. <br><br>";
  } else {
    document.getElementById("warn").innerHTML = "";
  }
};

function createGrid(correctColor, textColor) {
  document.getElementById("correct").style.display = "none";
  document.getElementById("wrong").style.display = "none";
  document.getElementById("othergotit").style.display = "none";

  correct = correctColor;

  const grid = document.getElementById("grid");
  grid.innerHTML = "";
  const correctIndex = Math.floor(Math.random() * 9);
  let availableColors = colors.filter((color) => color !== correctColor);

  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.style.backgroundColor =
      colors[Math.floor(Math.random() * colors.length)];
    const colorsWithoutBg = colors.filter(
      (color) => color !== cell.style.backgroundColor
    );
    if (diff >= 2)
      cell.style.color =
        colorsWithoutBg[Math.floor(Math.random() * colorsWithoutBg.length)];
    if (diff >= 3)
      cell.style.border = `5px solid ${
        colors[Math.floor(Math.random() * colors.length)]
      }`;

    if (diff >= 4) {
      setInterval(() => {
        cell.style.backgroundColor =
          colors[Math.floor(Math.random() * colors.length)];
        const colorsWithoutBg = colors.filter(
          (color) => color !== cell.style.backgroundColor
        );
        cell.style.color =
          colorsWithoutBg[Math.floor(Math.random() * colorsWithoutBg.length)];
        cell.style.border = `5px solid ${
          colors[Math.floor(Math.random() * colors.length)]
        }`;
      }, 500);
    }

    if (i === correctIndex) {
      cell.textContent = correctColor.toUpperCase();
    } else {
      cell.textContent =
        availableColors[
          Math.floor(Math.random() * availableColors.length)
        ].toUpperCase();
    }

    cell.onclick = () => handleCellClick(cell.textContent);
    grid.appendChild(cell);
    availableColors = availableColors.filter(
      (color) => color !== cell.textContent.toLowerCase()
    );
  }
}

document.getElementById("correct_count_life").textContent = `You (lifetime): ${
  localStorage.getItem("correct") || 0
}`;

function handleCellClick(cellText) {
  document.getElementById("grid").innerHTML = "";
  if (cellText.toLowerCase() === correct.toLowerCase()) {
    document.getElementById("correct").style.display = "block";
    let ccount = localStorage.getItem("correct") || 0;
    localStorage.setItem("correct", ++ccount);
    let _ccount = sessionStorage.getItem("correct") || 0;
    sessionStorage.setItem("correct", ++_ccount);
    broadcast({ type: "click", color: cellText.toLowerCase(), id: myid });
    document.getElementById("correct_count").textContent = `You: ${_ccount}`;
    document.getElementById(
      "correct_count_life"
    ).textContent = `You (lifetime): ${ccount}`;
  } else {
    document.getElementById("wrong").style.display = "block";
  }
}

document.getElementById("connect").onclick = () => {
  const peerid = document.getElementById("peerid").value;
  if (peerid == peer.id) {
    if (
      !confirm(
        "You are trying to connect to yourself. Do you want to continue?"
      )
    )
      return;
  }
  connectToPeer(peerid);
};

function connectToPeer(peerid) {
  const conn = peer.connect(peerid);
  conn.on("open", () => {
    connections[peerid] = conn;
    document.getElementById("connected").textContent =
      Object.keys(connections).join(", ");
    setupDataHandler(conn);
    broadcast({ type: "newConnection", peerId: peerid });
  });
  conn.on("error", (err) => {
    console.error(`Connection error to ${peerid}:`, err);
    // Optionally, remove connection from list if it fails
    delete connections[peerid];
  });
  conn.on("close", () => {
    console.log(`Connection to ${peerid} closed.`);
    delete connections[peerid];
  });
  document.getElementById("conn").style.display = "none";
}

peer.on("connection", (connection) => {
  connections[connection.peer] = connection;
  document.getElementById("connected").textContent =
    Object.keys(connections).join(", ");
  setupDataHandler(connection);
  document.getElementById("conn").style.display = "none";
  sessionStorage.clear();
  broadcast({ type: "newConnection", peerId: connection.peer });
});

function setupDataHandler(connection) {
  connection.on("data", (data) => {
    if (data.type === "new") {
      diff = data.difficulty;
      correct = data.correctColor;
      createGrid(data.correctColor, data.textColor);
      document.getElementById("hint").textContent = data.hintColor;
      document.getElementById("hint").style.color = data.correctColor;
    } else if (data.type === "click") {
      document.getElementById("grid").innerHTML = "";
      document.getElementById("wrong").style.display = "none";
      document.getElementById("othergotit").style.display = "block";
      let ccount = sessionStorage.getItem(`${data.id}_correct`) || 0;
      sessionStorage.setItem(`${data.id}_correct`, ++ccount);
      if (document.getElementById(`${data.id}_correct`))
        document.getElementById(`${data.id}_correct`).textContent = ccount;
      else {
        const score = document.createElement("p");
        score.id = `${data.id}_correct`;
        score.textContent = `${data.id}: ${ccount}`;
        document.getElementById("score").append(score);
      }
    } else if (data.type === "newConnection") {
      if (!connections[data.peerId]) {
        connectToPeer(data.peerId);
      }
    }
  });
  document.getElementById("next").style.display = "block";
  document.getElementById("exit").style.display = "block";
}

document.getElementById("next").onclick = () => {
  if (Object.keys(connections).length > 0) {
    const data = {
      type: "new",
      correctColor: colors[Math.floor(Math.random() * colors.length)],
      textColor: colors[Math.floor(Math.random() * colors.length)],
      hintColor: colors[Math.floor(Math.random() * colors.length)],
      difficulty: diff,
    };
    broadcast(data);
    correct = data.correctColor;
    createGrid(data.correctColor, data.textColor);
    document.getElementById("hint").textContent = data.hintColor;
    document.getElementById("hint").style.color = data.correctColor;
  }
};

const singleplayer = () => {
  document.getElementById("conn").style.display = "none";
  const data = {
    type: "new",
    correctColor: colors[Math.floor(Math.random() * colors.length)],
    textColor: colors[Math.floor(Math.random() * colors.length)],
    hintColor: colors[Math.floor(Math.random() * colors.length)],
    difficulty: diff,
  };
  correct = data.correctColor;
  createGrid(data.correctColor, data.textColor);
  document.getElementById("exit").style.display = "block";
  document.getElementById("hint").textContent = data.hintColor;
  document.getElementById("hint").style.color = data.correctColor;
  document.getElementById("next").style.display = "block";
  document.getElementById("next").addEventListener("click", () => {
    data.correctColor = colors[Math.floor(Math.random() * colors.length)];
    data.textColor = colors[Math.floor(Math.random() * colors.length)];
    data.hintColor = colors[Math.floor(Math.random() * colors.length)];
    correct = data.correctColor;
    createGrid(data.correctColor, data.textColor);
    document.getElementById("hint").textContent = data.hintColor;
    document.getElementById("hint").style.color = data.correctColor;
  });
};

function broadcast(data) {
  for (let peerId in connections) {
    if (connections[peerId].open) {
      connections[peerId].send(data);
    } else {
      console.error(`Connection to ${peerId} is not open.`);
      // Optionally, attempt to reconnect or clean up stale connections
    }
  }
}
