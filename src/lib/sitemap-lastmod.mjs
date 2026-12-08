// <lastmod> do sitemap a partir do frontmatter dos artigos: updatedDate, ou pubDate se não houver.
//
// O astro.config roda antes das coleções de conteúdo existirem, então as datas são lidas direto dos
// arquivos Markdown. A home e /blog/ recebem a data do artigo mais recente; as demais páginas
// (Sobre, Contato, políticas) ficam sem <lastmod>, porque não há uma data confiável para elas.
// Só mude updatedDate quando o conteúdo mudar de fato: o Google ignora <lastmod> que não é confiável.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BLOG_DIR = new URL('../content/blog/', import.meta.url);

function frontmatterDate(text, field) {
  const match = text.match(new RegExp(`^${field}:\\s*['"]?(\\d{4}-\\d{2}-\\d{2})`, 'm'));
  return match ? match[1] : undefined;
}

function readPostDates() {
  const dates = new Map();
  for (const file of readdirSync(BLOG_DIR)) {
    if (!file.endsWith('.md')) continue;
    const text = readFileSync(join(BLOG_DIR.pathname, file), 'utf8');
    const frontmatter = text.split(/^---$/m)[1] ?? '';
    if (/^draft:\s*true/m.test(frontmatter)) continue;
    const date = frontmatterDate(frontmatter, 'updatedDate') ?? frontmatterDate(frontmatter, 'pubDate');
    if (date) dates.set(file.replace(/\.md$/, ''), date);
  }
  return dates;
}

/** Função `serialize` do @astrojs/sitemap. */
export function sitemapLastmod() {
  const dates = readPostDates();
  const latest = [...dates.values()].sort().at(-1);
  return (item) => {
    const { pathname } = new URL(item.url);
    const slug = pathname.match(/^\/blog\/([^/]+)\/$/)?.[1];
    const date = slug ? dates.get(slug) : pathname === '/' || pathname === '/blog/' ? latest : undefined;
    if (date) item.lastmod = date;
    return item;
  };
}
