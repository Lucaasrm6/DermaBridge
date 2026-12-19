import '@fontsource-variable/manrope'
import './style.css'
import './welcome.css'
import './mobile.css'
import './journal.css'
export const metadata={title:"DermaBridge | Sua pele em foco",description:"Diário visual de cuidados com a pele"}
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover"}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="pt-BR"><head>
  {process.env.NODE_ENV==='production'&&<meta httpEquiv="Content-Security-Policy" content="connect-src 'self' blob: data: https://zrhuallwkmmzzomzcelg.supabase.co"/>}
 </head><body>{children}</body></html>
}

