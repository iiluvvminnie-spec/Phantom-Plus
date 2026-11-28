import { addExif, sticker } from '../lib/sticker.js'
import axios from 'axios'
import moment from 'moment-timezone'
import fs from 'fs'
import { exec } from 'child_process'
import { randomBytes } from 'crypto'
import { prepareWAMessageMedia } from '@whiskeysockets/baileys'
moment.locale('es')

const api = { url: 'https://api.stellarwa.xyz', key: 'proyectsV2' }

let handler = async (m, { conn, text, usedPrefix, command, args }) => {
    const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
    const head = `❄️ 𓆩 𝗣𝗛𝗔𝗡𝗧𝗢𝗠 𝗣𝗟𝗨𝗦 𓆪 ⚡\n\n꒰ ◞⁺⊹ ．${fecha}\n`
    const footer = `\n\n━━━━━━━━━━━\n⛓️ *PHANTOM PLUS - VENTAS* ⚡\n🦂 *Contacto:* +51 927 174 369\n📸 *Ig:* @whois.yallico\n━━━━━━━━━━━`
    const react = async (t) => { try { await conn.sendMessage(m.chat, { react: { text: t, key: m.key } }) } catch {} }
    const error = (msg) => conn.sendMessage(m.chat, { text: head + `\n⤷ ┇ 𝐒𝐓𝐈𝐂𝐊𝐄𝐑 ﹒ ERROR ：✿ 。\n\n❌ ${msg}` + footer }, { quoted: m })

    const PACK = 'PHANTOM PLUS'
    const AUTHOR = '@whois.yallico • +51 927 174 369'

    if (['wm','take','robar'].includes(command)) {
        if (!m.quoted || !/webp/.test(m.quoted.mimetype||'')) { await react('❌'); return error('Responde a un *sticker*') }
        let [packname,...author] = text.split('|')
        author = (author||[]).join('|')
        try {
            await react('⏳')
            let img = await m.quoted.download()
            let stiker = await addExif(img, packname?.trim() || PACK, author?.trim() || AUTHOR)
            await conn.sendFile(m.chat, stiker, 'sticker.webp', '', m)
            await react('❄️')
        } catch { await react('❌'); error('Error al cambiar marca') }
        return
    }

    if (['s','sticker','stiker'].includes(command)) {
        let q = m.quoted ? m.quoted : m
        let mime = (q.msg||q).mimetype || q.mediaType || ''
        if (!/webp|image|video|gif/.test(mime)) { await react('❌'); return error('Responde a una *imagen, video o gif*') }
        try {
            await react('⏳')
            let img = await q.download()
            let stiker = await sticker(img, false, PACK, AUTHOR)
            await conn.sendFile(m.chat, stiker, 'sticker.webp', '', m)
            await react('❄️')
        } catch { await react('❌'); error('Error al crear sticker') }
        return
    }

    if (['saudio','audiosticker','s-audio'].includes(command)) {
        if (!m.quoted) { await react('❌'); return error('Responde a un *video con sonido* o a un *audio*\n\nUso:\n*.saudio* respondiendo a un video\n*.saudio* respondiendo a un audio') }
        try {
            await react('⏳')
            // FIX ENOENT: crear carpeta temp si no existe
            if (!fs.existsSync('./temp')) fs.mkdirSync('./temp', { recursive: true })
            if (!fs.existsSync('./src')) fs.mkdirSync('./src', { recursive: true })
            let q = m.quoted
            let mime = (q.msg?.mimetype || q.mimetype || q.mediaType || '').toLowerCase()
            let msgContent = q.msg || q.message || q
            const isVideoMsg = !!(
                msgContent?.videoMessage ||
                q.msg?.videoMessage ||
                q.message?.videoMessage ||
                q.videoMessage ||
                mime.includes('video')
            )
            const isAudioMsg = !!(
                msgContent?.audioMessage ||
                q.msg?.audioMessage ||
                q.message?.audioMessage ||
                q.audioMessage ||
                mime.includes('audio') ||
                mime.includes('ogg') ||
                mime.includes('opus')
            )
            if (!isVideoMsg && !isAudioMsg) { await react('❌'); return error('Responde a un *video* o a un *audio*') }
            let mediaBuffer = await q.download()
            fs.writeFileSync('./temp/input-saudio.mp4', mediaBuffer)
            let stickerPath = './src/Ex.webp'
            let audioFilePath = null
            if (isVideoMsg) {
                let stickerBuffer = await sticker(mediaBuffer, false, PACK, AUTHOR)
                fs.writeFileSync('./temp/sticker-saudio.webp', stickerBuffer)
                stickerPath = './temp/sticker-saudio.webp'
                await new Promise((res, rej) => {
                    exec(`ffmpeg -y -i ./temp/input-saudio.mp4 -t 10 -vn -c:a libopus -b:a 64k ./temp/audio-saudio.ogg`, (e) => e ? rej(e) : res())
                })
                audioFilePath = './temp/audio-saudio.ogg'
            } else {
                fs.writeFileSync('./temp/audio-saudio.ogg', mediaBuffer)
                try {
                    await new Promise((res, rej) => {
                        exec(`ffmpeg -y -i ./temp/audio-saudio.ogg -t 10 -c:a libopus -b:a 64k ./temp/audio-saudio2.ogg`, (e) => e ? rej(e) : res())
                    })
                    audioFilePath = './temp/audio-saudio2.ogg'
                } catch { audioFilePath = './temp/audio-saudio.ogg' }
                stickerPath = './src/Ex.webp'
            }
            const p = await prepareWAMessageMedia(
                { sticker: { url: stickerPath } },
                { upload: conn.waUploadToServer },
            )
            const audioUp = await prepareWAMessageMedia(
                { audio: { url: audioFilePath } },
                { upload: conn.waUploadToServer },
            )
            const realAudioMessage = audioUp.audioMessage
            const M = p.constructor
            const patchList = [
                [M, 'audioStickerMessage', 1074, M.FutureProofMessage],
                [M.StickerMessage, 'audioMessage', 210, M.AudioMessage],
            ]
            for (const [type, field, tag, schema] of patchList) {
                if (type.encode.__audioStickerPatched) continue
                const encode = type.encode
                const patchedEncode = (message, writer) =>
                    message[field]
                        ? schema.encode(message[field], encode(message, writer).uint32(tag).fork()).ldelim()
                        : encode(message, writer)
                Object.defineProperty(patchedEncode, '__audioStickerPatched', { value: true })
                type.encode = patchedEncode
            }
            p.stickerMessage.width = 512
            p.stickerMessage.height = 512
            p.stickerMessage.isAnimated = true
            p.stickerMessage.audioMessage = realAudioMessage
            await conn.relayMessage(m.chat, {
                __proto__: p,
                audioStickerMessage: { message: p },
                messageContextInfo: { messageSecret: randomBytes(32) },
            }, {})
            await react('❄️')
        } catch (e) {
            console.error('Error en .saudio:', e)
            await react('❌'); error('Error: ' + e.message)
        }
        return
    }

    if (['qc','quotly'].includes(command)) {
        let txt = args.join(" ").split("/").pop().trim() || m.quoted?.text || ""
        if (!txt) { await react('❌'); return error(`Uso: *${usedPrefix}qc Hola*`) }
        if (txt.length > 30) { await react('❌'); return error('Máximo 30 caracteres') }
        try {
            await react('⏳')
            let authorName = await conn.getName(m.sender).catch(()=> "Anónimo")
            let pp = await conn.profilePictureUrl(m.sender, 'image').catch(_ => 'https://telegra.ph/file/320b066dc81928b782c7b.png')
            const obj = { type:"quote", format:"png", backgroundColor:"#0a1a2a", width:512, height:768, scale:2,
              messages:[{ entities:[], avatar:true, from:{id:1,name:authorName,photo:{url:pp}}, text:txt, replyMessage:{}}] }
            const json = await axios.post('https://btzqc.betabotz.eu.org/generate', obj, { headers:{'Content-Type':'application/json'} })
            const buffer = Buffer.from(json.data.result.image, 'base64')
            let stiker = await sticker(buffer, false, PACK, AUTHOR)
            await conn.sendFile(m.chat, stiker, 'quotly.webp', '', m)
            await react('❄️')
        } catch { await react('❌'); error('Error al generar') }
        return
    }

    if (['emojimix','mix'].includes(command)) {
        let [emoji1, emoji2] = text.split(/[&+\s]+/)
        if (!emoji1 || !emoji2) { await react('❌'); return error(`Uso: *${usedPrefix}emojimix* ❄️+⚡`) }
        try {
            await react('⏳')
            let url = `${api.url}/tools/emojimix?emoji1=${encodeURIComponent(emoji1)}&emoji2=${encodeURIComponent(emoji2)}&key=${api.key}`
            await conn.sendMessage(m.chat, { sticker:{url} }, { quoted:m })
            await react('❄️')
        } catch(e){ await react('❌'); error('Error al generar emojimix') }
    }
}

handler.help = ['wm', 's', 'saudio', 'qc <texto>', 'emojimix <emoji1>+<emoji2>']
handler.tags = ['sticker']
handler.command = /^(wm|take|robar|s|sticker|stiker|saudio|audiosticker|s-audio|qc|quotly|emojimix|mix)$/i
export default handler