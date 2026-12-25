import { toHash, type Route } from './router';

const TABS = [
  ['home', 'Bugün', 'M4 11 12 4l8 7v9h-5v-6H9v6H4z'],
  ['yds', 'Sorular', 'M6 3h9l4 4v14H6zM9 11h7M9 15h7'],
  ['words', 'Kelimeler', 'M4 20 10 5l6 15M6 15h8M17 9h4M19 7v4'],
  ['readings', 'Okuma', 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14'],
  ['listen', 'Dinle', 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H4zM17 14h3v6h-3z'],
  ['practice', 'Pratik', 'M4 5h16v11H11l-5 4v-4H4z'],
] as const;

const PARENT: Partial<Record<Route['name'], (typeof TABS)[number][0]>> = {
  home: 'home', settings: 'home', about: 'home', review: 'home', 'device-check': 'home',
  yds: 'yds', solve: 'yds', listen: 'listen', podcast: 'listen',
  practice: 'practice', place: 'practice', dialog: 'practice', reading: 'readings', readings: 'readings', glossary: 'practice', words: 'words',
};

export function TabBar({ route }: { route: Route }) {
  return (
    <nav class="tabbar" aria-label="Ana menü">
      {TABS.map(([name, label, d]) => (
        <a href={toHash({ name })} aria-current={PARENT[route.name] === name ? 'page' : undefined} key={name}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
          {label}
        </a>
      ))}
    </nav>
  );
}
