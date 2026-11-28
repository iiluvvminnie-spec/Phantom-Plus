import moment from 'moment-timezone'
moment.locale('es')

let handler = async (m, { conn, args, command }) => {
  const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
  const footer = `━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`

  if (!global.db.data.chats) global.db.data.chats = {}
  if (!global.db.data.chats[m.chat]) global.db.data.chats[m.chat] = {}
  let chat = global.db.data.chats[m.chat]

  let type = ''
  if (command.includes('welcome')) type = 'welcome'
  else if (command.includes('bye')) type = 'bye'
  else if (command.includes('kick')) type = 'kick'
  // ✅ .set0 / .del0 no tienen tipo, se manejan aparte
  else if (command === 'set0' || command === 'del0') type = 'all'
  else return m.reply('❌ Comando no válido')

  let text = args.join(' ').trim()
  let key = `custom${type.charAt(0).toUpperCase() + type.slice(1)}`

  const react = async (text) => {
    try { await conn.sendMessage(m.chat, { react: { text: text, key: m.key } }) } catch {}
  }

  // ✅ NUEVO COMANDO: .set0 / .del0 - Restablecer textos a 0
  if (command === 'set0' || command === 'del0') {
    await react('🗑️')

    let teniaWelcome = !!chat['customWelcome']
    let teniaBye = !!chat['customBye']
    let teniaKick = !!chat['customKick']

    if (!teniaWelcome && !teniaBye && !teniaKick) {
      let vacio = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐍𝐎 𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀𝐃𝐎 ﹒ RESET
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`AVISO\`\` 📭 —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
📭 ➛ No hay ningún mensaje personalizado
💜 ➛ EGOÍSTA BOT dice: no hay nada que restablecer

${footer}`
      return conn.sendMessage(m.chat, { text: vacio }, { quoted: m })
    }

    delete chat['customWelcome']
    delete chat['customBye']
    delete chat['customKick']

    let okReset = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐑𝐄𝐒𝐓𝐀𝐁𝐋𝐄𝐂𝐈𝐃𝐎 ﹒ TEXTOS COMPLETO
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`RESET COMPLETO\`\` ✅ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
${teniaWelcome ? '🗑️ ➛ Mensaje de *welcome* eliminado\n' : ''}${teniaBye ? '🗑️ ➛ Mensaje de *bye* eliminado\n' : ''}${teniaKick ? '🗑️ ➛ Mensaje de *kick* eliminado\n' : ''}✅ ➛ Todos los textos restablecidos a por defecto
👑 ➛ EGOÍSTA BOT lo dejó limpio

${footer}`
    return conn.sendMessage(m.chat, { text: okReset }, { quoted: m })
  }

  if (command.startsWith('set')) {
    await react('💜')
    if (!text) {
      let uso = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐌𝐄𝐍𝐒𝐀𝐉𝐄 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`FORMATO\`\` ✏️ —˙𖦹.꒷

── *📖 USO* ╏ 💜
➛.${command} <texto del mensaje>

── *💡 VARIABLES* ╏ ⛓️
👤 ➛ @user = Menciona al usuario
👥 ➛ @group = Nombre del grupo
📄 ➛ @desc = Descripción del grupo
👑 ➛ @ghost = Frase EGOÍSTA BOT random

── *💡 EJEMPLOS* ╏ 💜
➛.setwelcome Bienvenido @user a @group
➛.setbye Se fue @user de @group
➛.setkick @user fue kickeado de @group

${footer}`
      return conn.sendMessage(m.chat, { text: uso }, { quoted: m })
    }

    chat[key] = text
    let ok = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐆𝐔𝐀𝐑𝐃𝐀𝐃𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`TEXTO GUARDADO\`\` ✅ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
✅ ➛ Mensaje de *${type}* guardado
👑 ➛ EGOÍSTA BOT aprobó el texto

── *📝 VISTA PREVIA* ╏ ⛓️
💬 ➛ ${text}

${footer}`
    return conn.sendMessage(m.chat, { text: ok }, { quoted: m })
  }

  if (command.startsWith('del')) {
    await react('🗑️')
    if (!chat[key]) {
      let vacio = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐍𝐎 𝐂𝐎𝐍𝐅𝐈𝐆𝐔𝐑𝐀𝐃𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`AVISO\`\` 📭 —˙𖦹.꒷

── *📝 AVISO* ╏ 💜
📭 ➛ No hay un mensaje de *${type}* personalizado
💜 ➛ EGOÍSTA BOT dice: no hay nada configurado

${footer}`
      return conn.sendMessage(m.chat, { text: vacio }, { quoted: m })
    }

    delete chat[key]
    let del = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑

⛓️ ┇ 𝐄𝐋𝐈𝐌𝐈𝐍𝐀𝐃𝐎 ﹒ ${type.toUpperCase()}
꒰ ◞⁺⊹ ．${fecha}

.⃟𖥔 ݁. 𖦹˙— \`\`TEXTO ELIMINADO\`\` 🗑️ —˙𖦹.꒷

── *📊 INFORMACIÓN* ╏ 💜
🗑️ ➛ Mensaje de *${type}* eliminado
✅ ➛ Volverá al mensaje por defecto
👑 ➛ EGOÍSTA BOT borró el texto

${footer}`
    return conn.sendMessage(m.chat, { text: del }, { quoted: m })
  }
}

handler.help = ['setwelcome', 'setbye', 'setkick', 'delwelcome', 'delbye', 'delkick', 'set0', 'del0']
handler.tags = ['configuración']
handler.command = /^(setwelcome|setbye|setkick|delwelcome|delbye|delkick|set0|del0)$/i
handler.group = true
handler.admin = true
export default handler