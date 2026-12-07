import { expect, test } from 'bun:test';
import { heroes } from '../src/data/heroes';
import { heroRecords } from '../src/data/hero-records';
import { skillCatalog } from '../src/data/skill-catalog';
import type { Hero, HeroRecord, SkillDefinition } from '../src/types/hero';
import { validateHeroes, validateStoredData } from './validate-heroes';

const heroFields: Omit<HeroRecord, 'worldSkillIds'> = {
  id: 'fixture',
  name: '測試角色',
  faction: 'truth',
  rarity: 'ssr',
  positions: ['captain'],
  tacticalRoles: [],
  tags: [],
  synergyPartnerIds: [],
};
const skill: SkillDefinition = {
  description: '普攻傷害增加 20%',
  effects: [{ type: 'normalAttackDamageUp', value: 20, unit: 'percent' }],
};
const record: HeroRecord = { ...heroFields, worldSkillIds: ['attack', 'attack', 'attack'] };
const hero: Hero = {
  ...heroFields,
  worldSkills: ([1, 2, 3] as const).map((slot) => ({ ...skill, slot })),
};

test('accepts current data including repeated effects', () => {
  expect(validateHeroes(heroes)).toEqual([]);
  expect(validateStoredData(heroRecords, skillCatalog)).toEqual([]);
});

test('stored data validates references but allows identical IDs in different slots', () => {
  const catalog = { attack: skill };
  expect(validateStoredData([record], catalog)).toEqual([]);

  const invalid = { ...record, worldSkillIds: ['attack', 'missing', 'attack'] };
  expect(validateStoredData([invalid], catalog)).toContain('fixture slot 2 references missing world skill missing');
});

test('stored catalog rejects invalid effect values and codes', () => {
  const invalid = {
    attack: {
      description: skill.description,
      effects: [{ type: 'unknownEffect' }, { type: 'normalAttackDamageUp', value: Number.NaN }],
    },
  };
  const errors = validateStoredData([record], invalid);
  expect(errors).toContain('attack has invalid effect type unknownEffect');
  expect(errors).toContain('attack has invalid effect value');
});

test('reports duplicate ids, slots, invalid effects and missing partners', () => {
  const invalid = {
    ...hero,
    worldSkills: [
      { ...skill, slot: 1, effects: [{ type: 'unknownEffect' }] },
      { ...skill, slot: 1 },
      { ...skill, slot: 3 },
    ],
    synergyPartnerIds: ['missing-id'],
  };

  const errors = validateHeroes([invalid, hero]);
  expect(errors.some((error) => error.includes('duplicate hero id'))).toBe(true);
  expect(errors.some((error) => error.includes('duplicate world skill slot'))).toBe(true);
  expect(errors.some((error) => error.includes('invalid effect type'))).toBe(true);
  expect(errors.some((error) => error.includes('missing synergy partner'))).toBe(true);
});

test('does not reject identical world skills in different slots', () => {
  expect(validateHeroes([hero])).toEqual([]);
});
