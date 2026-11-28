import fetch from 'node-fetch'
import moment from 'moment-timezone'
moment.locale('es')

const api = { url: 'https://api.stellarwa.xyz', key: 'proyectsV2' }

const react = async (conn, m, text) => {
  try { await conn.sendMessage(m.chat, { react: { text: text, key: m.key } }) } catch {}
}

const getBuffer = async (url) => {
    const res = await fetch(url)
    if(!res.ok) throw new Error('No se pudo descargar el buffer')
    return Buffer.from(await res.arrayBuffer())
}

let handler = async (m, { conn, command }) => {
    const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
    const ownerNum = global.owner?.[0]?.[0] || '51916441521'
    let text = m.text || m.message?.conversation || m.message?.extendedTextMessage?.text || ''
    text = text.replace(`.${command}`, '').trim()

    if (!text) {
        return conn.sendMessage(m.chat, { text: `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐃𝐄𝐒𝐂𝐀𝐑𝐆𝐀𝐒 ﹒ TTMP3
꒰ ◞⁺⊹ ．${fecha}

  ꒱ ׁ. ᘏ 𝗖𝗢𝗠𝗔𝗡𝗗𝗢𝗦 ׅ 𝆬 ָ֢ ෆ
📥 ࣪ ꕀ.ttmp3 ˚. ᵎᵎ
> *"Descargando con el sistema EGOÍSTA BOT"*

.⃟𖥔 ݁. 𖦹˙— \`\`USO EGOÍSTA BOT\`\` 📥 —˙𖦹.꒷

── *📝 COMANDO* ╏ 💜
🎵 ➛.*ttmp3* <link de tiktok>
   🎵 ➛ Descarga audio de TikTok MP3
   ⚡ ➛ Audio directo del sistema

── *💡 EJEMPLO* ╏ ⛓️
➛.*ttmp3* https://tiktok.com/@user/video

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━
*Owner*: @${ownerNum}
━━━━━━━━━━━`, mentions: [ownerNum + '@s.whatsapp.net'] }, { quoted: m })
    }

    await react(conn, m, '💜')
    try {
        await m.reply(`💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐃𝐄𝐒𝐂𝐀𝐑𝐆𝐀𝐍𝐃𝐎 ﹒ TTMP3
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`TIKTOK\`\` 💜 —˙𖦹.꒷

── *📊 ESTADO* ╏ 💜
⬇️ ➛ Descargando audio de TikTok...
⚡ ➛ Extrayendo audio...

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━`)
        const apiUrl = `${api.url}/dl/tiktokmp3?url=${encodeURIComponent(text)}&key=${api.key}`
        const res = await fetch(apiUrl).then(r => r.json())
        const data = res?.data || res?.result
        let dl = data?.download || data?.dl || data?.music
        const title = data?.title || 'TikTok'
        if (!dl) throw new Error('No se pudo descargar. Link mal o privado')

        const audioBuffer = await getBuffer(dl)
        await react(conn, m, '⚡')
        await conn.sendMessage(m.chat, {
            audio: audioBuffer,
            mimetype: 'audio/mpeg',
            fileName: `${title}.mp3`
        }, { quoted: m })

        await react(conn, m, '💜')
    } catch (e) {
        await react(conn, m, '❌')
        const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
        console.log("ERROR:", e)
        return conn.sendMessage(m.chat, { text: `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐑𝐑𝐎𝐑 ﹒ TTMP3
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`ERROR\`\` ❌ —˙𖦹.꒷

── *📝 DESCRIPCIÓN* ╏ 💜
❌ ➛ ${e.message}
⚡ ➛ EGOÍSTA BOT no pudo completar la descarga

── *💡 SOLUCIÓN* ╏ ⛓️
🔧 ➛ Verifica que el link sea válido
🔧 ➛ Asegúrate que no sea privado
💜 ➛ Intenta de nuevo

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━` }, { quoted: m })
    }
}

handler.help = ['ttmp3 <link>']
handler.tags = ['descargas']
handler.command = /^(ttmp3)$/i
handler.register = false
export default handler