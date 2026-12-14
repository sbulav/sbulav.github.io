import Fuse from 'fuse.js';

export interface SearchPost {
  title: string;
  href: string;
  tags: string[];
  categories: string[];
  date: string;
  text: string;
}

async function loadIndex() {
  const response = await fetch('/search.json');
  if (!response.ok) throw new Error(`Search index returned HTTP ${response.status}`);
  const posts: SearchPost[] = await response.json();
  const fuse = new Fuse(posts, {
    keys: [
      { name: 'title', weight: 0.6 },
      { name: 'tags', weight: 0.3 },
      { name: 'categories', weight: 0.1 },
    ],
    threshold: 0.4,
    includeScore: true,
  });
  return { posts, fuse };
}

let index: ReturnType<typeof loadIndex> | undefined;

export async function searchPosts(query: string): Promise<SearchPost[]> {
  index ??= loadIndex().catch((error) => {
    index = undefined;
    throw error;
  });
  const { posts, fuse } = await index;
  if (!query) return posts;

  // Rank close metadata matches first, then literal phrases anywhere in a post.
  // Avoid fuzzy matching long bodies, especially for short shell flags.
  const matches = fuse.search(query, { limit: 10 });
  const results = new Set<SearchPost>();
  for (const { item, score } of matches) {
    if (score !== undefined && score < 0.25) results.add(item);
  }
  for (const post of posts) {
    if (post.text.includes(query)) results.add(post);
  }
  for (const { item } of matches) results.add(item);
  return [...results].slice(0, 10);
}
