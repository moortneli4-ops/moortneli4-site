const assert=require("node:assert/strict")
const store=require('./lib/private-store')
const a={url:'https://example.org',status:'accepted',contact:'private',id:'1',name:'ok',description:'ok',category:'ok'}
assert.deepEqual(store.catalog([a,{...a,url:'https://secret.org',status:'rejected'},{...a,status:'pending'}]),[{url:'https://example.org/',name:'ok',description:'ok',category:'ok'}])
;(async()=>{
process.env.COLLECT_ADMIN_TOKEN='local-test'
store.listSuggestions=async()=>[a]
store.decideSuggestion=async()=>a
for(const n of ['suggestions','suggestion-decision','survey']){
const fn=(await import('./lib/'+n+'.mjs')).default
const test=async(method,auth='',query='')=>fn(new Request('https://test.invalid/'+query,{method,headers:{authorization:auth},body:method==='POST'?'{}':null}),{ip:'127.0.0.1'})
assert.equal((await test('OPTIONS')).status,204)
if(n==='survey'){assert.equal((await test('GET')).status,405);continue}
const method=n==='suggestions'?'GET':'POST'
assert.equal((await test(method,'','?token=local-test')).status,401)
assert.equal((await test(method,'Bearer local-test')).status,200)
}
console.log('auth/catalog/OPTIONS passed')
})()
