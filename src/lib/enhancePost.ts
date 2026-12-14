function addPermalink(heading: HTMLElement): void {
  const link = document.createElement('a');
  link.className = 'heading-link';
  link.href = `#${encodeURIComponent(heading.id)}`;
  link.setAttribute('aria-label', `Link to ${heading.textContent}`);
  heading.append(link);
}

function addCopyButton(pre: HTMLPreElement): void {
  const code = pre.querySelector('code');
  if (!code) return;

  const frame = document.createElement('div');
  frame.className = 'code-frame';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  button.setAttribute('aria-live', 'polite');

  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      button.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      selection?.selectAllChildren(code);
      button.textContent = 'Copy manually';
    }
    window.setTimeout(() => {
      button.disabled = false;
      button.textContent = 'Copy';
    }, 1800);
  });

  pre.replaceWith(frame);
  frame.append(button, pre);
}

export function enhancePost(post: HTMLElement): void {
  if (post.dataset.enhanced) return;
  post.dataset.enhanced = 'true';
  post.querySelectorAll<HTMLElement>('h2[id], h3[id], h4[id], h5[id], h6[id]').forEach(addPermalink);
  post.querySelectorAll<HTMLPreElement>('pre').forEach(addCopyButton);
}
