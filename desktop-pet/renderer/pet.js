class PetController {
  constructor(petElement, stateManager) {
    this.pet = petElement;
    this.state = stateManager;
    this.currentAnimation = 'idle';
    this.direction = 'right';
    this.walkTimer = null;
    this.actionTimer = null;
    this.walking = false;
    this.walkTarget = null;
    this.walkSpeed = 1.5;
    this.lastWindowX = 0;
    this.lastWindowY = 0;
    this.walkRaf = null;
    this.screenBounds = null;
    this.boundaryPadding = 20;
    this.statusPanelVisible = false;

    this.state.onTick = () => this.onTick();
  }

  async init() {
    this.screenBounds = await window.electronAPI.getScreenBounds();
    this.startIdleCycle();
  }

  setAnimation(anim, duration = 0) {
    if (this.currentAnimation === anim) return;
    this.currentAnimation = anim;
    this.pet.dataset.state = anim;

    if (anim !== 'idle' && anim !== 'walking' && anim !== 'sad') {
      if (this.actionTimer) clearTimeout(this.actionTimer);
      this.actionTimer = setTimeout(() => {
        this.actionTimer = null;
        if (this.state.isSad()) {
          this.setAnimation('sad');
        } else {
          this.setAnimation('idle');
          this.startIdleCycle();
        }
      }, duration);
    }
  }

  startIdleCycle() {
    if (this.walkTimer) return;
    const delay = 5000 + Math.random() * 10000;
    this.walkTimer = setTimeout(() => {
      this.walkTimer = null;
      if (this.currentAnimation === 'idle' && !this.actionTimer) {
        this.startWalking();
      }
    }, delay);
  }

  startWalking() {
    if (!this.screenBounds) return;
    const petWidth = 220;
    const minX = this.boundaryPadding;
    const maxX = this.screenBounds.width - petWidth - this.boundaryPadding;

    const currentX = this.lastWindowX;
    const newTarget = minX + Math.random() * (maxX - minX);
    const direction = newTarget > currentX ? 'right' : 'left';

    this.direction = direction;
    this.pet.dataset.direction = direction;
    this.walking = true;
    this.walkTarget = newTarget;
    this.setAnimation('walking');

    this.doWalkStep(currentX);
  }

  doWalkStep(currentX) {
    if (!this.walking) return;

    const diff = this.walkTarget - currentX;

    if (Math.abs(diff) < this.walkSpeed) {
      this.stopWalking();
      return;
    }

    const step = diff > 0 ? this.walkSpeed : -this.walkSpeed;
    const newX = currentX + step;
    window.electronAPI.moveWindow(newX, this.screenBounds.height - 200);
    this.lastWindowX = newX;

    this.walkRaf = requestAnimationFrame(() => this.doWalkStep(newX));
  }

  stopWalking() {
    this.walking = false;
    if (this.walkRaf) {
      cancelAnimationFrame(this.walkRaf);
      this.walkRaf = null;
    }
    this.setAnimation('idle');
    this.startIdleCycle();
  }

  onTick() {
    if (this.currentAnimation === 'idle' || this.currentAnimation === 'walking') {
      if (this.state.isSad()) {
        this.setAnimation('sad');
        if (this.walkTimer) { clearTimeout(this.walkTimer); this.walkTimer = null; }
        if (this.walking) this.stopWalking();
      }
    }
    if (this.statusPanelVisible) {
      this.updateStatusPanel();
    }
  }

  feed() {
    if (this.actionTimer) return;
    if (this.walkTimer) { clearTimeout(this.walkTimer); this.walkTimer = null; }
    if (this.walking) this.stopWalking();
    this.setAnimation('eating', 3000);
    this.state.feed();
  }

  play() {
    if (this.actionTimer) return;
    if (this.walkTimer) { clearTimeout(this.walkTimer); this.walkTimer = null; }
    if (this.walking) this.stopWalking();
    this.setAnimation('playing', 4000);
    this.state.play();
  }

  sleep() {
    if (this.actionTimer) return;
    if (this.walkTimer) { clearTimeout(this.walkTimer); this.walkTimer = null; }
    if (this.walking) this.stopWalking();
    this.setAnimation('sleeping', 6000);
    this.state.sleep();
  }

  updatePosition(x, y) {
    this.lastWindowX = x;
    this.lastWindowY = y;
  }

  showStatusPanel() {
    const panel = document.getElementById('status-panel');
    panel.hidden = false;
    this.statusPanelVisible = true;
    this.updateStatusPanel();
    setTimeout(() => {
      panel.hidden = true;
      this.statusPanelVisible = false;
    }, 5000);
  }

  updateStatusPanel() {
    const s = this.state.state;
    document.getElementById('hunger-bar').style.width = s.hunger + '%';
    document.getElementById('happiness-bar').style.width = s.happiness + '%';
    document.getElementById('energy-bar').style.width = s.energy + '%';
  }

  showBubble(text) {
    const bubble = document.getElementById('speech-bubble');
    const textEl = document.getElementById('speech-text');
    textEl.textContent = text;
    bubble.hidden = false;
    setTimeout(() => { bubble.hidden = true; }, 3000);
  }

  getRandomMessage(mood) {
    const messages = {
      happy: ['喵~', '好开心呀!', '揉揉肚肚~', '想玩球球!', '今天天气真好!'],
      neutral: ['喵呜...', '肚子有点饿', '想睡个午觉', '好无聊啊', '陪我玩嘛~'],
      sad: ['好难过...', '抱抱我嘛', '哪里都不舒服', '主人去哪了', '呜呜...']
    };
    let pool;
    if (mood === '开心') pool = messages.happy;
    else if (mood === '还行' || mood === '一般') pool = messages.neutral;
    else pool = messages.sad;
    return pool[Math.floor(Math.random() * pool.length)];
  }
}
