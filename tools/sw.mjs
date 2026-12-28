// 빌드 뒤에 오프라인용 서비스 워커를 만든다. node tools/sw.mjs [폴더] [이름]
import { readdirSync, readFileSync, writeFileSync } from "node:fs"; import { createHash } from "node:crypto";
const D = process.argv[2] ?? "dist", NS = process.argv[3] ?? "1rir";
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const files = walk(D).map((f) => f.slice(D.length + 1)).filter((f) => !/\.(woff2?|map)$|^sw\.js|og\.jpg|assets\/run-|^still\/|^thumb\/.*-c\/|^db\/|NOTICE|LICENSE|\.nojekyll/.test(f)).concat(walk(D).map((f) => f.slice(D.length + 1)).filter((f) => /archivo-latin-standard-normal.*woff2$/.test(f)));
const hash = createHash("sha1"); for (const f of files) hash.update(f).update(readFileSync(`${D}/${f}`)); const v = hash.digest("hex").slice(0, 10);
writeFileSync(`${D}/sw.js`, `const V="${NS}-${v}",F=${JSON.stringify(["./", ...files])};
addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("${NS}-")&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
if(r.mode==="navigate"){e.respondWith(fetch(r).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match("./"))));return}
e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(V).then(k=>k.put(r,c))}return x})))});
`); console.log("sw", v, files.length, "files");
