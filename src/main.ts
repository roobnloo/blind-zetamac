import './style.css'
import { mountApp } from './ui/app.ts'

void mountApp(document.querySelector<HTMLDivElement>('#app')!)
