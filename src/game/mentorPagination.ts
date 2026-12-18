export const DEFAULT_MENTOR_PAGE_CHARS = 115;

export function paginateMentorText(
  rawText: string,
  maxCharsPerPage = DEFAULT_MENTOR_PAGE_CHARS,
): string[] {
  const normalized = rawText.trim().replace(/\s+/g, ' ');
  if (!normalized) return [];
  if (normalized.length <= maxCharsPerPage) return [normalized];

  const words = normalized.split(' ');
  const pages: string[] = [];
  let current = '';

  for (const word of words) {
    if (word.length > maxCharsPerPage) {
      if (current) {
        pages.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += maxCharsPerPage) {
        pages.push(word.slice(i, i + maxCharsPerPage));
      }
      continue;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerPage) {
      current = candidate;
    } else {
      pages.push(current);
      current = word;
    }
  }

  if (current) {
    pages.push(current);
  }

  return pages;
}
