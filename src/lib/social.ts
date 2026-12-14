export function getOgImageUrl(postId: string): string {
  return new URL(`/og/${postId}.png`, import.meta.env.SITE).href;
}
