import {Capacitor, registerPlugin} from '@capacitor/core'
import {App} from '@capacitor/app'
import {SplashScreen} from '@capacitor/splash-screen'
import {StatusBar, Style} from '@capacitor/status-bar'
import {requestBack} from './navigation'

interface NativePrintPlugin {
  print(options: {title: string}): Promise<void>
}

// Implemented in android/app/src/main/java/app/dermabridge/mobile/NativePrintPlugin.java
const NativePrint = registerPlugin<NativePrintPlugin>('NativePrint')

export const isNative = Capacitor.isNativePlatform()

export async function setupNative() {
  if (!isNative) {
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !(event.target instanceof HTMLInputElement)) requestBack()
    })
    return
  }
  // WebView has no print dialog. Route window.print() to Android's PrintManager.
  window.print = () => {
    NativePrint.print({title: 'DermaBridge'}).catch(() => alert('Não foi possível abrir a impressão.'))
  }
  await App.addListener('backButton', () => {
    if (!requestBack()) void App.exitApp()
  })
  await StatusBar.setStyle({style: Style.Light}).catch(() => {})
}

export function setNativeTheme(dark: boolean) {
  if (!isNative) return
  void StatusBar.setStyle({style: dark ? Style.Dark : Style.Light}).catch(() => {})
  void StatusBar.setBackgroundColor({color: dark ? '#0b1929' : '#dff3ff'}).catch(() => {})
}

export function hideSplash() {
  if (isNative) void SplashScreen.hide({fadeOutDuration: 200}).catch(() => {})
}
