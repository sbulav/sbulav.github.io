/**
 * Rehype plugin: the post layout renders the title as the page's only <h1>,
 * so posts that use `#` headings in the body get every heading shifted down
 * one level (h1 -> h2, h2 -> h3, ...). Posts that start at `##` are untouched.
 */

interface HastNode {
  type: string;
  tagName?: string;
  children?: HastNode[];
}

const HEADING = /^h([1-6])$/;

function collectHeadings(node: HastNode, found: HastNode[]): HastNode[] {
  if (node.type === "element" && node.tagName && HEADING.test(node.tagName)) {
    found.push(node);
  }
  for (const child of node.children ?? []) collectHeadings(child, found);
  return found;
}

export default function rehypeDemoteHeadings() {
  return (tree: HastNode): void => {
    const headings = collectHeadings(tree, []);
    if (!headings.some((h) => h.tagName === "h1")) return;

    for (const heading of headings) {
      const level = Number(heading.tagName!.slice(1));
      heading.tagName = `h${Math.min(level + 1, 6)}`;
    }
  };
}
