import moment from 'moment-timezone'
moment.locale('es')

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
    // ✅ FIX 1: Detectar viewOnce + viewOnceV2 + desempaquetar
    let q = m.quoted
    let msg = q.message || q.msg || {}
    // El citado puede venir como viewOnceMessage / viewOnceMessageV2
    let inner = msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || msg
    let innerType = Object.keys(inner)[0] || '' // imageMessage / videoMessage / audioMessage
    let isViewOnce = !!(msg.viewOnceMessage || msg.viewOnceMessageV2 || q.viewOnce || q.viewOnceV2)

    if (!isViewOnce) {
      return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐑𝐑𝐎𝐑 ﹒ VER
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`ERROR\`\` ❌ —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
❌ ➛ El mensaje no es ViewOnce
💜 ➛ EGOÍSTA BOT dice: "Eso no se borra solo"

${footer}`, m)
    }

    // ✅ FIX 2: Descargar el buffer real del viewOnce
    let buffer = await q.download()
    if (!buffer || !buffer.length) throw new Error('No se pudo descargar, ya expiró o fue eliminado')

    let ok = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐃𝐄𝐒𝐁𝐋𝐎𝐐𝐔𝐄𝐀𝐃𝐎 ﹒ VIEWONCE
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`EXITO\`\` ✅ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
✅ ➛ Imagen/Video/Audio desbloqueado
👑 ➛ EGOÍSTA BOT lo vio todo
💜 ➛ Nada se esconde del sistema EGOÍSTA BOT

${footer}`

    let caption = inner[innerType]?.caption || ok

    // ✅ FIX 3: Mandar con el tipo REAL, no con sendFile + .jpg
    if (innerType === 'imageMessage') {
        await conn.sendMessage(m.chat, { image: buffer, caption: caption, mimetype: 'image/jpeg' }, { quoted: m })
    } else if (innerType === 'videoMessage') {
        await conn.sendMessage(m.chat, { video: buffer, caption: caption, mimetype: 'video/mp4' }, { quoted: m })
    } else if (innerType === 'audioMessage') {
        await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4', ptt: false }, { quoted: m })
        // Texto aparte porque el audio no lleva caption
        await conn.reply(m.chat, ok, m)
    } else {
        // Fallback: si no detecta tipo, manda según mime del citado
        let mime = q.mimetype || ''
        if (mime.startsWith('video')) await conn.sendMessage(m.chat, { video: buffer, caption: caption, mimetype: 'video/mp4' }, { quoted: m })
        else if (mime.startsWith('audio')) await conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4' }, { quoted: m })
        else await conn.sendMessage(m.chat, { image: buffer, caption: caption, mimetype: 'image/jpeg' }, { quoted: m })
    }

} catch (e) {
    console.log('ERROR VER:', e)
    return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐑𝐑𝐎𝐑 ﹒ VER
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`ERROR\`\` ❌ —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
❌ ➛ ${e.message}
💜 ➛ Si ya lo abriste antes, WhatsApp ya lo borró

${footer}`, m)
}
}

handler.help = ['ver']
handler.tags = ['tools']
handler.command = ['readviewonce', 'read', 'ver'] 
handler.register = false 

export default handler