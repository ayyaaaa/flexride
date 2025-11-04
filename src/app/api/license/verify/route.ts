// ============================================
// src/app/api/license/verify/route.ts
// ============================================

// ============================================
// src/app/api/license/verify/route.ts
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { Jimp } from 'jimp'
import MIME_JPEG from '@jimp/jpeg'
import jsQR from 'jsqr'
import { ImageAnnotatorClient } from '@google-cloud/vision'
import sharp from 'sharp'
import fs from 'fs/promises'
import path from 'path'
import { existsSync } from 'fs'
import { load } from 'cheerio'

const VERCEL_BLOB_API = 'https://api.vercel.com/v2/blob'

// --- [NEW] GOOGLE CLIENT ---
function getGoogleVisionClient() {
  if (!process.env.GCP_SA_KEY_BASE64 || !process.env.GCP_PROJECT_ID) {
    throw new Error('Google Cloud credentials are not set in environment variables.')
  }

  const serviceAccountJson = Buffer.from(process.env.GCP_SA_KEY_BASE64, 'base64').toString('utf8')
  const credentials = JSON.parse(serviceAccountJson)

  return new ImageAnnotatorClient({
    projectId: process.env.GCP_PROJECT_ID,
    credentials,
  })
}

// --- OCR GOOGLE ---
async function runGoogleVisionOCR(imageBuffer: Buffer): Promise<string> {
  console.log('🤖 [Google Vision] Initializing client...')
  const client = getGoogleVisionClient()

  const [result] = await client.textDetection({
    image: { content: imageBuffer },
    imageContext: { languageHints: ['en'] },
  })

  return result.fullTextAnnotation?.text || ''
}

// --- PREPROCESS ---
async function preprocessForOCR(buffer: Buffer): Promise<Buffer> {
  return await sharp(buffer)
    .resize({ width: 2400, withoutEnlargement: false })
    .normalize()
    .sharpen()
    .toBuffer()
}

// ============================================
// MAIN POST ROUTE
// ============================================
export async function POST(req: NextRequest) {
  console.log('🟢 [START] Unified License Verification API triggered')

  const startTime = Date.now()
  let payload: Awaited<ReturnType<typeof getPayload>> | undefined

  try {
    const { mediaId, action } = await req.json()

    if (!mediaId) {
      return NextResponse.json({ success: false, error: 'Media ID required' }, { status: 400 })
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.warn('⚠️ Missing env: BLOB_READ_WRITE_TOKEN')
    }

    payload = await getPayload({ config })

    // --- FETCH MEDIA ---
    const media = await payload.findByID({
      collection: 'media',
      id: mediaId,
    })

    if (!media?.url) {
      return NextResponse.json({ success: false, error: 'Media not found' }, { status: 404 })
    }

    const mediaPathname = media.url.startsWith('/') ? media.url.substring(1) : media.url
    const fullUrl = `https://flexride.vercel.app/${mediaPathname}`

    const imageResponse = await fetch(fullUrl)
    const buffer = Buffer.from(await imageResponse.arrayBuffer())

    // ---- QR CODE DETECTION ----
    const image = await Jimp.read(buffer)
    const { data: pixelData, width, height } = image.bitmap
    const qrCode = jsQR(new Uint8ClampedArray(pixelData), width, height)

    if (!qrCode) {
      return NextResponse.json({ success: false, error: 'No QR code found on license' })
    }

    const qrUrl = qrCode.data.trim()

    // ---- FETCH GOV PAGE ----
    const htmlResponse = await fetch(qrUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (License Verification Bot)' },
    })

    const html = await htmlResponse.text()
    const $ = load(html)
    const imageElements = $('img[src^="data:image"]')

    if (imageElements.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No verification images found on government page',
      })
    }

    // ---- MERGE VERIFICATION IMAGES ----
    const jimpImages: any[] = []
    for (const el of imageElements.toArray()) {
      const base64 = ($(el).attr('src') || '').replace(/^data:image\/\w+;base64,/, '')
      const imgBuffer = Buffer.from(base64, 'base64')
      const jimpImage = await Jimp.read(imgBuffer)
      jimpImages.push(jimpImage)
    }

    const totalHeight = jimpImages.reduce((sum, img) => sum + img.height, 0)
    const maxWidth = Math.max(...jimpImages.map((img) => img.width))
    const combined = new Jimp({ width: maxWidth, height: totalHeight, color: 0xffffffff })

    let yOffset = 0
    for (const img of jimpImages) {
      combined.composite(img, 0, yOffset)
      yOffset += img.height
    }

    // ✅ JIMP FIX — new buffer API
    const verificationImageBuffer: Buffer = await new Promise((resolve, reject) => {
      ;(combined as any).getBuffer('image/jpeg', (err: any, buffer: Buffer) => {
        if (err) return reject(err)
        resolve(buffer)
      })
    })

    // ---- OCR SEIZURE CHECK ----
    const verificationText = (await runGoogleVisionOCR(verificationImageBuffer)).toLowerCase()
    const isSeized =
      verificationText.includes('license seized') ||
      verificationText.includes('licence seized') ||
      (verificationText.includes('seized') && verificationText.includes('license'))

    if (isSeized) {
      try {
        await fetch(`${VERCEL_BLOB_API}/${mediaPathname}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` },
        })
        await payload.delete({ collection: 'media', id: mediaId })
      } catch {}
      return NextResponse.json({ success: false, isSeized: true, message: 'License seized' })
    }

    // ---- LICENSE OCR ----
    const preprocessedBuffer = await preprocessForOCR(buffer)
    const licenseText = await runGoogleVisionOCR(preprocessedBuffer)

    const extractedData = extractLicenseFields(licenseText)

    return NextResponse.json({
      success: true,
      isSeized: false,
      qrUrl,
      data: extractedData,
      message: 'License verified successfully',
      duration: `${((Date.now() - startTime) / 1000).toFixed(2)}s`,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: 'License verification failed', details: err.message },
      { status: 500 },
    )
  }
}

// ---
// This function remains unchanged.
// ---
function extractLicenseFields(text: string): {
  name?: string
  idNumber?: string
  licenseNumber?: string
  contactNumber?: string
} {
  console.log('🔍 [extractLicenseFields] Parsing OCR text...')

  const result: {
    name?: string
    idNumber?: string
    licenseNumber?: string
    contactNumber?: string
  } = {}

  if (!text) {
    console.warn('⚠️ [extractLicenseFields] Received empty text. Skipping extraction.')
    return result
  }

  const normalized = text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim()
  console.log('🧾 Normalized text:', normalized.slice(0, 250))

  const allANumbersRelaxed = [...normalized.matchAll(/A[T\s\d]{6,9}/gi)]
    .map((m) => {
      const cleanedValue = m[0].replace(/\s/g, '').replace(/T/g, '1').toUpperCase()
      return { value: cleanedValue, index: m.index! }
    })
    .filter((n) => /^A\d{6,7}$/.test(n.value))

  const uniqueANumbers = [
    ...new Map(allANumbersRelaxed.map((item) => [item.value, item])).values(),
  ].sort((a, b) => a.index - b.index)

  console.log(
    '📋 All valid A-numbers (Relaxed) found:',
    uniqueANumbers.map((n) => n.value),
  )

  if (uniqueANumbers.length > 0) {
    result.idNumber = uniqueANumbers[0].value
    console.log('🆔 NID detected (first occurrence):', result.idNumber)
  } else {
    console.warn('⚠️ No A-number (A+6 or A+7 digits) found for NID.')
  }

  if (uniqueANumbers.length > 1) {
    result.licenseNumber = uniqueANumbers[1].value
    console.log('🔢 License Number detected (second occurrence):', result.licenseNumber)
  } else {
    console.warn('⚠️ No second A-number (A+6 or A+7 digits) found for License Number.')
  }

  const nameLabelMatch = normalized.match(/(?:NAME|NAMA)[\s:]+/i)

  if (nameLabelMatch && uniqueANumbers.length > 0) {
    const nameStartIndex = nameLabelMatch.index! + nameLabelMatch[0].length
    const firstANumberAfterName = uniqueANumbers.find((n) => n.index > nameStartIndex)

    if (firstANumberAfterName) {
      const nameText = normalized.substring(nameStartIndex, firstANumberAfterName.index)
      const cleanedName = nameText
        .replace(/[^A-Za-z\s]/g, ' ')
        .replace(/\bNID\b/gi, ' ')
        .replace(/\bCIE\b/gi, ' ')
        .trim()

      if (cleanedName.length > 3) {
        result.name = cleanedName
          .split(/\s+/)
          .filter(Boolean)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ')
        console.log('👤 Name detected (position-based):', result.name)
      }
    }
  }

  if (!result.name) {
    const regexNameMatch = normalized.match(
      /(?:NAME|NAMA)[\s:]+([A-Za-z\s\[\]\.=]{3,50}?)(?=\s{2,}|\bA\d|NID|ISSUED|EXPIRY|DATE\sOF\sBIRTH|$)/i,
    )
    if (regexNameMatch) {
      result.name = regexNameMatch[1]
        .replace(/[^A-Za-z\s]/g, ' ')
        .replace(/\bCIE\b/gi, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ')
      console.log('👤 Name detected (regex-fallback):', result.name)
    } else {
      console.warn('⚠️ Name not detected. Both position and regex methods failed.')
    }
  }

  const phonePatterns = [
    /(?:CONTACT|PHONE|TEL|MOBILE)[\s:]+(\+?960[\s-]?)?([3679]\d{2}[\s-]?\D{0,2}\d{4})/i,
    /\b(?:\+?960[\s-]?)([3679]\d{6})\b(?!\d)/,
  ]

  for (const pattern of phonePatterns) {
    const phoneMatch = normalized.match(pattern)
    if (phoneMatch) {
      const number = phoneMatch[phoneMatch.length - 1].replace(/\D/g, '') // Remove all non-digits
      if (number.length === 7 && /^[3679]/.test(number)) {
        const context = normalized.slice(
          Math.max(0, phoneMatch.index! - 10),
          Math.min(normalized.length, phoneMatch.index! + 20),
        )
        if (!/\d{2}-\d{2}-20\d{2}/.test(context)) {
          result.contactNumber = number
          console.log('📞 Contact detected:', result.contactNumber)
          break
        }
      }
    }
  }

  if (result.idNumber && !/^A\d{6,7}$/.test(result.idNumber)) {
    console.warn('⚠️ Invalid NID format (expected A+6 or A+7 digits):', result.idNumber)
  }

  if (result.licenseNumber && !/^A\d{6,7}$/.test(result.licenseNumber)) {
    console.warn('⚠️ Invalid License format (expected A+6 or A+7 digits):', result.licenseNumber)
  }

  if (
    result.contactNumber &&
    (result.contactNumber.length !== 7 || !/^[3679]/.test(result.contactNumber))
  ) {
    console.warn('⚠️ Suspicious phone number:', result.contactNumber)
  }

  console.log('🏁 [extractLicenseFields] Extraction complete:', result)
  return result
}
