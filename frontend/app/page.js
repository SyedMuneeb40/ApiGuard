import Html from '@/components/Html';
import {F,HOW,SAMPLE,START} from '@/lib/content';
export const metadata={alternates:{canonical:'/'}};
const ld={'@context':'https://schema.org','@type':'SoftwareApplication',name:'ApiGuard',applicationCategory:'DeveloperApplication',operatingSystem:'Web',creator:{'@type':'Organization',name:'SMA Studios',url:'https://syedmuneeb.tech'}};
export default function Page(){return(<><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(ld)}}/>
<Html html={'<div class="hero"><h1>Know when your API breaks, and how fast it answers.</h1><p><a class="cta" href="/dashboard#register">Start monitoring</a></p></div><h2>Everything ApiGuard does</h2>'+F+'<h2>How it works</h2>'+HOW+SAMPLE+START}/></>)}
