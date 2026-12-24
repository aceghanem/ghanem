import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

export interface ProfileLink {
  id: string;
  label: string;
  handle: string;
  url: string;
}

export interface ResearchArea {
  index: string;
  tag: string;
  title: string;
  summary: string;
  icon: 'adc' | 'vco' | 'afe';
}

export interface EducationEntry {
  degree: string;
  institution: string;
  location: string;
  period: string;
  detail: string;
}

export interface HonorEntry {
  title: string;
  period: string;
  detail: string;
}

export interface SiteConfig {
  name: string;
  shortName: string;
  alternateNames: string[];
  role: string;
  shortRole: string;
  department: string;
  departmentShort: string;
  university: string;
  universityUrl: string;
  location: string;
  officeAddress: string;
  advisor: {
    name: string;
    group: string;
    url: string;
  };
  bio: string;
  seoDescription: string;
  siteUrl: string;
  cvPath: string;
  email: {
    user: string;
    domain: string;
  };
  promotePublicationsNav: boolean;
  availability: {
    enabled: boolean;
    label: string;
    detail: string;
  };
  profiles: ProfileLink[];
  researchAreas: ResearchArea[];
  education: EducationEntry[];
  honors: HonorEntry[];
  skills: {
    eda: string[];
    hdlAndCode: string[];
    languages: string[];
  };
  knowsAbout: string[];
}

export interface NewsItem {
  date: string;
  tag: string;
  text: string;
  href?: string;
}

export interface ExperienceEntry {
  role: string;
  organization: string;
  location: string;
  period: string;
  advisor?: string;
  highlights: string[];
}

export interface DesignSpec {
  label: string;
  value: string;
}

export interface DesignEntry {
  code: string;
  title: string;
  area: 'converters' | 'clocking' | 'analog';
  process: string;
  keyMetric: string;
  power: string;
  period: string;
  status: string;
  featured: boolean;
  specs: DesignSpec[];
  notes: string[];
}

export interface PublicationEntry {
  id: string;
  type: 'journal' | 'conference' | 'preprint' | 'thesis';
  featured?: boolean;
  title: string;
  authors: string[];
  venue: string;
  venueShort: string;
  year: number;
  month?: string;
  volume?: string;
  number?: string;
  pages?: string;
  school?: string;
  location?: string;
  advisor?: string;
  doi?: string;
  pdf?: string;
  arxiv?: string;
  slides?: string;
  abstract?: string;
}

export interface CourseMaterial {
  label: string;
  href: string;
}

export interface CourseEntry {
  term: string;
  code: string;
  title: string;
  role: string;
  officeHours?: string;
  materials?: CourseMaterial[];
}

function loadYaml<T>(filename: string): T {
  const fullPath = resolve(process.cwd(), 'src', 'data', filename);
  const raw = readFileSync(fullPath, 'utf8');
  return parse(raw) as T;
}

export function getSiteConfig(): SiteConfig {
  return loadYaml<SiteConfig>('site.yaml');
}

export function getActiveProfiles(site: SiteConfig): ProfileLink[] {
  return (site.profiles || []).filter((p) => Boolean(p.url && p.url.trim().length > 0));
}

export function getNews(): NewsItem[] {
  const data = loadYaml<{ items?: NewsItem[] }>('news.yaml');
  return data?.items ?? [];
}

export function getResearchData(): {
  experience: ExperienceEntry[];
  designs: DesignEntry[];
} {
  const data = loadYaml<{
    experience?: ExperienceEntry[];
    designs?: DesignEntry[];
  }>('designs.yaml');
  return {
    experience: data?.experience ?? [],
    designs: data?.designs ?? [],
  };
}

export function getPublicationsData(): {
  inPreparationNote: string;
  entries: PublicationEntry[];
} {
  const data = loadYaml<{
    inPreparationNote?: string;
    entries?: PublicationEntry[];
  }>('publications.yaml');
  return {
    inPreparationNote: data?.inPreparationNote ?? '',
    entries: data?.entries ?? [],
  };
}

export function getCourses(): CourseEntry[] {
  const data = loadYaml<{ courses?: CourseEntry[] }>('courses.yaml');
  return data?.courses ?? [];
}
