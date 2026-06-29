import type { Result, Option } from "./types";
import { None } from "./types";

export type App = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  debug: HTMLElement | null;
  config: Config;
  state: GameState;
  context: AppContext;
  stateHistory: GameState[];
};

export type Config = {
  TILE_SIZE: number;
  TILE_WIDTH: number;
  TILE_HEIGHT: number;
  MOVE_INTERVAL_MS: number;
};

export function newConfig(): Config {
  return {
    TILE_SIZE: 32,
    TILE_WIDTH: 20,
    TILE_HEIGHT: 20,
    MOVE_INTERVAL_MS: 300,
  };
}

export type GameState = {
  worldMap: number[][];
  player: Player;
  worldObjects: WorldObject[];
};

export function newGameState(): GameState {
  return {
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

    worldObjects: [
      { x: 1, y: 1, type: "bolder" },
      { x: 1, y: 2, type: "bolder" },
      { x: 6, y: 0, type: "teleporter" },
    ],
  };
}

export type AppContext = {
  currentLevel: number;
  tick: number;
  lastFrameTime: DOMHighResTimeStamp;
  holdingCtrl: boolean;
  activeDirection: Option<string>;
  nextMoveTime: number;
};

export function newAppContext(): AppContext {
  return {
    tick: 0,
    currentLevel: 0,
    lastFrameTime: performance.now(),
    holdingCtrl: false,
    activeDirection: None(),
    nextMoveTime: 0,
  };
}

export type Vector2 = { x: number; y: number };
export type Player = { x: number; y: number };
export type WorldObject = { x: number; y: number; type: string };

export class Vector {
  x: number;
  y: number;
  private constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
  static new(x: number, y: number): Vector {
    return new Vector(x, y);
  }
  static add(a: Vector, b: Vector): Vector {
    return {
      x: a.x + b.x,
      y: a.y + b.y,
    };
  }
}
