import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { getSiteConfig } from '../utils/data';

export async function GET(context: APIContext) {
  const site = getSiteConfig();
  const notes = (await getCollection('notes', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );

  return rss({
    title: `${site.name} — Circuit Design Notes`,
    description:
      'Technical notes on analog and mixed-signal integrated circuits, ADCs, LC-VCOs, PLL jitter modeling, and EDA workflows.',
    site: context.site ?? site.siteUrl,
    items: notes.map((note) => ({
      title: note.data.title,
      pubDate: note.data.date,
      description: note.data.summary,
      link: `/notes/${note.id}/`,
      categories: note.data.tags,
    })),
    customData: '<language>en-us</language>',
  });
}
