const ATTRIBUTE_ESCAPE_MAP = {
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
  '>': '&gt;',
};

const TEXT_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
};

export function escapeHtmlText(value = '') {
  return String(value).replace(/[&<>]/g, (char) => TEXT_ESCAPE_MAP[char]);
}

export function escapeHtmlAttribute(value = '') {
  return String(value).replace(/[&"<>]/g, (char) => ATTRIBUTE_ESCAPE_MAP[char]);
}

export function getAttachmentDisplayName(attachment = {}) {
  const metadata =
    typeof attachment.metadata === 'string'
      ? (() => {
          try {
            return JSON.parse(attachment.metadata);
          } catch {
            return {};
          }
        })()
      : attachment.metadata || {};

  return (
    metadata.bibliography?.fields?.title ||
    metadata.title ||
    attachment.content_name ||
    attachment.title ||
    attachment.file_name ||
    'attachment'
  );
}

export function getAttachmentReferenceNumber(attachments = [], attachment = {}) {
  const index = attachments.findIndex(
    (item) => String(item.id) === String(attachment.id)
  );
  return index >= 0 ? index + 1 : attachments.length + 1;
}

export function formatAttachmentReferenceLabel(attachments = [], attachment = {}) {
  return `[${getAttachmentReferenceNumber(attachments, attachment)}] ${getAttachmentDisplayName(attachment)}`;
}

export function createAttachmentReferenceLink(attachments = [], attachment = {}) {
  const label = formatAttachmentReferenceLabel(attachments, attachment);
  return `<a href="#" class="attachment-link" data-attachment-id="${escapeHtmlAttribute(
    attachment.id ?? ''
  )}" data-file-path="${escapeHtmlAttribute(
    attachment.file_path ?? ''
  )}">${escapeHtmlText(label)}</a>`;
}
