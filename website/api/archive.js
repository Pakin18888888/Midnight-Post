import {createClient} from '@supabase/supabase-js'
import {scheduledBackup} from '../server/store.js'
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store')
  if(req.method!=='GET') return res.status(405).end()
  if(process.env.CRON_SECRET && req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)
    return res.status(401).end()
  try{
    const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
    res.status(200).json({status:await scheduledBackup(db)})
  }catch{res.status(503).end()}
}
