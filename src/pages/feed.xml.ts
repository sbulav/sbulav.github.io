import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { siteDescription, siteTitle } from '../config/site';
import { sortPostsByDate, getPostSlug, excerpt } from "../lib/utils";
import type { APIContext } from "astro";

export async function GET(context: APIContext) {
  const posts = sortPostsByDate(await getCollection("blog"));

  return rss({
    title: siteTitle,
    description: siteDescription,
    site: context.site!.toString(),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description || excerpt(post.body || "", 300),
      pubDate: post.data.date,
      link: `/${getPostSlug(post.id, post.data.categories)}/`,
      categories: post.data.tags,
    })),
    customData: `<language>en-us</language>`,
  });
}
