// Gobble Bolt — main application loop, state machine, and module coordinator.

import { GAME_WIDTH, GAME_HEIGHT } from './src/config.js';
import { SoundEngine } from './src/audio.js';
import { InputManager } from './src/input.js';
import { EscapeWorld } from './src/world.js';
import { WorldRenderer } from './src/renderer.js';
import { ScreenOverlay } from './src/screens.js';

const BEST_SCORE_KEY = 'gobble-bolt-best-score-v1';

class GobbleBoltApp {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = GAME_WIDTH;
    this.canvas.height = GAME_HEIGHT;

    this.sound = new SoundEngine();
    this.input = new InputManager(canvas);
    this.world = new EscapeWorld(this.sound);
    this.renderer = new WorldRenderer(this.ctx);
    this.screens = new ScreenOverlay(this.ctx);

    this.mode = 'title'; // 'title' | 'playing' | 'paused' | 'caught' | 'escaped'
    this.bestScore = this._loadBestScore();
    this.clock = 0;
    this.lastFrameTime = 0;

    this._frame = (ts) => this.loop(ts);
  }

  _loadBestScore() {
    try {
      const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY));
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  }

  _saveBestScore(score) {
    const clean = Math.floor(score);
    if (clean > this.bestScore) {
      this.bestScore = clean;
      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(clean));
      } catch {
        // Ignore storage errors in sandboxed/offline contexts
      }
    }
  }

  startNewRun() {
    this.sound.unlock();
    this.sound.playButton();
    this.world.reset();
    this.mode = 'playing';
    this.input.clearTransient();
  }

  goToTitle() {
    this.sound.unlock();
    this.sound.playButton();
    this.world.reset();
    this.mode = 'title';
    this.input.clearTransient();
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.sound.playButton();
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this.sound.playButton();
    }
  }

  update(dt) {
    this.clock += dt;
    this.input.tick(dt);

    if (this.input.consumeMute()) {
      this.sound.unlock();
      this.sound.toggleMute();
    }

    // Update interactive button hitboxes for the current screen
    const activeButtons = this.screens.getButtons(this.mode, this.sound.muted);
    this.input.setButtons(activeButtons);
    const clicked = this.input.consumeClickedButton();

    if (clicked === 'mute') {
      this.sound.unlock();
      this.sound.toggleMute();
      return;
    }

    if (this.mode === 'title') {
      this.world.updateIdleDiorama(dt);
      if (clicked === 'start' || this.input.consumeConfirm() || this.input.consumeJump()) {
        this.startNewRun();
      }
      this.input.clearTransient();
      return;
    }

    if (this.mode === 'paused') {
      if (clicked === 'resume' || this.input.consumePause() || this.input.consumeConfirm()) {
        this.togglePause();
      } else if (clicked === 'restart' || this.input.consumeRestart()) {
        this.startNewRun();
      } else if (clicked === 'title') {
        this.goToTitle();
      }
      this.input.clearTransient();
      return;
    }

    if (this.mode === 'caught' || this.mode === 'escaped') {
      this.world.updateEndBackdrop(dt);
      if (clicked === 'restart' || this.input.consumeRestart() || this.input.consumeConfirm()) {
        this.startNewRun();
      } else if (clicked === 'title') {
        this.goToTitle();
      }
      this.input.clearTransient();
      return;
    }

    // Active gameplay mode
    if (clicked === 'pause' || this.input.consumePause()) {
      this.togglePause();
      this.input.clearTransient();
      return;
    }

    this.sound.unlock();
    const outcome = this.world.update(dt, this.input);
    if (outcome === 'caught') {
      this._saveBestScore(this.world.score);
      this.sound.playCaught();
      this.mode = 'caught';
      this.input.clearTransient();
    } else if (outcome === 'escaped') {
      this._saveBestScore(this.world.score);
      this.sound.playEscaped();
      this.mode = 'escaped';
      this.input.clearTransient();
    }
  }

  render() {
    this.ctx.save();
    if (this.mode === 'playing' || this.mode === 'paused') {
      this.renderer.renderWorld(this.world, this.clock, false);
      this.screens.renderHud(this.world, this.bestScore, this.sound.muted, this.input.hoveredButtonId);
      if (this.mode === 'paused') {
        this.screens.renderPauseOverlay(this.input.hoveredButtonId);
      }
    } else if (this.mode === 'title') {
      this.renderer.renderWorld(this.world, this.clock, true);
      this.screens.renderTitleScreen(this.clock, this.bestScore, this.sound.muted, this.input.hoveredButtonId);
    } else if (this.mode === 'caught') {
      this.screens.renderCaughtScreen(this.world, this.bestScore, this.clock, this.sound.muted, this.input.hoveredButtonId);
    } else if (this.mode === 'escaped') {
      this.screens.renderEscapedScreen(this.world, this.bestScore, this.clock, this.sound.muted, this.input.hoveredButtonId);
    }
    this.ctx.restore();
  }

  loop(timestamp) {
    if (!this.lastFrameTime) this.lastFrameTime = timestamp;
    const rawDt = (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.update(dt);
    this.canvas.dataset.state = JSON.stringify(this.getGameState());
    this.render();
    window.requestAnimationFrame(this._frame);
  }

  getGameState() {
    return {
      mode: this.mode,
      distance: Math.floor(this.world.distance),
      score: Math.floor(this.world.score),
      lives: this.world.turkey.lives,
      stage: this.world.getCurrentStage().id,
      turkey: {
        x: Math.round(this.world.turkey.x),
        y: Math.round(this.world.turkey.y),
        z: Math.round(this.world.turkey.z),
        stamina: Math.round(this.world.turkey.stamina),
        dashCooldown: Number(this.world.turkey.dashCooldown.toFixed(2)),
      },
      obstacles: this.world.obstacles.map((o) => ({
        kind: o.kind,
        x: Math.round(o.x),
        y: Math.round(o.y),
        lane: o.lane,
      })),
    };
  }

  boot() {
    this.world.reset();
    window.requestAnimationFrame(this._frame);
  }
}

const canvas = document.getElementById('game-canvas');
if (canvas) {
  const app = new GobbleBoltApp(canvas);
  window.gobbleBolt = app;
  app.boot();
}
