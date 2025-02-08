import type { MenuItemConstructorOptions } from 'electron';
import { app, dialog, ipcMain, MenuItem } from 'electron';
import { autoUpdater } from 'electron-updater';
import { ElectronApp, setupContentSecurityPolicy } from './setup';
import unhandled from './error';
import { setupElectronDeepLinking } from './core/deepLinking';
import { AppElectronConfig } from './core/definitions';
import { getAppElectronConfig } from './core/util';

unhandled({}); // Initialize error handling
app.disableHardwareAcceleration();
// Define tray and menu bar templates
const trayMenuTemplate: (MenuItemConstructorOptions | MenuItem)[] = [
  new MenuItem({ label: 'Quit App', role: 'quit' }),
];
const appMenuBarMenuTemplate: (MenuItemConstructorOptions | MenuItem)[] = [
  { role: process.platform === 'darwin' ? 'appMenu' : 'fileMenu' },
  { role: 'viewMenu' },
];

// Load application configuration
const appFileConfig: AppElectronConfig = getAppElectronConfig();

// Initialize the Electron application
const myApp = new ElectronApp(
  appFileConfig,
  trayMenuTemplate,
  appMenuBarMenuTemplate,
);

// Set up deep linking if enabled
if (appFileConfig.electron?.deepLinkingEnabled) {
  setupElectronDeepLinking(myApp, {
    customProtocol: appFileConfig.electron.deepLinkingCustomProtocol ?? 'myApp',
  });
}

// Main function to initialize and run the application
(async () => {
  try {
    await app.whenReady(); // Wait for the app to be ready
    // Security - Set Content-Security-Policy based on whether or not we are in dev mode.
    setupContentSecurityPolicy(myApp.getCustomURLScheme());
    await myApp.init(); // Initialize the app (build windows, load content)

    // Setup auto-updater if GitHub configuration is present
    if (appFileConfig.electron?.github) {
      setupAutoUpdater(appFileConfig);
    }
  } catch (error) {
    console.error('Error during app initialization:', error);
    dialog.showErrorBox('Initialization Error', error.message || 'An unknown error occurred.');
  }
})();

// Setup and configure the auto-updater
function setupAutoUpdater(config: AppElectronConfig) {
  const { github } = config.electron!;

  if (!github || !github.owner || !github.repo || !github.token) {
    console.error('GitHub configuration is missing for auto-updater.');
  } else {
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: github.owner,
      repo: github.repo,
      private: github.private,
      token: github.token,
    });

    autoUpdater.checkForUpdatesAndNotify().catch((error) => {
      console.error('Failed to check for updates:', error);
    });

    handleAutoUpdaterEvents(); // Bind auto-updater events
  }
}

// Handle auto-updater related events
function handleAutoUpdaterEvents() {
  autoUpdater.on('update-available', () => {
    dialog
      .showMessageBox({
        type: 'info',
        title: 'Update Available',
        message: 'A new version of the application is available. Do you want to update now?',
        buttons: ['Update', 'Cancel'],
      })
      .then((response) => {
        if (response.response === 0) {
          autoUpdater.downloadUpdate().catch((error) => {
            console.error('Error downloading update:', error);
          });
        } else {
          myApp.getMainWindow().show();
        }
      });
  });

  autoUpdater.on('update-downloaded', () => {
    dialog
      .showMessageBox({
        type: 'info',
        title: 'Update Ready',
        message: 'The update has been downloaded. Restart the application to apply the updates.',
        buttons: ['Restart', 'Later'],
      })
      .then((response) => {
        if (response.response === 0) {
          autoUpdater.quitAndInstall();
        } else {
          myApp.getMainWindow().show();
        }
      });
  });
}

// Handle application events
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', async () => {
  if (myApp.getMainWindow().isDestroyed()) {
    await myApp.init().catch((error) => {
      console.error('Error re-initializing the app:', error);
    });
  }
});
// Additional IPC and custom functionality go here
ipcMain.on('get-window-id', (event) => {
  event.returnValue = { windowId: event.sender.id };
});