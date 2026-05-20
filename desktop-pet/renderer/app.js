(async function() {
  const petElement = document.getElementById('pet');
  const petState = new PetState();
  await petState.init();

  const petCtrl = new PetController(petElement, petState);
  await petCtrl.init();

  window.electronAPI.onAction((action) => {
    switch (action) {
      case 'feed': petCtrl.feed(); break;
      case 'play': petCtrl.play(); break;
      case 'sleep': petCtrl.sleep(); break;
    }
  });

  // Right-click context menu
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY);
  });

  function showContextMenu(x, y) {
    let menu = document.getElementById('context-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'context-menu';
      menu.style.cssText = `
        position: fixed;
        background: #fff;
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 4px 0;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 100;
        font-size: 13px;
        min-width: 100px;
      `;
      document.body.appendChild(menu);
    }

    menu.innerHTML = `
      <div class="menu-item" data-action="feed">🍖 喂食</div>
      <div class="menu-item" data-action="play">🎾 玩耍</div>
      <div class="menu-item" data-action="sleep">💤 睡觉</div>
      <div class="menu-item" data-action="status">📊 状态</div>
    `;

    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    menu.hidden = false;

    const items = menu.querySelectorAll('.menu-item');
    items.forEach(item => {
      item.style.cssText = `
        padding: 6px 16px;
        cursor: pointer;
        transition: background 0.15s;
      `;
      item.onmouseenter = () => item.style.background = '#f0f0f0';
      item.onmouseleave = () => item.style.background = 'transparent';
      item.onclick = () => {
        const action = item.dataset.action;
        if (action === 'status') {
          petCtrl.showStatusPanel();
        } else if (action === 'feed') {
          petCtrl.feed();
        } else if (action === 'play') {
          petCtrl.play();
        } else if (action === 'sleep') {
          petCtrl.sleep();
        }
        menu.hidden = true;
      };
    });

    setTimeout(() => {
      const dismiss = (e) => {
        if (!menu.contains(e.target)) {
          menu.hidden = true;
          document.removeEventListener('click', dismiss);
        }
      };
      document.addEventListener('click', dismiss);
    }, 0);
  }

  // Double-click for speech bubble
  petElement.addEventListener('dblclick', () => {
    const mood = petState.getMood();
    const msg = petCtrl.getRandomMessage(mood);
    petCtrl.showBubble(msg);
  });

  // Drag to move window
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };

  petElement.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    isDragging = true;
    dragOffset.x = e.screenX - window.screenX;
    dragOffset.y = e.screenY - window.screenY;
  });

  document.addEventListener('mousemove', (e) => {
    if (isDragging) {
      const newX = e.screenX - dragOffset.x;
      const newY = e.screenY - dragOffset.y;
      window.electronAPI.moveWindow(newX, newY);
      petCtrl.updatePosition(newX, newY);
    }

    // Click-through on transparent areas
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const isOverPet = el && (el.closest('.pet') || el.closest('.status-panel') || el.closest('#context-menu') || el.closest('.speech-bubble'));
    window.electronAPI.setIgnoreMouseEvents(!isOverPet);
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });

  // Update tray mood periodically
  setInterval(() => {
    window.electronAPI.updateTray(petState.getMood());
  }, 10000);

  // Save on page unload
  window.addEventListener('beforeunload', () => {
    petState.destroy();
  });
})();
