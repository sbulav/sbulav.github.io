export const siteTitle = 'Cluster Alchemist';

export const author = {
  name: 'Sergei Bulavintsev',
  role: 'DevOps Team Lead',
  interests: ['Kubernetes · GitOps · AI', 'NixOS · Neovim'],
  github: 'https://github.com/sbulav',
  linkedin: 'https://www.linkedin.com/in/sergey-bulavintsev-3001ba45/',
} as const;

export const siteDescription =
  `Personal blog by ${author.name}, ${author.role}, covering Kubernetes operators, ` +
  'GitOps with Argo CD, AI-assisted development, NixOS and Neovim.';
