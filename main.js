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

let holdingCtrl = false;

const actualState = {
  worldMap: [
    [0, 0, 0, 0, 0, 0, 0],
    [1, 0, 0],
    [0, 0, 0],
    [0, 0, 0, 1],
  ],
  player: {
    x: 0,
    y: 0,
  },

  worldObjects: [{ x: 1, y: 1, type: "bolder" }],
};

const stateHistory = [];

function createStateProxy(target) {
  return new Proxy(target, {
    set(target, property, value) {
      //console.log("state changed: " + performance.now().toString() + " at tick " + tick);
      stateHistory.push(structuredClone(target));
      target[property] = value;
      return true;
    },
  });
}

let state = createStateProxy(actualState);

let activeDirection = null;

const MOVE_INTERVAL_MS = 300;
let nextMoveTime = 0;

// renders the world
function render(delta) {
  // clear last frame
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // scale the cavas
  const scale = Math.floor(Math.min(canvas.width / 640, canvas.height / 360));
  ctx.save();
  ctx.scale(scale, scale);

  let worldHeight = state.worldMap.length;
  let worldWidth = state.worldMap
    .map((x) => x.length)
    .reduce((x, y) => (x > y ? x : y));
  // get center and then offset based on map
  const centerOffset = {
    x: canvas.width / scale / 2 - (worldWidth * TILE_SIZE) / 2,
    y: canvas.height / scale / 2 - (worldHeight * TILE_SIZE) / 2,
  };

  // render world
  state.worldMap.forEach((yt, j) => {
    yt.forEach((xt, i) => {
      ctx.fillStyle = xt === 1 ? "#1d62e4" : "#47f6ff";
      let x = centerOffset.x + i * TILE_SIZE;
      let y = centerOffset.y + j * TILE_SIZE;

      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    });
  });

  state.worldObjects.forEach((obj) => {
    ctx.fillStyle = "#937ee7";
    ctx.fillRect(
      obj.x * TILE_SIZE + centerOffset.x,
      obj.y * TILE_SIZE + centerOffset.y,
      TILE_SIZE,
      TILE_SIZE,
    );
  });

  // render state.player
  ctx.fillStyle = "#ce8dad";
  ctx.beginPath();

  let x = TILE_SIZE / 2 + centerOffset.x + state.player.x * TILE_SIZE;
  let y = TILE_SIZE / 2 + centerOffset.y + state.player.y * TILE_SIZE;
  ctx.arc(x, y, TILE_SIZE / 2, 0, 2 * Math.PI);
  ctx.fill();

  // render objects

  ctx.restore();
}

// main game loop
function gameloop() {
  const now = performance.now();

  const delta = now - lastFrameTime;
  lastFrameTime = now;

  if (activeDirection !== null && now >= nextMoveTime) {
    handleMovement();
    nextMoveTime = now + MOVE_INTERVAL_MS;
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
  if (event.repeat) return;
  handleMovementKeyPress(event.key, true);
  if (event.key === "Control") {
    holdingCtrl = true;
  }
  if (holdingCtrl && event.key === "z") {
    console.log("pop");
    const prevState = stateHistory.pop();
    //actualState = prevState;
    //restoreState(prevState);
    state = createStateProxy(prevState);
  }
});

document.addEventListener("keyup", (event) => {
  handleMovementKeyPress(event.key, false);
  if (event.key === "Control") {
    holdingCtrl = false;
  }
});

function handleMovementKeyPress(direction, value) {
  const validDirections = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"];

  if (!validDirections.includes(direction)) {
    return;
  }
  if (value) {
    // when movement key is going down
    const wasIdle = activeDirection === null;
    activeDirection = direction;

    if (wasIdle) {
      nextMoveTime = performance.now();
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

  const futureplayer = vectorAdd(state.player, velocityVector);

  if (!isInBounds(futureplayer)) return;

  let playerBlocked = false;

  state.worldObjects
    .filter((obj) => (obj.type = "bolder"))
    .map((obj) => {
      if (playerBlocked) return;
      if (doesItCollide(futureplayer, obj)) {
        let futureObject = vectorAdd(obj, velocityVector);
        if (!isInBounds(futureObject)) {
          playerBlocked = true;
          return;
        }
        obj.x = futureObject.x;
        obj.y = futureObject.y;
      }
    });
  if (playerBlocked) return;

  state.player = futureplayer;
}
function doesItCollide(p1, p2) {
  if (p1.x === p2.x && p1.y === p2.y) return true;
  return false;
}

function isInBounds(obj) {
  if (obj.x < 0 || obj.y < 0) return false;
  if (obj.y >= state.worldMap.length) return false;
  let slice = state.worldMap[obj.y];
  if (obj.x >= slice.length) return false;
  return true;
}
