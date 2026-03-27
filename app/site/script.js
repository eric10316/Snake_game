const GRID_SIZE = 24;
const BASE_SPEED = 170;
const MIN_SPEED = 75;
const SPEED_STEP = 8;
const STORAGE_KEY = "neon-snake-best";
const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const canvas = document.getElementById("board");
const context = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const speedEl = document.getElementById("speed");
const overlayEl = document.getElementById("overlay");
const overlayTitleEl = document.getElementById("overlay-title");
const overlayCopyEl = document.getElementById("overlay-copy");

const startButton = document.getElementById("start-btn");
const pauseButton = document.getElementById("pause-btn");
const restartButton = document.getElementById("restart-btn");
const touchButtons = Array.from(document.querySelectorAll("[data-direction]"));

let snake = [];
let direction = DIRECTIONS.right;
let queuedDirection = DIRECTIONS.right;
let food = null;
let score = 0;
let bestScore = Number.parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
let running = false;
let gameOver = false;
let lastFrameTime = 0;
let frameAccumulator = 0;
let cellSize = 0;
let boardPixels = 0;
let pulse = 0;

bestScoreEl.textContent = String(bestScore);

function resizeCanvas() {
  const frame = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const size = Math.floor(Math.min(frame.width, frame.height));

  boardPixels = size;
  canvas.width = Math.floor(size * dpr);
  canvas.height = Math.floor(size * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  cellSize = size / GRID_SIZE;

  draw();
}

function createStartingSnake() {
  const startX = Math.floor(GRID_SIZE / 2);
  const startY = Math.floor(GRID_SIZE / 2);

  return [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
}

function randomCell() {
  return {
    x: Math.floor(Math.random() * GRID_SIZE),
    y: Math.floor(Math.random() * GRID_SIZE),
  };
}

function spawnFood() {
  let candidate = randomCell();

  while (snake.some((segment) => segment.x === candidate.x && segment.y === candidate.y)) {
    candidate = randomCell();
  }

  return candidate;
}

function resetGame() {
  snake = createStartingSnake();
  direction = DIRECTIONS.right;
  queuedDirection = DIRECTIONS.right;
  score = 0;
  running = false;
  gameOver = false;
  frameAccumulator = 0;
  food = spawnFood();
  updateStats();
  setOverlay("Press Start", "Eat the cores, avoid the walls, and do not fold back into your own trail.", true);
  pauseButton.textContent = "Pause";
  draw();
}

function currentSpeed() {
  const nextSpeed = BASE_SPEED - Math.floor(score / 5) * SPEED_STEP;
  return Math.max(MIN_SPEED, nextSpeed);
}

function updateStats() {
  scoreEl.textContent = String(score);
  bestScoreEl.textContent = String(bestScore);

  const speedMultiplier = (BASE_SPEED / currentSpeed()).toFixed(1).replace(".0", "");
  speedEl.textContent = `${speedMultiplier}x`;
}

function setOverlay(title, copy, visible) {
  overlayTitleEl.textContent = title;
  overlayCopyEl.textContent = copy;
  overlayEl.classList.toggle("hidden", !visible);
}

function startGame() {
  if (gameOver) {
    resetGame();
  }

  running = true;
  gameOver = false;
  frameAccumulator = 0;
  lastFrameTime = 0;
  setOverlay("", "", false);
  pauseButton.textContent = "Pause";
}

function togglePause() {
  if (gameOver) {
    return;
  }

  running = !running;
  pauseButton.textContent = running ? "Pause" : "Resume";

  if (running) {
    setOverlay("", "", false);
  } else {
    setOverlay("Paused", "Hold the line. Resume when you are ready to move again.", true);
  }
}

function updateBestScore() {
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(STORAGE_KEY, String(bestScore));
  }
}

function isReverseDirection(nextDirection) {
  return direction.x + nextDirection.x === 0 && direction.y + nextDirection.y === 0;
}

function queueDirection(nextDirection) {
  if (!nextDirection || isReverseDirection(nextDirection)) {
    return;
  }

  queuedDirection = nextDirection;

  if (!running && !gameOver) {
    draw();
  }
}

function step() {
  direction = queuedDirection;

  const head = snake[0];
  const nextHead = {
    x: head.x + direction.x,
    y: head.y + direction.y,
  };
  const willEat = nextHead.x === food.x && nextHead.y === food.y;

  const hitsWall =
    nextHead.x < 0 ||
    nextHead.y < 0 ||
    nextHead.x >= GRID_SIZE ||
    nextHead.y >= GRID_SIZE;

  const bodyToCheck = willEat ? snake : snake.slice(0, -1);
  const hitsSelf = bodyToCheck.some((segment) => segment.x === nextHead.x && segment.y === nextHead.y);

  if (hitsWall || hitsSelf) {
    running = false;
    gameOver = true;
    updateBestScore();
    updateStats();
    setOverlay("Run Over", "Press Enter or Restart to launch a new run.", true);
    return;
  }

  snake.unshift(nextHead);

  if (willEat) {
    score += 1;
    updateBestScore();
    food = spawnFood();
  } else {
    snake.pop();
  }

  updateStats();
}

function drawGrid() {
  context.strokeStyle = "rgba(121, 255, 214, 0.08)";
  context.lineWidth = 1;

  for (let i = 1; i < GRID_SIZE; i += 1) {
    const offset = i * cellSize;

    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(offset, boardPixels);
    context.stroke();

    context.beginPath();
    context.moveTo(0, offset);
    context.lineTo(boardPixels, offset);
    context.stroke();
  }
}

function drawFood() {
  const centerX = food.x * cellSize + cellSize / 2;
  const centerY = food.y * cellSize + cellSize / 2;
  const radius = cellSize * (0.24 + Math.sin(pulse) * 0.02);

  const glow = context.createRadialGradient(centerX, centerY, radius * 0.3, centerX, centerY, radius * 2.6);
  glow.addColorStop(0, "rgba(255, 209, 102, 0.95)");
  glow.addColorStop(1, "rgba(255, 122, 122, 0)");

  context.fillStyle = glow;
  context.beginPath();
  context.arc(centerX, centerY, radius * 2.6, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#ffd166";
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.fill();
}

function drawSnake() {
  snake.forEach((segment, index) => {
    const x = segment.x * cellSize;
    const y = segment.y * cellSize;
    const inset = index === 0 ? cellSize * 0.08 : cellSize * 0.12;

    context.fillStyle = index === 0 ? "#79ffd6" : "#16dca0";
    context.fillRect(x + inset, y + inset, cellSize - inset * 2, cellSize - inset * 2);

    if (index === 0) {
      context.fillStyle = "#07111a";
      const eyeRadius = Math.max(1.5, cellSize * 0.08);
      const horizontal = direction.x !== 0;

      if (horizontal) {
        const eyeX = direction.x > 0 ? x + cellSize * 0.68 : x + cellSize * 0.32;
        context.beginPath();
        context.arc(eyeX, y + cellSize * 0.34, eyeRadius, 0, Math.PI * 2);
        context.arc(eyeX, y + cellSize * 0.66, eyeRadius, 0, Math.PI * 2);
        context.fill();
      } else {
        const eyeY = direction.y > 0 ? y + cellSize * 0.68 : y + cellSize * 0.32;
        context.beginPath();
        context.arc(x + cellSize * 0.34, eyeY, eyeRadius, 0, Math.PI * 2);
        context.arc(x + cellSize * 0.66, eyeY, eyeRadius, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
}

function draw() {
  context.clearRect(0, 0, boardPixels, boardPixels);

  const boardGradient = context.createLinearGradient(0, 0, boardPixels, boardPixels);
  boardGradient.addColorStop(0, "#07111a");
  boardGradient.addColorStop(1, "#02060a");
  context.fillStyle = boardGradient;
  context.fillRect(0, 0, boardPixels, boardPixels);

  drawGrid();
  drawFood();
  drawSnake();
}

function loop(timestamp) {
  if (!lastFrameTime) {
    lastFrameTime = timestamp;
  }

  const delta = timestamp - lastFrameTime;
  lastFrameTime = timestamp;
  pulse += delta * 0.008;

  if (running) {
    frameAccumulator += delta;

    while (frameAccumulator >= currentSpeed()) {
      step();
      frameAccumulator -= currentSpeed();
      if (!running) {
        break;
      }
    }
  }

  draw();
  window.requestAnimationFrame(loop);
}

function handleKeydown(event) {
  const key = event.key.toLowerCase();

  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "enter"].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowup" || key === "w") {
    queueDirection(DIRECTIONS.up);
  } else if (key === "arrowdown" || key === "s") {
    queueDirection(DIRECTIONS.down);
  } else if (key === "arrowleft" || key === "a") {
    queueDirection(DIRECTIONS.left);
  } else if (key === "arrowright" || key === "d") {
    queueDirection(DIRECTIONS.right);
  } else if (key === " ") {
    if (!running && !gameOver) {
      startGame();
    } else {
      togglePause();
    }
  } else if (key === "enter") {
    if (gameOver) {
      startGame();
    } else {
      resetGame();
      startGame();
    }
  }
}

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", () => {
  if (!running && !gameOver) {
    startGame();
    return;
  }

  togglePause();
});
restartButton.addEventListener("click", () => {
  resetGame();
  startGame();
});

touchButtons.forEach((button) => {
  const nextDirection = DIRECTIONS[button.dataset.direction];

  button.addEventListener("click", () => {
    queueDirection(nextDirection);

    if (!running && !gameOver) {
      startGame();
    }
  });
});

window.addEventListener("keydown", handleKeydown);
window.addEventListener("resize", resizeCanvas);

resetGame();
resizeCanvas();
window.requestAnimationFrame(loop);
