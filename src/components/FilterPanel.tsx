import type { Ref } from 'react';
import type { FilterGroupKey, HeroFilters } from '../types/hero';
import { FILTER_GROUPS } from '../data/filter-options';
import { FilterGroup } from './FilterGroup';

interface FilterPanelProps {
  filters: HeroFilters;
  query: string;
  searchRef: Ref<HTMLInputElement>;
  resultCount: number;
  totalCount: number;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onQueryChange: (query: string) => void;
  onToggle: <K extends FilterGroupKey>(groupKey: K, value: HeroFilters[K][number]) => void;
  onClear: () => void;
  onViewResults: () => void;
}

export function FilterPanel({
  filters,
  query,
  searchRef,
  resultCount,
  totalCount,
  expanded,
  onExpandedChange,
  onQueryChange,
  onToggle,
  onClear,
  onViewResults,
}: FilterPanelProps) {
  const activeCount = Object.values(filters).reduce((total, values) => total + values.length, 0);

  return (
    <section className="command-panel" aria-labelledby="filter-panel-title">
      <div className="hero-search" role="search" aria-label="角色搜尋">
        <label className="hero-search__label" htmlFor="hero-search-input">搜尋角色</label>
        <input
          ref={searchRef}
          id="hero-search-input"
          className="hero-search__input"
          type="search"
          placeholder="輸入中文或英文名稱"
          autoComplete="off"
          value={query}
          onChange={(event) => onQueryChange(event.currentTarget.value)}
        />
      </div>
      <div className="command-panel__bar">
        <div className="command-panel__bar-left">
          <h2 id="filter-panel-title" className="command-panel__title">角色篩選</h2>
          <p className="command-panel__count" role="status" aria-atomic="true">
            顯示 <strong>{resultCount}</strong> / {totalCount} 位角色
          </p>
        </div>
        <div className="command-panel__bar-right">
          {(activeCount > 0 || query.length > 0) && (
            <button type="button" className="clear-button" onClick={onClear}>重設</button>
          )}
          <button
            type="button"
            className="command-panel__toggle"
            aria-expanded={expanded}
            aria-controls="filter-panel-body"
            onClick={() => onExpandedChange(!expanded)}
          >
            {expanded ? '收起篩選' : '展開篩選'}{activeCount > 0 && ` (${activeCount})`}
            <span aria-hidden="true" className={`chevron ${expanded ? 'chevron--up' : ''}`}>▾</span>
          </button>
        </div>
      </div>

      <div id="filter-panel-body" className="command-panel__body" hidden={!expanded}>
        {FILTER_GROUPS.map((group) => (
          <FilterGroup
            key={group.key}
            groupKey={group.key}
            label={group.label}
            options={group.options}
            currentState={filters[group.key]}
            onToggle={onToggle}
          />
        ))}
        <button type="button" className="command-panel__results" onClick={onViewResults}>
          查看結果（{resultCount}）
        </button>
      </div>
    </section>
  );
}
