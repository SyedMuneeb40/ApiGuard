import Html from '@/components/Html';
import {PAGES} from '@/lib/content';
export const metadata={title:'API reference',description:'ApiGuard REST endpoints for auth, projects, monitors and incidents.',alternates:{canonical:'/api-reference'}};
export default function Page(){return <Html html={PAGES.api}/>}
