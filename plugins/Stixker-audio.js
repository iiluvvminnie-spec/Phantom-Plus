import { sticker, addExif } from '../lib/sticker.js'
import moment from 'moment-timezone'
import fs from 'fs'
import { exec } from 'child_process'
import { randomBytes } from 'crypto'
import { prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
moment.locale('es')

let handler = async (m, { conn, command }) => {
    const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
    const head = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n꒰ ◞⁺⊹ ．${fecha}\n`
    const footer = `\n\n━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`
    const react = async (t) => { try { await conn.sendMessage(m.chat, { react: { text: t, key: m.key } }) } catch {} }
    const error = (msg) => conn.sendMessage(m.chat, { text: head + `\n⤷ ┇ 𝐒𝐓𝐈𝐂𝐊𝐄𝐑 ﹒ ERROR ：✿ 。\n\n❌ ${msg}` + footer }, { quoted: m })

    const PACK = 'EGOÍSTA BOT'
    const AUTHOR = '@whoiss_yallico • +51 916 441 521'

    try {
        await react('⏳')
        if (!fs.existsSync('./temp')) fs.mkdirSync('./temp', { recursive: true })
        if (!fs.existsSync('./src')) fs.mkdirSync('./src', { recursive: true })

        // Acepta respondiendo O mandando video con leyenda .saudio
        let q = m.quoted ? m.quoted : m
        const hasMedia = (obj) => {
            if (!obj) return false
            let mm = (obj.msg?.mimetype || obj.mimetype || obj.mediaType || '').toLowerCase()
            return mm.includes('video') || mm.includes('audio') || !!obj.msg?.videoMessage || !!obj.msg?.audioMessage || !!obj.message?.videoMessage || !!obj.message?.audioMessage
        }
        if (!hasMedia(q) && hasMedia(m)) q = m
        if (!hasMedia(q)) { await react('❌'); return error('Responde a un *video con sonido* o a un *audio*\n\nUso:\n*.saudio* respondiendo a un video\n*.saudio* respondiendo a un audio') }

        let mime = (q.msg?.mimetype || q.mimetype || q.mediaType || q.msg?.videoMessage?.mimetype || q.msg?.audioMessage?.mimetype || '').toLowerCase()
        let msgContent = q.msg || q.message || q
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
        if (!isVideoMsg && !isAudioMsg) { await react('❌'); return error('Responde a un *video* o a un *audio*') }

        let mediaBuffer = await q.download()
        fs.writeFileSync('./temp/input-saudio.mp4', mediaBuffer)
        let stickerPath = './src/Ex.webp'
        let audioFilePath = null

        const ponerExif = async (path) => {
            try {
                let buf = fs.readFileSync(path)
                let conExif = await addExif(buf, PACK, AUTHOR)
                fs.writeFileSync(path, conExif)
            } catch {}
            return path
        }
        const comprimir = async (inputPath, outputPath) => {
            let size = fs.statSync(inputPath).size
            if (size <= 450 * 1024) return inputPath
            await new Promise((res) => {
                exec(`ffmpeg -y -i ${inputPath} -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=10" -loop 0 -q:v 70 -lossless 0 -compression_level 6 ${outputPath}`, () => res())
            })
            return outputPath
        }

        if (isVideoMsg) {
            let stickerBuffer = await sticker(mediaBuffer, false, PACK, AUTHOR)
            fs.writeFileSync('./temp/sticker-saudio.webp', stickerBuffer)
            stickerPath = await comprimir('./temp/sticker-saudio.webp', './temp/sticker-saudio-min.webp')
            stickerPath = await ponerExif(stickerPath)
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
            stickerPath = await ponerExif(stickerPath)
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

        // FIX NO HAY SONIDO: tu código viejo hacía const M = p.constructor
        // Eso da Object, NO el proto de Baileys, por eso el parche nunca se aplicaba
        // y WhatsApp recibía solo el sticker sin audio.
        // Ahora parchamos el proto REAL:
        const M = proto.Message
        const StickerProto = proto.Message.StickerMessage
        const AudioProto = proto.Message.AudioMessage
        const FutureProto = proto.Message.FutureProofMessage

        if (!M.encode.__audioStickerPatched) {
            const orig = M.encode
            const patched = (message, writer) => {
                if (message.audioStickerMessage) {
                    const w = orig(message, writer).uint32(1074).fork()
                    FutureProto.encode(message.audioStickerMessage, w).ldelim()
                    return w
                }
                return orig(message, writer)
            }
            Object.defineProperty(patched, '__audioStickerPatched', { value: true })
            M.encode = patched
        }
        if (!StickerProto.encode.__audioStickerPatched) {
            const origS = StickerProto.encode
            const patchedS = (message, writer) => {
                if (message.audioMessage) {
                    const w = origS(message, writer).uint32(210).fork()
                    AudioProto.encode(message.audioMessage, w).ldelim()
                    return w
                }
                return origS(message, writer)
            }
            Object.defineProperty(patchedS, '__audioStickerPatched', { value: true })
            StickerProto.encode = patchedS
        }

        const stickerMsg = p.stickerMessage
        stickerMsg.width = 512
        stickerMsg.height = 512
        stickerMsg.isAnimated = true
        stickerMsg.isAvatar = false
        stickerMsg.isAiSticker = false
        stickerMsg.isLottie = false
        stickerMsg.audioMessage = realAudioMessage

        // FIX: no usar __proto__: p, eso rompía la estructura
        await conn.relayMessage(m.chat, {
            audioStickerMessage: { message: { stickerMessage: stickerMsg } },
            messageContextInfo: { messageSecret: randomBytes(32) }
        }, {})

        await react('💜')
    } catch (e) {
        console.error('Error en .saudio:', e)
        await react('❌'); error('Error: ' + e.message)
    }
}

handler.help = ['saudio']
handler.tags = ['sticker']
handler.command = /^(saudio|audiosticker|s-audio)$/i
export default handler