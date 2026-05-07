const { contextBridge } = require('electron');

// 渲染进程可以直接使用 Web Notification API，无需额外桥接
contextBridge.exposeInMainWorld('electronAPI', {});
