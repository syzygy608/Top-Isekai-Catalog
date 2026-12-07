import { describe, expect, test } from 'bun:test';
import type { Hero, HeroFilters, WorldSkill } from '../../types/hero';
import {
  createEmptyFilters,
  filterHeroes,
  heroHasEffect,
  heroMatchesOrigin,
  summarizeEffects,
} from './filter-heroes';

function createHero(overrides: Partial<Hero> = {}): Hero {
  return {
    id: 'fixture',
    name: '測試角色',
    faction: 'truth',
    rarity: 'ssr',
    positions: ['captain'],
    tacticalRoles: ['general'],
    worldSkills: [],
    tags: [],
    synergyPartnerIds: [],
    ...overrides,
  };
}

const attackSkill: WorldSkill = {
  slot: 1,
  description: '普攻傷害增加 20%',
  effects: [{ type: 'normalAttackDamageUp', value: 20, unit: 'percent' }],
};
const heroes = [
  createHero({ id: 'normal-attacker', worldSkills: [attackSkill] }),
  createHero({
    id: 'skill-attacker',
    positions: ['striker'],
    tacticalRoles: ['assault'],
    tags: ['冰封王庭 S1', '祈願'],
    worldSkills: [{
      slot: 1,
      description: '技能傷害增加 10%',
      effects: [{ type: 'skillDamageUp', value: 10, unit: 'percent' }],
    }],
  }),
  createHero({ id: 'other-faction', faction: 'wealth', worldSkills: [attackSkill] }),
  createHero({ id: 'no-matching-effect' }),
];

describe('world skill effects', () => {
  test('matches either effect from one world skill', () => {
    const hero = createHero({
      worldSkills: [{
        slot: 1,
        description: '複合效果',
        effects: [
          { type: 'normalAttackDamageUp', value: 20, unit: 'percent' },
          { type: 'skillDamageUp', value: 10, unit: 'percent' },
        ],
      }],
    });

    expect(heroHasEffect(hero, 'normalAttackDamageUp')).toBe(true);
    expect(heroHasEffect(hero, 'skillDamageUp')).toBe(true);
  });

  test('allows the same effect across multiple skills', () => {
    const repeatedSkills: WorldSkill[] = [1, 2].map((slot) => ({
      slot: slot as 1 | 2,
      description: '普攻傷害增加 20%',
      effects: [{ type: 'normalAttackDamageUp', value: 20, unit: 'percent' }],
    }));
    const hero = createHero({ worldSkills: repeatedSkills });

    expect(heroHasEffect(hero, 'normalAttackDamageUp')).toBe(true);
    expect(summarizeEffects(hero)).toEqual([
      { effect: repeatedSkills[0]!.effects[0]!, count: 2 },
    ]);
  });

  test('supports three identical world skills without duplicating filter results', () => {
    const repeatedEffect = { type: 'normalAttackDamageUp' as const, value: 20, unit: 'percent' as const };
    const hero = createHero({
      worldSkills: ([1, 2, 3] as const).map((slot) => ({
        slot,
        description: '普攻傷害增加 20%',
        effects: [repeatedEffect],
      })),
    });

    const result = filterHeroes([hero], {
      ...createEmptyFilters(),
      effectTypes: ['normalAttackDamageUp'],
    });

    expect(hero.worldSkills).toHaveLength(3);
    expect(result).toEqual([hero]);
  });

  test('uses OR within effect filters and AND between categories', () => {
    const result = filterHeroes(heroes, {
      ...createEmptyFilters(),
      factions: ['truth'],
      effectTypes: ['normalAttackDamageUp', 'skillDamageUp'],
    });

    expect(result.map((hero) => hero.id)).toEqual(['normal-attacker', 'skill-attacker']);
  });
});

describe('hero filtering', () => {
  test('does not mutate the input order', () => {
    const idsBefore = heroes.map((hero) => hero.id);
    const result = filterHeroes(heroes, createEmptyFilters());
    expect(result.map((hero) => hero.id)).toEqual(idsBefore);
    expect(heroes.map((hero) => hero.id)).toEqual(idsBefore);
  });

  const cases: { group: keyof HeroFilters; filters: Partial<HeroFilters>; expected: string[] }[] = [
    { group: 'factions', filters: { factions: ['wealth'] }, expected: ['other-faction'] },
    { group: 'origins', filters: { origins: ['frozen'] }, expected: ['skill-attacker'] },
    { group: 'positions', filters: { positions: ['striker'] }, expected: ['skill-attacker'] },
    { group: 'tacticalRoles', filters: { tacticalRoles: ['assault'] }, expected: ['skill-attacker'] },
    { group: 'effectTypes', filters: { effectTypes: ['normalAttackDamageUp'] }, expected: ['normal-attacker', 'other-faction'] },
    { group: 'tags', filters: { tags: ['祈願'] }, expected: ['skill-attacker'] },
  ];

  test.each(cases)('filters by $group', ({ filters, expected }) => {
    const result = filterHeroes(heroes, { ...createEmptyFilters(), ...filters });
    expect(result.map((hero) => hero.id)).toEqual(expected);
  });
});

describe('hero search', () => {
  const searchable = createHero({ id: 'lunarch', name: '月影 Luna', faction: 'wealth' });
  const other = createHero({ id: 'moonlight', name: '月光 Moonlight' });
  const candidates = [searchable, other];

  test('matches partial names, mixed languages, and normalized IDs', () => {
    expect(filterHeroes(candidates, createEmptyFilters(), '月')).toEqual(candidates);
    expect(filterHeroes(candidates, createEmptyFilters(), '  月影 ＬＵＮＡ  ')).toEqual([searchable]);
    expect(filterHeroes(candidates, createEmptyFilters(), 'ARCH')).toEqual([searchable]);
    expect(filterHeroes(candidates, createEmptyFilters(), '   ')).toEqual(candidates);
  });

  test('combines the query with the selected filters', () => {
    const filters: HeroFilters = { ...createEmptyFilters(), factions: ['truth'] };
    expect(filterHeroes(candidates, filters, '月')).toEqual([other]);
    expect(filterHeroes(candidates, filters, 'Luna')).toEqual([]);
  });
});

describe('hero origins', () => {
  test('matches heroes tagged for both special worlds in either category', () => {
    const hero = createHero({ tags: ['冰封王庭 S1', '失落之城 S2'] });

    expect(heroMatchesOrigin(hero, 'frozen')).toBe(true);
    expect(heroMatchesOrigin(hero, 'lostCity')).toBe(true);
    expect(heroMatchesOrigin(hero, 'original')).toBe(false);
  });

  test('treats heroes without a special-world tag as original-world heroes', () => {
    const hero = createHero({ tags: ['祈願', '新手適合'] });

    expect(heroMatchesOrigin(hero, 'original')).toBe(true);
    expect(heroMatchesOrigin(hero, 'frozen')).toBe(false);
    expect(heroMatchesOrigin(hero, 'lostCity')).toBe(false);
  });
});
