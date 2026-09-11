function normalizeTitle(value) {
  const title = Array.isArray(value) ? value[0] : value;
  return String(title || '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .match(/[\p{L}\p{N}]+/gu) || [];
}

function titleMatches(queryTitle, item = {}) {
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

function formatLookupError(error) {
  return error?.name === 'AbortError'
    ? '查询超时'
    : error?.message || '网络查询失败';
}

async function lookupBibliography({ doi, title } = {}, requestJson) {
  if (typeof requestJson !== 'function') {
    throw new TypeError('requestJson must be a function');
  }

  const cleanDoi = String(doi || '').trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '');
  const cleanTitle = String(title || '').trim();
  let lastError = null;

  if (cleanDoi) {
    try {
      const data = await requestJson(`https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`);
      const item = data?.message;
      if (item) return { success: true, source: 'Crossref', item };
    } catch (error) {
      lastError = error;
    }
  }

  if (!cleanTitle) {
    return { success: false, error: lastError ? formatLookupError(lastError) : '缺少 DOI 或标题' };
  }

  try {
    const crossrefUrl = new URL('https://api.crossref.org/works');
    crossrefUrl.searchParams.set('query.title', cleanTitle);
    crossrefUrl.searchParams.set('rows', '5');
    const data = await requestJson(crossrefUrl.toString());
    const item = data?.message?.items?.find((candidate) => titleMatches(cleanTitle, candidate));
    if (item) return { success: true, source: 'Crossref', item };
  } catch (error) {
    lastError = error;
  }

  try {
    const openAlexUrl = new URL('https://api.openalex.org/works');
    openAlexUrl.searchParams.set('search', cleanTitle);
    openAlexUrl.searchParams.set('per-page', '5');
    const data = await requestJson(openAlexUrl.toString());
    const item = data?.results?.find((candidate) => titleMatches(cleanTitle, candidate));
    if (item) return { success: true, source: 'OpenAlex', item };
    return { success: false, error: '未找到匹配文献' };
  } catch (error) {
    return { success: false, error: formatLookupError(error || lastError) };
  }
}

module.exports = { lookupBibliography, titleMatches };
