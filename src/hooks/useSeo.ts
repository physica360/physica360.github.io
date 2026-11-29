import { useEffect } from 'react';
import { SITE_URL } from '../config/site';
import type { RouteSeoResult } from '../seo/seoConfig';

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, extra?: Record<string, string>) {
  const selector = extra?.hreflang
    ? `link[rel="${rel}"][hreflang="${extra.hreflang}"]`
    : `link[rel="${rel}"]`;
  let link = document.querySelector(selector) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    if (extra) {
      for (const [k, v] of Object.entries(extra)) link.setAttribute(k, v);
    }
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function useSeo(seo: RouteSeoResult) {
  useEffect(() => {
    document.title = seo.title;
    upsertLink('canonical', seo.canonical);
    upsertLink('alternate', seo.canonical, { hreflang: 'en' });
    upsertLink('alternate', seo.canonical, { hreflang: 'x-default' });
    upsertLink('alternate', `${SITE_URL}/llms.txt`, { type: 'text/plain', title: 'LLMs.txt' });

    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'robots', seo.robots);
    upsertMeta('name', 'application-name', 'Physica360');
    upsertMeta('name', 'apple-mobile-web-app-title', 'Physica360');
    upsertMeta('name', 'theme-color', '#0A0A0B');
    upsertMeta('name', 'format-detection', 'telephone=no');
    upsertMeta('name', 'referrer', 'strict-origin-when-cross-origin');

    upsertMeta('property', 'og:type', seo.ogType);
    upsertMeta('property', 'og:site_name', 'Physica360');
    upsertMeta('property', 'og:locale', 'en_US');
    upsertMeta('property', 'og:locale:alternate', 'en_IN');
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:url', seo.canonical);
    upsertMeta('property', 'og:image', seo.ogImage);
    upsertMeta('property', 'og:image:alt', seo.ogImageAlt);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertMeta('name', 'twitter:image', seo.ogImage);
    upsertMeta('name', 'twitter:image:alt', seo.ogImageAlt);

    const existingScript = document.getElementById('kinetix-route-jsonld');
    if (seo.jsonLd && seo.jsonLd.length > 0) {
      const script = existingScript || document.createElement('script');
      script.id = 'kinetix-route-jsonld';
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(seo.jsonLd);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [seo]);
}
