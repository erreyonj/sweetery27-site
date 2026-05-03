/**
 * Lists image files from an ImageKit Media Library folder and returns JSON
 * shaped for portfolio.html (path, title, category, tags).
 *
 * Env (Netlify UI or .env for `netlify dev`):
 *   IMAGEKIT_PRIVATE_KEY   — required (Basic auth username, empty password)
 *   IMAGEKIT_PORTFOLIO_PATH — optional, default "/s27portfolio/"
 *
 * ImageKit: GET https://api.imagekit.io/v1/files
 * https://docs.imagekit.io/api-reference/api-introduction/authentication
 */

const IK_FILES = 'https://api.imagekit.io/v1/files';

const DEFAULT_FOLDER = '/s27portfolio/';
const ALLOWED_CATEGORIES = ['Cakes', 'Treats', 'Catering', 'Custom'];

function json(statusCode, body, extraHeaders) {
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
  };
}

function normalizeFolderPath(raw) {
  let p = (raw || DEFAULT_FOLDER).trim();
  if (!p.startsWith('/')) p = '/' + p;
  if (!p.endsWith('/')) p += '/';
  return p;
}

function stripExtension(filename) {
  if (!filename || typeof filename !== 'string') return '';
  const i = filename.lastIndexOf('.');
  if (i <= 0) return filename;
  return filename.slice(0, i).replace(/[-_]+/g, ' ').trim();
}

function mapItem(file) {
  const meta = file.customMetadata && typeof file.customMetadata === 'object'
    ? file.customMetadata
    : {};

  let category =
    (typeof meta.category === 'string' && meta.category) ||
    (typeof meta.Category === 'string' && meta.Category) ||
    '';

  if (!ALLOWED_CATEGORIES.includes(category)) {
    category = 'Cakes';
  }

  const title =
    (typeof meta.title === 'string' && meta.title.trim()) ||
    (typeof meta.caption === 'string' && meta.caption.trim()) ||
    stripExtension(file.name || '') ||
    'Untitled';

  const tags = Array.isArray(file.tags) ? file.tags : [];

  return {
    path: file.filePath,
    title,
    category,
    tags,
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
      },
    };
  }

  if (event.httpMethod !== 'GET') {
    return json(405, { message: 'Method not allowed' });
  }

  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    return json(500, { message: 'IMAGEKIT_PRIVATE_KEY is not configured' });
  }

  const folderPath = normalizeFolderPath(process.env.IMAGEKIT_PORTFOLIO_PATH);
  const auth =
    'Basic ' + Buffer.from(privateKey + ':', 'utf8').toString('base64');

  const aggregated = [];
  const limit = 1000;
  let skip = 0;

  try {
    while (true) {
      const params = new URLSearchParams({
        path: folderPath,
        type: 'file',
        fileType: 'image',
        limit: String(limit),
        skip: String(skip),
        sort: 'DESC_CREATED',
      });

      const res = await fetch(`${IK_FILES}?${params}`, {
        method: 'GET',
        headers: { Authorization: auth },
      });

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (_) {
        return json(502, {
          message: 'ImageKit returned non-JSON',
          detail: text.slice(0, 200),
        });
      }

      if (!res.ok) {
        return json(res.status === 401 ? 401 : 502, {
          message: data.message || 'ImageKit request failed',
          help: data.help,
        });
      }

      if (!Array.isArray(data)) {
        return json(502, { message: 'Unexpected ImageKit response shape' });
      }

      for (const item of data) {
        if (item && item.type === 'file' && item.fileType === 'image') {
          aggregated.push(mapItem(item));
        }
      }

      if (data.length < limit) break;
      skip += limit;
    }

    return json(200, aggregated);
  } catch (err) {
    console.error('portfolio-images', err);
    return json(500, { message: err.message || 'Server error' });
  }
};
