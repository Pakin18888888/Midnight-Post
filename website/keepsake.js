import { PDFDocument } from 'pdf-lib'
import { drawReply } from './reply-image.js'
import { year } from './config.js'

export async function saveBook(messages,progress){
  const pdf=await PDFDocument.create()
  pdf.setTitle('Midnight Post · '+year)
  let i=0
  for(const m of messages){
    progress(++i,messages.length)
    const image=new Image()
    const url=URL.createObjectURL(await drawReply({...m,story:false}))
    try {
      image.src=url
      await image.decode()
      const c=document.createElement('canvas')
      c.width=image.width;c.height=image.height
      c.getContext('2d').drawImage(image,0,0)
      const jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.89))
      const asset=await pdf.embedJpg(await jpg.arrayBuffer())
      const page=pdf.addPage([540,image.height/2])
      page.drawImage(asset,{width:540,height:image.height/2})
      c.width=c.height=1
    } finally { URL.revokeObjectURL(url) }
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}))
  a.download='Midnight-Post-'+year+'.pdf'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
