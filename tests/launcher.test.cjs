'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../scripts/start-desktop.cjs'),'utf8');
function launch({ready=true,safe=false,version='22.23.4',uid=1000,platform='linux'}={}){
 const calls=[],errors=[];let exit=null;
 const process={versions:{node:version},platform,getuid:()=>uid,execPath:'/usr/bin/node',env:{npm_execpath:'/tools/npm-cli.js'},argv:['node','start',...(safe?['--safe']:[])],exit(code){exit=code;throw new Error('TEST_EXIT');}};
 const requireMock=name=>{
  if(name==='node:path')return path;
  if(name==='node:fs')return {existsSync:p=>p.endsWith('package-lock.json')||ready,readFileSync:()=>JSON.stringify({version:'1.2.3'})};
  if(name==='node:child_process')return {spawnSync:(command,args,options)=>{calls.push({command,args,options});return {status:0};}};
  if(name.endsWith(path.join('node_modules','electron'))){if(!ready)throw new Error('Missing');return '/fake/electron';}
  throw new Error('Unexpected '+name);
 };
 try{vm.runInNewContext(source,{require:requireMock,__dirname:path.join(__dirname,'../scripts'),process,console:{log(){},error:e=>errors.push(e)}},{filename:'start-desktop.cjs'});}catch(e){if(e.message!=='TEST_EXIT')throw e;}
 return {calls,errors,exit};
}
test('normal launch builds and opens once, with no server or reinstall',()=>{const r=launch();assert.equal(r.calls.length,2);assert(r.calls[0].args[0].endsWith('vite.js'));assert(r.calls[1].args[0].endsWith('launch-desktop.cjs'));assert.equal(r.exit,null);});
test('missing dependencies are installed from lockfile before build and launch',()=>{const r=launch({ready:false});assert.equal(r.calls.length,3);assert.deepEqual(Array.from(r.calls[0].args.slice(0,2)),['/tools/npm-cli.js','ci']);assert.equal(r.calls[0].options.shell,false);});
test('normal sandbox mode is forwarded explicitly',()=>{const r=launch({safe:true});assert.equal(r.calls[1].args.at(-1),'--safe');});
test('unsupported Node and root are rejected before any install/build',()=>{for(const config of [{version:'20.19.0'},{uid:0}]){const r=launch(config);assert.equal(r.exit,1);assert.equal(r.calls.length,0);assert(r.errors.length);}});
