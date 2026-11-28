import moment from 'moment-timezone'
moment.locale('es')
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

let handler = async (m, { conn }) => {
const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
const footer = `━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`

if (!m.quoted) {
  return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐑𝐑𝐎𝐑 ﹒ VER
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`ERROR\`\` ❌ —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
❌ ➛ Responde a una imagen/video ViewOnce
👑 ➛ EGOÍSTA BOT: "Ni veo si no respondes"

${footer}`, m)
}

try {
    // ✅ 1. Sacar el mensaje ORIGINAL citado, no el simplificado
    let ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.extendedTextMessage?.contextInfo
    let quotedMsg = ctx?.quotedMessage
    if (!quotedMsg) throw new Error('No pude leer el citado, responde de nuevo al ViewOnce')

    // ✅ 2. Desempaquetar viewOnce / viewOnceV2 / viewOnceV2Extension
    let inner = quotedMsg.viewOnceMessage?.message || quotedMsg.viewOnceMessageV2?.message || quotedMsg.viewOnceMessageV2Extension?.message || quotedMsg
    let innerType = Object.keys(inner)[0] || ''
    let isViewOnce = !!(quotedMsg.viewOnceMessage || quotedMsg.viewOnceMessageV2 || quotedMsg.viewOnceMessageV2Extension)

    if (!isViewOnce) {
      return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n❌ ➛ El mensaje no es ViewOnce\n💜 ➛ EGOÍSTA BOT dice: "Eso no se borra solo"\n\n${footer}`, m)
    }

    // ✅ 3. Descargar con downloadContentFromMessage - ESTE es el que sí funciona para ViewOnce
    let media = inner[innerType]
    let type = innerType.replace('Message', '') // image / video / audio
    if (type === 'image') type = 'image'
    if (type === 'video') type = 'video'
    if (type === 'audio') type = 'audio'

    let stream = await downloadContentFromMessage(media, type)
    let buffer = Buffer.alloc(0)
    for await (let chunk of stream) buffer = Buffer.concat([buffer, chunk])

    if (!buffer.length) throw new Error('Buffer vacío - WhatsApp no entregó el archivo')

    let ok = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐃𝐄𝐒𝐁𝐋𝐎𝐐𝐔𝐄𝐀𝐃𝐎 ﹒ VIEWONCE
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`EXITO\`\` ✅ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
✅ ➛ Imagen/Video/Audio desbloqueado
👑 ➛ EGOÍSTA BOT lo vio todo
💜 ➛ Nada se esconde del sistema EGOÍSTA BOT

${footer}`

    let caption = media?.caption || ok

    if (innerType === 'imageMessage') {
        await conn.sendMessage(m.chat, { image: buffer, caption, mimetype: 'image/jpeg' }, { quoted: m })
    } else if (innerType === 'videoMessage') {
        await conn.sendMessage(m.chat, { video: buffer, caption, mimetype: 'video/mp4' }, { quoted: m })
    } else if (innerType === 'audioMessage') {
        await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4', ptt: false }, { quoted: m })
        await conn.reply(m.chat, ok, m)
    } else {
        // Fallback por mimetype
        if (media?.mimetype?.startsWith('video')) await conn.sendMessage(m.chat, { video: buffer, caption, mimetype: 'video/mp4' }, { quoted: m })
        else if (media?.mimetype?.startsWith('audio')) await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4' }, { quoted: m })
        else await conn.sendMessage(m.chat, { image: buffer, caption, mimetype: 'image/jpeg' }, { quoted: m })
    }

} catch (e) {
    console.log('ERROR VER:', e)
    return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐑𝐑𝐎𝐑 ﹒ VER
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`ERROR\`\` ❌ —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
❌ ➛ ${e.message}
💜 ➛ Si el error sigue, es que WhatsApp ya marcó el ViewOnce como visto en otro dispositivo

${footer}`, m)
}
}

handler.help = ['ver']
handler.tags = ['tools']
handler.command = ['readviewonce', 'read', 'ver'] 
handler.register = false 

export default handler