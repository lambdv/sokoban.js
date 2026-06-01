// get canvas
let canvas = document.querySelector("#viewport");
if (canvas === null) throw new Error("view port not found");
const ctx = canvas.getContext("2d");

// rescale cavas to fit the screen (and adjust it when the window changes)
const resizeCanvas = () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
};
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const TILE_SIZE = 32;
const TILES_WIDTH = 20;
const TILES_HIGHT = 20;

let tick = 0;
let lastFrameTime = performance.now();

let debug = document.querySelector("#debug");

const worldMap = [
  [0, 0, 0, 0, 0, 0, 0],
  [1, 0, 0],
  [0, 0, 0],
  [0, 0, 0, 1],
];

const worldObjects = [{ x: 1, y: 1, type: "bolder" }];

let player = {
  x: 0,
  y: 0,
};

let activeDirection = null;

const MOVE_INTERVAL_MS = 150;
let movementTimer = 0;

// renders the world
function render(delta) {
  // clear last frame
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // scale the cavas
  const scale = Math.floor(Math.min(canvas.width / 640, canvas.height / 360));
  ctx.save();
  ctx.scale(scale, scale);

  let worldHeight = worldMap.length;
  let worldWidth = worldMap
    .map((x) => x.length)
    .reduce((x, y) => (x > y ? x : y));
  // get center and then offset based on map
  const centerOffset = {
    x: canvas.width / scale / 2 - (worldWidth * TILE_SIZE) / 2,
    y: canvas.height / scale / 2 - (worldHeight * TILE_SIZE) / 2,
  };

  // render world
  worldMap.forEach((yt, j) => {
    yt.forEach((xt, i) => {
      ctx.fillStyle = xt === 1 ? "blue" : "yellow";
      let x = centerOffset.x + i * TILE_SIZE;
      let y = centerOffset.y + j * TILE_SIZE;

      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    });
  });

  worldObjects.forEach((obj) => {
    ctx.fillStyle = "green";
    ctx.fillRect(
      obj.x * TILE_SIZE + centerOffset.x,
      obj.y * TILE_SIZE + centerOffset.y,
      TILE_SIZE,
      TILE_SIZE,
    );
  });

  // render player
  ctx.fillStyle = "red";
  ctx.beginPath();

  let x = TILE_SIZE / 2 + centerOffset.x + player.x * TILE_SIZE;
  let y = TILE_SIZE / 2 + centerOffset.y + player.y * TILE_SIZE;
  ctx.arc(x, y, TILE_SIZE / 2, 0, 2 * Math.PI);
  ctx.fill();

  // render objects

  ctx.restore();
}

// main game loop
function gameloop() {
  let rn = performance.now();

  let delta = rn - lastFrameTime;
  lastFrameTime = rn;
  movementTimer += delta;

  if (movementTimer >= MOVE_INTERVAL_MS) {
    handleMovement();
    movementTimer = 0;
  }

  let fps = 1000 / delta;
  debug.innerHTML = `tick: ${tick}<br/> FPS: ${fps.toFixed(0)}`;

  render(delta);
  tick++;
  requestAnimationFrame(gameloop);
}
gameloop();

function vectorAdd(v1, v2) {
  return {
    x: v1.x + v2.x,
    y: v1.y + v2.y,
  };
}

document.addEventListener("keydown", (event) => {
  handleMovementKeyPress(event.key, true);
});

document.addEventListener("keyup", (event) => {
  handleMovementKeyPress(event.key, false);
});

function handleMovementKeyPress(direction, value) {
  const validDirections = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"];

  if (!validDirections.includes(direction)) {
    return;
  }

  if (value) {
    activeDirection = direction;
    if (movementTimer >= MOVE_INTERVAL_MS) {
      handleMovement();
      movementTimer = 0;
    }
  } else if (activeDirection === direction) {
    activeDirection = null;
  }
}

function handleMovement() {
  let velocityVector = { x: 0, y: 0 };

  switch (activeDirection) {
    case "ArrowDown":
      velocityVector.y = 1;
      break;
    case "ArrowUp":
      velocityVector.y = -1;
      break;
    case "ArrowLeft":
      velocityVector.x = -1;
      break;
    case "ArrowRight":
      velocityVector.x = 1;
      break;
    default:
      return;
  }

  const futurePlayer = vectorAdd(player, velocityVector);

  if (!isInBounds(futurePlayer)) return;

  player = futurePlayer;
}
function doesItCollide(p1, p2) {
  if (p1.x === p2.x && p1.y === p2.y) return true;
  return false;
}

function isInBounds(obj) {
  if (obj.x < 0 || obj.y < 0) return false;
  if (obj.y >= worldMap.length) return false;
  let slice = worldMap[obj.y];
  if (obj.x >= slice.length) return false;
  return true;
}
