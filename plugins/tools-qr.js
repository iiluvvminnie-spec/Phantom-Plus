import moment from 'moment-timezone'
import fetch from 'node-fetch'
moment.locale('es')

let handler = async (m, { conn, text, usedPrefix, command }) => {
    const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
    const head = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n꒰ ◞⁺⊹ ．${fecha}\n`
    const foot = `\n\n━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`

    // Ahora agarra texto del mensaje citado también
    let txt = text || m.quoted?.text || m.quoted?.caption || ''

    // Si el citado tiene un link, lo extrae aunque tenga texto alrededor
    let link = txt.match(/https?:\/\/[^\s]+/i)
    if (link) txt = link[0]

    if (!txt) {
        return m.reply(head + `\n⤷ ┇ 𝐐𝐑 ﹒ USO ：✿ 。\n\n❌ Escribe el texto o link para el QR\n\n💡 Ejemplo:\n*${usedPrefix + command} EGOÍSTA BOT*\n*${usedPrefix + command} https://youtube.com/...*\n\n💡 También puedes *responder* a un mensaje con un link de YT / TikTok / FB / IG y poner *${usedPrefix + command}*` + foot)
    }

    try {
        await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } })

        let api = `https://api-faa.my.id/faa/qr-create?text=${encodeURIComponent(txt)}`
        let res = await fetch(api)
        if (!res.ok) throw new Error('API no responde')

        let buffer = Buffer.from(await res.arrayBuffer())

        await conn.sendMessage(m.chat, { react: { text: '💜', key: m.key } })
        await conn.sendMessage(m.chat, {
            image: buffer,
            caption: head + `\n⤷ ┇ 𝐐𝐑 ﹒ GENERADO ：✿ 。\n\n📝 *Texto:* ${txt}\n\n✅ Escanea el código para abrirlo` + foot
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