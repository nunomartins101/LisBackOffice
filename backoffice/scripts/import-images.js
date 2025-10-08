/*
  Usage (PowerShell on Windows):
  $env:NEXT_PUBLIC_SUPABASE_URL="https://<project>.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="<service_role_key>"; node scripts/import-images.js

  This script reads ../../supabase/linkdownloadimages.md (story_id ; image_url per line),
  downloads each image, uploads it to Supabase Storage bucket 'Image' using the same
  filename pattern as the app (image_<timestamp>_<random>.<ext>), and updates stories.image_url
  with the public URL.
*/

/* eslint-disable no-console */

const path = require('path')
const fs = require('fs')
const { createClient } = require('@supabase/supabase-js')

// Try to load .env.local if present (no hard dependency on dotenv)
try {
  const dotenvPath = path.resolve(__dirname, '..', '.env.local')
  if (fs.existsSync(dotenvPath)) {
    require('dotenv').config({ path: dotenvPath })
    console.log('Loaded environment from .env.local')
  }
} catch (_) {
  /* ignore */
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing envs. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running.')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

const IMAGE_BUCKET = 'Image'

const LINKS_FILE = path.resolve(__dirname, '..', '..', 'supabase', 'linkdownloadimages.md')

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function randomId() {
  return Math.random().toString(36).substring(2, 15)
}

function inferExtensionFromContentType(contentType) {
  if (!contentType) return 'jpg'
  if (contentType.includes('image/jpeg') || contentType.includes('image/jpg')) return 'jpg'
  if (contentType.includes('image/png')) return 'png'
  if (contentType.includes('image/webp')) return 'webp'
  if (contentType.includes('image/gif')) return 'gif'
  if (contentType.includes('image/svg')) return 'svg'
  return 'jpg'
}

function inferExtensionFromUrl(url) {
  try {
    const u = new URL(url)
    const pathname = u.pathname || ''
    const m = pathname.match(/\.([a-zA-Z0-9]+)$/)
    if (m) {
      const ext = m[1].toLowerCase()
      if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
        return ext === 'jpeg' ? 'jpg' : ext
      }
    }
  } catch (_) {}
  return null
}

function buildPublicUrl(filePath) {
  return `${SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${filePath}`
}

async function downloadImage(url) {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`)
  }
  const arrayBuffer = await res.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const contentType = res.headers.get('content-type') || ''
  return { buffer, contentType }
}

async function ensureBucketAccess() {
  const { error } = await supabase.storage.from(IMAGE_BUCKET).list('', { limit: 1 })
  if (error) {
    throw new Error(`Cannot access bucket ${IMAGE_BUCKET}: ${error.message}`)
  }
}

async function processLine(line, index) {
  const clean = line.trim()
  if (!clean || clean.startsWith('#')) return { skipped: true }
  const parts = clean.split(';')
  if (parts.length < 2) {
    return { skipped: true }
  }
  const storyId = parts[0].trim()
  const urlRaw = parts[1].trim()

  // Remove any trailing comments like "(name)"
  const imageUrl = urlRaw.split(' ').shift()

  console.log(`[${index}] Story ${storyId}: downloading ${imageUrl}`)
  try {
    const { buffer, contentType } = await downloadImage(imageUrl)

    const urlExt = inferExtensionFromUrl(imageUrl)
    const typeExt = inferExtensionFromContentType(contentType)
    const ext = (urlExt || typeExt || 'jpg').toLowerCase()
    const filename = `image_${Date.now()}_${randomId()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from(IMAGE_BUCKET)
      .upload(filename, buffer, {
        cacheControl: '3600',
        upsert: false,
        contentType: contentType || undefined,
      })

    if (uploadError) {
      throw new Error(`Upload error: ${uploadError.message}`)
    }

    const publicUrl = buildPublicUrl(filename)

    const { error: updateError } = await supabase
      .from('stories')
      .update({ image_url: publicUrl, updated_at: new Date().toISOString() })
      .eq('id', storyId)

    if (updateError) {
      throw new Error(`DB update error: ${updateError.message}`)
    }

    console.log(`[${index}] Story ${storyId}: OK -> ${publicUrl}`)
    return { ok: true }
  } catch (err) {
    console.error(`[${index}] Story ${storyId}: FAILED - ${err.message}`)
    return { ok: false, error: err.message }
  } finally {
    // small delay to avoid rate limits
    await sleep(150)
  }
}

async function main() {
  await ensureBucketAccess()

  if (!fs.existsSync(LINKS_FILE)) {
    console.error(`Input file not found: ${LINKS_FILE}`)
    process.exit(1)
  }

  const content = fs.readFileSync(LINKS_FILE, 'utf8')
  const lines = content.split(/\r?\n/)

  let ok = 0
  let failed = 0
  let skipped = 0

  for (let i = 0; i < lines.length; i++) {
    const res = await processLine(lines[i], i + 1)
    if (!res) continue
    if (res.skipped) skipped++
    else if (res.ok) ok++
    else failed++
  }

  console.log(`\nDone. ok=${ok}, failed=${failed}, skipped=${skipped}`)
}

main().catch((e) => {
  console.error('Fatal error:', e)
  process.exit(1)
})


