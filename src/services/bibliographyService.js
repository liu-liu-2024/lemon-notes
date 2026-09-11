const DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/rtf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.oasis.opendocument.text',
  'text/plain',
  'text/markdown',
  'text/x-markdown',
]);

const DOCUMENT_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'rtf', 'odt', 'txt', 'md', 'markdown']);

export const DEFAULT_CITATION_FIELD_ORDER = ['author', 'year', 'title', 'journal', 'publisher', 'doi', 'url'];

export const CITATION_FIELD_LABELS = {
  author: '作者',
  year: '出版时间',
  title: '题目',
  journal: '期刊/会议',
  publisher: '出版社',
  doi: 'DOI',
  url: 'URL',
};

export function isDocumentAttachment(attachment = {}) {
  const mime = String(attachment.file_type || '').toLowerCase();
  const ext = String(attachment.file_name || '').split('.').pop()?.toLowerCase();
  return DOCUMENT_MIME_TYPES.has(mime) || DOCUMENT_EXTENSIONS.has(ext);
}

export function extractDoi(value = '') {
  const match = String(value).match(/(?:doi\s*:\s*|https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:a-z0-9]+)(?=[\s"'<>)]|$)/i);
  return match ? match[1].replace(/[.,;]+$/, '') : '';
}

function sameId(left, right) {
  return String(left ?? '') === String(right ?? '');
}

export function findOrphanAttachments(attachments = [], notes = []) {
  const noteIds = new Set(notes.map((note) => String(note?.id ?? '')));
  return attachments.filter((attachment) => !noteIds.has(String(attachment?.note_id ?? '')));
}

export function filterAttachmentsForTheme(attachments = [], themeNotes = []) {
  return attachments.filter(
    (attachment) => themeNotes.some((note) => sameId(note?.id, attachment?.note_id)) && isDocumentAttachment(attachment)
  );
}

function normalizeTitle(value) {
  const title = Array.isArray(value) ? value[0] : value;
  return String(title || '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];
}

export function bibliographyResultMatchesTitle(queryTitle, item = {}) {
  const queryTokens = normalizeTitle(queryTitle);
  const resultTokens = normalizeTitle(item.title || item.display_name);
  if (!queryTokens.length || !resultTokens.length) return false;

  const queryCompact = queryTokens.join('');
  const resultCompact = resultTokens.join('');
  if (
    queryCompact === resultCompact ||
    (Math.min(queryCompact.length, resultCompact.length) >= 12 &&
      (queryCompact.includes(resultCompact) || resultCompact.includes(queryCompact)))
  ) {
    return true;
  }

  const querySet = new Set(queryTokens);
  const resultSet = new Set(resultTokens);
  const sharedCount = [...querySet].filter((token) => resultSet.has(token)).length;
  return sharedCount / Math.min(querySet.size, resultSet.size) >= 0.75;
}

export async function parseBibtexEntry(value = '') {
  try {
    const { parse: parseBibtex } = await import('@retorquere/bibtex-parser');
    const library = parseBibtex(String(value), { sentenceCase: false });
    const entry = library.entries?.[0];
    if (!entry) throw new Error('未找到文献条目');

    const field = (key) => {
      const fieldValue = entry.fields?.[key];
      return Array.isArray(fieldValue) ? fieldValue.join('; ') : fieldValue;
    };
    const author = (entry.fields?.author || [])
      .map((person) => person.name || [person.firstName, person.prefix, person.lastName, person.suffix].filter(Boolean).join(' '))
      .filter(Boolean)
      .join(' and ');
    const fields = {
      citeKey: entry.key,
      type: entry.type || 'article',
      author,
      title: field('title'),
      journal: field('journal') || field('booktitle'),
      year: field('year') ? Number(field('year')) || field('year') : undefined,
      volume: field('volume'),
      number: field('number') || field('issue'),
      pages: field('pages')?.replace(/--+|[–—]/g, '-'),
      publisher: field('publisher'),
      doi: field('doi'),
      url: field('url'),
    };

    return Object.fromEntries(
      Object.entries(fields).filter(([, fieldValue]) => fieldValue !== undefined && fieldValue !== null && String(fieldValue).trim())
    );
  } catch (error) {
    throw new Error(`无法解析 BibTeX：${error?.message || '格式无效'}`);
  }
}

export function inferTitle(fileName = '', text = '') {
  const lines = String(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[#>*-]+\s*/, '').trim())
    .filter(Boolean);
  const abstractIndex = lines.findIndex((line) => /^(abstract|摘\s*要)\b/i.test(line));
  const frontMatter = lines.slice(0, abstractIndex >= 0 ? abstractIndex : 30);
  const isPublicationHeader = (line) =>
    /^(journal of|findings of|proceedings of|published (?:in|by)|preprint\b|arxiv\s*:|vol(?:ume)?\.?\s+\d|doi\s*:|https?:\/\/|www\.)/i.test(line) ||
    /\bpages?\s+\d+[\d\s-]*$/i.test(line) ||
    /(?:©|copyright|association for computational linguistics)/i.test(line) ||
    /^(?:january|february|march|april|may|june|july|august|september|october|november|december)\b.*\b\d{4}\b/i.test(line);
  const isAuthorOrAffiliation = (line) =>
    /@|\b(?:university|institute|laboratory|department|school|college)\b/i.test(line) ||
    (/[,;].*[,;]/.test(line) && line.length < 180);
  const titleIndex = frontMatter.findIndex(
    (line) => line.length >= 8 && line.length <= 220 && !isPublicationHeader(line) && !isAuthorOrAffiliation(line)
  );
  if (titleIndex >= 0) {
    const titleLines = [frontMatter[titleIndex]];
    const continuation = frontMatter[titleIndex + 1];
    if (
      continuation &&
      continuation.length <= 100 &&
      !isPublicationHeader(continuation) &&
      !isAuthorOrAffiliation(continuation) &&
      (/^[a-z]/.test(continuation) || (frontMatter[titleIndex].length >= 45 && continuation.split(/\s+/).length <= 5))
    ) {
      titleLines.push(continuation);
    }
    return titleLines.join(' ');
  }
  return String(fileName).replace(/\.[^.]+$/, '').replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizeBibliography(value) {
  if (!value || typeof value !== 'object') return {};
  return {
    ...value,
    status: value.status || (value.bibtex ? 'ready' : 'idle'),
    fields: { ...(value.fields || {}) },
    bibtex: typeof value.bibtex === 'string' ? value.bibtex : '',
  };
}

function escapeBibtex(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/([{}])/g, '\\$1')
    .replace(/%/g, '\\%')
    .replace(/&/g, '\\&')
    .replace(/#/g, '\\#');
}

export function createBibtexEntry(fields = {}) {
  const citeKey = String(fields.citeKey || fields.key || 'reference').trim().replace(/[^\w:-]+/g, '-');
  const type = String(fields.type || 'article').trim() || 'article';
  const venueField = type.toLowerCase() === 'inproceedings' ? 'booktitle' : 'journal';
  const ordered = [
    ['author', fields.author],
    ['title', fields.title],
    [venueField, fields[venueField] || fields.journal || fields.containerTitle || fields.booktitle],
    ['year', fields.year],
    ['volume', fields.volume],
    ['number', fields.number],
    ['pages', fields.pages],
    ['publisher', fields.publisher],
    ['doi', fields.doi],
    ['url', fields.url],
  ].filter(([, value]) => value !== undefined && value !== null && String(value).trim());
  return `@${type}{${citeKey},\n${ordered.map(([key, value]) => `  ${key} = {${escapeBibtex(value)}}`).join(',\n')}\n}`;
}

export function mergeBibtexEntries(entries = []) {
  return entries.map((entry) => String(entry || '').trim()).filter(Boolean).join('\r\n\r\n');
}

function citationValueForField(fields = {}, key) {
  if (key === 'journal') {
    return fields.journal || fields.containerTitle || fields.booktitle;
  }
  return fields[key];
}

function normalizeEnabledFields(enabledFields) {
  if (Array.isArray(enabledFields)) return new Set(enabledFields);
  if (enabledFields && typeof enabledFields === 'object') {
    return new Set(Object.entries(enabledFields).filter(([, enabled]) => enabled).map(([key]) => key));
  }
  return new Set(DEFAULT_CITATION_FIELD_ORDER);
}

function decorateCitationValue(key, value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (key === 'doi' && !/^doi\s*:/i.test(trimmed)) return `DOI: ${trimmed}`;
  return trimmed;
}

export function formatCitation(fields = {}, options = {}) {
  const order = Array.isArray(options.order) && options.order.length ? options.order : DEFAULT_CITATION_FIELD_ORDER;
  const enabledFields = normalizeEnabledFields(options.enabledFields);
  const separator = typeof options.separator === 'string' ? options.separator : '. ';

  return order
    .filter((key) => enabledFields.has(key))
    .map((key) => decorateCitationValue(key, citationValueForField(fields, key)))
    .filter(Boolean)
    .join(separator);
}

export function formatCitationEntries(entries = [], options = {}) {
  const entrySeparator = typeof options.entrySeparator === 'string' ? options.entrySeparator : '\r\n\r\n';
  return entries
    .map((fields) => formatCitation(fields, options))
    .filter(Boolean)
    .join(entrySeparator);
}

export function bibliographyForAttachment(attachment = {}) {
  const metadata = typeof attachment.metadata === 'string'
    ? (() => {
        try {
          return JSON.parse(attachment.metadata);
        } catch {
          return {};
        }
      })()
    : (attachment.metadata || {});
  return normalizeBibliography(metadata.bibliography || attachment.bibliography);
}

export function getTitleBasedAttachmentFileName(attachment = {}, title = '') {
  const normalizedTitle = String(title || '').replace(/\s+/g, ' ').trim();
  if (!normalizedTitle) return attachment.file_name || '';

  const extension = String(attachment.file_name || '').match(/\.[^.\\/]+$/)?.[0] || '';
  const safeTitle = normalizedTitle
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/[. ]+$/g, '')
    .trim();
  if (!safeTitle) return attachment.file_name || '';

  const maxBaseLength = Math.max(1, 240 - extension.length);
  return `${safeTitle.slice(0, maxBaseLength)}${extension}`;
}
