const backend=process.env.BACKEND_URL||'http://localhost:5000';
export default {poweredByHeader:false,async rewrites(){return [{source:'/api/:path*',destination:backend+'/api/:path*'}]}};
