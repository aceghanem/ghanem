import type { PublicationEntry, SiteConfig } from './data';

function escapeBib(str: string): string {
  return str.replace(/[{}]/g, (m) => `\\${m}`);
}

/**
 * Generate a clean, IEEE-compatible BibTeX entry from structured publication data.
 */
export function generatePublicationBibtex(pub: PublicationEntry): string {
  const authors = pub.authors.join(' and ');
  const fields: Array<[string, string]> = [
    ['author', authors],
    ['title', `{${escapeBib(pub.title)}}`],
  ];

  let entryType = 'misc';
  if (pub.type === 'journal') {
    entryType = 'article';
    fields.push(['journal', pub.venue]);
    if (pub.volume) fields.push(['volume', pub.volume]);
    if (pub.number) fields.push(['number', pub.number]);
    if (pub.pages) fields.push(['pages', pub.pages]);
  } else if (pub.type === 'conference') {
    entryType = 'inproceedings';
    fields.push(['booktitle', pub.venue]);
    if (pub.pages) fields.push(['pages', pub.pages]);
  } else if (pub.type === 'thesis') {
    entryType = 'misc';
    fields.push(['howpublished', pub.venue]);
    if (pub.school) fields.push(['school', pub.school]);
    if (pub.location) fields.push(['address', pub.location]);
    if (pub.advisor) fields.push(['note', `Advisor: ${pub.advisor}`]);
  } else {
    entryType = 'misc';
    fields.push(['howpublished', pub.venue]);
  }

  if (pub.month) fields.push(['month', pub.month]);
  fields.push(['year', String(pub.year)]);
  if (pub.doi) fields.push(['doi', pub.doi]);
  if (pub.arxiv) fields.push(['eprint', pub.arxiv]);

  const body = fields
    .map(([k, v]) => `  ${k.padEnd(12)} = {${v}}`)
    .join(',\n');

  return `@${entryType}{${pub.id},\n${body}\n}`;
}

/**
 * Generate a copyable BibTeX citation snippet for a Technical Note.
 */
export function generateNoteBibtex(params: {
  slug: string;
  title: string;
  date: Date;
  citeKey?: string;
  site: SiteConfig;
}): string {
  const year = params.date.getUTCFullYear();
  const monthNames = [
    'Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June',
    'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.',
  ];
  const month = monthNames[params.date.getUTCMonth()];
  const key =
    params.citeKey ||
    `ghanem${year}_${params.slug.replace(/[^a-z0-9]+/gi, '_').slice(0, 24)}`;
  const url = `${params.site.siteUrl.replace(/\/$/, '')}/notes/${params.slug}/`;

  return [
    `@misc{${key},`,
    `  author       = {${params.site.name}},`,
    `  title        = {{${escapeBib(params.title)}}},`,
    `  howpublished = {Technical Note, ${params.site.university} ${params.site.departmentShort}},`,
    `  month        = {${month}},`,
    `  year         = {${year}},`,
    `  url          = {${url}}`,
    `}`,
  ].join('\n');
}

/**
 * Format author names cleanly in IEEE convention (A. Ghanem, B. Coauthor, and C. Last).
 */
export function formatAuthorList(authors: string[]): Array<{ name: string; isSelf: boolean; sep: string }> {
  return authors.map((name, index) => {
    const isSelf = /\bghanem\b/i.test(name);
    let sep = '';
    if (authors.length === 2 && index === 0) {
      sep = ' and ';
    } else if (authors.length > 2 && index === authors.length - 2) {
      sep = ', and ';
    } else if (index < authors.length - 1) {
      sep = ', ';
    }
    return { name, isSelf, sep };
  });
}
