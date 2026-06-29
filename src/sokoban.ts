import "./types";

import {
  App,
  Config,
  newConfig,
  GameState,
  newGameState,
  AppContext,
  newAppContext,
  Vector,
  Player,
  WorldObject,
} from "./engine";
import { Ok, Err, Some, None, panic } from "./types";
import type { Result } from "./types";

function commitState(app: App, nextState: GameState) {
  app.stateHistory.push(structuredClone(app.state));
  app.state = nextState;
}

// renders the world
function render(app: App, delta: number) {
  const { ctx, canvas, state, config } = app;
  // clear last frame
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // scale the cavas
  const scale = Math.max(
    1,
    Math.floor(Math.min(canvas.width / 640, canvas.height / 360)),
  );
  ctx.save();
  ctx.scale(scale, scale);

  let worldHeight = state.worldMap.length;
  let worldWidth = state.worldMap
    .map((x) => x.length)
    .reduce((x, y) => (x > y ? x : y));
  // get center and then offset based on map
  const centerOffset = {
    x: canvas.width / scale / 2 - (worldWidth * config.TILE_SIZE) / 2,
    y: canvas.height / scale / 2 - (worldHeight * config.TILE_SIZE) / 2,
  };

  // render world
  state.worldMap.forEach((yt: number[], j: number) => {
    yt.forEach((xt: number, i: number) => {
      ctx.fillStyle = xt === 1 ? "#1d62e4" : "#47f6ff";
      let x = centerOffset.x + i * config.TILE_SIZE;
      let y = centerOffset.y + j * config.TILE_SIZE;

      ctx.fillRect(x, y, config.TILE_SIZE, config.TILE_SIZE);
    });
  });

  state.worldObjects.forEach((obj: WorldObject) => {
    switch (obj.type) {
      case "bolder":
        ctx.fillStyle = "#937ee7";
        ctx.fillRect(
          obj.x * config.TILE_SIZE + centerOffset.x,
          obj.y * config.TILE_SIZE + centerOffset.y,
          config.TILE_SIZE,
          config.TILE_SIZE,
        );
        break;
      case "teleporter":
        ctx.fillStyle = "#b57600";
        ctx.fillRect(
          obj.x * config.TILE_SIZE + centerOffset.x,
          obj.y * config.TILE_SIZE + centerOffset.y,
          config.TILE_SIZE,
          config.TILE_SIZE,
        );
        break;
    }
  });

  // render state.player
  ctx.fillStyle = "#ce8dad";
  ctx.beginPath();

  let x =
    config.TILE_SIZE / 2 + centerOffset.x + state.player.x * config.TILE_SIZE;
  let y =
    config.TILE_SIZE / 2 + centerOffset.y + state.player.y * config.TILE_SIZE;
  ctx.arc(x, y, config.TILE_SIZE / 2, 0, 2 * Math.PI);
  ctx.fill();

  // render objects

  ctx.restore();
}

// main game loop
function gameloop(app: App) {
  const now = performance.now();

  const delta = now - app.context.lastFrameTime;
  app.context.lastFrameTime = now;

  if (app.context.activeDirection.ok && now >= app.context.nextMoveTime) {
    handleMovement(app);
    app.context.nextMoveTime = now + app.config.MOVE_INTERVAL_MS;
  }

  let fps = 1000 / delta;
  if (app.debug) {
    app.debug.innerHTML = `tick: ${app.context.tick}<br/> FPS: ${fps.toFixed(0)}`;
  }

  render(app, delta);
  app.context.tick++;
  requestAnimationFrame(() => gameloop(app));
}

function handleMovementKeyPress(app: App, direction: string, value: boolean) {
  const validDirections = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"];

  if (!validDirections.includes(direction)) {
    return;
  }
  if (value) {
    // when movement key is going down
    const wasIdle = !app.context.activeDirection.ok;
    app.context.activeDirection = Some(direction);

    if (wasIdle) {
      app.context.nextMoveTime = performance.now();
    }
  } else if (
    app.context.activeDirection.ok &&
    (app.context.activeDirection as any).value === direction
  ) {
    app.context.activeDirection = None();
  }
}

function handleMovement(app: App) {
  if (!app.context.activeDirection.ok) return;
  const activeDir = app.context.activeDirection.value;

  let velocityVector = Vector.new(0, 0);

  switch (activeDir) {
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

  const futureplayer = Vector.add(
    Vector.new(app.state.player.x, app.state.player.y),
    velocityVector,
  );

  if (!isInBounds(app, futureplayer)) return;

  let playerBlocked = false;

  const nextState = structuredClone(app.state);

  nextState.worldObjects
    .filter((obj: WorldObject) => obj.type === "bolder")
    .map((obj: WorldObject) => {
      if (playerBlocked) {
        return;
      }
      if (doesItCollide(futureplayer, obj)) {
        let futureObject = Vector.add(Vector.new(obj.x, obj.y), velocityVector);

        let objectCollidesWithOtherObject = nextState.worldObjects
          .filter((obj2: WorldObject) => obj2.type === "bolder")
          .find(
            (obj2: WorldObject) =>
              obj2.x === futureObject.x && obj2.y === futureObject.y,
          ); // not the same object

        if (objectCollidesWithOtherObject || !isInBounds(app, futureObject)) {
          playerBlocked = true;
          return;
        }
        obj.x = futureObject.x;
        obj.y = futureObject.y;
      }
    });
  if (playerBlocked) {
    return;
  }

  nextState.player = futureplayer;
  commitState(app, nextState);
}

function doesItCollide(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
) {
  if (p1.x === p2.x && p1.y === p2.y) return true;
  return false;
}

function isInBounds(app: App, obj: { x: number; y: number }) {
  if (obj.x < 0 || obj.y < 0) return false;
  if (obj.y >= app.state.worldMap.length) return false;
  let slice = app.state.worldMap[obj.y];
  if (slice && obj.x >= slice.length) return false;
  return true;
}

// // if all bolders are on a world map 1 tiles
// function activateTeleporter(app: App) {
//   let activated = false;
//   app.state.worldObjects.forEach((obj: WorldObject) => {
//     app.state.worldMap.forEach((row: number[]) => {
//       row.forEach((cell: number) => {

//     });
//   });

//   return activated;
// }

async function main() {
  const config: Config = newConfig();
  const context: AppContext = newAppContext();
  let game_state: GameState = newGameState();
  let state_history: GameState[] = [];

  const app = {
    canvas: null as unknown as HTMLCanvasElement,
    ctx: null as unknown as CanvasRenderingContext2D,
    debug: document.getElementById("debug"),
    config: config,
    state: game_state,
    context: context,
    stateHistory: state_history,
  } as App;

  let err = setupCanvas(app);
  if (!err.ok) {
    panic(err.error);
  }

  document.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    handleMovementKeyPress(app, event.key, true);
    if (event.key === "Control") {
      app.context.holdingCtrl = true;
    }
    if (app.context.holdingCtrl && event.key === "z") {
      console.log("pop");
      const prevState = app.stateHistory.pop();
      if (prevState === undefined) return;
      app.state = prevState;
    }
  });

  document.addEventListener("keyup", (event) => {
    handleMovementKeyPress(app, event.key, false);
    if (event.key === "Control") {
      app.context.holdingCtrl = false;
    }
  });

  gameloop(app);
}
main();

export function setupCanvas(
  app: App,
): Result<CanvasRenderingContext2D, string> {
  const canvas: HTMLCanvasElement | null = document.querySelector("#viewport");
  if (!canvas) return Err("couldn't find canvas in document");

  const ctx: CanvasRenderingContext2D | null = canvas.getContext("2d");

  if (!ctx) return Err("couldn't get context from canvas");

  app.canvas = canvas;
  app.ctx = ctx;

  // rescale cavas to fit the screen (and adjust it when the window changes)
  const resizeCanvas = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  return Ok(ctx);
}
