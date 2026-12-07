import { expect, test } from 'bun:test';
import { heroRecords } from './hero-records';
import { heroes } from './heroes';
import { resolveHeroes } from './resolve-heroes';
import { skillCatalog } from './skill-catalog';
import type { HeroRecord, SkillDefinition } from '../types/hero';

const record: HeroRecord = {
  id: 'fixture',
  name: '測試角色',
  faction: 'truth',
  rarity: 'ssr',
  positions: ['captain'],
  tacticalRoles: [],
  tags: [],
  synergyPartnerIds: [],
  worldSkillIds: ['attack', 'attack', 'attack'],
};

const catalog = {
  attack: {
    description: '傷害增加',
    effects: [{ type: 'normalAttackDamageUp', value: 20, unit: 'percent' }],
  },
  skill: {
    description: '傷害增加',
    effects: [{ type: 'skillDamageUp', value: 10, unit: 'percent' }],
  },
} satisfies Record<string, SkillDefinition>;

test('expands every stored hero and preserves skill order and effects', () => {
  const definitions: Record<string, SkillDefinition> = skillCatalog;
  expect(heroes.map((hero) => hero.id)).toEqual(heroRecords.map((hero) => hero.id));

  for (const [index, { worldSkillIds, ...storedHero }] of heroRecords.entries()) {
    const { worldSkills, ...hero } = heroes[index]!;
    expect(hero).toEqual(storedHero);
    expect(worldSkills.map((skill) => skill.slot)).toEqual([1, 2, 3]);
    expect(worldSkills.map(({ description, effects }) => ({ description, effects })))
      .toEqual(worldSkillIds.map((id) => definitions[id]!));
  }
});

test('reused skill ID retains three separate slots and does not mutate definitions', () => {
  const before = structuredClone(catalog.attack);
  const worldSkills = resolveHeroes([record], catalog)[0]!.worldSkills;
  expect(worldSkills).toEqual(([1, 2, 3] as const).map((slot) => ({ slot, ...before })));

  worldSkills[0]!.effects[0]!.value = 999;
  expect(worldSkills[1]!.effects).toEqual(before.effects);
  expect(worldSkills[2]!.effects).toEqual(before.effects);
  expect(catalog.attack).toEqual(before);
});

test('same description with different effects remains distinct', () => {
  const worldSkillIds = ['attack', 'skill', 'attack'];
  const worldSkills = resolveHeroes([{ ...record, worldSkillIds }], catalog)[0]!.worldSkills;
  expect(worldSkills).toEqual([
    { slot: 1, ...catalog.attack },
    { slot: 2, ...catalog.skill },
    { slot: 3, ...catalog.attack },
  ]);
});
