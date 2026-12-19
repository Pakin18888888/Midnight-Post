import {randomBytes,createHash} from 'node:crypto'
const token=randomBytes(32).toString('base64url')
console.log('ส่วนท้ายลิงก์ #'+token)
console.log('token_hash',createHash('sha256').update(token).digest('hex'))
