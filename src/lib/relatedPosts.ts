import { getPostSlug } from './utils';
import type { CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'blog'>;
export interface RelatedPost {
  title: string;
  slug: string;
}

export function relatedPosts(current: Post, posts: Post[]): RelatedPost[] {
  const tags = new Set(current.data.tags.map(tag => tag.toLowerCase()));
  const categories = new Set(current.data.categories.map(category => category.toLowerCase()));

  // A specific topic match carries more weight than sharing a broad section.
  return posts
    .filter(post => post.id !== current.id)
    .map(({ id, data }) => ({
      slug: getPostSlug(id, data.categories),
      title: data.title,
      date: data.date.valueOf(),
      score: 2 * data.tags.filter(tag => tags.has(tag.toLowerCase())).length
        + data.categories.filter(category => categories.has(category.toLowerCase())).length,
    }))
    .filter(post => post.score > 0)
    .sort((a, b) => b.score - a.score || b.date - a.date || a.slug.localeCompare(b.slug))
    .slice(0, 3)
    .map(({ title, slug }) => ({ title, slug }));
}
