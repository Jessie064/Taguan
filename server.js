const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const port = 3000;

app.use(express.static(path.join(__dirname, "public")));

let players = {};
let gameState = "waiting";
let remainingTime = 60;
let timerInterval;

// Obstacles (x, y, w, h)
let obstacles = [
  { x: 100, y: 100, w: 50, h: 50 },
  { x: 300, y: 200, w: 70, h: 70 },
  { x: 200, y: 350, w: 60, h: 60 }
];

// Timer logic
function startTimer() {
  clearInterval(timerInterval);
  remainingTime = 60;
  timerInterval = setInterval(() => {
    if (remainingTime > 0) {
      remainingTime--;
      io.emit("timerUpdate", remainingTime);
    } else {
      clearInterval(timerInterval);
      gameState = "ended";
      io.emit("gameOver", { winner: "Hiders" });
    }
  }, 1000);
}

io.on("connection", (socket) => {
  console.log("Player connected:", socket.id);

  // Send obstacle info
  socket.emit("obstacles", obstacles);

  // Player joins
  socket.on("joinGame", (role) => {
    players[socket.id] = { role, x: 50, y: 50 };
    socket.emit("init", { id: socket.id, players, gameState });
    io.emit("playerUpdate", players);
  });

  // Movement
  socket.on("move", ({ x, y }) => {
    if (players[socket.id]) {
      players[socket.id].x = x;
      players[socket.id].y = y;
      io.emit("playerUpdate", players);
    }
  });

  // Collision check
  socket.on("checkCollision", () => {
    const seeker = players[socket.id];
    if (!seeker || seeker.role !== "seeker") return;

    for (let id in players) {
      if (players[id].role === "hider") {
        const dx = seeker.x - players[id].x;
        const dy = seeker.y - players[id].y;
        if (Math.abs(dx) < 30 && Math.abs(dy) < 30) {
          io.emit("gameOver", { winner: "Seeker", found: id });
          clearInterval(timerInterval);
        }
      }
    }
  });

  // Start game
  socket.on("startGame", () => {
    gameState = "running";
    startTimer();
    io.emit("gameStarted", { time: remainingTime });
  });

  // Disconnect
  socket.on("disconnect", () => {
    delete players[socket.id];
    io.emit("playerUpdate", players);
    console.log("Player disconnected:", socket.id);
  });
});

server.listen(port, () => {
  console.log(`✅ Server running at http://localhost:${port}`);
});
