// Local only. Never copy .env to Pages or into a workflow.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {pbkdf2Sync,randomBytes,createCipheriv} from 'node:crypto'
import {parseEnv} from 'node:util'
const pw=parseEnv(readFileSync('.env','utf8')).DASHBOARD_PASSWORD
if(!pw)throw Error('Missing local dashboard password')
if(existsSync('gate.json'))throw Error('Gate already exists. Keep it to preserve device access.')
const salt=randomBytes(16), iv=randomBytes(12)
const key=pbkdf2Sync(pw,salt,600000,32,'sha256')
const aes=createCipheriv('aes-256-gcm',key,iv)
const sealed=Buffer.concat([aes.update('bonus-dashboard-v1'),aes.final(),aes.getAuthTag()])
writeFileSync('gate.json',JSON.stringify({salt:salt.toString('base64'),iv:iv.toString('base64'),data:sealed.toString('base64')})+'\n')

