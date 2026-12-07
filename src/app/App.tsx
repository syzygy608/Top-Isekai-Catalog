import { useCallback, useMemo, useRef, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { FilterPanel } from '../components/FilterPanel';
import { HeroCard } from '../components/HeroCard';
import { heroes } from '../data/heroes';
import { createEmptyFilters, filterHeroes } from '../features/hero-filter/filter-heroes';
import type { FilterGroupKey, HeroFilters } from '../types/hero';
import '../index.css';

const sortedHeroes = [...heroes].sort((a, b) => a.id.localeCompare(b.id));
const heroNamesById = new Map(heroes.map((hero) => [hero.id, hero.name]));

export default function App() {
  const [filters, setFilters] = useState<HeroFilters>(createEmptyFilters);
  const [query, setQuery] = useState('');
  const [isFilterExpanded, setIsFilterExpanded] = useState(() => !window.matchMedia('(max-width: 760px)').matches);
  const searchRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  const toggleSelection = useCallback(<K extends FilterGroupKey>(
    groupKey: K,
    value: HeroFilters[K][number],
  ) => {
    setFilters((previous) => {
      const current = previous[groupKey] as string[];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...previous, [groupKey]: next };
    });
  }, []);

  const filteredHeroes = useMemo(
    () => filterHeroes(sortedHeroes, filters, query),
    [filters, query],
  );

  function clearFilters() {
    setFilters(createEmptyFilters());
    setQuery('');
    searchRef.current?.focus();
  }

  function viewResults() {
    setIsFilterExpanded(false);
    resultsRef.current?.focus({ preventScroll: true });
    // Scroll after the collapsed panel has been laid out.
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ block: 'start' }));
  }

  return (
    <main className="hero-dex">
      <header className="hero-dex__header">
        <h1 className="hero-dex__title">最強異世界 同伴圖鑑</h1>
        <p className="hero-dex__subtitle">
          收錄所有 SSR 及一位特殊 SR。更新於 <time dateTime="2026-12-07">2026/12/07</time>
        </p>
      </header>

      <FilterPanel
        filters={filters}
        query={query}
        searchRef={searchRef}
        resultCount={filteredHeroes.length}
        totalCount={heroes.length}
        expanded={isFilterExpanded}
        onExpandedChange={setIsFilterExpanded}
        onQueryChange={setQuery}
        onToggle={toggleSelection}
        onClear={clearFilters}
        onViewResults={viewResults}
      />

      <section className="hero-results" aria-label="角色篩選結果" tabIndex={-1} ref={resultsRef}>
        {filteredHeroes.length === 0 ? <EmptyState onClear={clearFilters} /> : (
          <div className="hero-grid">
            {filteredHeroes.map((hero) => (
              <HeroCard
                key={hero.id}
                hero={hero}
                partnerNames={hero.synergyPartnerIds.map((id) => heroNamesById.get(id) ?? id)}
              />
            ))}
          </div>
        )}
      </section>

      <footer className="hero-dex__footer">
        <p className="hero-dex__subtitle">有任何錯誤或建議，請聯絡 S1 杏仁沐洛</p>
      </footer>
    </main>
  );
}
