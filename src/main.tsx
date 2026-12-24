import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './style.css'
import './reader.css'
import './studio.css'
import './library.css'
import './planning.css'
import './bench.css'
import './campus.css'
import './office.css'

createRoot(document.getElementById('root')!).render(<App/>)
