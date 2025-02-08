import { app } from 'electron';
import type { ElectronDeepLinkingConfig } from './definitions';
import { ElectronEventEmitter } from './util';

// Thiết lập Electron deep linking
export function setupElectronDeepLinking(
  electronApp: ElectronAppType,
  config: ElectronDeepLinkingConfig,
): ElectronDeepLinking {
  return new ElectronDeepLinking(electronApp, config);
}

// Lớp quản lý Electron deep linking
export class ElectronDeepLinking {
  private customProtocol: string;
  private lastPassedUrl: string | null = null;
  private customHandler: ((url: string) => void) | null = null;
  private appRef: ElectronAppType;

  constructor(electronApp: ElectronAppType, config: ElectronDeepLinkingConfig) {
    this.appRef = electronApp;
    this.customProtocol = config.customProtocol;
    this.customHandler = config.customHandler ?? null;

    this.initializeDeepLinking();
  }

  // Khởi tạo xử lý deep linking
  private initializeDeepLinking(): void {
    this.setupListeners();
    this.ensureSingleInstance();
    this.setProtocolClient();
    this.handlePlatformSpecificLinks();
  }

  // Thiết lập các listener sự kiện
  private setupListeners(): void {
    // Lắng nghe sự kiện khởi tạo
    ElectronEventEmitter.on('DeepLinkListenerInitialized', () => {
      if (this.isValidMainWindow() && this.lastPassedUrl) {
        this.sendUrlToMainWindow(this.lastPassedUrl);
        this.lastPassedUrl = null;
      }
    });

    // Xử lý sự kiện open-url trên macOS
    app.on('open-url', (event, url) => {
      event.preventDefault();
      this.handleOpenUrl(url);
    });
  }

  // Đảm bảo ứng dụng chỉ có một instance duy nhất
  private ensureSingleInstance(): void {
    const instanceLock = app.requestSingleInstanceLock();
    if (!instanceLock) {
      app.quit(); // Quit if another instance is running
      return;
    }

    app.on('second-instance', (_event, argv) => {
      this.handleSecondInstance(argv);
    });
  }

  // Đặt ứng dụng làm client cho giao thức custom
  private setProtocolClient(): void {
    if (!app.isDefaultProtocolClient(this.customProtocol)) {
      app.setAsDefaultProtocolClient(this.customProtocol);
    }
  }

  // Xử lý các deep link tùy thuộc vào nền tảng
  private handlePlatformSpecificLinks(): void {
    if (process.platform === 'win32') {
      this.lastPassedUrl = process.argv.slice(1).toString();
      this.internalHandler(this.lastPassedUrl);
    }
  }

  // Kiểm tra xem cửa sổ chính có hợp lệ không
  private isValidMainWindow(): boolean {
    const mainWindow = this.appRef?.getMainWindow();
    return mainWindow && !mainWindow.isDestroyed();
  }

  // Xử lý sự kiện "second-instance"
  private handleSecondInstance(argv: string[]): void {
    if (process.platform === 'win32') {
      this.lastPassedUrl = argv.slice(1).toString();
      this.internalHandler(this.lastPassedUrl);
    }

    if (this.isValidMainWindow()) {
      this.restoreAndFocusMainWindow();
    } else {
      this.appRef.init();
    }
  }

  // Xử lý sự kiện open-url trên macOS
  private handleOpenUrl(url: string): void {
    this.lastPassedUrl = url;
    this.internalHandler(url);

    if (!this.isValidMainWindow()) {
      this.appRef.init();
    }
  }

  // Khôi phục và tập trung vào cửa sổ chính
  private restoreAndFocusMainWindow(): void {
    const mainWindow = this.appRef.getMainWindow();
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.focus();
  }

  // Xử lý URL nội bộ
  private internalHandler(urlLink: string | null): void {
    if (urlLink && urlLink.length > 0) {
      const paramsArr = urlLink.split(',');
      const url = paramsArr.find((item) => item.includes(this.customProtocol)) || '';

      if (url) {
        if (this.customHandler) this.customHandler(url);
        if (this.isValidMainWindow()) {
          this.sendUrlToMainWindow(url);
        }
      }
    }
  }

  // Gửi URL đến cửa sổ chính
  private sendUrlToMainWindow(url: string): void {
    this.appRef.getMainWindow().webContents.send('appUrlOpen', url);
  }
}

// Định nghĩa kiểu cho electronApp
interface ElectronAppType {
  getMainWindow(): Electron.BrowserWindow;
  init(): void;
}
