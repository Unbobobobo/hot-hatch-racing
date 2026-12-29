import {build} from 'esbuild'
import {readFileSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=file=>readFileSync(file,'utf8')
const version=JSON.parse(read('package.json')).version
if(JSON.parse(read('release-notes.json')).version!==version)throw Error('Version mismatch')
const bundle=await build({
 absWorkingDir:process.cwd(),entryPoints:['main.js'],bundle:true,write:false,minify:true,legalComments:'none',target:'safari16'
})
const js=bundle.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
const styles=['cloud','mobile','whats-new','rankings','display','landscape','memorial','paint-studio'].map(name=>{
 const css=read(name+'.css')
 if(/<\/style/i.test(css))throw Error('Unexpected closing style tag')
 return name==='cloud'?css.replace(/(-?[0-9.]+)vw/g,'calc($1 * var(--cu,1vw))'):css
}).join('\n')
const notices=['THREE-LICENSE.txt','CIRCUIT-NOTICES.txt'].map(read).join('\n')
const page=read('index.tpl').replace('{{LABEL}}','V'+version.replace(/\.0$/,''))
 .replace('/*STYLES*/',()=>styles).replace('/*FILE*/',()=>js)
 .replace('<!--NOTICE-->',()=>'<!--\nThree.js\n'+notices+'\n-->')
if(/\{\{LABEL\}\}|\/\*(STYLES|FILE)\*\/|https?:\/\/(?!hot-hatch-sync\.pages\.dev(?:\/|[\x20\x22;])|hot-hatch-save\.hot-hatch-racing\.workers\.dev(?:\/|[\x20\x22;])|www\.openstreetmap\.org\/|opendatacommons\.org\/|www\.govdata\.de\/|registry\.gdi-de\.org\/|geoshop\.rlp\.de\/|www\.w3\.org\/)/i.test(page))throw Error('Inspect page for unexpected URLs or missing substitutions')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',page)
for(const f of ['route-xy.json','route-height.json','CIRCUIT-NOTICES.txt'])copyFileSync(f,'dist/'+f)
console.log('Built browser edition '+version+' in dist/index.html')
