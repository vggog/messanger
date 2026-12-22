const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('messengerDesktop', {
  platform: process.platform,
})
