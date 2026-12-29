
(() => {
  'use strict';
  function read(path) {
    return new Promise((resolve,reject) => {
      const tag=document.createElement('script');
      tag.onload=()=>{
        const data=tag.__labData;
        tag.remove();
        if (data) resolve(data);
        else reject(new Error('Empty asset: '+path));
      };
      tag.onerror=()=>{tag.remove();reject(new Error('Missing asset: '+path));};
      tag.src='assets/'+path+'.js';
      document.head.appendChild(tag);
    });
  }
  globalThis.PlayMedia=Object.freeze({
    head(path) { return read('portraits/'+path+'.webp').then(image=>'data:image/webp;base64,'+image); },
    se(name) {
      return read('se/'+name+'.wav').then(raw=>{
        const bytes=atob(raw);
        const out=new Uint8Array(bytes.length);
        for(let i=0;i<bytes.length;i++)out[i]=bytes.charCodeAt(i);
        return out.buffer;
      });
    },
    audio(name) {
      return read('audio/'+name+'.mp3').then(raw=>{
        const bytes=atob(raw);
        const out=new Uint8Array(bytes.length);
        for(let i=0;i<bytes.length;i++)out[i]=bytes.charCodeAt(i);
        return out.buffer;
      });
    }
  });
})();
