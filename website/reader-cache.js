// An opaque, non-authorizing key is only supplied after recipient verification.
export function readerCache(secret){
  const noop={get:()=>0,set(){},draft:async()=>'',save:async()=>{}}
  if(!secret || !globalThis.crypto?.subtle) return noop
  const prefix='mp:reader:'+secret.slice(0,16)
  const enc=new TextEncoder()
  let generation=0
  async function key(){
    return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(secret)),'AES-GCM',false,['encrypt','decrypt'])
  }
  function read(slot){
    try{
      const k=prefix+slot
      const data=JSON.parse(localStorage.getItem(k))
      if(data?.expires>Date.now()) return data.value
      localStorage.removeItem(k)
    }catch{}
  }
  function write(slot,value){
    try{
      if(!value)localStorage.removeItem(prefix+slot)
      else localStorage.setItem(prefix+slot,JSON.stringify({value,expires:Date.now()+7*86400000}))
    }catch{}
  }
  return {
    get:()=>read(':scene'),set:i=>write(':scene',i),
    async draft(){
      try{
        const bytes=Uint8Array.from(atob(read(':draft')),x=>x.charCodeAt(0))
        return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await key(),bytes.slice(12)))
      }catch{return ''}
    },
    async save(text){
      const turn=++generation
      if(!text)return write(':draft',null)
      try{
        const iv=crypto.getRandomValues(new Uint8Array(12))
        const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(),enc.encode(text))
        if(turn===generation)write(':draft',btoa(String.fromCharCode(...iv,...new Uint8Array(data))))
      }catch{}
    }
  }
}
