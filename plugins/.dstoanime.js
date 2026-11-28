import crypto from "crypto"
import { FormData, Blob } from "formdata-node"
import { fileTypeFromBuffer } from "file-type"
import fetch from 'node-fetch'
import axios from 'axios'

async function myCloud(content) {
  const ft = await fileTypeFromBuffer(content)
  const form = new FormData()
  form.append("file", new Blob([content], { type: ft?.mime || 'image/jpeg' }), `${crypto.randomBytes(5).toString("hex")}.${ft?.ext || 'jpg'}`)
  const r = await fetch("https://evogb.win/api/upload", { method: "POST", body: form })
  const j = await r.json()
  return j.url || j.data?.url
}

async function faaBuffer(apiUrl) {
  const res = await fetch(apiUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('image')) {
    const buf = Buffer.from(await res.arrayBuffer())
    return buf
  }
  const j = await res.json().catch(async () => {
    const txt = await res.text()
    if (txt.trim().startsWith('<!DOCTYPE')) throw new Error('API caída ⚡')
    throw new Error('Respuesta no JSON: ' + txt.slice(0,100))
  })
  let url = j.result?.url || j.result?.image || j.result || j.url || j.data
  if (typeof url === 'object') url = url.url || url.image
  if (!url || !String(url).startsWith('http')) throw new Error('API no dio url')
  const { data } = await axios.get(String(url).trim(), { responseType: 'arraybuffer' })
  return Buffer.from(data)
}

let handler = async (m, { conn, text, command }) => {
  let link = text?.trim()
  let q = m.quoted ? m.quoted : m
  let mime = (q.msg || q).mimetype || ''

  // Detectar cuál comando usó
  const isGhibli = /ghibli/i.test(command)
  const API = isGhibli ? 'toghibli' : 'toanime'
  const TITULO = isGhibli ? 'TOGHIBLI' : 'TOANIME'
  const NOMBRE = isGhibli ? 'Ghibli' : 'Anime'
  const EMOJI = isGhibli ? '🌿' : '💎'

  if (!/image/.test(mime) && !link) {
    return conn.sendMessage(m.chat, { text: `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐀𝐈 ﹒ ${TITULO}
꒰ ◞⁺⊹ ．Trono de Hielo 💜

.⃟𖥔 ݁. 𖦹˙— \`\`CONVERTIR A ${NOMBRE.toUpperCase()}\`\` ${EMOJI} —˙𖦹.꒷

── *📝 USO* ╏ 💜
👑 ➛ Responde a una foto con *.${command}*
⛓️ ➛ O manda *.${command} + link de imagen*

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━` }, { quoted: m })
  }

  try {
    await conn.sendMessage(m.chat, { react: { text: '💜', key: m.key } })

    if (/image/.test(mime) && !link) {
      let media = await q.download()
      link = await myCloud(media)
    }

    await conn.sendMessage(m.chat, { text: `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐀𝐈 ﹒ CONVIRTIENDO

── *📝 ESTADO* ╏ 💜
⚡ ➛ Convirtiendo a ${NOMBRE}...
👑 ➛ Espera un momento

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━` }, { quoted: m })

    const buf = await faaBuffer(`https://api-faa.my.id/faa/${API}?url=${encodeURIComponent(link)}`)

    await conn.sendMessage(m.chat, { image: buf, caption: `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐀𝐈 ﹒ ${NOMBRE.toUpperCase()} LISTO

── *📝 DETALLE* ╏ 💜
👑 ➛ ${NOMBRE} listo
💎 ➛ Peso: ${(buf.length/1024).toFixed(0)} KB

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━` }, { quoted: m })

  } catch (e) {
    return conn.sendMessage(m.chat, { text: `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐀𝐈 ﹒ ERROR

── *💀 ERROR* ╏ 💜
❌ ➛ ${e.message}

━━━━━━━━━━━
👑 *EGOÍSTA BOT - VENTAS* 💜
⛓️ *Contacto:* +51 916 441 521
📸 *Ig:* @whoiss_yallico
👑 *Owner:* Whoiss_Yallico
━━━━━━━━━━━` }, { quoted: m })
  }
}

handler.command = ['toanime', 'anime', 'toghibli', 'ghibli']
handler.tags = ['ai']
handler.help = ['toanime', 'toghibli']
handler.group = true
export default handler