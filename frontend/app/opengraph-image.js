import {ImageResponse} from 'next/og';
export const size={width:1200,height:630};export const contentType='image/png';export const alt='ApiGuard API monitoring';
export default function Image(){return new ImageResponse(<div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'center',padding:90,background:'#10102a',color:'white'}}><div style={{fontSize:100,color:'#ffb454'}}>ApiGuard</div><div style={{fontSize:44}}>API health monitoring by SMA Studios</div></div>,size)}
