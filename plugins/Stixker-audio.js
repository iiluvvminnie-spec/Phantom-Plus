import { addExif, sticker } from '../lib/sticker.js'
import axios from 'axios'
import moment from 'moment-timezone'
import fs from 'fs'
import { exec } from 'child_process'
import { randomBytes } from 'crypto'
import { prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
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

    const comprimirSticker = async (inputPath, outputPath) => {
        let size = fs.statSync(inputPath).size
        if (size <= 450 * 1024) return inputPath
        await new Promise((res) => {
            exec(`ffmpeg -y -i ${inputPath} -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=10" -loop 0 -q:v 70 -lossless 0 -compression_level 6 ${outputPath}`, () => res())
        })
        size = fs.existsSync(outputPath) ? fs.statSync(outputPath).size : size
        if (size <= 450 * 1024) return outputPath
        await new Promise((res) => {
            exec(`ffmpeg -y -i ${inputPath} -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=8" -loop 0 -q:v 50 -lossless 0 -compression_level 6 -pred 2 ${outputPath}`, () => res())
        })
        return outputPath
    }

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
        try {
            await react('⏳')
            if (!fs.existsSync('./temp')) fs.mkdirSync('./temp', { recursive: true })
            if (!fs.existsSync('./src')) fs.mkdirSync('./src', { recursive: true })

            // FIX ERROR 12:55: Tu error venía de aquí: if (!m.quoted) return error
            // Si mandas el video CON la leyenda ".saudio" en el mismo mensaje, m.quoted es null
            // y el bot te botaba el error aunque sí había video.
            // Ahora acepta las 2 formas:
            // 1. Respondiendo a un video/audio con .saudio
            // 2. Mandando el video/audio con la leyenda .saudio
            let q = m.quoted ? m.quoted : m
            // Si m.quoted existe pero no tiene media, probar con m mismo
            const hasMedia = (obj) => {
                if (!obj) return false
                let mm = (obj.msg?.mimetype || obj.mimetype || obj.mediaType || '').toLowerCase()
                return mm.includes('video') || mm.includes('audio') || !!obj.msg?.videoMessage || !!obj.msg?.audioMessage || !!obj.message?.videoMessage || !!obj.message?.audioMessage
            }
            if (!hasMedia(q) && hasMedia(m)) q = m

            let mime = (q.msg?.mimetype || q.mimetype || q.mediaType || q.msg?.videoMessage?.mimetype || q.msg?.audioMessage?.mimetype || '').toLowerCase()
            let msgContent = q.msg || q.message || q
            // También revisar m.msg por si el video viene como caption
            if (!msgContent?.videoMessage && !msgContent?.audioMessage) {
                if (m.msg?.videoMessage) msgContent = m.msg
                if (m.msg?.audioMessage) msgContent = m.msg
                if (m.message?.videoMessage) msgContent = m.message
                if (m.message?.audioMessage) msgContent = m.message
            }
            const isVideoMsg = !!(
                msgContent?.videoMessage ||
                q.msg?.videoMessage ||
                q.message?.videoMessage ||
                q.videoMessage ||
                m.msg?.videoMessage ||
                mime.includes('video')
            )
            const isAudioMsg = !!(
                msgContent?.audioMessage ||
                q.msg?.audioMessage ||
                q.message?.audioMessage ||
                q.audioMessage ||
                m.msg?.audioMessage ||
                mime.includes('audio') ||
                mime.includes('ogg') ||
                mime.includes('opus')
            )
            if (!isVideoMsg && !isAudioMsg) {
                await react('❌')
                return error('Responde a un *video* o a un *audio*\n\nFormas correctas:\n1. Responde un video con *.saudio*\n2. Manda un video con la leyenda *.saudio*')
            }
            let mediaBuffer = await q.download()
            fs.writeFileSync('./temp/input-saudio.mp4', mediaBuffer)
            let stickerPath = './src/Ex.webp'
            let audioFilePath = null
            if (isVideoMsg) {
                let stickerBuffer = await sticker(mediaBuffer, false, PACK, AUTHOR)
                fs.writeFileSync('./temp/sticker-saudio.webp', stickerBuffer)
                stickerPath = await comprimirSticker('./temp/sticker-saudio.webp', './temp/sticker-saudio-min.webp')
                await new Promise((res, rej) => {
                    exec(`ffmpeg -y -i ./temp/input-saudio.mp4 -t 6 -vn -ac 1 -c:a libopus -b:a 32k ./temp/audio-saudio.ogg`, (e) => e ? rej(e) : res())
                })
                audioFilePath = './temp/audio-saudio.ogg'
            } else {
                fs.writeFileSync('./temp/audio-saudio.ogg', mediaBuffer)
                try {
                    await new Promise((res, rej) => {
                        exec(`ffmpeg -y -i ./temp/audio-saudio.ogg -t 6 -ac 1 -c:a libopus -b:a 32k ./temp/audio-saudio2.ogg`, (e) => e ? rej(e) : res())
                    })
                    audioFilePath = './temp/audio-saudio2.ogg'
                } catch { audioFilePath = './temp/audio-saudio.ogg' }
                stickerPath = './src/Ex.webp'
                if (fs.existsSync(stickerPath)) {
                    const s = fs.statSync(stickerPath).size
                    if (s > 450 * 1024) stickerPath = await comprimirSticker(stickerPath, './temp/sticker-saudio-min.webp')
                }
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
            const M = proto.Message
            const StickerProto = proto.Message.StickerMessage
            const AudioProto = proto.Message.AudioMessage
            const FutureProto = proto.Message.FutureProofMessage
            if (!M.encode.__audioStickerPatched) {
                const origEncode = M.encode
                const patchedEncode = (message, writer) => {
                    if (message.audioStickerMessage) {
                        const w = origEncode(message, writer).uint32(1074).fork()
                        FutureProto.encode(message.audioStickerMessage, w).ldelim()
                        return w
                    }
                    return origEncode(message, writer)
                }
                Object.defineProperty(patchedEncode, '__audioStickerPatched', { value: true })
                M.encode = patchedEncode
            }
            if (!StickerProto.encode.__audioStickerPatched) {
                const origStickerEncode = StickerProto.encode
                const patchedStickerEncode = (message, writer) => {
                    if (message.audioMessage) {
                        const w = origStickerEncode(message, writer).uint32(210).fork()
                        AudioProto.encode(message.audioMessage, w).ldelim()
                        return w
                    }
                    return origStickerEncode(message, writer)
                }
                Object.defineProperty(patchedStickerEncode, '__audioStickerPatched', { value: true })
                StickerProto.encode = patchedStickerEncode
            }
            const stickerMsg = p.stickerMessage
            stickerMsg.width = 512
            stickerMsg.height = 512
            stickerMsg.isAnimated = true
            stickerMsg.isAvatar = false
            stickerMsg.isAiSticker = false
            stickerMsg.isLottie = false
            stickerMsg.audioMessage = realAudioMessage
            const fullMsg = {
                audioStickerMessage: {
                    message: { stickerMessage: stickerMsg }
                },
                messageContextInfo: { messageSecret: randomBytes(32) }
            }
            await conn.relayMessage(m.chat, fullMsg, {})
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