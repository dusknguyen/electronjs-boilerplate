/* eslint-disable @typescript-eslint/no-non-null-assertion */
import type { BrowserWindow } from 'electron';
import { app, ipcMain, BrowserWindow as ElectronBrowserWindow } from 'electron';
import { join } from 'path';

import type { SplashOptions } from './definitions';
import { encodeFromFile } from './util';

export class SplashScreen {
  private splashWin: BrowserWindow | null = null;
  private splashOptions: SplashOptions;

  constructor(splashOptions: SplashOptions = {}) {
    this.splashOptions = {
      imageFilePath: join(app.getAppPath(), 'assets', 'splash.png'),
      windowWidth: 400,
      windowHeight: 400,
      ...splashOptions,
    };

    this.setupIpcListeners();
  }

  // Thiết lập các listener IPC cho splash screen
  private setupIpcListeners(): void {
    ipcMain.on('showSplashScreen', () => this.splashWin?.show());
    ipcMain.on('hideSplashScreen', () => this.splashWin?.hide());
  }

  // Khởi tạo splash screen và tải nội dung
  async init(loadMainWindowCallback: (ref: any) => void, mainWindowThisRef: any): Promise<void> {
    this.createSplashWindow();

    try {
      const imageUrl = await encodeFromFile(this.splashOptions.imageFilePath);
      const splashHtml = this.generateSplashHtml(imageUrl);

      await this.splashWin?.loadURL(
        `data:text/html;charset=UTF-8,${encodeURIComponent(splashHtml)}`,
      );

      this.splashWin?.webContents.on('dom-ready', () => {
        this.splashWin?.show();
        setTimeout(() => loadMainWindowCallback(mainWindowThisRef), 1000);
      });
    } catch (error) {
      console.error('Failed to initialize splash screen:', error);
    }
  }

  // Tạo cửa sổ cho splash screen
  private createSplashWindow(): void {
    this.splashWin = new ElectronBrowserWindow({
      width: this.splashOptions.windowWidth,
      height: this.splashOptions.windowHeight,
      frame: false,
      show: false,
      resizable: false,
      webPreferences: {
        webSecurity: true,
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
      },
    });

    // Xử lý sự kiện khi splash window đóng
    this.splashWin.on('closed', () => {
      this.splashWin = null;
    });
  }

  // Tạo HTML cho splash screen với đường dẫn ảnh đã encode
  private generateSplashHtml(imageUrl: string): string {
    return `
      <html style="width: 100%; height: 100%; margin: 0; overflow: hidden;">
        <body style="width: 100%; height: 100%;">
          <div style="background: center/cover url('${imageUrl}') no-repeat; margin: 0; overflow: hidden; position: absolute; top: 0; left: 0; z-index: 100;">
            &nbsp;
          </div>
        </body>
      </html>`;
  }

  // Trả về cửa sổ splash screen
  getSplashWindow(): BrowserWindow | null {
    return this.splashWin;
  }

  // Hủy splash screen và giải phóng tài nguyên
  destroy(): void {
    if (this.splashWin && !this.splashWin.isDestroyed()) {
      this.splashWin.close();
    }
  }
}
