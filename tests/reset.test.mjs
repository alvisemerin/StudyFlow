import './register-ts.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const storage = new Map();
const localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,v), removeItem:k=>storage.delete(k) };
const calls=[];
let failBackup=false;
const bridge={isDesktop:true,platform:'linux',
 cloudBackupJSON:async(content,label)=>{calls.push('backup');assert.equal(JSON.parse(content).app,'StudyFlow');if(failBackup)throw new Error('Disk full');return {path:`/test/backups/${label}.json`};},
 cloudDisconnect:async()=>{calls.push('disconnect');return {ok:true,networkError:null};},
 cloudSetServiceOrigin:async(origin)=>{calls.push('origin:'+origin);return {configured:false,serviceOrigin:origin,user:null,deviceId:null,connected:false,syncMetadata:{},credentialPersistenceWarning:null};},
};
globalThis.localStorage=localStorage;
globalThis.window={localStorage,studyflow:bridge,setTimeout,clearTimeout,setInterval,clearInterval,addEventListener(){},removeEventListener(){}};
const blobs=new Map();
globalThis.indexedDB={open(){
 const db={close(){},transaction(){const tx={objectStore:()=>({clear(){calls.push('clear-audio');blobs.clear();queueMicrotask(()=>tx.oncomplete?.());}})};return tx;}};
 const request={result:db};queueMicrotask(()=>request.onsuccess?.());return request;
}};
const {useApp,getStudySnapshot,DEFAULT_SETTINGS}=await import('../src/store/app.ts');
const {useTimer}=await import('../src/store/timer.ts');
const {useUI}=await import('../src/store/ui.ts');
const {useMusic}=await import('../src/lib/music.ts');
const {resetLocalData}=await import('../src/lib/reset.ts');

function fresh(){useApp.getState().resetAll();useTimer.getState().reset();calls.length=0;failBackup=false;}

test('XP reset changes only XP, backs up first and detaches before mutation',async()=>{
 fresh();useApp.getState().addTask({title:'Keep this task',tags:['exam']});
 useApp.setState({xp:1234,sessions:[{id:'keep-session',focusMin:25}],seenBadges:['keep-badge']});
 const before=structuredClone(getStudySnapshot());
 const unsubscribe=useApp.subscribe(s=>{if(s.xp===0)calls.push('reset-xp');});
 const result=await resetLocalData('experience');unsubscribe();
 assert.equal(useApp.getState().xp,0);
 assert.deepEqual(getStudySnapshot(),{...before,xp:0});
 assert.deepEqual(calls,['backup','disconnect','reset-xp']);
 assert.match(result.backupPath,/experience-reset/);
});

test('backup failure aborts before disconnect or data changes',async()=>{
 fresh();useApp.setState({xp:500});const before=structuredClone(getStudySnapshot());failBackup=true;
 await assert.rejects(resetLocalData('app'),/Disk full/);
 assert.deepEqual(getStudySnapshot(),before);assert.deepEqual(calls,['backup']);failBackup=false;
});

test('running and paused sessions block reset without losing the timer',async()=>{
 fresh();useApp.getState().updateSettings({alarmSound:false,notifications:false});useTimer.getState().start();
 const running=useTimer.getState().endAt;
 await assert.rejects(resetLocalData('app'),/Stop the active timer/);assert.equal(useTimer.getState().endAt,running);
 useTimer.getState().pause();const paused=useTimer.getState().remainingMs;
 await assert.rejects(resetLocalData('experience'),/Stop the active timer/);assert.equal(useTimer.getState().remainingMs,paused);
 assert.deepEqual(calls,[]);useTimer.getState().reset();
});

test('full reset clears progress, settings, music/audio, timer references and transient UI',async()=>{
 fresh();useApp.getState().updateSettings({focusMin:15,name:'Old name',theme:'dark'});
 useApp.getState().addTask({title:'Remove this task'});useApp.setState({xp:900,reviews:12,restDays:{'2026-01-01':true},seenBadges:['old'],onboarded:true});
 useTimer.getState().setMode('countdown');useTimer.getState().setTask('old-task');useTimer.getState().setIntention('old goal');useTimer.setState({round:3,distractions:['phone']});
 useMusic.setState({importedTracks:[{id:'old',fileId:'old-blob',title:'Old audio',source:'imported',playlist:'my',subtitle:''}],currentTrackId:'old',isPlaying:true,loop:true,musicVolume:.2});blobs.set('old-blob',new Blob(['audio']));
 useUI.setState({selectedTaskId:'old-task',search:'old search',soundPlaying:true,intentionFor:{taskId:'old-task'}});
 await resetLocalData('app');
 const app=useApp.getState();assert.deepEqual(app.settings,DEFAULT_SETTINGS);assert.equal(app.xp,0);assert.equal(app.onboarded,false);
 for(const k of ['tasks','sessions','cards','mistakes','exams','habits','seenBadges'])assert.equal(app[k].length,0,k);
 assert.deepEqual(app.projects.map(p=>p.id),['inbox']);assert.equal(app.garden.items.length,0);assert.equal(app.garden.drops,10);
 const timer=useTimer.getState();assert.equal(timer.mode,'pomodoro');assert.equal(timer.phase,'focus');assert.equal(timer.status,'idle');assert.equal(timer.remainingMs,25*60000);assert.equal(timer.taskId,null);assert.equal(timer.intention,'');assert.equal(timer.round,0);assert.deepEqual(timer.distractions,[]);
 assert.equal(useMusic.getState().importedTracks.length,0);assert.equal(useMusic.getState().isPlaying,false);assert.equal(blobs.size,0);
 assert.equal(useUI.getState().selectedTaskId,null);assert.equal(useUI.getState().search,'');assert.equal(useUI.getState().soundPlaying,false);assert.equal(useUI.getState().intentionFor,null);
 assert.deepEqual(calls,['backup','disconnect','origin:','clear-audio']);
 const persisted=JSON.parse(localStorage.getItem('studyflow-data')).state;assert.equal(persisted.tasks.length,0);assert.equal(persisted.settings.focusMin,25);
});


test('failed cloud detachment aborts reset and releases the temporary reconnect guard',async()=>{
 fresh();useApp.setState({xp:321});
 const original=bridge.cloudDisconnect;
 bridge.cloudDisconnect=async()=>{throw new Error('Credential store unavailable');};
 await assert.rejects(resetLocalData('experience'),/Credential store unavailable/);
 assert.equal(useApp.getState().xp,321);
 bridge.cloudDisconnect=original;
 let refreshed=false;
 bridge.cloudGetStatus=async()=>{refreshed=true;return {configured:false,connected:false,serviceOrigin:'',user:null,deviceId:null,syncMetadata:{},credentialPersistenceWarning:null};};
 const {refreshCloudStatus}=await import('../src/lib/cloud.ts');
 await refreshCloudStatus();assert.equal(refreshed,true);
});
