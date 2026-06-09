let grid = [];
let score = 0;
let best = localStorage.getItem("best") || 0;

let timer = 0;
let interval;

let paused = false;

let level = 1;
let wallCount = 0;

let history = [];

/* DIMENSIUNE TABLĂ */
let SIZE = 4;

/*
   SELECTARE MATRICE
 */

function setBoardSize(size) {

  SIZE = size;

  updateGridStyle();

  startGame();

}

/* 
   UPDATE STIL TABLĂ
 */

function updateGridStyle() {

  const gridEl = document.getElementById("grid");

  let cellSize = 90;

  if(SIZE === 5) cellSize = 75;

  if(SIZE === 6) cellSize = 62;

  gridEl.style.gridTemplateColumns =   //creează automat coloanele CSS
    `repeat(${SIZE}, ${cellSize}px)`;

}

/* 
   CREARE TABLĂ
 */

function createGrid() {

  grid = Array(SIZE) //Generează un tablou bidimensional de dimensiune SIZE x SIZE
    .fill()
    .map(() => Array(SIZE).fill(0)); //creează un tablou bidimensional plin cu 0

}

/* 
   DESENARE TABLĂ
 */

function drawGrid() { //Șterge ecranul și redesenează vizual toate piesele pe ecran (HTML)

  const el = document.getElementById("grid");

  el.innerHTML = ""; //Șterge conținutul vechi

  let cellSize = 90;

  if(SIZE === 5) cellSize = 75;

  if(SIZE === 6) cellSize = 62;

  grid.forEach(row => { //Parcurge fiecare celulă

    row.forEach(cell => {

      const div = document.createElement("div");

      div.classList.add("cell");

      div.style.width = cellSize + "px";
      div.style.height = cellSize + "px";

      /* ZID */
      if(cell === "W") {

        div.classList.add("wall");

      }

      /* BOMBĂ */
      else if(cell === "B") {

        div.classList.add("bomb");

        div.innerText = "💣";

      }

      /* TILE NORMAL */
      else if(cell !== 0) {

        div.classList.add("tile-" + cell);

        div.innerText = cell;

      }

      el.appendChild(div);

    });

  });

}

/* 
   TILE RANDOM
 */

function randomTile() { //Pune o piesă nouă la întâmplare pe tablă după fiecare mutare validă
/*Caută toate coordonatele unde valoarea este 0 (spații goale). Dacă nu găsește niciuna, se oprește.
 Dacă găsește, alege o poziție la întâmplare și, folosind probabilități (Math.random()) 
 8% șansă să apară o bombă ("B").
 92% șansă să apară un număr (care are 90% șanse să fie 2 și 10% șanse să fie 4)*/
  let empty = [];

  for(let i=0;i<SIZE;i++) {

    for(let j=0;j<SIZE;j++) {

      if(grid[i][j] === 0) {

        empty.push([i,j]);

      }

    }

  }

  if(empty.length === 0) return;

  let [i,j] = empty[Math.floor(Math.random()*empty.length)];

  let rand = Math.random();

  /* 8% șansă bombă */
  if(rand < 0.08) {

    grid[i][j] = "B";

  }

  else {

    grid[i][j] = Math.random() < 0.9 ? 2 : 4;

  }

}

/* 
   LOGICĂ RÂND
 */

function operate(row) { //Procesează o singură linie (sau coloană) atunci când joci spre stânga, combinând piesele conform regulilor speciale
/*Identifică unde sunt zidurile 
Împarte linia în segmente delimitate de ziduri și extrage doar piesele mobile
Așază noile piese rezultate înapoi în linie, păstrând zidurile pe pozițiile lor inițiale și umplând restul spațiilor cu 0
*/
  let walls = [];

  row.forEach((v, i) => {

    if(v === "W") {
      walls.push(i);
    }

  });

  let result = [...row];

  for(let i=0;i<SIZE;i++) {

    if(result[i] !== "W") {
      result[i] = 0;
    }

  }

  let start = 0;

  walls.push(SIZE);

  for(let w of walls) {

    let segment = [];

    for(let i=start;i<w;i++) {

      if(row[i] !== 0 && row[i] !== "W") {
        segment.push(row[i]);
      }

    }

    let newSegment = [];

    let i = 0;

    while(i < segment.length) {

      /* 💣 + număr */
      if(
        segment[i] === "B" &&
        i + 1 < segment.length &&
        typeof segment[i + 1] === "number"
      ) {

        score += segment[i + 1] + 150;

        i += 2;

        continue;
      }

      /* număr + 💣 */
      if(
        typeof segment[i] === "number" &&
        i + 1 < segment.length &&
        segment[i + 1] === "B"
      ) {

        score += segment[i] + 150;

        i += 2;

        continue;
      }

      /* combinare normală */
      if(
        typeof segment[i] === "number" &&
        i + 1 < segment.length &&
        segment[i] === segment[i + 1]
      ) {

        let merged = segment[i] * 2;

        score += merged;

        newSegment.push(merged);

        i += 2;

      }

      else {

        newSegment.push(segment[i]);

        i++;

      }

    }

    let idx = start;

    for(let val of newSegment) {

      while(result[idx] === "W") {
        idx++;
      }

      result[idx] = val;

      idx++;

    }

    start = w + 1;

  }

  return result;
}

/* 
   ROTIRE MATRICE
 */

function rotateClockwise(mat) { //Rotește o matrice cu 90 de grade în sensul acelor de ceasornic

  let res = Array(SIZE)
    .fill()
    .map(() => Array(SIZE).fill(0));

  for(let i=0;i<SIZE;i++) {

    for(let j=0;j<SIZE;j++) {

      res[j][SIZE - 1 - i] = mat[i][j];

    }

  }

  return res;
}

/* 
   MUTARE
 */

function move(dir) {

  if(paused) return;
//Salvează starea curentă în history (pentru Undo)
  history.push(JSON.stringify({
    grid,
    score
  }));

  let old = JSON.stringify(grid);

  let rotations = 0;
//Rotește tabla de câte ori este nevoie ca direcția aleasă de tine să devină „stânga”
  if(dir === "up") rotations = 3;
  if(dir === "right") rotations = 2;
  if(dir === "down") rotations = 1;

  for(let i=0;i<rotations;i++) {

    grid = rotateClockwise(grid);

  }

  for(let i=0;i<SIZE;i++) {

    grid[i] = operate(grid[i]);

  }
//Rotește tabla înapoi la poziția originală
  for(let i=0;i<(4 - rotations)%4;i++) {

    grid = rotateClockwise(grid);

  }
//Dacă tabla s-a schimbat în urma mutării: verifică dacă ai crescut în nivel ca să adauge un zid nou (addWall) și generează o piesă nouă (randomTile)
  if(JSON.stringify(grid) !== old) {

    while(score >= level * 1000 && wallCount < 3) {

      level++;

      addWall();

    }

    randomTile();

  }
//Redesenează ecranul și verifică dacă ai câștigat sau ai pierdut
  drawGrid();

  updateUI();

  checkGameOver();

  checkWin();

}

/* 
   ZID FIX
 */

function addWall() { //Adaugă un zid fix pe o poziție liberă

  if(wallCount >= 3) return;

  let empty = [];

  for(let i=0;i<SIZE;i++) {

    for(let j=0;j<SIZE;j++) {

      if(grid[i][j] === 0) {

        empty.push([i,j]);

      }

    }

  }

  if(empty.length === 0) return;

  let [i,j] = empty[Math.floor(Math.random()*empty.length)];

  grid[i][j] = "W";

  wallCount++;

}

/* 
   GAME OVER
 */

function checkGameOver() { //Verifică dacă jocul s-a terminat

  for(let i=0;i<SIZE;i++) {

    for(let j=0;j<SIZE;j++) {

      if(grid[i][j] === 0) {

        return;

      }

    }

  }

  for(let i=0;i<SIZE;i++) {

    for(let j=0;j<SIZE;j++) {

      let current = grid[i][j];

      if(j < SIZE - 1) {

        let right = grid[i][j + 1];

        if(
          typeof current === "number" &&
          current === right
        ) {

          return;

        }

        if(
          (current === "B" && typeof right === "number") ||
          (right === "B" && typeof current === "number")
        ) {

          return;

        }

      }

      if(i < SIZE - 1) {

        let down = grid[i + 1][j];

        if(
          typeof current === "number" &&
          current === down
        ) {

          return;

        }

        if(
          (current === "B" && typeof down === "number") ||
          (down === "B" && typeof current === "number")
        ) {

          return;

        }

      }

    }

  }

  clearInterval(interval);

  document.getElementById("gameOverScreen").style.display = "flex";

  document.querySelector(".gameover-title").innerText = "GAME OVER";

}

/* 
   WIN
 */

function checkWin() { //erifică dacă ai atins piesa cu numărul 2048

  for(let i=0;i<SIZE;i++) {

    for(let j=0;j<SIZE;j++) {

      if(grid[i][j] === 2048) {

        showWin();

        return;

      }

    }

  }

}

function showWin() {

  clearInterval(interval);

  document.getElementById("gameOverScreen").style.display = "flex";

  document.querySelector(".gameover-title").innerText = "YOU WIN 🎉";

}

/* 
   UI
 */

function updateUI() { //Actualizează textele de pe ecran

  if(score > best) {

    best = score;

    localStorage.setItem("best", best);

  }

  document.getElementById("score").innerText = score;

  document.getElementById("best").innerText = best;

  document.getElementById("level").innerText = level;

}

/* 
   START GAME
 */

function startGame() { //Resetează și pornește o partidă nouă

  createGrid();

  score = 0;

  level = 1;

  wallCount = 0;

  paused = false;

  timer = 0;

  history = [];

  updateGridStyle();

  document.getElementById("pauseScreen").style.display = "none";

  document.getElementById("gameOverScreen").style.display = "none";

  randomTile();

  randomTile();

  drawGrid();

  updateUI();

  document.getElementById("timer").innerText = timer;

  clearInterval(interval);

  interval = setInterval(() => {

    if(!paused) {

      timer++;

      document.getElementById("timer").innerText = timer;

    }

  }, 1000);

}

/* 
   PAUSE
 */

function pauseGame() {

  paused = !paused;

  document.getElementById("pauseScreen").style.display =
    paused ? "flex" : "none";

}

/* 
   UNDO
 */

function undoMove() {
  //Scoate ultima stare salvată din lista history (folosind .pop()),
  // reîncarcă matricea și scorul din acea salvat și redesenează ecranul

  if(history.length > 0) {

    let prev = JSON.parse(history.pop());

    grid = prev.grid;

    score = prev.score;

    drawGrid();

    updateUI();

  }

}

/* 
   SAVE
 */

function saveGame() {

  localStorage.setItem(
    "save",
    JSON.stringify({
      grid,
      score,
      level,
      timer,
      wallCount,
      SIZE
    })
  );

}

/* 
   LOAD
 */

function loadGame() {

  let data = JSON.parse(localStorage.getItem("save"));

  if(data) {

    SIZE = data.SIZE || 4;

    updateGridStyle();

    grid = data.grid;

    score = data.score;

    level = data.level;

    timer = data.timer;

    wallCount = data.wallCount || 0;

    paused = false;

    document.getElementById("pauseScreen").style.display = "none";

    document.getElementById("gameOverScreen").style.display = "none";

    document.getElementById("timer").innerText = timer;

    drawGrid();

    updateUI();

    clearInterval(interval);

    interval = setInterval(() => {

      if(!paused) {

        timer++;

        document.getElementById("timer").innerText = timer;

      }

    }, 1000);

  }

}

/* 
   CONTROALE
 */

window.addEventListener("keydown", e => { //Conectează tastele fizice (săgețile de la tastatură) cu mișcările din joc

  if(e.key === "ArrowLeft") move("left");

  if(e.key === "ArrowRight") move("right");

  if(e.key === "ArrowUp") move("up");

  if(e.key === "ArrowDown") move("down");

});

/* START AUTOMAT */

startGame(); //codul apelează automat startGame(); pentru ca jocul să înceapă imediat ce pagina web s-a încărcat