import moment from 'moment-timezone'
import fetch from 'node-fetch'
moment.locale('es')

let handler = async (m, { conn, text, usedPrefix, command }) => {
    const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
    const head = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n꒰ ◞⁺⊹ ．${fecha}\n`
    const foot = `\n\n━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`

    // 1. Agarra texto del comando o del mensaje citado
    let txt = (text || m.quoted?.text || m.quoted?.caption || '').trim()

    // 2. Extrae SOLO el link, aunque venga con texto alrededor
    let linkMatch = txt.match(/https?:\/\/[^\s]+/i)
    let contenido = linkMatch ? linkMatch[0].replace(/[.,)\]]+$/, '') : txt

    if (!contenido) {
        return m.reply(head + `\n⤷ ┇ 𝐐𝐑 ﹒ USO ：✿ 。\n\n❌ Manda un link o texto\n\n💡 Ejemplo:\n*${usedPrefix + command} https://youtube.com/...*\n*${usedPrefix + command} https://tiktok.com/...*\n\n💡 También puedes *responder* a un mensaje con link y poner *${usedPrefix + command}*` + foot)
    }

    // 3. Detecta plataforma para el caption
    let plataforma = '🔗 LINK'
    if (/youtu\.?be/i.test(contenido)) plataforma = '▶️ YOUTUBE'
    else if (/tiktok/i.test(contenido)) plataforma = '🎵 TIKTOK'
    else if (/instagram/i.test(contenido)) plataforma = '📸 INSTAGRAM'
    else if (/facebook|fb\.watch/i.test(contenido)) plataforma = '💙 FACEBOOK'
    else if (/whatsapp|wa\.me/i.test(contenido)) plataforma = '💚 WHATSAPP'
    else if (/x\.com|twitter/i.test(contenido)) plataforma = '𝕏 TWITTER / X'
    else if (/spotify/i.test(contenido)) plataforma = '🎧 SPOTIFY'
    else if (/t\.me|telegram/i.test(contenido)) plataforma = '✈️ TELEGRAM'

    // 4. Si es link sin https, se lo agrega para que sí redireccione
    let esLink = /^https?:\/\//i.test(contenido)
    if (!esLink && /^(www\.|youtu\.be|tiktok\.com|instagram\.com|facebook\.com)/i.test(contenido)) {
        contenido = 'https://' + contenido
        esLink = true
    }

    try {
        await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

        // API principal
        let api = `https://api-faa.my.id/faa/qr-create?text=${encodeURIComponent(contenido)}`
        let res = await fetch(api)
        let buffer
        if (res.ok) {
            buffer = Buffer.from(await res.arrayBuffer())
        } else {
            // Respaldo si la principal se cae
            let res2 = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(contenido)}`)
            buffer = Buffer.from(await res2.arrayBuffer())
        }

        await conn.sendMessage(m.chat, { react: { text: '💜', key: m.key } })
        await conn.sendMessage(m.chat, {
            image: buffer,
            caption: head + `\n⤷ ┇ 𝐐𝐑 ﹒ GENERADO ：✿ 。\n\n${plataforma}\n📝 *Contenido:* ${contenido}\n\n${esLink ? '✅ *Escanea y te llevará directo al link*' : '✅ Escanea para ver el texto'}` + foot
        }, { quoted: m })

    } catch (e) {
        console.log(e)
        await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } })
        return m.reply(head + `\n⤷ ┇ 𝐐𝐑 ﹒ ERROR ：✿ 。\n\n❌ No se pudo crear el QR, la API está caída` + foot)
    }
}

handler.help = ['qr']
handler.tags = ['tools']
handler.command = ['qr', 'qrcode', 'qrcreate', 'crearqr']
export default handler