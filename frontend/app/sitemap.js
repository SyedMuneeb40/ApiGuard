const u=process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000';
export default function sitemap(){return ['','/features','/how-it-works','/api-reference'].map(p=>({url:u+p}))}
