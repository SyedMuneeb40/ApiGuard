import Script from 'next/script';
export const metadata={title:'Dashboard',robots:{index:false,follow:false}};
export default function Page(){return(<>
<main>
<nav className="dashboard-nav" aria-label="Dashboard navigation"><a href="#overview">Overview</a><a href="#projects">Projects</a><a href="#incidents">Incidents</a><a href="#login">Log in</a><button id="logout" type="button">Log out</button></nav>
<div id="app" data-demo={process.env.NEXT_PUBLIC_DEMO==='true'?'true':'false'}/>
</main>
<p id="msg" className="box" role="status" style={{position:'fixed',bottom:0,right:12,display:'none'}}/>
<Script src="/dashboard.js"/></>)}
