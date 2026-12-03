import './register-ts.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalTagName, safeTagColor, sanitizeTagColors, tagChipStyle, TAG_COLOR_PALETTE } from '../src/lib/tags.ts';

test('tag colours use canonical names and only safe six-digit colours',()=>{
 assert.equal(canonicalTagName(' ##Exam '),'exam');
 assert.equal(safeTagColor('#abcdef'),'#ABCDEF');
 assert.equal(safeTagColor('red; background:url(bad)'),undefined);
 assert.deepEqual(sanitizeTagColors({'Exam':'#abcdef',bad:'red'}),{exam:'#ABCDEF'});
 assert.equal(tagChipStyle('old tag',{}),undefined);
 assert.equal(tagChipStyle('#Exam',{exam:'#ABCDEF'}).backgroundColor,'#ABCDEF');
});

test('every palette colour has at least 4.5:1 contrast with its tag text',()=>{
 const luminance=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
 for(const {value} of TAG_COLOR_PALETTE){
  const style=tagChipStyle('exam',{exam:value});const a=luminance(style.backgroundColor),b=luminance(style.color);
  assert((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,value);
 }
});
