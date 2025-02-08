export interface AppConfig {
    appId?: string;
    appName?: string;
    webDir?: string;
    bundledWebRuntime?: boolean;
    loggingBehavior?: 'none' | 'debug' | 'production';
    overrideUserAgent?: string;
    appendUserAgent?: string;
    backgroundColor?: string;
    zoomEnabled?: boolean;
    includePlugins?: string[];
}
/**
 * Configuration options for Splash Screen
 */
export interface SplashOptions {
  imageFilePath?: string;
  windowWidth?: number;
  windowHeight?: number;
}

/**
 * Configuration for Electron Deep Linking
 */
export interface ElectronDeepLinkingConfig {
  customProtocol: string; // Protocol to be used for deep linking
  customHandler?: (url: string) => void; // Optional handler function for URLs
}

/**
 * Main configuration for Electron app
 */
export interface ElectronConfig {
  customUrlScheme?: string; // Custom URL scheme for the Electron app
  trayIconAndMenuEnabled?: boolean; // Enable tray icon and menu
  splashScreenEnabled?: boolean; // Enable splash screen on app launch
  splashScreenImageName?: string; // Name of the splash screen image file
  hideMainWindowOnLaunch?: boolean; // Option to hide main window at launch
  deepLinkingEnabled?: boolean; // Enable deep linking in the app
  deepLinkingCustomProtocol?: string; // Custom protocol for deep linking
  backgroundColor?: string; // Background color of the Electron window
  appId?: string; // Application identifier
  appName?: string; // Application name
  github?: {
    // GitHub repository configuration
    owner?: string; // Owner of the repository
    repo?: string; // Repository name
    private?: boolean; // Is the repo private?
    token?: string; // Access token for private repos
  };
}

/**
 * Extended configuration that includes Electron specific options
 */
export type AppElectronConfig = AppConfig & {
  electron?: ElectronConfig;
};
