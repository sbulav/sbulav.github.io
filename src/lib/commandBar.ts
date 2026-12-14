import { getCommands, linkChoice, setShortcuts, toggleShortcuts } from './blogCommands';
import type { Choice } from './blogCommands';

export function initCommandBar(signal: AbortSignal): void {
  const root = document.documentElement;
  const wrapper = document.getElementById('command-bar-wrapper')!;
  const input = document.querySelector<HTMLInputElement>('#command-input')!;
  const results = document.getElementById('command-results')!;
  const mode = document.getElementById('command-mode')!;
  const status = document.getElementById('command-status')!;
  const tags: string[] = JSON.parse(wrapper.dataset.tags ?? '[]');
  const commands = getCommands(tags, show, close);
  let choices: Choice[] = [];
  let selected = 0;
  let revision = 0;
  let pending: Promise<void> | undefined;
  let opener: HTMLElement | null = null;

  try {
    setShortcuts(localStorage.getItem('shortcuts') !== 'off');
  } catch {
    setShortcuts(true);
  }

  function close(): void {
    revision++;
    input.value = '';
    mode.textContent = ':';
    input.blur();
    wrapper.removeAttribute('data-open');
    wrapper.setAttribute('data-closed', '');
    render([]);
    opener?.focus({ preventScroll: true });
    opener = null;
  }

  function show(items: Choice[], message: string): void {
    if (signal.aborted) return;
    wrapper.removeAttribute('data-closed');
    wrapper.setAttribute('data-open', '');
    input.focus({ preventScroll: true });
    render(items, message);
  }

  function open(prefix: string): void {
    if (
      document.activeElement instanceof HTMLElement &&
      !wrapper.contains(document.activeElement)
    ) {
      opener = document.activeElement;
    }
    input.value = prefix;
    show([], '');
    update();
  }

  function select(index: number): void {
    results.children[selected]?.setAttribute('aria-selected', 'false');
    selected = index;
    const item = results.children[index];
    if (!item) return;
    item.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', item.id);
    item.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  function run(index: number): void {
    const choice = choices[index];
    if (!choice) return;
    close();
    choice.run();
  }

  function render(items: Choice[], message = ''): void {
    choices = items;
    status.textContent = message;
    input.setAttribute('aria-expanded', String(items.length > 0));
    input.removeAttribute('aria-activedescendant');
    results.replaceChildren();
    items.forEach(({ label, detail }, index) => {
      const row = document.createElement('div');
      row.id = `command-option-${index}`;
      row.setAttribute('role', 'option');
      row.className =
        'flex flex-col gap-1 rounded px-2 py-2 text-sm cursor-pointer hover:bg-bg-tertiary sm:flex-row sm:items-center sm:justify-between sm:gap-4';
      const text = document.createElement('span');
      text.className = 'wrap-anywhere text-fg';
      text.textContent = label;
      row.append(text);
      if (detail) {
        const description = document.createElement('span');
        description.className = 'text-xs text-fg-muted sm:shrink-0';
        description.textContent = detail;
        row.append(description);
      }
      row.addEventListener('click', () => run(index));
      results.append(row);
    });
    select(0);
  }

  async function search(query: string, request: number): Promise<void> {
    try {
      const { searchPosts } = await import('./postSearch');
      const posts = await searchPosts(query);
      if (signal.aborted || revision !== request) return;
      render(
        posts.map((post) => linkChoice(post.title, post.href, post.date)),
        posts.length ? '' : 'No matching posts'
      );
    } catch {
      if (revision === request && !signal.aborted) render([], 'Search unavailable. Try again.');
    }
  }

  function update(): void {
    revision++;
    pending = undefined;
    const value = input.value.trimStart().replace(/\s+/g, ' ').toLowerCase();
    mode.textContent = value.startsWith(':') ? '/' : ':';
    if (value.startsWith(':')) {
      const matches = commands.filter(
        (command) =>
          command.label.startsWith(value) &&
          (!command.label.startsWith(':tag ') || value.startsWith(':tag '))
      );
      const exact = matches.findIndex((command) => command.label === value);
      if (exact > 0) matches.unshift(...matches.splice(exact, 1));
      render(matches, matches.length ? '' : 'Unknown command. Try :help');
      return;
    }
    const query = value.replace(/^\//, '').trim();
    if (!query) return render([], 'Search titles, tags, article text and code');
    render([], 'Searching…');
    pending = search(query, revision);
  }

  mode.addEventListener('click', () => open(input.value.startsWith(':') ? '/' : ':'), { signal });
  input.addEventListener('focus', () => wrapper.setAttribute('data-open', ''), { signal });
  input.addEventListener('input', update, { signal });
  input.addEventListener(
    'keydown',
    async (event) => {
      if (event.isComposing) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        const request = revision;
        if (pending) await pending;
        if (revision === request && !signal.aborted) run(selected);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        select(
          Math.max(0, Math.min(choices.length - 1, selected + (event.key === 'ArrowDown' ? 1 : -1)))
        );
      } else if (event.key === 'Tab' && !event.shiftKey && input.value.startsWith(':')) {
        const match = choices[selected]?.label;
        if (match && input.value !== match) {
          event.preventDefault();
          input.value = match;
          update();
        }
      }
    },
    { signal }
  );

  document.getElementById('command-close')?.addEventListener('click', close, { signal });
  document.getElementById('zen-exit')?.addEventListener(
    'click',
    () => {
      root.classList.remove('zen-mode');
    },
    { signal }
  );
  document.addEventListener('commandbar:open', () => open('/'), { signal });
  document.querySelectorAll<HTMLElement>('[data-command-open]').forEach((button) => {
    button.addEventListener('click', () => open(button.dataset.commandOpen!), { signal });
  });
  document.querySelectorAll('[data-shortcuts-toggle]').forEach((button) => {
    button.addEventListener('click', toggleShortcuts, { signal });
  });
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (wrapper.hasAttribute('data-open') && !wrapper.contains(event.target as Node)) close();
    },
    { signal }
  );

  let lastG = -Infinity;
  document.addEventListener(
    'keydown',
    (event) => {
      const target = event.target as HTMLElement;
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        document.querySelector('dialog[open]')
      )
        return;
      if (event.key === 'Escape') {
        if (wrapper.hasAttribute('data-open') || wrapper.contains(target)) close();
        else root.classList.remove('zen-mode');
        return;
      }
      if (
        root.dataset.shortcuts === 'off' ||
        target.isContentEditable ||
        target.closest('input, textarea, select, video, audio, [role="textbox"]')
      )
        return;
      const now = performance.now();
      const previousG = lastG;
      lastG = -Infinity;
      switch (event.key) {
        case '/':
        case ':':
          open(event.key);
          break;
        case 'j':
        case 'k':
          window.scrollBy(0, event.key === 'j' ? 80 : -80);
          break;
        case 'G':
          window.scrollTo(0, root.scrollHeight);
          break;
        case 'g':
          if (now - previousG < 650) window.scrollTo(0, 0);
          else lastG = now;
          break;
        default:
          return;
      }
      event.preventDefault();
    },
    { signal }
  );
}
