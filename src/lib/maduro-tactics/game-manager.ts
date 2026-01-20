import { Game } from "./types";
import type { GridPosition } from "./types";

export class GameManager {
  game: Game | null = null;
  canvas: HTMLCanvasElement | null = null;
  activeKeys: Set<string> = new Set();
  lastTime: number = 0;
  animationId: number = 0;
  moveCooldown: number = 0;
  moveCooldownTime: number = 0.15;
  gameOverShown: boolean = false;

  constructor() {
    this.init();
  }

  private init(): void {
    const canvas = document.getElementById("gameCanvas") as HTMLCanvasElement;
    if (!canvas) {
      console.error("Canvas not found");
      return;
    }
    this.canvas = canvas;
    this.setupCanvas();
    this.game = new Game(canvas);
    this.setupControls();
    this.setupTouchControls();
    this.startGameLoop();
    window.addEventListener("resize", () => this.handleResize());

    const gameOverDiv = document.getElementById("game-over");
    if (gameOverDiv) {
      gameOverDiv.addEventListener("click", () => {
        if (this.game?.isGameOver) {
          this.restart();
        }
      });
      gameOverDiv.addEventListener("touchstart", () => {
        if (this.game?.isGameOver) {
          this.restart();
        }
      });
    }
  }

  private restart(): void {
    location.reload();
  }

  private setupCanvas(): void {
    if (!this.canvas) return;
    const container = this.canvas.parentElement;
    if (container) {
      this.canvas.width = container.clientWidth;
      this.canvas.height = container.clientHeight;
    } else {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }
  }

  private handleResize(): void {
    if (!this.canvas || !this.game) return;
    const container = this.canvas.parentElement;
    const width = container ? container.clientWidth : window.innerWidth;
    const height = container ? container.clientHeight : window.innerHeight;
    this.canvas.width = width;
    this.canvas.height = height;
    this.game.resize(width, height);
  }

  private setupControls(): void {
    window.addEventListener("keydown", (e) => {
      this.activeKeys.add(e.key.toLowerCase());
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      if (e.key.toLowerCase() === "r" && this.game?.isGameOver) {
        this.restart();
      }
    });
    window.addEventListener("keyup", (e) => {
      this.activeKeys.delete(e.key.toLowerCase());
    });
  }

  private setupTouchControls(): void {
    const buttons: Record<string, GridPosition> = {
      "btn-up": { row: -1, col: 0 },
      "btn-down": { row: 1, col: 0 },
      "btn-left": { row: 0, col: -1 },
      "btn-right": { row: 0, col: 1 }
    };
    Object.entries(buttons).forEach(([id, direction]) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener("touchstart", (e) => {
          e.preventDefault();
          this.handleMove(direction);
        });
        btn.addEventListener("mousedown", (e) => {
          e.preventDefault();
          this.handleMove(direction);
        });
      }
    });
  }

  private handleMove(direction: GridPosition): void {
    if (!this.game || this.moveCooldown > 0 || this.game.isGameOver) return;
    if (this.game.character.move(direction)) {
      this.game.onPlayerMove();
      this.moveCooldown = this.moveCooldownTime;
    }
  }

  private processInput(): void {
    if (!this.game || this.moveCooldown > 0 || this.game.isGameOver) return;
    let direction: GridPosition | null = null;
    if (this.activeKeys.has("arrowup") || this.activeKeys.has("w")) {
      direction = { row: -1, col: 0 };
    } else if (this.activeKeys.has("arrowdown") || this.activeKeys.has("s")) {
      direction = { row: 1, col: 0 };
    } else if (this.activeKeys.has("arrowleft") || this.activeKeys.has("a")) {
      direction = { row: 0, col: -1 };
    } else if (this.activeKeys.has("arrowright") || this.activeKeys.has("d")) {
      direction = { row: 0, col: 1 };
    }
    if (direction) {
      this.handleMove(direction);
    }
  }

  private showGameOver(): void {
    if (this.gameOverShown || !this.game) return;
    this.gameOverShown = true;
    const gameOverDiv = document.getElementById("game-over");
    const movesCountEl = document.getElementById("moves-count");
    if (gameOverDiv) {
      gameOverDiv.style.display = "block";
    }
    if (movesCountEl) {
      movesCountEl.textContent = String(this.game.moveCount);
    }
  }

  private startGameLoop(): void {
    this.lastTime = performance.now();
    this.gameLoop();
  }

  private gameLoop(): void {
    const currentTime = performance.now();
    const deltaTime = (currentTime - this.lastTime) / 1000;
    this.lastTime = currentTime;
    if (this.moveCooldown > 0) {
      this.moveCooldown -= deltaTime;
    }
    this.processInput();
    if (this.game) {
      this.game.update(deltaTime);
      this.game.render();
      if (this.game.isGameOver) {
        this.showGameOver();
      }
    }
    this.animationId = requestAnimationFrame(() => this.gameLoop());
  }

  destroy(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }
}
