import { getCollection } from 'astro:content';
import { formatDate, getPostSlug, sortPostsByDate } from '../lib/utils';
import type { SearchPost } from '../lib/postSearch';

export async function GET(): Promise<Response> {
  const posts = sortPostsByDate(await getCollection('blog'));
  const index: SearchPost[] = posts.map(({ id, data, body }) => ({
    title: data.title,
    href: `/${getPostSlug(id, data.categories)}/`,
    tags: data.tags,
    categories: data.categories,
    date: formatDate(data.date),
    // Keep commands, configuration keys and error messages inside code blocks.
    text: (body ?? '').replace(/`/g, '').replace(/\s+/g, ' ').toLowerCase(),
  }));

  return Response.json(index);
}
