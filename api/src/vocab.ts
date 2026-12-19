/**
 * The app's fixed vocabularies, used to validate IDs on the way in.
 * Imported straight from the mobile app so both sides use one list.
 * TODO: move src/domain/{taxonomy,places}.ts into packages/shared once a
 * second consumer (admin console) needs them.
 */
export {
  AVAILABILITY_IDS,
  INTENTION_IDS,
  LANGUAGE_IDS,
  PROMPT_IDS,
  ROLE_IDS,
  SKILL_IDS,
  TERM_IDS,
} from '../../mobile/src/domain/taxonomy.ts';
export { PLACES } from '../../mobile/src/domain/places.ts';
