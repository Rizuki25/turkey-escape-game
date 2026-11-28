// Gobble Bolt — unified keyboard and mouse input controller with jump buffering and hit-testing.

import { GAME_WIDTH, GAME_HEIGHT } from './config.js';

const PREVENT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.jumpBuffer = 0;
    this.dashPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.confirmPressed = false;
    this.restartPressed = false;

    this.lastSpaceTime = -10;
    this.mouseX = -100;
    this.mouseY = -100;
    this.mouseDown = false;
    this.clickPoint = null;
    this.buttons = [];
    this.hoveredButtonId = null;

    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerDown = (e) => this.handlePointerDown(e);
    this._onPointerUp = () => {
      this.mouseDown = false;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.mouseDown = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
  }

  handleKeyDown(e) {
    if (PREVENT_KEYS.has(e.code)) e.preventDefault();
    const firstPress = !this.keys.has(e.code);
    this.keys.add(e.code);

    if (!firstPress) return;

    if (e.code === 'Space') {
      this.jumpBuffer = 0.16;
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
      this.dashPressed = true;
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      this.pausePressed = true;
    } else if (e.code === 'KeyM') {
      this.mutePressed = true;
    } else if (e.code === 'Enter') {
      this.confirmPressed = true;
    } else if (e.code === 'KeyR') {
      this.restartPressed = true;
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  _toCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / Math.max(1, rect.width);
    const scaleY = GAME_HEIGHT / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  handlePointerMove(e) {
    const pt = this._toCanvasCoords(e);
    this.mouseX = pt.x;
    this.mouseY = pt.y;
    this._updateHover();
  }

  handlePointerDown(e) {
    this.canvas.focus();
    const pt = this._toCanvasCoords(e);
    this.mouseX = pt.x;
    this.mouseY = pt.y;
    this.mouseDown = true;
    this.clickPoint = pt;
    this._updateHover();
  }

  setButtons(buttons) {
    this.buttons = buttons;
    this._updateHover();
  }

  _updateHover() {
    let hovered = null;
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (
        this.mouseX >= b.x &&
        this.mouseX <= b.x + b.w &&
        this.mouseY >= b.y &&
        this.mouseY <= b.y + b.h
      ) {
        hovered = b.id;
        break;
      }
    }
    this.hoveredButtonId = hovered;
    this.canvas.classList.toggle('interactive-hover', hovered !== null);
  }

  consumeClickedButton() {
    if (!this.clickPoint) return null;
    const pt = this.clickPoint;
    this.clickPoint = null;
    for (let i = this.buttons.length - 1; i >= 0; i--) {
      const b = this.buttons[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        return b.id;
      }
    }
    return null;
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    return { x, y };
  }

  isJumpHeld() {
    return this.keys.has('Space');
  }

  isCrouchHeld() {
    return this.keys.has('KeyC') || this.keys.has('ControlLeft');
  }

  consumeJump() {
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      return true;
    }
    return false;
  }

  consumeDash() {
    if (this.dashPressed) {
      this.dashPressed = false;
      return true;
    }
    return false;
  }

  consumePause() {
    if (this.pausePressed) {
      this.pausePressed = false;
      return true;
    }
    return false;
  }

  consumeMute() {
    if (this.mutePressed) {
      this.mutePressed = false;
      return true;
    }
    return false;
  }

  consumeConfirm() {
    if (this.confirmPressed) {
      this.confirmPressed = false;
      return true;
    }
    return false;
  }

  consumeRestart() {
    if (this.restartPressed) {
      this.restartPressed = false;
      return true;
    }
    return false;
  }

  tick(dt) {
    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    }
  }

  clearTransient() {
    this.clickPoint = null;
    this.dashPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.confirmPressed = false;
    this.restartPressed = false;
  }
}
