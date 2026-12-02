import { useEffect } from 'react';

interface SeoOptions {
  title: string;
  description?: string;
  noIndex?: boolean;
}

export function useSeo({ title, description, noIndex = false }: SeoOptions) {
  useEffect(() => {
    document.title = `${title} | LifeBridge`;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }

    let robots = document.querySelector('meta[name="robots"]');
    if (noIndex) {
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex,nofollow');
    } else if (robots) {
      robots.remove();
    }
  }, [title, description, noIndex]);
}
