const socket = io();
const gameArea = document.getElementById("gameArea");
const timerEl = document.getElementById("timer");
const statusEl = document.getElementById("status");

let myId = null;
let players = {};
let myRole = null;
let obstacles = [];

// Join game
function join(role) {
  myRole = role;
  socket.emit("joinGame", role);
  document.getElementById("roleSelect").style.display = "none";

  if (role === "seeker") {
    statusEl.textContent = "You are the Seeker! Use arrow keys.";
    document.getElementById("controls").style.display = "block"; // Show Start button
  } else {
    statusEl.textContent = "You are a Hider! Move carefully.";
  }
}

// Start game button
function startGame() {
  if (myRole === "seeker") {
    socket.emit("startGame");
    document.getElementById("controls").style.display = "none";
  }
}

// Draw players + obstacles
function renderPlayers() {
  gameArea.innerHTML = "";

  // Draw obstacles
  obstacles.forEach(obj => {
    const div = document.createElement("div");
    div.classList.add("obstacle");
    div.style.left = obj.x + "px";
    div.style.top = obj.y + "px";
    div.style.width = obj.w + "px";
    div.style.height = obj.h + "px";
    gameArea.appendChild(div);
  });

  // Draw players
  for (let id in players) {
    const p = players[id];
    let visible = true;

    // Hide hiders if inside obstacle (for seekers only)
    if (p.role === "hider" && myRole === "seeker") {
      obstacles.forEach(obj => {
        if (
          p.x > obj.x &&
          p.x < obj.x + obj.w &&
          p.y > obj.y &&
          p.y < obj.y + obj.h
        ) {
          visible = false;
        }
      });
    }

    if (visible || id === myId) { // Always show self
      const div = document.createElement("div");
      div.classList.add("player");
      div.classList.add(p.role === "seeker" ? "seeker" : "hider");
      div.style.left = p.x + "px";
      div.style.top = p.y + "px";
      gameArea.appendChild(div);
    }
  }
}

// Movement
document.addEventListener("keydown", (e) => {
  if (!myId || !players[myId]) return;
  const step = 10;
  if (e.key === "ArrowUp") players[myId].y -= step;
  if (e.key === "ArrowDown") players[myId].y += step;
  if (e.key === "ArrowLeft") players[myId].x -= step;
  if (e.key === "ArrowRight") players[myId].x += step;

  players[myId].x = Math.max(0, Math.min(470, players[myId].x));
  players[myId].y = Math.max(0, Math.min(470, players[myId].y));

  socket.emit("move", { x: players[myId].x, y: players[myId].y });

  if (myRole === "seeker") {
    socket.emit("checkCollision");
  }
});

// Socket events
socket.on("init", (data) => {
  myId = data.id;
  players = data.players;
  renderPlayers();
});

socket.on("playerUpdate", (data) => {
  players = data;
  renderPlayers();
});

socket.on("timerUpdate", (time) => {
  timerEl.textContent = time;
});

socket.on("gameStarted", (data) => {
  statusEl.textContent = "Game Started!";
  timerEl.textContent = data.time;
});

socket.on("gameOver", (data) => {
  if (data.winner === "Seeker") {
    statusEl.textContent = `Seeker wins! Found ${data.found}`;
  } else {
    statusEl.textContent = "Hiders win!";
  }
});

socket.on("obstacles", (data) => {
  obstacles = data;
  renderPlayers();
});
