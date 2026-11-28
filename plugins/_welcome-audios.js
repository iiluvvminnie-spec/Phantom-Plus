import moment from 'moment-timezone'
moment.locale('es')

let handler = async (m, { conn, command }) => {
  const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
  const footer = `━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`

  if (!global.db.data.chats) global.db.data.chats = {}
  if (!global.db.data.chats[m.chat]) global.db.data.chats[m.chat] = {}
  let chat = global.db.data.chats[m.chat]

  let q = m.quoted || m
  let mime = (q.msg || q).mimetype || ''

  let type = ''
  if (command.includes('welcome')) type = 'welcome'
  else if (command.includes('bye')) type = 'bye'
  else if (command.includes('kick')) type = 'kick'
  // ✅ .audio0 no tiene tipo, se maneja aparte abajo
  else if (command === 'audio0') type = 'all'
  else return m.reply('❌ Comando no válido')

  const react = async (text) => {
    try { await conn.sendMessage(m.chat, { react: { text: text, key: m.key } }) } catch {}
  }

  // ✅ NUEVO COMANDO: .audio0 - Restablecer audio completo
  if (command === 'audio0') {
    await react('🗑️')

    let teniaWelcome = !!chat['audiowelcome']
    let teniaBye = !!chat['audiobye']
    let teniaKick = !!chat['audiokick']

    if (!teniaWelcome && !teniaBye && !teniaKick) {
      let vacio = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐍𝐎 𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀𝐃𝐎 ﹒ RESET
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`AVISO\`\` 📭 —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
📭 ➛ No hay ningún audio configurado
💜 ➛ EGOÍSTA BOT dice: no hay nada que restablecer

${footer}`
      return conn.sendMessage(m.chat, { text: vacio }, { quoted: m })
    }

    delete chat['audiowelcome']
    delete chat['audiobye']
    delete chat['audiokick']

    let okReset = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐑𝐄𝐒𝐓𝐀𝐁𝐋𝐄𝐂𝐈𝐃𝐎 ﹒ AUDIO COMPLETO
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`RESET COMPLETO\`\` ✅ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
${teniaWelcome ? '🗑️ ➛ Audio de *welcome* eliminado\n' : ''}${teniaBye ? '🗑️ ➛ Audio de *bye* eliminado\n' : ''}${teniaKick ? '🗑️ ➛ Audio de *kick* eliminado\n' : ''}✅ ➛ Todos los audios restablecidos
👑 ➛ EGOÍSTA BOT lo dejó limpio

${footer}`
    return conn.sendMessage(m.chat, { text: okReset }, { quoted: m })
  }

  if (command.startsWith('audio')) {
    await react('💜')

    if (!m.quoted) {
      let uso = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐀𝐔𝐃𝐈𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`ERROR\`\` ❌ —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
❌ ➛ Debes responder a un audio
👑 ➛ EGOÍSTA BOT dice: responde al audio pe

── *📖 USO* ╏ ⛓️
➛ Envía o reenvía un audio
➛ Responde al audio con:.${command}

── *💡 EJEMPLO* ╏ 💜
➛ Manda un audio → responde → .${command}

${footer}`
      return conn.sendMessage(m.chat, { text: uso }, { quoted: m })
    }

    if (!mime ||!/audio/.test(mime)) {
      await react('❌')
      return m.reply(`💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n❌ Responde a un audio válido pe - EGOÍSTA BOT quiere escuchar\n${footer}`, { quoted: m })
    }

    let buffer = await q.download()
    chat[`audio${type}`] = buffer.toString('base64')

    let ok = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐆𝐔𝐀𝐑𝐃𝐀𝐃𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`AUDIO GUARDADO\`\` ✅ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
✅ ➛ Audio de *${type}* guardado
🔊 ➛ Se reproducirá cuando alguien ${type === 'welcome'? 'entre' : type === 'bye'? 'salga' : 'sea kickeado'}
👑 ➛ EGOÍSTA BOT aprobó el audio

${footer}`
    return conn.sendMessage(m.chat, { text: ok }, { quoted: m })
  }

  if (command.startsWith('delaudio')) {
    await react('🗑️')
    if (!chat[`audio${type}`]) {
      let vacio = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐍𝐎 𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀𝐃𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`AVISO\`\` 📭 —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
📭 ➛ No hay un audio de *${type}* configurado
💜 ➛ EGOÍSTA BOT dice: no hay nada que borrar

${footer}`
      return conn.sendMessage(m.chat, { text: vacio }, { quoted: m })
    }

    delete chat[`audio${type}`]
    let del = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐋𝐈𝐌𝐈𝐍𝐀𝐃𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`AUDIO ELIMINADO\`\` 🗑️ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
🗑️ ➛ Audio de *${type}* eliminado
✅ ➛ Ya no se reproducirá
👑 ➛ EGOÍSTA BOT lo borró

${footer}`
    return conn.sendMessage(m.chat, { text: del }, { quoted: m })
  }
}

handler.help = ['audiowelcome', 'audiobye', 'audiokick', 'delaudiowelcome', 'delaudiobye', 'delaudiokick', 'audio0']
handler.tags = ['configuración']
handler.command = /^(audio(welcome|bye|kick)|delaudio(welcome|bye|kick)|audio0)$/i
handler.group = true
handler.admin = true
export default handler