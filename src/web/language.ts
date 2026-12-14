import { useSyncExternalStore } from 'react';
import { ApiError } from './api.js';
import { prefersStill } from './motion.js';
import { languages, type Language, type Words } from './words.js';

const STORAGE_KEY = 'tenantboard.language';
const ADDRESS = 'https://tenantboard.vercel.app/';
const DARKNESS_MS = 420;
const RETURN_MS = 1300;

const isLanguage = (value: string | null): value is Language =>
  value !== null && value in languages;

/** The address wins, then the last choice. Everyone else starts in English. */
export function firstLanguage(): Language {
  const asked = new URLSearchParams(location.search).get('lang');
  if (isLanguage(asked)) return asked;
  try {
    const remembered = localStorage.getItem(STORAGE_KEY);
    if (isLanguage(remembered)) return remembered;
  } catch {
    // Storage can be switched off. The choice then lasts for this visit.
  }
  return 'en';
}

let current = firstLanguage();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useLanguage = (): Language => useSyncExternalStore(subscribe, () => current);
export const useWords = (): Words => languages[useLanguage()].words;
export const localeOf = (language: Language) => (language === 'es' ? 'es-MX' : 'en');

/** Says what went wrong in the language of the page. */
export function explain(words: Words, error: Error): string {
  return (error instanceof ApiError && words.problems[error.code]) || error.message;
}

/** Title, description and address for browsers, search engines and screen readers. */
export function describeDocument(): void {
  const { title, description } = languages[current].words;
  document.documentElement.lang = current;
  document.title = title;
  document.querySelector('meta[name=description]')?.setAttribute('content', description);
  document
    .querySelector('link[rel=canonical]')
    ?.setAttribute('href', current === 'en' ? ADDRESS : `${ADDRESS}?lang=${current}`);
}

function choose(language: Language): void {
  current = language;
  const address = new URL(location.href);
  if (language === 'en') address.searchParams.delete('lang');
  else address.searchParams.set('lang', language);
  history.replaceState(null, '', address);
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Not remembered, but still changed.
  }
  describeDocument();
  listeners.forEach((listener) => listener());
}

const pause = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration));

/**
 * The power goes out in the whole building. When it comes back, window by window, everybody
 * speaks the other language. The stylesheets follow the data-power attribute.
 */
export async function switchLanguage(language: Language): Promise<void> {
  const building = document.documentElement.dataset;
  if (language === current || building.power) return;
  if (prefersStill()) {
    choose(language);
    return;
  }
  building.power = 'out';
  await pause(DARKNESS_MS);
  choose(language);
  building.power = 'returning';
  await pause(RETURN_MS);
  delete building.power;
}
