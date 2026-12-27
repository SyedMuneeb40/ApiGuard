import Html from '@/components/Html';
import {PAGES} from '@/lib/content';
export const metadata={title:'How API monitoring works',description:'Create a project, add endpoints and let the worker check them.',alternates:{canonical:'/how-it-works'}};
export default function Page(){return <Html html={PAGES.how}/>}
