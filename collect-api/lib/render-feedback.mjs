import {getStore} from "@netlify/blobs";
import {randomUUID} from "node:crypto";
import http from "../lib/http.js";

const allowed=["https://moortneli4.top","https://www.moortneli4.top","http://127.0.0.1:5180"];
const max=1500000;
export default async function feedback(req,ctx){
  const origin=req.headers.get("origin");
  const headers={"Access-Control-Allow-Origin":allowed.includes(origin)?origin:allowed[0],
    "Access-Control-Allow-Headers":"Content-Type,Authorization","Access-Control-Allow-Methods":"POST,GET,DELETE,OPTIONS",
    "Vary":"Origin","Cache-Control":"no-store"};
  const reply=(status,data)=>Response.json(data,{status,headers});
  const fail=(status,error)=>reply(status,{error});
  if(origin&&!allowed.includes(origin))return fail(403,"来源不支持");
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  const event={headers:{authorization:req.headers.get("authorization"),"x-nf-client-connection-ip":ctx.ip}};
  try{
    if(req.method==="POST"){
      if(!req.headers.get("content-type")?.startsWith("application/json"))return fail(415,"请使用 JSON");
      if(http.rateLimited(event))return fail(429,"提交太频繁，请稍后再试");
      if(+req.headers.get("content-length")>max)return fail(413,"图片太大");
      const raw=await req.text();
      if(Buffer.byteLength(raw)>max)return fail(413,"图片太大");
      let data;
      try{data=JSON.parse(raw)}catch{return fail(400,"无效的请求")}
      const text=typeof data?.text==="string"?data.text.trim():"";
      if(!text||text.length>2000||data.website)return fail(400,"请填写 1 至 2000 字的问题描述");
      const image=data.image??"";
      if(typeof image!=="string")return fail(400,"无效的截图");
      if(image){
        const encoded=image.slice(23);
        if(!image.startsWith("data:image/jpeg;base64,/9j/")||!/^[a-zA-Z0-9+/]+={0,2}$/.test(encoded))return fail(400,"无效的截图");
        const bytes=Buffer.from(encoded,"base64");
        if(bytes.length<32||bytes.readUInt16BE(bytes.length-2)!==0xffd9)return fail(400,"无效的截图");
      }
      const id=String(9999999999999-Date.now())+"-"+randomUUID();
      await getStore("render-feedback").setJSON(id,{text,image,created:new Date().toISOString()});
      return reply(201,{ok:true});
    }
    if(!http.isAdmin(event))return fail(401,"请输入正确的管理口令");
    const store=getStore({name:"render-feedback",consistency:"strong"});
    const id=new URL(req.url).searchParams.get("id");
    if(id&&!/^\d{13}-[a-f0-9-]{36}$/.test(id))return fail(400,"编号无效");
    if(req.method==="DELETE"&&id){await store.delete(id);return reply(200,{ok:true})}
    if(req.method!=="GET")return fail(405,"不支持该操作");
    if(!id)return reply(200,{ids:(await store.list()).blobs.map(b=>b.key).sort()});
    const item=await store.get(id,{type:"json"});
    return item?reply(200,item):fail(404,"反馈已删除");
  }catch{return fail(503,"暂时无法访问收件箱，请稍后重试")}
}
export const config={path:"/api/render-feedback"};

