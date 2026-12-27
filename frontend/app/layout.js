import Script from 'next/script';
import Image from 'next/image';
import './globals.css';
const url=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';
const title='ApiGuard: API health monitoring and uptime checks';
const description='Monitor API status, response time and response shape. Scheduled checks, incidents, email alerts and AI remediation.';
export const metadata={metadataBase:new URL(url),title:{default:title,template:'%s | ApiGuard'},description,openGraph:{title,description,siteName:'ApiGuard',type:'website'},twitter:{card:'summary_large_image'},authors:[{name:'SMA Studios',url:'https://syedmuneeb.tech'}]};
export const viewport={width:'device-width',initialScale:1,themeColor:'#070718'};
export default function Layout({children}){return(<html lang="en"><body>
<header><a className="brand-logo-link" href="/" aria-label="ApiGuard home"><Image className="brand-logo" src="/apiguard-logo.png" alt="ApiGuard" width={728} height={167} priority /></a>
<nav className="site-nav" aria-label="Main navigation">
<a href="/" aria-label="Home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg><span>Home</span></a>
<a href="/features" aria-label="Explore features"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2z"/></svg><span>Explore</span></a>
<a className="site-nav-add" href="/dashboard#projects" aria-label="Create project" title="Create project"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Create project</span></a>
<a href="/dashboard#projects" aria-label="Saved projects"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/></svg><span>Saved</span></a>
<a href="/dashboard#login" aria-label="Profile"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/></svg><span>Profile</span></a>
</nav></header>
{children}
<footer><b>ApiGuard</b> by SMA Studios<br/>Developed by <a href="https://syedmuneeb.tech">syedmuneeb.tech</a><br/><span className="mute">© 2026 SMA Studios</span></footer>
<canvas id="bg" aria-hidden="true"/><Script src="/cube.js"/></body></html>)}
