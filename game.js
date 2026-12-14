
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let W, H;

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}

window.addEventListener("resize", resize);
resize();

let playing = false;
let speed = 35;
let distance = 0;
let bikeX = 0;
let obstacles = [];
let roadOffset = 0;
let lastTime = 0;
let spawnTimer = 0;

let jumpTime = 0;
let jumpCooldown = 0;

const jumpDuration = 700;
const jumpRecovery = 950;
const jumpHeightMax = 115;

const keys = { left: false, right: false };

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function roadWidth(y) {
  const t = clamp(y / H, 0, 1);
  return W * (0.10 + t * 0.48);
}

function roadCenter(y) {
  const t = clamp(y / H, 0, 1);
  return W / 2 + Math.sin(t * 2.5 + roadOffset * 0.0005) * W * 0.06;
}

// PAISAJE

function drawMountain() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#6fa7c7");
  sky.addColorStop(0.5, "#c9d8ce");
  sky.addColorStop(1, "#8a9870");

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#839b96";
  ctx.beginPath();
  ctx.moveTo(0, H * 0.48);
  ctx.lineTo(W * 0.15, H * 0.19);
  ctx.lineTo(W * 0.31, H * 0.43);
  ctx.lineTo(W * 0.52, H * 0.13);
  ctx.lineTo(W * 0.72, H * 0.42);
  ctx.lineTo(W * 0.88, H * 0.20);
  ctx.lineTo(W, H * 0.44);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();

  ctx.fillStyle = "#647c5b";
  ctx.beginPath();
  ctx.moveTo(0, H * 0.43);
  ctx.lineTo(W * 0.25, H * 0.32);
  ctx.lineTo(W * 0.42, H * 0.48);
  ctx.lineTo(W * 0.70, H * 0.30);
  ctx.lineTo(W, H * 0.45);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();

  ctx.fillStyle = "#415c32";
  ctx.fillRect(0, H * 0.46, W, H * 0.54);

  for (let i = 0; i < 38; i++) {
    const y = H * 0.46 + ((i * 67 + roadOffset * 0.42) % (H * 0.54));
    const size = 7 + y / H * 30;
    const center = roadCenter(y);
    const rw = roadWidth(y);

    drawTree(center - rw - size * 1.2, y, size);
    drawTree(center + rw + size * 1.2, y, size);
  }
}

function drawTree(x, y, size) {
  if (y < H * 0.45) return;

  ctx.fillStyle = "#493522";
  ctx.fillRect(x - size * 0.09, y - size * 0.15, size * 0.18, size * 0.65);

  ctx.fillStyle = "#1d4328";
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x - size * 0.58, y + size * 0.25);
  ctx.lineTo(x + size * 0.58, y + size * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#315d35";
  ctx.beginPath();
  ctx.arc(x - size * 0.13, y - size * 0.32, size * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

// CAMINO

function drawRoad() {
  const top = H * 0.40;
  const bottom = H;

  ctx.fillStyle = "#987650";
  ctx.beginPath();
  ctx.moveTo(roadCenter(top) - roadWidth(top), top);
  ctx.lineTo(roadCenter(top) + roadWidth(top), top);
  ctx.lineTo(roadCenter(bottom) + roadWidth(bottom), bottom);
  ctx.lineTo(roadCenter(bottom) - roadWidth(bottom), bottom);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#c2a078";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(roadCenter(top) - roadWidth(top), top);
  ctx.lineTo(roadCenter(bottom) - roadWidth(bottom), bottom);
  ctx.moveTo(roadCenter(top) + roadWidth(top), top);
  ctx.lineTo(roadCenter(bottom) + roadWidth(bottom), bottom);
  ctx.stroke();

  for (let i = 0; i < 65; i++) {
    const y = top + ((i * 47 + roadOffset) % (H - top));
    const center = roadCenter(y);
    const rw = roadWidth(y);
    const x = center + Math.sin(i * 8.7) * rw * 0.65;
    const size = 1 + y / H * 3;

    ctx.fillStyle = i % 2 ? "rgba(55,35,19,0.17)" : "rgba(226,191,145,0.16)";
    ctx.beginPath();
    ctx.ellipse(x, y, size * 2, size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// BICICLETA

function drawBike() {
  const x = W / 2 + bikeX * W * 0.27;
  const groundY = H * 0.78;

  const jumpProgress = jumpTime > 0 ? 1 - jumpTime / jumpDuration : 0;
  const jumpHeight = jumpTime > 0 ? Math.sin(jumpProgress * Math.PI) * jumpHeightMax : 0;

  const y = groundY - jumpHeight;
  const scale = Math.min(W / 400, H / 700) * 1.4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = "rgba(0,0,0,0.23)";
  ctx.beginPath();
  ctx.ellipse(0, 33 + jumpHeight, 55, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.ellipse(0, 28, 19, 43, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#a5a5a5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 28, 13, 37, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#777";
  ctx.lineWidth = 1;

  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(Math.sin(a) * 13, 28 + Math.cos(a) * 37);
    ctx.stroke();
  }

  ctx.strokeStyle = "#d92d20";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-22, -5);
  ctx.lineTo(0, 28);
  ctx.lineTo(23, -5);
  ctx.lineTo(-22, -5);
  ctx.moveTo(0, 28);
  ctx.lineTo(23, -5);
  ctx.stroke();

  ctx.fillStyle = "#171717";
  ctx.beginPath();
  ctx.roundRect(-14, -15, 28, 7, 3);
  ctx.fill();

  ctx.strokeStyle = "#222";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-31, -8);
  ctx.lineTo(31, -8);
  ctx.stroke();

  ctx.strokeStyle = "#222c38";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(0, -43);
  ctx.lineTo(-24, -10);
  ctx.lineTo(-29, -8);
  ctx.moveTo(0, -43);
  ctx.lineTo(24, -10);
  ctx.lineTo(29, -8);
  ctx.stroke();

  ctx.strokeStyle = "#273849";
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(0, -17);
  ctx.stroke();

  ctx.fillStyle = "#eeeeee";
  ctx.beginPath();
  ctx.ellipse(0, -63, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#d52b20";
  ctx.fillRect(-12, -66, 24, 5);

  ctx.restore();
}

// OBSTÁCULOS

function spawnObstacle() {
  obstacles.push({
    x: Math.random() * 1.2 - 0.6,
    y: H * 0.41,
    type: Math.random() > 0.5 ? "rock" : "hole"
  });
}

function drawObstacles(dt) {
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.y += speed * dt * 0.0022;

    const center = roadCenter(o.y);
    const rw = roadWidth(o.y);
    const x = center + o.x * rw;
    const size = 5 + (o.y / H) * 38;

    if (o.type === "rock") {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(x + 3, o.y + 5, size, size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#45433e";
      ctx.beginPath();
      ctx.ellipse(x, o.y, size, size * 0.65, -0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#999184";
      ctx.beginPath();
      ctx.ellipse(x - size * 0.2, o.y - size * 0.2, size * 0.36, size * 0.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.beginPath();
      ctx.ellipse(x + 2, o.y + 5, size * 1.5, size * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#c29a69";
      ctx.beginPath();
      ctx.ellipse(x, o.y, size * 1.5, size * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#302319";
      ctx.beginPath();
      ctx.ellipse(x, o.y, size * 1.25, size * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#090909";
      ctx.beginPath();
      ctx.ellipse(x, o.y + 2, size * 0.85, size * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#e0b47d";
      ctx.lineWidth = Math.max(1, size * 0.08);
      ctx.beginPath();
      ctx.ellipse(x, o.y, size * 1.5, size * 0.75, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    const bikeScreenX = W / 2 + bikeX * W * 0.27;

    if (
      jumpTime <= 0 &&
      o.y > H * 0.70 &&
      o.y < H * 0.85 &&
      Math.abs(x - bikeScreenX) < size + 20
    ) {
      endGame();
    }

    if (o.y > H + 100) obstacles.splice(i, 1);
  }
}

function drawDust() {
  if (!playing) return;

  for (let i = 0; i < 10; i++) {
    const x = W / 2 + bikeX * W * 0.27 + Math.sin(i * 7 + roadOffset * 0.01) * 35;
    const y = H * 0.84 + i * 4;

    ctx.fillStyle = "rgba(210,190,155,0.12)";
    ctx.beginPath();
    ctx.arc(x, y, 3 + i, 0, Math.PI * 2);
    ctx.fill();
  }
}

// SALTO

function jump() {
  if (!playing || jumpTime > 0 || jumpCooldown > 0) return;

  jumpTime = jumpDuration;
  jumpCooldown = jumpRecovery;
}

// ACTUALIZACIÓN DE BICI

function update(dt) {
  if (!playing) return;

  speed = Math.min(115, speed + dt * 0.012);
  distance += speed * dt * 0.035;
  roadOffset += speed * dt * 0.2;

  if (jumpTime > 0) jumpTime = Math.max(0, jumpTime - dt);
  if (jumpCooldown > 0) jumpCooldown = Math.max(0, jumpCooldown - dt);

  if (keys.left) bikeX -= dt * 0.0018;
  if (keys.right) bikeX += dt * 0.0018;

  bikeX = clamp(bikeX, -0.9, 0.9);

  spawnTimer += dt;

  if (spawnTimer > 1500) {
    spawnObstacle();
    spawnTimer = 0;
  }

  document.getElementById("speed").textContent = Math.round(speed) + " km/h";
  document.getElementById("distance").textContent = Math.floor(distance) + " m";
}

function draw() {
  if (tetrisActive) return;

  drawMountain();
  drawRoad();
  drawObstacles(16);
  drawDust();
  drawBike();
}

// PARTIDA DE BICI

function endGame() {
  if (!playing) return;

  playing = false;
  document.getElementById("game-over").classList.remove("hidden");
  document.getElementById("final-distance").textContent =
    "Distancia: " + Math.floor(distance) + " metros";
}

function startGame() {
  speed = 35;
  distance = 0;
  bikeX = 0;
  obstacles = [];
  spawnTimer = 0;
  roadOffset = 0;
  jumpTime = 0;
  jumpCooldown = 0;
  playing = true;

  keys.left = false;
  keys.right = false;

  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("game-over").classList.add("hidden");

  canvas.style.display = "block";
  document.getElementById("hud").style.display = "flex";
  document.getElementById("controls").style.display = "flex";
  jumpButton.style.display = "block";
}

// CONTROLES DE BICI

document.getElementById("start-button").onclick = startGame;
document.getElementById("restart-button").onclick = startGame;

document.getElementById("left").onpointerdown = () => keys.left = true;
document.getElementById("left").onpointerup = () => keys.left = false;
document.getElementById("left").onpointerleave = () => keys.left = false;
document.getElementById("left").onpointercancel = () => keys.left = false;

document.getElementById("right").onpointerdown = () => keys.right = true;
document.getElementById("right").onpointerup = () => keys.right = false;
document.getElementById("right").onpointerleave = () => keys.right = false;
document.getElementById("right").onpointercancel = () => keys.right = false;

// BOTÓN SALTAR

const jumpButton = document.createElement("button");
jumpButton.textContent = "SALTAR";
jumpButton.id = "jump-button";

Object.assign(jumpButton.style, {
  position: "absolute",
  bottom: "35px",
  left: "50%",
  transform: "translateX(-50%)",
  width: "90px",
  height: "65px",
  borderRadius: "15px",
  background: "#e5a52b",
  color: "#171717",
  border: "3px solid white",
  fontSize: "15px",
  fontWeight: "900",
  zIndex: "10",
  touchAction: "none"
});

document.getElementById("game-container").appendChild(jumpButton);

jumpButton.addEventListener("pointerdown", e => {
  e.preventDefault();
  jump();
});

// ========================================
// TETRIS
// ========================================

const tetrisScreen = document.getElementById("tetris-screen");
const tetrisCanvas = document.getElementById("tetris-canvas");
const tctx = tetrisCanvas.getContext("2d");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

let tetrisActive = false;
let tetrisOver = false;
let tetrisScore = 0;
let tetrisTimer = 0;
let tetrisSpeed = 550;

let board = [];
let currentPiece = null;

const pieces = [
  { shape: [[1,1,1,1]], color: "#00e5ff" },
  { shape: [[1,1],[1,1]], color: "#ffe600" },
  { shape: [[0,1,0],[1,1,1]], color: "#b84dff" },
  { shape: [[1,0,0],[1,1,1]], color: "#ff9d00" },
  { shape: [[0,0,1],[1,1,1]], color: "#4169ff" },
  { shape: [[0,1,1],[1,1,0]], color: "#35e66b" },
  { shape: [[1,1,0],[0,1,1]], color: "#ff4055" }
];

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function newPiece() {
  const p = pieces[Math.floor(Math.random() * pieces.length)];

  currentPiece = {
    shape: p.shape.map(row => [...row]),
    color: p.color,
    x: Math.floor((COLS - p.shape[0].length) / 2),
    y: 0
  };

  if (collides(currentPiece, 0, 0)) {
    tetrisOver = true;
    tetrisRestartButton.classList.remove("hidden");
  }
}

function collides(piece, dx, dy, shape = piece.shape) {
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (!shape[y][x]) continue;

      const nx = piece.x + x + dx;
      const ny = piece.y + y + dy;

      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }

  return false;
}

function movePiece(direction) {
  if (!tetrisActive || tetrisOver) return;

  if (!collides(currentPiece, direction, 0)) {
    currentPiece.x += direction;
    drawTetris();
  }
}

function rotatePiece() {
  if (!tetrisActive || tetrisOver) return;

  const rotated = currentPiece.shape[0].map((_, i) =>
    currentPiece.shape.map(row => row[i]).reverse()
  );

  if (!collides(currentPiece, 0, 0, rotated)) {
    currentPiece.shape = rotated;
  }

  drawTetris();
}

function lockPiece() {
  currentPiece.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        const by = currentPiece.y + y;
        const bx = currentPiece.x + x;

        if (by >= 0) board[by][bx] = currentPiece.color;
      }
    });
  });

  clearLines();
  newPiece();
}

function clearLines() {
  let cleared = 0;

  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(cell => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared++;
      y++;
    }
  }

  const points = [0, 100, 300, 500, 800];
  tetrisScore += points[cleared] || 0;

  document.getElementById("tetris-score").textContent = tetrisScore;
}

function dropPiece() {
  if (!tetrisActive || tetrisOver) return;

  if (!collides(currentPiece, 0, 1)) {
    currentPiece.y++;
  } else {
    lockPiece();
  }

  drawTetris();
}

function hardDrop() {
  if (!tetrisActive || tetrisOver) return;

  while (!collides(currentPiece, 0, 1)) {
    currentPiece.y++;
  }

  lockPiece();
  drawTetris();
}

function updateTetris(dt) {
  if (!tetrisActive || tetrisOver) return;

  tetrisTimer += dt;

  if (tetrisTimer >= tetrisSpeed) {
    dropPiece();
    tetrisTimer = 0;
  }
}

function drawTetris() {
  tctx.fillStyle = "#080d18";
  tctx.fillRect(0, 0, 300, 600);

  tctx.strokeStyle = "#1b2940";
  tctx.lineWidth = 1;

  for (let x = 0; x <= COLS; x++) {
    tctx.beginPath();
    tctx.moveTo(x * BLOCK, 0);
    tctx.lineTo(x * BLOCK, 600);
    tctx.stroke();
  }

  for (let y = 0; y <= ROWS; y++) {
    tctx.beginPath();
    tctx.moveTo(0, y * BLOCK);
    tctx.lineTo(300, y * BLOCK);
    tctx.stroke();
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (board[y][x]) drawBlock(x, y, board[y][x]);
    }
  }

  if (currentPiece) {
    currentPiece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          drawBlock(currentPiece.x + x, currentPiece.y + y, currentPiece.color);
        }
      });
    });
  }

  if (tetrisOver) {
    tctx.fillStyle = "rgba(0,0,0,0.75)";
    tctx.fillRect(0, 220, 300, 150);

    tctx.fillStyle = "white";
    tctx.textAlign = "center";
    tctx.font = "bold 27px Arial";
    tctx.fillText("FIN DEL JUEGO", 150, 275);

    tctx.font = "18px Arial";
    tctx.fillText("Puntos: " + tetrisScore, 150, 315);
  }
}

function drawBlock(x, y, color) {
  tctx.fillStyle = color;
  tctx.fillRect(x * BLOCK + 1, y * BLOCK + 1, BLOCK - 2, BLOCK - 2);

  tctx.fillStyle = "rgba(255,255,255,0.2)";
  tctx.fillRect(x * BLOCK + 3, y * BLOCK + 3, BLOCK - 6, 4);
}

// REINICIAR TETRIS

const tetrisRestartButton = document.createElement("button");
tetrisRestartButton.textContent = "JUGAR DE NUEVO";
tetrisRestartButton.className = "hidden";

Object.assign(tetrisRestartButton.style, {
  padding: "12px 22px",
  borderRadius: "9px",
  background: "#80c342",
  color: "#111",
  fontSize: "15px"
});

tetrisScreen.insertBefore(
  tetrisRestartButton,
  document.getElementById("tetris-back")
);

function startTetris() {
  board = createBoard();
  tetrisScore = 0;
  tetrisTimer = 0;
  tetrisOver = false;
  tetrisSpeed = 550;

  document.getElementById("tetris-score").textContent = "0";
  tetrisRestartButton.classList.add("hidden");

  newPiece();
  drawTetris();
}

function openTetris() {
  playing = false;
  tetrisActive = true;

  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("game-over").classList.add("hidden");

  canvas.style.display = "none";
  document.getElementById("hud").style.display = "none";
  document.getElementById("controls").style.display = "none";
  jumpButton.style.display = "none";

  tetrisScreen.classList.remove("hidden");

  startTetris();
}

function closeTetris() {
  tetrisActive = false;
  tetrisScreen.classList.add("hidden");

  canvas.style.display = "block";
  document.getElementById("hud").style.display = "flex";
  document.getElementById("controls").style.display = "flex";
  jumpButton.style.display = "block";

  document.getElementById("start-screen").classList.remove("hidden");
}

document.getElementById("tetris-menu-button").onclick = openTetris;
document.getElementById("tetris-back").onclick = closeTetris;
tetrisRestartButton.onclick = startTetris;

// CONTROLES TÁCTILES

document.getElementById("tetris-left").onpointerdown = e => {
  e.preventDefault();
  movePiece(-1);
};

document.getElementById("tetris-right").onpointerdown = e => {
  e.preventDefault();
  movePiece(1);
};

document.getElementById("tetris-rotate").onpointerdown = e => {
  e.preventDefault();
  rotatePiece();
};

document.getElementById("tetris-down").onpointerdown = e => {
  e.preventDefault();
  dropPiece();
};

// LOOP PRINCIPAL

function loop(time) {
  const dt = Math.min(time - lastTime || 16, 40);
  lastTime = time;

  update(dt);

  if (!tetrisActive) {
    draw();
  } else {
    updateTetris(dt);
    drawTetris();
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
