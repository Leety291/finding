const gameContainer = document.getElementById("game");
const pointerInfo = document.getElementById("pointerInfo");
const menu = document.getElementById("menu");
const hud = document.getElementById("hud");
const startBtn = document.getElementById("startBtn");
const mineCountText = document.getElementById("mineCount");
const timerText = document.getElementById("timer");

let board = [];
let revealed = [];
let mode = "normal";
let size = 8;
let totalMines = 10;
let mineLeft = 0;
let timer = 0;
let timerInterval = null;
let gameOver = false;

startBtn.onclick = startGame;

function startGame() {
  const diff = document.getElementById("difficulty").value;
  mode = document.getElementById("mode").value;

  if (diff === "easy") { size = 8; totalMines = 10; }
  if (diff === "medium") { size = 12; totalMines = 25; }
  if (diff === "hard") { size = 16; totalMines = 50; }

  mineLeft = totalMines;
  timer = 0;
  gameOver = false;
  board = Array(size).fill().map(() => Array(size).fill(0));
  revealed = Array(size).fill().map(() => Array(size).fill(false));

  placeMines();
  updateHUD();
  renderBoard();

  // 메뉴 완전히 제거
  menu.style.display = "none";
  hud.classList.remove("hidden");

  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!gameOver) {
      timer++;
      updateHUD();
    }
  }, 1000);
}

function updateHUD() {
  mineCountText.textContent = `💣 ${mineLeft}`;
  timerText.textContent = `⏱ ${timer}s`;
}

function placeMines() {
  let placed = 0;
  const maxPlacements = mode === "multi" ? totalMines * 1.5 : totalMines;
  while (placed < maxPlacements) {
    const x = Math.floor(Math.random() * size);
    const y = Math.floor(Math.random() * size);
    if (mode === "multi") {
      board[y][x] += Math.random() < 0.5 ? 2 : 1;
      placed++;
    } else if (board[y][x] === 0) {
      board[y][x] = 1;
      placed++;
    }
  }
}

function renderBoard() {
  gameContainer.innerHTML = "";
  gameContainer.style.gridTemplateColumns = `repeat(${size}, 32px)`;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cell = document.createElement("div");
      cell.classList.add("cell");
      cell.dataset.x = x;
      cell.dataset.y = y;
      cell.onclick = () => openCell(x, y);
      gameContainer.appendChild(cell);
    }
  }

  if (mode === "pointer") {
    pointerInfo.classList.remove("hidden");
    gameContainer.onmousemove = e => {
      const target = e.target.closest(".cell");
      if (!target) return;
      const x = +target.dataset.x;
      const y = +target.dataset.y;
      pointerInfo.textContent = `주변 지뢰: ${countMinesAround(x, y)}`;
    };
  } else {
    pointerInfo.classList.add("hidden");
  }
}

function openCell(x, y) {
  if (gameOver || revealed[y][x]) return;
  revealed[y][x] = true;

  const cell = getCell(x, y);
  cell.classList.add("open");

  if (board[y][x] > 0) {
    cell.textContent = "💣";
    cell.classList.add("mine");
    endGame(false);
    return;
  }

  const count = countMinesAround(x, y);
  if (count > 0) {
    if (mode !== 'pointer') {
      cell.textContent = count;
      cell.classList.add("c" + count);
    }
  } else {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (inBounds(nx, ny) && !revealed[ny][nx]) {
          openCell(nx, ny);
        }
      }
    }
  }

  if (mode === "moving" && !gameOver) {
    moveMines();
  }
  checkWin();
}

function getCell(x, y) {
  return document.querySelector(`.cell[data-x='${x}'][data-y='${y}']`);
}

function countMinesAround(x, y) {
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx, ny = y + dy;
      if (inBounds(nx, ny)) count += board[ny][nx];
    }
  }
  return count;
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < size && y < size;
}

function moveMines() {
  // 1. 현재 모든 지뢰 정보 수집
  const mines = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (board[y][x] > 0) {
        mines.push(board[y][x]);
      }
    }
  }

  // 2. 이동 가능한 (열리지 않은) 모든 칸 찾기
  const availableCells = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!revealed[y][x]) {
        availableCells.push({ x, y });
      }
    }
  }

  // 3. 새 보드 만들고 지뢰 재배치
  board = Array(size).fill().map(() => Array(size).fill(0));
  mines.forEach(mineValue => {
    if (availableCells.length > 0) {
      const randomIndex = Math.floor(Math.random() * availableCells.length);
      const { x, y } = availableCells.splice(randomIndex, 1)[0];
      board[y][x] = mineValue;
    }
  });

  // 4. 열려있는 모든 칸의 숫자 업데이트
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (revealed[y][x] && board[y][x] === 0) {
        const cell = getCell(x, y);
        const count = countMinesAround(x, y);
        // 기존 클래스 초기화
        for(let i = 1; i <= 8; i++) cell.classList.remove('c' + i);
        
        if (count > 0) {
           if (mode !== 'pointer') {
            cell.textContent = count;
            cell.classList.add("c" + count);
           }
        } else {
          cell.textContent = '';
        }
      }
    }
  }
}

function checkWin() {
  let opened = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (revealed[y][x]) opened++;
    }
  }
  if (opened === size * size - totalMines) {
    endGame(true);
  }
}

function endGame(win) {
  gameOver = true;
  clearInterval(timerInterval);

  setTimeout(() => {
    alert(win ? "🎉 승리했습니다!" : "💥 지뢰를 밟았습니다!");
    menu.style.display = "flex";
    hud.classList.add("hidden");
  }, 300);
}
