import { getCollection } from 'astro:content';
import { getPublicationsData, getResearchData } from '../utils/data';

export interface StaticSearchDoc {
  url: string;
  title: string;
  section: string;
  excerpt: string;
  searchText: string;
}

export async function GET() {
  const { designs, experience } = getResearchData();
  const { entries: pubs } = getPublicationsData();
  const notes = (await getCollection('notes', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime()
  );

  const docs: StaticSearchDoc[] = [];

  for (const note of notes) {
    docs.push({
      url: `/notes/${note.id}/`,
      title: note.data.title,
      section: 'Technical Note',
      excerpt: note.data.summary,
      searchText: `${note.data.title} ${note.data.summary} ${note.data.tags.join(' ')} ${(note.body || '').slice(0, 1800)}`.toLowerCase(),
    });
  }

  for (const d of designs) {
    const specText = d.specs.map((s) => `${s.label} ${s.value}`).join(' ');
    docs.push({
      url: '/research/#designs',
      title: `${d.code} — ${d.title}`,
      section: 'IC Design',
      excerpt: `${d.process} · ${d.keyMetric} · ${d.power} (${d.period})`,
      searchText: `${d.code} ${d.title} ${d.area} ${d.process} ${d.keyMetric} ${d.power} ${specText} ${d.notes.join(' ')}`.toLowerCase(),
    });
  }

  for (const exp of experience) {
    docs.push({
      url: '/research/#experience',
      title: `${exp.role} — ${exp.organization}`,
      section: 'Experience',
      excerpt: `${exp.period} · ${exp.location} · ${exp.highlights[0] || ''}`,
      searchText: `${exp.role} ${exp.organization} ${exp.location} ${exp.advisor || ''} ${exp.highlights.join(' ')}`.toLowerCase(),
    });
  }

  for (const p of pubs) {
    docs.push({
      url: '/research/#publications',
      title: p.title,
      section: 'Publication',
      excerpt: `${p.authors.join(', ')} — ${p.venue} (${p.year})`,
      searchText: `${p.title} ${p.authors.join(' ')} ${p.venue} ${p.year} ${p.abstract || ''}`.toLowerCase(),
    });
  }

  return new Response(JSON.stringify(docs), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}
