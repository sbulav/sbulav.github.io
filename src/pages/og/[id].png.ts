import { getCollection } from 'astro:content';
import sharp from 'sharp';
import { author, siteTitle } from '../../config/site';
import { formatDate } from '../../lib/utils';
import type { CollectionEntry } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';

export const getStaticPaths = (async () => {
  const posts = await getCollection('blog');
  return posts.map(({ id, data }) => ({ params: { id }, props: { data } }));
}) satisfies GetStaticPaths;

function escapeXml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function wrapTitle(title: string, width: number): string[] {
  const lines: string[] = [];
  let rest = title.trim();
  while (rest.length > width) {
    const space = rest.lastIndexOf(' ', width);
    const end = space > 0 ? space : width;
    lines.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  return [...lines, rest];
}

export const GET: APIRoute = async ({ props }) => {
  const data: CollectionEntry<'blog'>['data'] = props.data;
  const path = data.categories.map(c => c.toLowerCase()).join('/');
  let size = 64;
  let lines = wrapTitle(data.title, 26);
  while (lines.length > 4) {
    size -= 4;
    lines = wrapTitle(data.title, Math.floor(1660 / size));
  }
  const heading = lines.map((line, i) => {
    const y = 333 + (i - (lines.length - 1) / 2) * size * 1.24;
    return `<text x="74" y="${y}">${escapeXml(line)}</text>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#0a0a0a"/>
    <path d="M75 132H1125 M75 496H1125" stroke="#363636" stroke-width="2"/>
    <g font-family="monospace" font-size="29" fill="#e8e8e8">
      <text x="74" y="88" fill="#00d084">~/blog/${escapeXml(path)}<tspan dx="18" fill="#999">$</tspan><tspan dx="18">cat</tspan></text>
      <text x="1125" y="88" text-anchor="end" fill="#39c5cf">${formatDate(data.date)}</text>
      <g font-size="${size}" font-weight="bold">${heading}</g>
      <text x="74" y="564" fill="#00d084" font-weight="bold">${escapeXml(siteTitle)}</text>
      <text x="1125" y="564" text-anchor="end">${escapeXml(author.name)}</text>
    </g>
  </svg>`;
  const image = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png' } });
};
