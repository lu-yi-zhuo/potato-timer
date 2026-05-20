class PetState {
  constructor() {
    this.state = null;
    this.dirty = false;
    this.saveInterval = null;
    this.tickInterval = null;
    this.lastNotification = {};
  }

  getDefault() {
    return {
      name: 'Pixel',
      hunger: 80,
      happiness: 80,
      energy: 80,
      lastUpdate: Date.now(),
      created: Date.now()
    };
  }

  async init() {
    const saved = await window.electronAPI.loadState();
    if (saved) {
      this.state = saved;
      this.applyOfflineDecay();
    } else {
      this.state = this.getDefault();
    }
    this.startTick();
    this.startAutoSave();
    return this.state;
  }

  applyOfflineDecay() {
    const now = Date.now();
    const elapsed = (now - this.state.lastUpdate) / 60000;
    if (elapsed > 1) {
      this.state.hunger = Math.max(0, this.state.hunger - elapsed * 1.5);
      this.state.happiness = Math.max(0, this.state.happiness - elapsed * 1.0);
      this.state.energy = Math.max(0, this.state.energy - elapsed * 0.8);
      this.state.lastUpdate = now;
      this.dirty = true;
    }
  }

  startTick() {
    this.tickInterval = setInterval(() => this.tick(), 5000);
  }

  startAutoSave() {
    this.saveInterval = setInterval(() => {
      if (this.dirty) this.save();
    }, 30000);
  }

  tick() {
    const decayMinutes = 5 / 60;
    this.state.hunger = Math.max(0, this.state.hunger - 1.5 * decayMinutes);
    this.state.happiness = Math.max(0, this.state.happiness - 1.0 * decayMinutes);
    this.state.energy = Math.max(0, this.state.energy - 0.8 * decayMinutes);
    this.state.lastUpdate = Date.now();
    this.dirty = true;

    this.checkNotifications();
    if (this.onTick) this.onTick(this.state);
  }

  checkNotifications() {
    const now = Date.now();
    const cooldown = 10 * 60 * 1000;

    const checks = [
      { stat: 'hunger', name: '饥饿', value: this.state.hunger },
      { stat: 'happiness', name: '无聊', value: this.state.happiness },
      { stat: 'energy', name: '疲惫', value: this.state.energy }
    ];

    for (const check of checks) {
      const lastTime = this.lastNotification[check.stat] || 0;
      if (now - lastTime < cooldown) continue;

      if (check.value < 10) {
        window.electronAPI.notify('宠物需要你!', `Pixel 非常${check.name}了，快来照顾它吧!`);
        this.lastNotification[check.stat] = now;
      } else if (check.value < 30) {
        window.electronAPI.notify('宠物提醒', `Pixel 有点${check.name}了~`);
        this.lastNotification[check.stat] = now;
      }
    }
  }

  feed() {
    this.state.hunger = Math.min(100, this.state.hunger + 30);
    this.dirty = true;
    return 'eating';
  }

  play() {
    this.state.happiness = Math.min(100, this.state.happiness + 25);
    this.state.energy = Math.max(0, this.state.energy - 10);
    this.dirty = true;
    return 'playing';
  }

  sleep() {
    this.state.energy = Math.min(100, this.state.energy + 40);
    this.state.hunger = Math.max(0, this.state.hunger - 5);
    this.dirty = true;
    return 'sleeping';
  }

  getMood() {
    const avg = (this.state.hunger + this.state.happiness + this.state.energy) / 3;
    if (avg >= 70) return '开心';
    if (avg >= 50) return '还行';
    if (avg >= 30) return '一般';
    return '难过';
  }

  isSad() {
    return this.state.hunger < 20 || this.state.happiness < 20 || this.state.energy < 20;
  }

  async save() {
    this.dirty = false;
    await window.electronAPI.saveState(this.state);
  }

  destroy() {
    clearInterval(this.tickInterval);
    clearInterval(this.saveInterval);
    if (this.dirty) this.save();
  }
}
