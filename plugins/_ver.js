import moment from 'moment-timezone'
moment.locale('es')
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

let handler = async (m, { conn }) => {
const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
const footer = `━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`

if (!m.quoted) return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n❌ ➛ Responde a un ViewOnce pe\n\n${footer}`, m)

try {
    let q = m.quoted
    // ✅ DEBUG: esto te dice en consola qué está llegando realmente
    console.log('=== DEBUG VER ===')
    console.log('mtype:', q.mtype)
    console.log('viewOnce:', q.viewOnce, q.viewOnceV2)
    console.log('keys message:', Object.keys(q.message || {}))
    console.log('keys msg:', Object.keys(q.msg || {}))
    console.log('quotedMessage keys:', Object.keys(m.message?.extendedTextMessage?.contextInfo?.quotedMessage || {}))

    // ✅ Buscar en TODOS los lugares posibles
    let ctxQuoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage
    let qMsg = q.message || q.msg || {}
    let raw = ctxQuoted || qMsg

    // Desempaquetar: puede venir con ephemeral, viewOnce, etc
    let inner = raw.viewOnceMessage?.message || raw.viewOnceMessageV2?.message || raw.viewOnceMessageV2Extension?.message || raw.ephemeralMessage?.message?.viewOnceMessageV2?.message || raw

    // Si el inner todavía es ephemeral, desempaquetar otra vez
    if (inner.ephemeralMessage) inner = inner.ephemeralMessage.message || inner

    let innerType = Object.keys(inner)[0] || ''
    let isViewOnce = !!(raw.viewOnceMessage || raw.viewOnceMessageV2 || raw.viewOnceMessageV2Extension || q.viewOnce || q.viewOnceV2 || innerType.includes('viewOnce') || q.mtype?.includes('viewOnce'))

    // ✅ Fallback: si Baileys ya lo desempaquetó, el mtype ya es image/video
    if (!isViewOnce && ['imageMessage','videoMessage','audioMessage'].includes(q.mtype)) {
        isViewOnce = true
        inner = { [q.mtype]: q.msg }
        innerType = q.mtype
    }

    if (!isViewOnce) {
        return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n❌ ➛ El mensaje no es ViewOnce\n💜 ➛ WhatsApp no dejó citarlo, usa el sistema automático de abajo\n\n${footer}`, m)
    }

    let media = inner[innerType]
    // Si vino por fallback, media ya es q.msg
    if (!media) media = q.msg

    let type = innerType.replace('Message','').toLowerCase()
    if (!['image','video','audio'].includes(type)) type = media?.mimetype?.startsWith('video') ? 'video' : media?.mimetype?.startsWith('audio') ? 'audio' : 'image'

    let stream = await downloadContentFromMessage(media, type)
    let buffer = Buffer.alloc(0)
    for await (let chunk of stream) buffer = Buffer.concat([buffer, chunk])
    if (!buffer.length) throw new Error('Buffer vacío')

    let ok = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n✅ ➛ ViewOnce desbloqueado\n👑 ➛ EGOÍSTA BOT lo vio todo\n\n${footer}`
    let caption = media?.caption || ok

    if (type === 'image') await conn.sendMessage(m.chat, { image: buffer, caption, mimetype: 'image/jpeg' }, { quoted: m })
    else if (type === 'video') await conn.sendMessage(m.chat, { video: buffer, caption, mimetype: 'video/mp4' }, { quoted: m })
    else { await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4' }, { quoted: m }); await conn.reply(m.chat, ok, m) }

} catch (e) {
    console.log('ERROR VER:', e)
    return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n❌ ➛ ${e.message}\n\n${footer}`, m)
}
}
handler.help = ['ver']
handler.tags = ['tools']
handler.command = ['readviewonce', 'read', 'ver']
handler.register = false
export default handler