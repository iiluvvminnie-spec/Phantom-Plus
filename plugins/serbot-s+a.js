import { sticker } from '../lib/sticker.js'
import moment from 'moment-timezone'
import fs from 'fs'
import { exec } from 'child_process'
import { randomBytes } from 'crypto'
import { prepareWAMessageMedia, proto } from '@whiskeysockets/baileys'
moment.locale('es')

// POR QUÉ UNOS DE 10 SEG SÍ Y OTROS NO:
// No es el tiempo, es el PESO.
// Un video de 10 seg con fondo plano, poco movimiento, pesa 200KB -> SÍ entra.
// Un video de 10 seg con mucho movimiento, ruido, cambios de cámara, pesa 1.2MB -> NO entra.
// WhatsApp solo acepta sticker de 500KB máximo. Si te pasas, te pide descargar de nuevo.
// Por eso ahora el código ya no corta fijo a 3 seg.
// Ahora intenta 30 seg, y si pesa mucho, va bajando calidad SOLO, sin cortar tiempo.
// Solo si ni así entra, baja el tiempo poco a poco: 30 -> 20 -> 15 -> 10 -> 6 -> 3
const MAX_STICKER_JOBS = 30
const FFMPEG_TIMEOUT = 2 * 60 * 1000
const MAX_VIDEO_DURATION = 30
const MAX_FILE_SIZE = 10 * 1024 * 1024
const STICKER_SIZE = 512
const TARGET_ANIMATED = 480 * 1024
const TARGET_STATIC = 280 * 1024
const WAVEFORM_BARS = 32
const FONT_SIZE = 48
const MAX_CHARS_PER_LINE = 13
const PACK_NAME = 'EGOÍSTA BOT'
const DEFAULT_PUBLISHER = '@whoiss_yallico • +51 916 441 521'

let activeJobs = 0
const queue = []
const runJob = (fn) => new Promise((res, rej) => {
    queue.push({ fn, res, rej })
    const next = async () => {
        if (activeJobs >= MAX_STICKER_JOBS || !queue.length) return
        const job = queue.shift()
        activeJobs++
        try { job.res(await job.fn()) } catch (e) { job.rej(e) }
        activeJobs--
        next()
    }
    next()
})

const runFFmpeg = (cmd) => new Promise((res, rej) => {
    exec(cmd, { timeout: FFMPEG_TIMEOUT }, (e, stdout, stderr) => e ? rej(new Error(stderr || e.message)) : res(stdout))
})

const getDuration = async (path) => {
    try {
        const out = await runFFmpeg(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${path}"`)
        return parseFloat(out) || 0
    } catch { return 0 }
}

let handler = async (m, { conn, command }) => {
    const fecha = moment.tz('America/Lima').format('DD/MM/YYYY hh:mm:ss a')
    const head = `💜 𓆩 𝗘𝗚𝗢𝗜́𝗦𝗧𝗔 𝗕𝗢𝗧 𓆪 👑\n\n꒰ ◞⁺⊹ ．${fecha}\n`
    const footer = `\n\n━━━━━━━━━━━\n👑 *EGOÍSTA BOT - VENTAS* 💜\n⛓️ *Contacto:* +51 916 441 521\n📸 *Ig:* @whoiss_yallico\n👑 *Owner:* Whoiss_Yallico\n━━━━━━━━━━━`
    const react = async (t) => { try { await conn.sendMessage(m.chat, { react: { text: t, key: m.key } }) } catch {} }
    const error = (msg) => conn.sendMessage(m.chat, { text: head + `\n⤷ ┇ 𝐒𝐓𝐈𝐂𝐊𝐄𝐑 ﹒ ERROR ：✿ 。\n\n❌ ${msg}` + footer }, { quoted: m })
    const PACK = PACK_NAME
    const AUTHOR = DEFAULT_PUBLISHER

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
        if (!hasMedia(q)) { await react('❌'); return error('Responde a un *video con sonido* o a un *audio*\n\nUso:\n*.s+a* respondiendo a un video\n*.s+a* respondiendo a un audio') }

        let mime = (q.msg?.mimetype || q.mimetype || q.mediaType || q.msg?.videoMessage?.mimetype || q.msg?.audioMessage?.mimetype || '').toLowerCase()
        let msgContent = q.msg || q.message || q
        if (!msgContent?.videoMessage && !msgContent?.audioMessage) {
            if (m.msg?.videoMessage) msgContent = m.msg
            if (m.msg?.audioMessage) msgContent = m.msg
            if (m.message?.videoMessage) msgContent = m.message
            if (m.message?.audioMessage) msgContent = m.message
        }
        const isVideoMsg = !!(msgContent?.videoMessage || q.msg?.videoMessage || q.message?.videoMessage || q.videoMessage || m.msg?.videoMessage || mime.includes('video'))
        const isAudioMsg = !!(msgContent?.audioMessage || q.msg?.audioMessage || q.message?.audioMessage || q.audioMessage || m.msg?.audioMessage || mime.includes('audio') || mime.includes('ogg') || mime.includes('opus'))
        if (!isVideoMsg && !isAudioMsg) { await react('❌'); return error('Responde a un *video* o a un *audio*') }

        await runJob(async () => {
            const id = Date.now() + '_' + Math.floor(Math.random() * 1000)
            const inputPath = `./temp/input-saudio-${id}.mp4`
            const trimPath = `./temp/trim-saudio-${id}.mp4`
            const stickerPath = `./temp/sticker-saudio-${id}.webp`
            const audioPath = `./temp/audio-saudio-${id}.ogg`
            const wavePath = `./temp/wave-${id}.png`
            const thumbPath = `./temp/thumb-${id}.jpg`

            let mediaBuffer = await q.download()
            if (mediaBuffer.length > MAX_FILE_SIZE) throw new Error(`Archivo muy pesado. Máximo ${MAX_FILE_SIZE / 1024 / 1024}MB`)
            fs.writeFileSync(inputPath, mediaBuffer)

            let realDuration = await getDuration(inputPath)
            if (realDuration <= 0) realDuration = MAX_VIDEO_DURATION
            let wantDuration = Math.min(realDuration, MAX_VIDEO_DURATION)

            await runFFmpeg(`ffmpeg -y -i "${inputPath}" -ss 0 -vframes 1 -q:v 5 "${thumbPath}"`)

            let finalStickerPath = stickerPath
            let finalDuration = wantDuration

            if (isVideoMsg) {
                // INTENTO ADAPTATIVO: probar 30 seg con calidades cada vez más bajas
                // hasta que entre en 480KB. Solo si NADA entra, bajar tiempo.
                const intentos = [
                    { dur: wantDuration, fps: 12, size: 512 },
                    { dur: wantDuration, fps: 10, size: 448 },
                    { dur: wantDuration, fps: 8, size: 384 },
                    { dur: wantDuration, fps: 7, size: 320 },
                    { dur: Math.min(wantDuration, 20), fps: 8, size: 384 },
                    { dur: Math.min(wantDuration, 15), fps: 8, size: 384 },
                    { dur: Math.min(wantDuration, 10), fps: 10, size: 448 },
                    { dur: Math.min(wantDuration, 6), fps: 10, size: 512 },
                    { dur: Math.min(wantDuration, 3), fps: 10, size: 512 },
                ]
                let ok = false
                for (const intento of intentos) {
                    await runFFmpeg(`ffmpeg -y -i "${inputPath}" -t ${intento.dur} -vf "scale=${intento.size}:${intento.size}:force_original_aspect_ratio=decrease,pad=${intento.size}:${intento.size}:(ow-iw)/2:(oh-ih)/2" -r ${intento.fps} -an "${trimPath}"`)
                    let trimBuffer = fs.readFileSync(trimPath)
                    let stickerBuffer = await sticker(trimBuffer, false, PACK, AUTHOR)
                    fs.writeFileSync(stickerPath, stickerBuffer)
                    const peso = fs.statSync(stickerPath).size
                    console.log(`Intento .s+a: ${intento.dur}s ${intento.fps}fps ${intento.size}px = ${(peso / 1024).toFixed(0)}KB`)
                    if (peso <= TARGET_ANIMATED) {
                        finalDuration = intento.dur
                        ok = true
                        break
                    }
                }
                if (!ok) {
                    // Último recurso: 3 seg chiquito, para que al menos no pida descargar
                    finalDuration = 3
                }
                // Audio con el MISMO tiempo que el sticker final, bitrate bajo para 30 seg
                const audioBitrate = finalDuration > 15 ? '16k' : finalDuration > 8 ? '24k' : '32k'
                await runFFmpeg(`ffmpeg -y -i "${inputPath}" -t ${finalDuration} -vn -ac 1 -c:a libopus -b:a ${audioBitrate} "${audioPath}"`)
            } else {
                // Audio solo: hasta 30 seg también
                finalDuration = wantDuration
                const bars = Array.from({ length: WAVEFORM_BARS }, (_, i) => {
                    const h = 20 + Math.floor(Math.abs(Math.sin(i * 0.7)) * 80)
                    const x = 20 + i * 14
                    return `drawbox=x=${x}:y=${100 - h / 2}:w=8:h=${h}:color=white:t=fill`
                }).join(',')
                await runFFmpeg(`ffmpeg -y -f lavfi -i color=c=0x6A1B9A:s=${STICKER_SIZE}x${STICKER_SIZE}:d=1 -vf "${bars},drawtext=text='EGOISTA BOT':fontcolor=white:fontsize=${FONT_SIZE}:x=(w-text_w)/2:y=180" -frames:v 1 "${wavePath}"`)
                let waveBuffer = fs.readFileSync(wavePath)
                let stickerBuffer = await sticker(waveBuffer, false, PACK, AUTHOR)
                fs.writeFileSync(stickerPath, stickerBuffer)
                const audioBitrate = finalDuration > 15 ? '16k' : '24k'
                await runFFmpeg(`ffmpeg -y -i "${inputPath}" -t ${finalDuration} -ac 1 -c:a libopus -b:a ${audioBitrate} "${audioPath}"`)
                finalStickerPath = stickerPath
            }

            const thumb = fs.existsSync(thumbPath) ? fs.readFileSync(thumbPath) : undefined

            const p = await prepareWAMessageMedia(
                { sticker: { url: finalStickerPath } },
                { upload: conn.waUploadToServer },
            )
            const audioUp = await prepareWAMessageMedia(
                { audio: { url: audioPath } },
                { upload: conn.waUploadToServer },
            )
            const realAudioMessage = audioUp.audioMessage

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
            stickerMsg.width = STICKER_SIZE
            stickerMsg.height = STICKER_SIZE
            stickerMsg.isAnimated = true
            stickerMsg.isAvatar = false
            stickerMsg.isAiSticker = false
            stickerMsg.isLottie = false
            stickerMsg.audioMessage = realAudioMessage
            if (thumb) stickerMsg.thumbnail = thumb

            await conn.relayMessage(m.chat, {
                audioStickerMessage: { message: { stickerMessage: stickerMsg } },
                messageContextInfo: { messageSecret: randomBytes(32) }
            }, {})

            for (const f of [inputPath, trimPath, stickerPath, audioPath, wavePath, thumbPath]) {
                try { if (fs.existsSync(f)) fs.unlinkSync(f) } catch {}
            }
        })

        await react('💜')
    } catch (e) {
        console.error('Error en .s+a:', e)
        await react('❌'); error('Error: ' + e.message)
    }
}

handler.help = ['s+a']
handler.tags = ['sticker']
handler.command = /^(s\+a)$/i
export default handler