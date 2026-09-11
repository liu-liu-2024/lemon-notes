import { describe, expect, it, vi } from 'vitest';
import { lookupBibliography } from './bibliographyLookup.cjs';

describe('bibliographyLookup', () => {
  it('queries Crossref by an extracted PDF title before OpenAlex', async () => {
    const item = {
      title: ['Learning Language-guided Adaptive Hyper-modality Representation for Multimodal Sentiment Analysis'],
      DOI: '10.18653/v1/2023.emnlp-main.49',
    };
    const requestJson = vi.fn().mockResolvedValue({ message: { items: [item] } });

    const result = await lookupBibliography(
      { title: item.title[0] },
      requestJson
    );

    expect(result).toEqual({ success: true, source: 'Crossref', item });
    expect(requestJson).toHaveBeenCalledTimes(1);
    expect(requestJson.mock.calls[0][0]).toContain('api.crossref.org/works?query.title=');
  });

  it('falls back to OpenAlex when Crossref has no matching title', async () => {
    const openAlexItem = {
      display_name: 'A locally extracted paper title',
      publication_year: 2024,
    };
    const requestJson = vi.fn()
      .mockResolvedValueOnce({ message: { items: [] } })
      .mockResolvedValueOnce({ results: [openAlexItem] });

    const result = await lookupBibliography(
      { title: 'A locally extracted paper title' },
      requestJson
    );

    expect(result).toEqual({ success: true, source: 'OpenAlex', item: openAlexItem });
    expect(requestJson).toHaveBeenCalledTimes(2);
    expect(requestJson.mock.calls[1][0]).toContain('api.openalex.org/works?search=');
  });

  it('falls back to title lookup when a DOI request fails', async () => {
    const item = { title: ['Recovered title'], DOI: '10.1000/recovered' };
    const requestJson = vi.fn()
      .mockRejectedValueOnce(new Error('HTTP 404'))
      .mockResolvedValueOnce({ message: { items: [item] } });

    const result = await lookupBibliography(
      { doi: '10.1000/missing', title: 'Recovered title' },
      requestJson
    );

    expect(result).toEqual({ success: true, source: 'Crossref', item });
    expect(requestJson).toHaveBeenCalledTimes(2);
  });
});
