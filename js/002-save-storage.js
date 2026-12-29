
'use strict';
// Synchronous LZ77 over JS code units. Storage quotas are in strings and a
// turn can be followed immediately by reload, copy or a second-tab switch.
// A two-unit back-reference takes the place of 4..4099 units of text.
// Escape the reserved range (including surrogate pairs) in literal text.
globalThis.LabSave=(()=>{
 const prefix='KQL1/', max=24*1024*1024, min=4096;
 function pack(text){
   if(typeof text!=='string'||text.length<min||text.length>max)return text;
   const last=new Int32Array(65536), chunks=[];
   let out='',i=0,n=text.length;
   while(i<n){
     if(out.length>=8192){chunks.push(out);out=''}
     const c=text.charCodeAt(i);
     if(i+3<n){
       const h=(c*29791+text.charCodeAt(i+1)*961+text.charCodeAt(i+2)*31+text.charCodeAt(i+3))&65535;
       const j=last[h]-1;
       last[h]=i+1;
       if(j>=0&&i-j<=0xcfff){
         let k=0;
         const stop=Math.min(4099,n-i);
         while(k<stop&&text.charCodeAt(j+k)===text.charCodeAt(i+k))k++;
         if(k>=4){
           out+=String.fromCharCode(0xe000+k-4,32+i-j);
           i+=k;continue;
         }
       }
     }
     out+=c<0xd800?text[i]:String.fromCharCode(0xf000,32+c-0xd800);
     i++;
   }
   chunks.push(out);
   const value=prefix+n+'/'+chunks.join('');
   return value.length<n?value:text;
 }
 function unpack(value,expected){
   if(!value?.startsWith(prefix))return value;
   const sep=value.indexOf('/',prefix.length),n=Number(value.slice(prefix.length,sep));
   if(sep<0||!Number.isSafeInteger(n)||n<min||n>max)throw Error('Invalid save length');
   const units=expected===undefined?new Uint16Array(n):null;
   // On every save verify directly against the input. Avoid allocating
   // another multi-megabyte UTF-16 buffer on dialogue advances.
   function emit(code){
     if(units)units[at]=code;
     else if(expected.charCodeAt(at)!==code)throw Error('Save mismatch');
     at++;
   }
   let at=0;
   for(let i=sep+1;i<value.length;){
     if(at>=n)throw Error('Trailing save data');
     const code=value.charCodeAt(i++);
     if(code<0xd800){emit(code);continue}
     const distance=value.charCodeAt(i++)-32;
     if(code===0xf000&&distance>=0&&distance<=0x27ff){emit(distance+0xd800);continue}
     const count=code-0xe000+4;
     if(count<4||count>4099||!(distance>0&&distance<=at)||at+count>n)throw Error('Bad save reference');
     for(let j=0;j<count;j++)emit(units?units[at-distance]:expected.charCodeAt(at-distance));
   }
   if(at!==n)throw Error('Truncated save');
   if(!units)return expected;
   const chunks=[];
   for(let i=0;i<n;i+=8192)chunks.push(String.fromCharCode(...units.subarray(i,i+8192)));
   return chunks.join('');
 }
 function write(key,text,previous=localStorage.getItem(key)){
   const value=pack(text);
   // Verify before replacing the previous value. setItem is atomic on quota failure.
   if(unpack(value,text)!==text||localStorage.getItem(key)!==previous)throw Error('Save changed');
   if(value===previous)return value;
   localStorage.setItem(key,value);
   try{
     if(localStorage.getItem(key)!==value)throw Error('Save verification failed');
   }catch(e){
     if(localStorage.getItem(key)===value){
       if(previous===null)localStorage.removeItem(key);
       else localStorage.setItem(key,previous);
     }
     throw e;
   }
   return value;
 }
 // Detect file truncation and accidental edits before a player selects a slot.
 function checksum(text){
   let n=0;
   for(let i=0;i<text.length;i++)n=(Math.imul(31,n)+text.charCodeAt(i))|0;
   return n;
 }
 function backup(state){
   const data=JSON.stringify(state);
   return JSON.stringify({format:'kotai-lab/1',data,check:checksum(data)});
 }
 function readBackup(raw){
   const file=JSON.parse(raw);
   if(file?.format!=='kotai-lab/1'||typeof file.data!=='string'||file.data.length>max||
      file.check!==checksum(file.data))throw Error('Invalid file');
   const s=JSON.parse(file.data,(k,v)=>{
     if(['__proto__','constructor','prototype'].includes(k))throw Error('Unexpected key');
     return v;
   });
   if(s?.schema!==1||!s.player||!s.stats||!s.research||!Array.isArray(s.history)||
      !['intro','week','shopping','action','resolving','receipt','theme','theme-result','theme-reaction','theme-decided','end','master'].includes(s.phase)||
      (s.phase==='master'&&(!Array.isArray(s.m?.projects)||!s.m.projects[s.m.active]||!s.m.meetings)))throw Error('Invalid record');
   return file.data;
 }
 return {pack,unpack,write,backup,readBackup,parse:value=>JSON.parse(unpack(value))};
})();

