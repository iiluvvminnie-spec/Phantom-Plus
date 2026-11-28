import fetch from 'node-fetch'
import axios from 'axios'
import yts from 'yt-search'
import moment from 'moment-timezone'
moment.locale('es')

const handler = async (m, { conn, command, text }) => {
  const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')

  if (!text) return conn.reply(m.chat, 
`💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐘𝐓 ﹒ PLAY
꒰ ◞⁺⊹ ．${fecha}

  ꒱ ׁ. ᘏ 𝗖𝗢𝗠𝗔𝗡𝗗𝗢 ׅ 𝆬 ָ֢ ෆ
💜 ࣪ ꕀ.play bad bunny dtmf ˚. ᵎᵎ

.⃟𖥔 ݁. 𖦹˙— \`\`EJEMPLO\`\` 💜 —˙𖦹.꒷
✨ ➛.play diles - bad bunny

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━`, m)

  try {
    await conn.sendMessage(m.chat, { react: { text: '💜', key: m.key } })

    let link = text
    let info = null
    if (!/^https?:\/\//.test(text)) {
      const s = await yts(text)
      if (!s.videos.length) throw new Error('No se encontró nada')
      info = s.videos[0]
      link = info.url
    }

    const apiUrl = `https://api-faa.my.id/faa/ytmp3?url=${encodeURIComponent(link)}`

    const apiRes = await fetch(apiUrl)
    const ctApi = apiRes.headers.get('content-type') || ''
    let buffer
    let title = (info?.title || 'egoista').replace(/[^\w\s-]/gi, '').trim()

    if (ctApi.includes('application/json')) {
      const j = await apiRes.json()
      if (!j.status || !j.result) throw new Error('API FAA está caída')
      const downloadUrl = j.result.mp3
      if (!downloadUrl) throw new Error('API FAA no devolvió link')
      title = (j.result.title || info?.title || 'egoista').replace(/[^\w\s-]/gi, '').trim()
      const res = await axios.get(downloadUrl, { responseType: 'arraybuffer' })
      buffer = Buffer.from(res.data)
    } else {
      buffer = Buffer.from(await apiRes.arrayBuffer())
    }

    if (!buffer || buffer.length < 1000) throw new Error('Archivo vacío de la API')

    if (info) {
      const preview = 
`💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐏𝐑𝐄𝐕𝐈𝐄𝐖 ﹒ PLAY
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`INFO\`\` 💜 —˙𖦹.꒷

── *📊 VIDEO* ╏ 💜
🎧 ➛ Título: *${info.title}*
👤 ➛ Canal: *${info.author.name}*
⏰ ➛ Duración: *${info.timestamp}*
👀 ➛ Vistas: *${info.views.toLocaleString()}*
🔗 ➛ Link: ${info.url}

── *📥 ESTADO* ╏ ⛓️
⬇️ ➛ Enviando audio EGOÍSTA BOT...
✨ ➛ Espera un momento

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━`.trim()
      // Foto de la canción + preview en el caption
      try {
        await conn.sendMessage(m.chat, { image: { url: info.thumbnail }, caption: preview }, { quoted: m })
      } catch {
        await conn.reply(m.chat, preview, m)
      }
    }

    const size = (buffer.length / 1024 / 1024).toFixed(2)

    const finalText = 
`💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐃𝐄𝐒𝐂𝐀𝐑𝐆𝐀 ﹒ AUDIO EGOÍSTA BOT 💜
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`INFO\`\` 💜 —˙𖦹.꒷

── *📊 DETALLES* ╏ 💜
🎵 ➛ Título: *${title}*
🔌 ➛ API: *FAA-BOT*
⚖️ ➛ Peso: *${size} MB*
✨ ➛ Estado: *Lista - EGOÍSTA BOT*

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━`.trim()

    await conn.reply(m.chat, finalText, m)
    return conn.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mpeg', fileName: `${title}.mp3` }, { quoted: m })

  } catch (e) {
    console.log(e)
    return conn.reply(m.chat, `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n❌ ➛ Error: ${e.message}\n💜 ➛ EGOÍSTA BOT no encontró la canción`, m)
  }
}

handler.help = ['play <texto>']
handler.tags = ['descargas']
handler.command = ['play']
export default handler