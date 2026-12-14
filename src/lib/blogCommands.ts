import { navigate } from 'astro:transitions/client';
import { author } from '../config/site';
import { themes } from './themes';
import { slugify } from './utils';

export interface Choice {
  label: string;
  detail?: string;
  run: () => void;
}

export function linkChoice(label: string, href: string, detail?: string): Choice {
  return {
    label,
    detail,
    run: () => {
      if (href.startsWith('https:') || href === '/feed.xml' || href === '/calico-visualiser/') {
        window.location.assign(href);
      } else {
        void navigate(href);
      }
    },
  };
}

export function setShortcuts(enabled: boolean): void {
  const value = enabled ? 'on' : 'off';
  document.documentElement.dataset.shortcuts = value;
  document.querySelectorAll('[data-shortcuts-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(enabled));
    button.textContent = `Shortcuts ${value}`;
  });
}

export function toggleShortcuts(): void {
  setShortcuts(document.documentElement.dataset.shortcuts === 'off');
  try {
    localStorage.setItem('shortcuts', document.documentElement.dataset.shortcuts!);
  } catch {
    // The preference still applies to this page when storage is disabled.
  }
}

export function getCommands(
  tags: string[],
  show: (choices: Choice[], message: string) => void,
  close: () => void
): Choice[] {
  const article = document.querySelector<HTMLElement>('article[data-source-url]');
  const choices: Choice[] = [
    {
      label: ':help',
      detail: 'Commands and shortcuts',
      run: () =>
        show(
          choices.slice(
            1,
            choices.findIndex((choice) => choice.label.startsWith(':tag '))
          ),
          '/ search · ↑↓ select · Tab complete · Esc close · j/k scroll · gg/G top/bottom'
        ),
    },
    {
      label: ':theme',
      detail: 'Preview color schemes',
      run: () => {
        document.dispatchEvent(new CustomEvent('theme:open'));
      },
    },
    {
      label: ':random',
      detail: 'Open a random post',
      run: async () => {
        try {
          const { searchPosts } = await import('./postSearch');
          const posts = (await searchPosts('')).filter((post) => post.href !== location.pathname);
          if (posts.length) await navigate(posts[Math.floor(Math.random() * posts.length)].href);
          else show([], 'No other posts available');
        } catch {
          show([], 'Could not load posts. Try again.');
        }
      },
    },
    {
      label: ':zen',
      detail: 'Toggle distraction-free reading',
      run: () => {
        document.documentElement.classList.toggle('zen-mode');
      },
    },
    {
      label: ':copy',
      detail: 'Copy the current URL',
      run: async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          show([], 'URL copied');
        } catch {
          show([], 'Clipboard unavailable. Copy the address from your browser.');
        }
      },
    },
    {
      label: ':shortcuts',
      detail: 'Toggle keyboard shortcuts',
      run: () => {
        toggleShortcuts();
        show([], `Keyboard shortcuts ${document.documentElement.dataset.shortcuts}`);
      },
    },
    linkChoice(':github', author.github, 'GitHub profile'),
    linkChoice(':home', '/', 'Home'),
    linkChoice(':recent', '/posts/', 'All posts'),
    linkChoice(':tags', '/tags/', 'All tags'),
    linkChoice(':tag', '/tags/', 'Browse a tag, e.g. :tag nix'),
    linkChoice(':categories', '/categories/', 'Categories'),
    linkChoice(':about', '/about/', 'About'),
    linkChoice(':cnp', '/calico-visualiser/', 'Calico Network Policy Visualiser'),
    linkChoice(':rss', '/feed.xml', 'RSS feed'),
    { label: ':q', detail: 'Hide the command bar', run: close },
    linkChoice(':cat', '/categories/', 'Categories'),
    linkChoice(':blog', '/posts/', 'All posts'),
    { label: ':quit', detail: 'Hide the command bar', run: close },
  ];

  if (article) {
    choices.splice(
      2,
      0,
      {
        label: ':toc',
        detail: 'Jump to a heading',
        run: () => {
          const headings = article.querySelectorAll<HTMLElement>('.prose :is(h2,h3)[id]');
          const sections = Array.from(headings, (heading) => ({
            label: heading.textContent?.trim() || heading.id,
            run: () => {
              location.hash = heading.id;
            },
          }));
          show(sections, sections.length ? 'Jump to section' : 'No sections in this article');
        },
      },
      linkChoice(':source', article.dataset.sourceUrl!, 'View Markdown on GitHub')
    );
  }

  for (const { id, label } of [...themes, { id: 'terminal', label: 'Terminal' }]) {
    choices.push({
      label: `:theme ${id}`,
      detail: label,
      run: () => {
        document.dispatchEvent(
          new CustomEvent('theme:set', {
            detail: id === 'terminal' ? 'dark' : id,
          })
        );
      },
    });
  }
  for (const tag of tags) {
    choices.push(linkChoice(`:tag ${tag}`, `/tags/${slugify(tag)}/`, 'Browse posts'));
  }
  return choices;
}
