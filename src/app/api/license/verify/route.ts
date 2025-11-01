// ============================================
// src/app/api/license/verify/route.ts
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { Jimp } from 'jimp'
import jsQR from 'jsqr'
import Tesseract from 'tesseract.js'
import sharp from 'sharp'
import fs from 'fs/promises'
import path from 'path'
import { existsSync } from 'fs'
import { load } from 'cheerio'

const VERCEL_BLOB_API = 'https://api.vercel.com/v2/blob'

/**
 * Preprocess image for better OCR accuracy
 */
async function preprocessForOCR(buffer: Buffer): Promise<Buffer> {
  console.log('🔧 [PREPROCESSING] Enhancing image for OCR...')

  return await sharp(buffer)
    .resize({ width: 2400, withoutEnlargement: false }) // Upscale for better text recognition
    .greyscale() // Convert to grayscale
    .normalize() // Auto-adjust contrast
    .sharpen({ sigma: 1.5 }) // Sharpen text edges
    .threshold(128) // Binarize (black/white for clearer text)
    .toBuffer()
}

export async function POST(req: NextRequest) {
  console.log('🟢 [START] Unified License Verification API triggered')

  let tempFilePath: string | undefined
  let worker: Tesseract.Worker | undefined
  const startTime = Date.now()

  try {
    console.log('📩 Parsing request body...')
    const { mediaId, action } = await req.json()
    console.log('➡️ Action:', action, '| MediaId:', mediaId)

    if (!mediaId) {
      console.warn('⚠️ Missing mediaId in request')
      return NextResponse.json({ success: false, error: 'Media ID required' }, { status: 400 })
    }

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.warn('⚠️ Missing env: BLOB_READ_WRITE_TOKEN — Blob deletion may fail')
    }

    // ============================================
    // STEP 0: Load media from Payload CMS
    // ============================================
    console.log('🚀 [STEP 0] Initializing Payload...')
    const payload = await getPayload({ config })
    console.log('✅ Payload instance ready')

    console.log('🔍 Fetching media from Payload...')
    const media = await payload.findByID({
      collection: 'media',
      id: mediaId,
    })

    if (!media?.url) {
      console.error('❌ Media not found or missing URL')
      return NextResponse.json(
        { success: false, error: 'Media not found or has no URL' },
        { status: 404 },
      )
    }

    const fullUrl = `https://flexride.vercel.app/${media.url}`
    console.log('🌍 Blob URL resolved:', fullUrl)

    // ============================================
    // STEP 1: Download and read image
    // ============================================
    console.log('📥 Fetching license image from Blob...')
    const imageResponse = await fetch(fullUrl)
    if (!imageResponse.ok) throw new Error(`Failed to fetch image: ${imageResponse.statusText}`)
    const buffer = Buffer.from(await imageResponse.arrayBuffer())
    console.log('📦 Image buffer size:', buffer.length)

    // ============================================
    // STEP 2: Detect QR code
    // ============================================
    console.log('📸 [STEP 2] Detecting QR code...')
    const image = await Jimp.read(buffer)
    console.log('🖼️ Image loaded:', image.bitmap.width, 'x', image.bitmap.height)

    const { data: pixelData, width, height } = image.bitmap
    const qrCode = jsQR(new Uint8ClampedArray(pixelData), width, height)
    console.log('🧠 QR detection result:', qrCode ? '✅ Found' : '❌ Not found')

    if (!qrCode) {
      return NextResponse.json({ success: false, error: 'No QR code found on license' })
    }

    const qrUrl = qrCode.data.trim()
    console.log('✅ QR URL detected:', qrUrl)

    // ============================================
    // STEP 3: Check license seizure status
    // ============================================
    console.log('🔍 [STEP 3] Fetching verification page...')
    const htmlResponse = await fetch(qrUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (License Verification Bot)' },
    })
    if (!htmlResponse.ok)
      throw new Error(`Failed to fetch verification page: ${htmlResponse.statusText}`)

    const html = await htmlResponse.text()
    const $ = load(html)
    const imageElements = $('img[src^="data:image"]')
    console.log(`🖼️ Found ${imageElements.length} base64 image(s)`)

    if (imageElements.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No verification images found on government page',
      })
    }

    // ============================================
    // STEP 4: Decode base64 verification images
    // ============================================
    console.log('🔧 Decoding and merging base64 images...')
    const jimpImages: any[] = []
    for (const el of imageElements.toArray()) {
      const src = $(el).attr('src') || ''
      const base64 = src.replace(/^data:image\/\w+;base64,/, '')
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

    const tempDir = process.env.NODE_ENV === 'production' ? '/tmp' : './tmp'
    await fs.mkdir(tempDir, { recursive: true })
    tempFilePath = path.join(tempDir, `license_${Date.now()}.jpg`)
    await combined.write(tempFilePath as `${string}.${string}`)
    console.log('💾 Combined verification image saved:', tempFilePath)

    // ============================================
    // STEP 5: Initialize Tesseract worker (Next-safe)
    // ============================================
    console.log('🧠 Initializing Tesseract worker...')
    const projectRoot = process.cwd()

    let workerScriptPath = path.resolve(
      projectRoot,
      'node_modules/tesseract.js/src/worker-script/node/index.js',
    )

    // ✅ Fallbacks for Next.js build context
    if (!existsSync(workerScriptPath)) {
      workerScriptPath = path.resolve(projectRoot, 'node_modules/tesseract.js/src/node/index.js')
    }
    if (!existsSync(workerScriptPath)) {
      workerScriptPath = path.resolve(
        projectRoot,
        '../../node_modules/tesseract.js/src/node/index.js',
      )
    }

    console.log('🧩 Using Tesseract worker path:', workerScriptPath)

    worker = await Tesseract.createWorker('eng', undefined, {
      workerPath: workerScriptPath,
      logger: (m) => console.log('🧩 [Tesseract]', m.status || m),
    })

    // Set OCR parameters for better accuracy
    await worker.setParameters({
      tessedit_pageseg_mode: Tesseract.PSM.AUTO,
      tessedit_ocr_engine_mode: Tesseract.OEM.LSTM_ONLY,
    })

    console.log('📖 Running OCR on verification image...')
    const { data: ocrData } = await worker.recognize(tempFilePath)
    const verificationText = ocrData.text.toLowerCase()

    console.log('📜 OCR snippet:', verificationText.slice(0, 200).replace(/\s+/g, ' '))

    const isSeized =
      verificationText.includes('license seized') ||
      verificationText.includes('licence seized') ||
      (verificationText.includes('seized') && verificationText.includes('license'))

    console.log('🔎 Seizure status:', isSeized ? '🚨 LICENSE SEIZED' : '✅ CLEAR')

    if (isSeized) {
      console.log('🧨 License is seized — deleting blob and media record...')
      try {
        const filename = media.url.split('/').pop()
        if (filename) {
          const blobRes = await fetch(`${VERCEL_BLOB_API}/${filename}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` },
          })
          console.log('🗑️ Blob delete status:', blobRes.status)
        }
        await payload.delete({ collection: 'media', id: mediaId })
        console.log('✅ Deleted media from Payload')
      } catch (err: any) {
        console.error('⚠️ Cleanup failed:', err.message)
      }

      await worker.terminate()
      console.log('🛑 Worker terminated after seizure detection')

      return NextResponse.json({
        success: false,
        isSeized: true,
        message: 'License is seized — media deleted',
      })
    }

    // ============================================
    // STEP 6: Preprocess and extract license data (OCR)
    // ============================================
    console.log('📋 Preprocessing original image for better OCR...')
    const preprocessedBuffer = await preprocessForOCR(buffer)
    console.log('✅ Image preprocessed - size:', preprocessedBuffer.length)

    console.log('📖 Running OCR on preprocessed license image...')
    const licenseOcr = await worker.recognize(preprocessedBuffer)
    const licenseText = licenseOcr.data.text

    console.log('📄 Full OCR text:', licenseText.slice(0, 500))

    const extractedData = extractLicenseFields(licenseText)
    console.log('✅ Extracted license fields:', extractedData)

    await worker.terminate()
    console.log('🛑 Worker terminated after full verification')

    const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log(`⏱️ Total duration: ${totalDuration}s`)

    return NextResponse.json({
      success: true,
      isSeized: false,
      qrUrl,
      data: extractedData,
      message: 'License verified successfully',
      duration: `${totalDuration}s`,
    })
  } catch (error: any) {
    console.error('💥 License Verification Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'License verification failed',
        details: error.message,
      },
      { status: 500 },
    )
  } finally {
    console.log('🧹 [CLEANUP] Starting cleanup...')
    if (tempFilePath && existsSync(tempFilePath)) {
      try {
        await fs.unlink(tempFilePath)
        console.log('🧾 Temp file deleted:', tempFilePath)
      } catch (err) {
        console.warn('⚠️ Temp file deletion failed:', err)
      }
    }
    if (worker) {
      try {
        await worker.terminate()
        console.log('🛑 Worker terminated in finally block')
      } catch {
        console.warn('⚠️ Worker termination failed')
      }
    }
    console.log('📚 [END] License Verification completed')
  }
}

/**
 * Extract license fields from OCR text (Maldivian format)
 */
/**
 * Extracts key fields from OCR text of a Maldivian digital driver's license.
 *
 * @param text The raw OCR text output.
 * @returns An object containing the extracted fields.
 */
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
  const normalized = text.replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim()
  console.log('🧾 Normalized text:', normalized.slice(0, 250))

  // Find ALL A-numbers (A + 6-7 digits), allowing for spaces misread by OCR
  // 1. Find potential matches (e.g., "A354336", "A43 6665", or "AT 471 54")
  const potentialMatches = [...normalized.matchAll(/\bA[T\s\d]{6,9}\b/gi)]
  const allANumbers = potentialMatches
    .map((m) => {
      // 2. Clean the match: remove all spaces, force uppercase, and replace 'T' with '1'
      const cleanedValue = m[0]
        .replace(/\s/g, '')
        .replace(/T/g, '1') // OCR can misread '1' as 'T'
        .toUpperCase()
      return {
        value: cleanedValue,
        index: m.index!,
      }
    })
    .filter((n) => {
      // 3. Only keep valid A-number formats (A + 6 or 7 digits)
      const isValid = /^A\d{6,7}$/.test(n.value)
      if (!isValid) {
        console.log(
          `⚠️ Discarding malformed A-number "${n.value}" (from original "${potentialMatches.find((m) => m.index === n.index)?.[0]}")`,
        )
      }
      return isValid
    })

  console.log(
    '📋 All valid A-numbers (A+6 or A+7 digits) found:',
    allANumbers.map((n) => n.value),
  )

  // --- New Strategy based on user feedback and image sample ---
  // The first occurrence (e.g., "NID: A354336") is the idNumber.
  if (allANumbers.length > 0) {
    result.idNumber = allANumbers[0].value
    console.log('🆔 NID detected (first occurrence):', result.idNumber)
  } else {
    console.warn('⚠️ No A-number (A+6 or A+7 digits) found for NID.')
  }

  // The second occurrence (e.g., "A436665" below photo) is the licenseNumber.
  if (allANumbers.length > 1) {
    result.licenseNumber = allANumbers[1].value
    console.log('🔢 License Number detected (second occurrence):', result.licenseNumber)
  } else {
    console.warn('⚠️ No second A-number (A+6 or A+7 digits) found for License Number.')
  }

  // --- Updated Name Detection Logic (Position-Based) ---
  // Strategy: Find text between "NAME: " and the first A-number.
  const nameLabelMatch = normalized.match(/(?:NAME|NAMA)[\s:]+/i)

  if (nameLabelMatch && allANumbers.length > 0) {
    const nameStartIndex = nameLabelMatch.index! + nameLabelMatch[0].length
    // Find the first A-number that appears *after* the NAME label
    const firstANumberAfterName = allANumbers.find((n) => n.index > nameStartIndex)

    if (firstANumberAfterName) {
      // Get the text between "NAME: " and the start of the first A-number
      const nameText = normalized.substring(nameStartIndex, firstANumberAfterName.index)

      // Clean up junk characters (like [=] from OCR) and the literal word "NID" or "CIE"
      const cleanedName = nameText
        .replace(/[^A-Za-z\s]/g, ' ') // Remove non-alpha chars
        .replace(/\bNID\b/gi, ' ') // Remove the word "NID" if it was captured
        .replace(/\bCIE\b/gi, ' ') // Remove the word "CIE" if it was captured
        .trim()

      if (cleanedName.length > 3) {
        result.name = cleanedName
          .split(/\s+/)
          .filter(Boolean) // Remove empty strings from extra spaces
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ')
        console.log('👤 Name detected (position-based):', result.name)
      }
    }
  }

  // Fallback to regex if position-based fails
  if (!result.name) {
    const regexNameMatch = normalized.match(
      // Allow junk chars like [] in the match, then clean them up
      /(?:NAME|NAMA)[\s:]+([A-Za-z\s\[\]\.=]{3,50}?)(?=\s{2,}|\bA\d|NID|ISSUED|EXPIRY|DATE\sOF\sBIRTH|$)/i,
    )
    if (regexNameMatch) {
      result.name = regexNameMatch[1]
        .replace(/[^A-Za-z\s]/g, ' ') // Clean junk chars
        .replace(/\bCIE\b/gi, ' ') // Remove the word "CIE" if it was captured
        .trim()
        .split(/\s+/)
        .filter(Boolean) // Remove empty strings from extra spaces
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ')
      console.log('👤 Name detected (regex-fallback):', result.name)
    } else {
      console.warn('⚠️ Name not detected. Both position and regex methods failed.')
    }
  }

  // --- Keep Contact Number Detection Logic ---
  const phonePatterns = [
    /(?:CONTACT|PHONE|TEL|MOBILE)[\s:]+(\+?960[\s-]?)?([3679]\d{2}[\s-]?\d{4})/i,
    /\b(?:\+?960[\s-]?)([3679]\d{6})\b(?!\d)/,
  ]

  for (const pattern of phonePatterns) {
    const phoneMatch = normalized.match(pattern)
    if (phoneMatch) {
      const number = phoneMatch[phoneMatch.length - 1].replace(/[\s-]/g, '')
      // Validate: exactly 7 digits, starts with valid prefix
      if (number.length === 7 && /^[3679]/.test(number)) {
        // Make sure it's not part of a date pattern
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

  // --- Validation Logic (updated for A+6 or A+7 digits) ---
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
