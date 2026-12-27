import Script from 'next/script';
import './globals.css';
const url=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';
const title='ApiGuard: API health monitoring and uptime checks';
const description='Monitor API status, response time and response shape. Scheduled checks, incidents, email alerts and AI remediation.';
export const metadata={metadataBase:new URL(url),title:{default:title,template:'%s | ApiGuard'},description,openGraph:{title,description,siteName:'ApiGuard',type:'website'},twitter:{card:'summary_large_image'},authors:[{name:'SMA Studios',url:'https://syedmuneeb.tech'}]};
export const viewport={width:'device-width',initialScale:1,themeColor:'#070718'};
export default function Layout({children}){return(<html lang="en"><body>
<header><a href="/"><b>ApiGuard</b></a><span style={{flex:1}}/><nav><a href="/features">Features</a><a href="/how-it-works">How it works</a><a href="/api-reference">API</a><a href="/dashboard">Dashboard</a></nav></header>
{children}
<footer><b>ApiGuard</b> by SMA Studios<br/>Developed by <a href="https://syedmuneeb.tech">syedmuneeb.tech</a><br/><span className="mute">© 2026 SMA Studios</span></footer>
<canvas id="bg" aria-hidden="true"/><Script src="/cube.js"/></body></html>)}
