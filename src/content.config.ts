import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    /** 不带首尾斜线的路由，如 guide/import */
    route: z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/),
    title: z.string().min(8).max(40),
    h1: z.string().min(4).max(40),
    description: z.string().min(40).max(130),
    summary: z.string().min(10).max(80),
    section: z.enum(['guide', 'help', 'research', 'devices', 'prices', 'subscriptions', 'compare', 'safety', 'download', 'buy', 'nodes', 'protocols']),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    related: z.array(z.string()).min(2).max(6),
    sources: z
      .array(
        z.object({
          label: z.string(),
          type: z.enum(['official', 'third-party', 'user-data', 'editorial']),
          url: z.string().url().optional(),
        }),
      )
      .min(1),
  }),
});

export const collections = { articles };
