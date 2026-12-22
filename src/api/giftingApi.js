import { apiRequest } from './client';
const unwrap = r => r?.data ?? r;
const query = params => {const q=new URLSearchParams(Object.entries(params||{}).filter(([,v])=>v!==''&&v!=null));return q.toString()?`?${q}`:'';};
const get = async (path,params) => unwrap(await apiRequest(path+query(params)));
const post = async (path,body) => unwrap(await apiRequest(path,{method:'POST',...(body===undefined?{}:{body:JSON.stringify(body)})}));
const path=id=>`/gifts/${encodeURIComponent(id)}`;
export const gifts={options:()=>get('/gifts/options'),recipients:(type,q='')=>get('/gifts/recipients',{type,q,limit:30}),received:params=>get('/gifts/received',params),sent:params=>get('/gifts/sent',params),detail:id=>get(path(id)),send:body=>post('/gifts',body),open:id=>post(path(id)+'/open'),claim:id=>post(path(id)+'/claim'),cancel:id=>post(path(id)+'/cancel'),requests:()=>get('/gifts/token-requests'),request:body=>post('/gifts/token-requests',body)};
export const giftAdmin={requests:status=>get('/platform/admin/gift-token-requests',{status}),resolve:(id,body)=>post(`/platform/admin/gift-token-requests/${encodeURIComponent(id)}/resolve`,body)};
export const GIFT_CHANGED='anandam:gifts-changed';
export function notifyGiftChanged(){window.dispatchEvent(new Event(GIFT_CHANGED));}
