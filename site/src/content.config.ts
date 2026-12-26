import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const stories = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/stories' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    summary: z.string(),
    author: z.string(),
    region: z.string(),
    country: z.string(),
    location: z.string(),
    story_type: z.string(),
    reporting_label: z.enum(['ON THE GROUND', 'LOCAL CORRESPONDENT', 'RESEARCH DESK']).default('RESEARCH DESK'),
    status: z.enum(['idea', 'draft', 'in_review', 'audit_passed', 'awaiting_approval', 'approved', 'scheduled', 'published']),
    source_urls: z.array(z.string().url()).default([]),
    fact_checked_on: z.string().nullable().default(null),
    media_rights: z.string().default('not_collected'),
    disclosure: z.string().default('none'),
    alt_text: z.string().default(''),
    image: z.string().optional(),
  }),
});

export const collections = { stories };
