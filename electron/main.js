const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let mainWindow;
let nextProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '../public/icon.png'),
    title: 'Charcoal Station Business Manager',
    show: false, // Show when ready
  });

  // Load the Next.js app
  mainWindow.loadURL('http://localhost:3000');

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Create menu
  const menu = Menu.buildFromTemplate([
    {
      label: 'File',
      submenu: [
        { role: 'quit' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { role: 'resetZoom' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            const { dialog } = require('electron');
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About Charcoal Station',
              message: 'Charcoal Station Business Manager',
              detail: 'Version 0.2.0\n\nBusiness management app for charcoal stations.\n\nData stored in CSV files on GitHub.\nSri Lankan Time (UTC+5:30) support.'
            });
          }
        }
      ]
    }
  ]);
  Menu.setApplicationMenu(menu);
}

function startNextServer() {
  return new Promise((resolve, reject) => {
    const standalonePath = path.join(__dirname, '..', '.next', 'standalone');
    
    // Start the Next.js server
    nextProcess = spawn('node', ['server.js'], {
      cwd: standalonePath,
      stdio: 'inherit',
      shell: true,
      env: { ...process.env, NODE_ENV: 'production', PORT: '3000' }
    });

    nextProcess.on('error', (err) => {
      console.error('Failed to start Next.js server:', err);
      reject(err);
    });

    // Wait for server to be ready
    console.log('Starting Next.js server...');
    setTimeout(() => {
      console.log('Next.js server should be ready');
      resolve();
    }, 4000);
  });
}

app.on('ready', async () => {
  try {
    await startNextServer();
    createWindow();
  } catch (error) {
    console.error('Failed to start app:', error);
    const { dialog } = require('electron');
    dialog.showErrorBox('Startup Error', `Failed to start the application:\n${error.message}`);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (nextProcess) {
      nextProcess.kill();
    }
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

app.on('before-quit', () => {
  if (nextProcess) {
    nextProcess.kill();
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});
