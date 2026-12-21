/**
 * Lists image files from an ImageKit Media Library folder and returns JSON
 * shaped for portfolio.html (path, title, category, tags).
 *
 */

import { errorMessage, type NetlifyEvent } from './_lib/http.js'

const IK_FILES = 'https://api.imagekit.io/v1/files'

const ALLOWED_CATEGORIES = ['cakes', 'treats', 'catering', 'custom']

type ImageKitFile = {
  type?: string
  fileType?: string
  name?: string
  filePath?: string
  tags?: unknown
  customMetadata?: unknown
}

function json(statusCode: number, body: unknown, extraHeaders?: Record<string, string>) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      ...(extraHeaders || {}),
    },
    body: JSON.stringify(body),
  }
}

function normalizeFolderPath(raw: string) {
  let p = (raw || '').trim()
  if (!p) return ''
  if (!p.startsWith('/')) p = '/' + p
  if (!p.endsWith('/')) p += '/'
  return p
}

function stripExtension(filename: unknown) {
  if (!filename || typeof filename !== 'string') return ''
  const i = filename.lastIndexOf('.')
  if (i <= 0) return filename
  return filename.slice(0, i).replace(/[-_]+/g, ' ').trim()
}

function joinFolder(base: string, sub: string) {
  const b = (base || '').replace(/\/+$/, '')
  const s = (sub || '').replace(/^\/+/, '').replace(/\/+$/, '')
  if (!s) return b ? b + '/' : '/'
  return (b ? b + '/' : '/') + s + '/'
}

function mapItem(file: ImageKitFile, folder: string) {
  const meta = file.customMetadata && typeof file.customMetadata === 'object'
    ? file.customMetadata as Record<string, unknown>
    : {}

  let category =
    (typeof meta.category === 'string' && meta.category) ||
    (typeof meta.Category === 'string' && meta.Category) ||
    ''

  if (!ALLOWED_CATEGORIES.includes(category)) {
    category = 'cakes'
  }

  const title =
    (typeof meta.title === 'string' && meta.title.trim()) ||
    (typeof meta.caption === 'string' && meta.caption.trim()) ||
    stripExtension(file.name || '') ||
    'Untitled'

  const tags = Array.isArray(file.tags) ? file.tags : []

  return {
    path: file.filePath,
    title,
    category,
    folder: folder || '',
    tags,
  }
}

export async function handler(event: NetlifyEvent) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
    }
  }

  if (event.httpMethod !== 'GET') {
    return json(405, { message: 'Method not allowed' })
  }

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY
  if (!privateKey) {
    return json(500, { message: 'IMAGEKIT_PRIVATE_KEY is not configured' })
  }

  const folderRaw =
    process.env.IMAGEKIT_PORTFOLIO_PATH ||
    process.env.VITE_IMAGEKIT_PORTFOLIO_PATH ||
    ''
  const basePath = normalizeFolderPath(folderRaw)
  if (!basePath) {
    return json(500, {
      message:
        'Set IMAGEKIT_PORTFOLIO_PATH (or VITE_IMAGEKIT_PORTFOLIO_PATH) in Netlify env to your Media Library folder path (no default in repo; avoids secrets scan false positives).',
    })
  }

  // Optional ?folder= subfolder (e.g. "cakes" or "catering").
  // Reject path traversal / absolute escapes; only allow simple segments.
  const subFolderRaw = (event.queryStringParameters && event.queryStringParameters.folder) || ''
  const subFolder = String(subFolderRaw).replace(/[^a-zA-Z0-9/_-]/g, '').replace(/\.\.+/g, '')
  const folderPath = subFolder ? joinFolder(basePath, subFolder) : basePath

  const auth =
    'Basic ' + Buffer.from(privateKey + ':', 'utf8').toString('base64')

  const aggregated: ReturnType<typeof mapItem>[] = []
  const limit = 1000
  let skip = 0

  try {
    while (true) {
      const params = new URLSearchParams({
        path: folderPath,
        type: 'file',
        fileType: 'image',
        limit: String(limit),
        skip: String(skip),
        sort: 'DESC_CREATED',
      })

      const res = await fetch(`${IK_FILES}?${params}`, {
        method: 'GET',
        headers: { Authorization: auth },
      })

      const text = await res.text()
      let data: unknown
      try {
        data = JSON.parse(text)
      } catch {
        return json(502, {
          message: 'ImageKit returned non-JSON',
          detail: text.slice(0, 200),
        })
      }

      if (!res.ok) {
        const payload = data && typeof data === 'object' ? data as { message?: string; help?: string } : {}
        return json(res.status === 401 ? 401 : 502, {
          message: payload.message || 'ImageKit request failed',
          help: payload.help,
        })
      }

      if (!Array.isArray(data)) {
        return json(502, { message: 'Unexpected ImageKit response shape' })
      }

      for (const item of data) {
        if (item && typeof item === 'object' && (item as ImageKitFile).type === 'file' && (item as ImageKitFile).fileType === 'image') {
          aggregated.push(mapItem(item as ImageKitFile, subFolder))
        }
      }

      if (data.length < limit) break
      skip += limit
    }

    // CDN-only cache. The browser still revalidates. `folder` is part of the
    // cache key so cakes and catering stay separate. Errors stay uncached.
    // Fresh for 5 minutes, then stale for 10 while Netlify refetches ImageKit.
    return json(200, aggregated, {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
      'Netlify-Vary': 'query=folder',
    })
  } catch (err) {
    console.error('portfolio-images', err)
    return json(500, { message: errorMessage(err, 'Server error') })
  }
}
