import type {CapacitorConfig} from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.dermabridge.mobile',
  appName: 'DermaBridge',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#f5f9fd',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#f5f9fd',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#dff3ff',
    },
  },
}

export default config
