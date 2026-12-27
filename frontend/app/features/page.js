import Html from '@/components/Html';
import {PAGES} from '@/lib/content';
export const metadata={title:'Features',description:'Scheduled API checks, response time tracking, incidents and email alerts.',alternates:{canonical:'/features'}};
export default function Page(){return <Html html={PAGES.features}/>}
