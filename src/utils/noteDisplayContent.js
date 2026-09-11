import {
  createAttachmentReferenceLink,
  formatAttachmentReferenceLabel,
} from './attachmentReferences';

export const LARGE_NOTE_CONTENT_THRESHOLD = 120000;
const ATTACHMENT_LINK_PATTERN = /class=["'][^"']*\battachment-link\b[^"']*["']/i;
const LEGACY_ATTACHMENT_IMAGE_PATTERN =
  /<img\b[^>]*\bsrc=(["'])lemon:\/\/img\/[^"']+\1[^>]*>/gi;
const LEGACY_ATTACHMENT_ICON_PATTERN =
  /<p>\s*(?:<span[^>]*>)?\s*(?:\u{1F4D5}|\u{1F4CE}|\u{1F4C4})(?:\s*[^<]*)?(?:<\/span>)?\s*<\/p>/giu;

export function isLargeNoteContent(content = '') {
  return String(content || '').length > LARGE_NOTE_CONTENT_THRESHOLD;
}

function getNoteAttachments(note, attachments = []) {
  return (attachments || []).filter(
    (attachment) => String(attachment.note_id) === String(note.id)
  );
}

function createAttachmentLinks(noteAttachments) {
  return noteAttachments
    .map((attachment) => `<p class="attachment-reference">${createAttachmentReferenceLink(noteAttachments, attachment)}</p>`)
    .join('');
}

function hasAttachmentLinks(content = '') {
  return ATTACHMENT_LINK_PATTERN.test(String(content || ''));
}

function normalizeAttachmentLinkLabels(content, noteAttachments) {
  if (!hasAttachmentLinks(content) || !noteAttachments.length) return content;

  const document = new window.DOMParser().parseFromString(String(content || ''), 'text/html');
  let changed = false;

  document.querySelectorAll('a.attachment-link').forEach((link) => {
    const attachmentId = link.getAttribute('data-attachment-id');
    const attachment = noteAttachments.find(
      (item) => String(item.id) === String(attachmentId)
    );
    if (!attachment) return;

    const label = formatAttachmentReferenceLabel(noteAttachments, attachment);
    if (link.textContent !== label) {
      link.textContent = label;
      changed = true;
    }
    const paragraph = link.closest('p');
    if (paragraph && !paragraph.classList.contains('attachment-reference')) {
      paragraph.classList.add('attachment-reference');
      changed = true;
    }
  });

  document.querySelectorAll('p').forEach((paragraph) => {
    const childNodes = [...paragraph.childNodes];
    const attachmentLinks = childNodes.filter(
      (node) =>
        node.nodeType === 1 && node.matches('a.attachment-link')
    );
    const containsOnlyAttachmentReferences =
      attachmentLinks.length > 1 &&
      childNodes.every((node) => {
        if (node.nodeType === 3) return !node.textContent.trim();
        return (
          node.nodeType === 1 &&
          (node.matches('a.attachment-link') || node.matches('br'))
        );
      });

    if (!containsOnlyAttachmentReferences) return;

    const replacementParagraphs = attachmentLinks.map((link) => {
      const replacement = document.createElement('p');
      replacement.className = 'attachment-reference';
      replacement.appendChild(link.cloneNode(true));
      return replacement;
    });

    paragraph.replaceWith(...replacementParagraphs);
    changed = true;
  });

  return changed ? document.body.innerHTML : content;
}

function reorderAttachmentLinks(content, noteAttachments) {
  if (!hasAttachmentLinks(content) || noteAttachments.length < 2) return content;

  const document = new window.DOMParser().parseFromString(String(content || ''), 'text/html');
  const orderById = new Map(
    noteAttachments.map((attachment, index) => [String(attachment.id), index])
  );
  const links = [...document.querySelectorAll('a.attachment-link')].filter((link) =>
    orderById.has(String(link.getAttribute('data-attachment-id')))
  );

  if (links.length < 2) return content;

  const orderedLinks = [...links].sort(
    (left, right) =>
      orderById.get(String(left.getAttribute('data-attachment-id'))) -
      orderById.get(String(right.getAttribute('data-attachment-id')))
  );

  links.forEach((link, index) => {
    link.replaceWith(orderedLinks[index].cloneNode(true));
  });

  return document.body.innerHTML;
}

function hasLegacyAttachmentImages(content = '') {
  LEGACY_ATTACHMENT_IMAGE_PATTERN.lastIndex = 0;
  return LEGACY_ATTACHMENT_IMAGE_PATTERN.test(String(content || ''));
}

function hasLegacyAttachmentIcons(content = '') {
  LEGACY_ATTACHMENT_ICON_PATTERN.lastIndex = 0;
  return LEGACY_ATTACHMENT_ICON_PATTERN.test(String(content || ''));
}

function stripLegacyAttachmentImages(content = '') {
  LEGACY_ATTACHMENT_IMAGE_PATTERN.lastIndex = 0;
  return String(content || '')
    .replace(LEGACY_ATTACHMENT_IMAGE_PATTERN, '')
    .replace(/<p>\s*<\/p>/gi, '');
}

function stripLegacyAttachmentIcons(content = '') {
  LEGACY_ATTACHMENT_ICON_PATTERN.lastIndex = 0;
  return String(content || '')
    .replace(LEGACY_ATTACHMENT_ICON_PATTERN, '')
    .replace(/<p>\s*<\/p>/gi, '');
}

export function createEditorContentForNote(note, attachments = []) {
  if (!note) return '';
  const content = note.content || '';
  const noteAttachments = getNoteAttachments(note, attachments);
  const normalizedContent = normalizeAttachmentLinkLabels(content, noteAttachments);
  const reorderedContent = reorderAttachmentLinks(normalizedContent, noteAttachments);

  if (!isLargeNoteContent(content)) {
    const hasLegacyMarkers =
      hasLegacyAttachmentImages(normalizedContent) || hasLegacyAttachmentIcons(normalizedContent);

    if (!noteAttachments.length || hasAttachmentLinks(reorderedContent) || !hasLegacyMarkers) {
      return reorderedContent;
    }

    const remainingContent = stripLegacyAttachmentIcons(
      stripLegacyAttachmentImages(normalizedContent)
    );
    return `${remainingContent}<p>历史附件图片已折叠为附件引用。</p>${createAttachmentLinks(noteAttachments)}`;
  }

  if (!noteAttachments.length) {
    return '<p>历史附件正文已折叠，正在加载附件链接。</p>';
  }

  const links = noteAttachments
    .map((attachment) => `<p class="attachment-reference">${createAttachmentReferenceLink(noteAttachments, attachment)}</p>`)
    .join('');

  return `<p>历史附件正文已折叠为附件引用。</p>${links}`;
}
