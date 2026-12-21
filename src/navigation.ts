export type View =
  | 'load' | 'join' | 'questions'
  | 'home' | 'routine' | 'newPhoto' | 'spots' | 'evolution'
  | 'profile' | 'result' | 'summary' | 'observations'
  | 'camera' | 'faceMap'

export const titles: Record<View, string> = {
  load: '',
  join: '',
  questions: '',
  home: 'Início',
  routine: 'Rotina',
  newPhoto: 'Nova foto',
  spots: 'Pintas',
  evolution: 'Evolução',
  profile: 'Perfil',
  result: 'Resultado',
  summary: 'Resumo de evolução',
  observations: 'Observações',
  camera: 'Câmera',
  faceMap: 'Mapa facial',
}

export type Navigate = (view: View) => void

// The Android back button (and Escape in the browser) dispatches this cancelable
// event. Screens call preventDefault() when they handle it; otherwise the app exits.
export const BACK_EVENT = 'derma-back'

export function requestBack() {
  const event = new Event(BACK_EVENT, {cancelable: true})
  window.dispatchEvent(event)
  return event.defaultPrevented
}
