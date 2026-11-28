import { addExif, sticker } from '../lib/sticker.js'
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

    // FIX REAL: poner EXIF y VERIFICAR que sí quedó
    const ponerExif = async (path) => {
        try {
            let buf = fs.readFileSync(path)
            // Si ya tiene el pack, no lo toques
            if (buf.toString('latin1').includes(PACK)) return path
            let conExif = await addExif(buf, PACK, AUTHOR)
            fs.writeFileSync(path, conExif)
            // Verificación
            let check = fs.readFileSync(path).toString('latin1')
            console.log('EXIF OK?', check.includes(PACK), check.includes(AUTHOR))
        } catch (e) { console.log('Error ponerExif:', e.message) }
        return path
    }

    const comprimirSticker = async (inputPath, outputPath) => {
        let size = fs.statSync(inputPath).size
        // FIX: si ya pesa menos de 450KB NO comprimas, ffmpeg te borra el EXIF por gusto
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

    try {
        await react('⏳')
        if (!fs.existsSync('./temp')) fs.mkdirSync('./temp', { recursive: true })
        if (!fs.existsSync('./src')) fs.mkdirSync('./src', { recursive: true })
        let q = m.quoted ? m.quoted : m
        const hasMedia = (obj) => {
            if (!obj) return false
            let mm = (obj.msg?.mimetype || obj.mimetype || obj.mediaType || '').toLowerCase()
            return mm.includes('video') || mm.includes('audio') || !!obj.msg?.videoMessage || !!obj.msg?.audioMessage || !!obj.message?.videoMessage || !!obj.message?.audioMessage
        }
        if (!hasMedia(q) && hasMedia(m)) q = m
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
        if (!isVideoMsg && !isAudioMsg) {
            await react('❌')
            return error('Responde a un *video* o a un *audio*\n\nFormas correctas:\n1. Responde un video con *.saudio*\n2. Manda un video con la leyenda *.saudio*')
        }
        let mediaBuffer = await q.download()
        fs.writeFileSync('./temp/input-saudio.mp4', mediaBuffer)
        let stickerPath = './src/Ex.webp'
        let audioFilePath = null
        let esAnimado = true
        if (isVideoMsg) {
            let stickerBuffer = await sticker(mediaBuffer, false, PACK, AUTHOR)
            fs.writeFileSync('./temp/sticker-saudio.webp', stickerBuffer)
            stickerPath = await comprimirSticker('./temp/sticker-saudio.webp', './temp/sticker-saudio-min.webp')
            // SIEMPRE poner EXIF al final, después de ffmpeg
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
            // FIX: Si Ex.webp no existe, crea uno desde el audio no se puede, usa un sticker base
            // Si tu Ex.webp está corrupto, bórralo de ./src y vuelve a poner uno válido
            if (!fs.existsSync(stickerPath)) {
                await react('❌')
                return error('Falta el archivo *./src/Ex.webp* para modo audio. Súbelo o usa un video.')
            }
            stickerPath = await ponerExif(stickerPath)
            esAnimado = false
        }
        // FIX: subir con BUFFER, no con URL, para no perder el EXIF
        let stickerBufferFinal = fs.readFileSync(stickerPath)
        const p = await prepareWAMessageMedia(
            { sticker: stickerBufferFinal },
            { upload: conn.waUploadToServer },
        )
        let audioBufferFinal = fs.readFileSync(audioFilePath)
        const audioUp = await prepareWAMessageMedia(
            { audio: audioBufferFinal },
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
        stickerMsg.isAnimated = esAnimado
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