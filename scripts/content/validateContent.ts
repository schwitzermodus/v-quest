// Prüfung der Inhaltsdateien (Figuren, Level, Dialoge, Wissenskarten, Quiz).
// Rein: keine Dateizugriffe, kein aktuelles Datum. Läuft nur in Tests und in der CI, nie im Spiel.
// Meldungen richten sich an die Entwicklung, nicht an Spielende.
import Ajv2020, { type ErrorObject, type ValidateFunction } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import characterSchema from '../../src/content/schemas/character.schema.json';
import dialogueSchema from '../../src/content/schemas/dialogue.schema.json';
import knowledgeCardSchema from '../../src/content/schemas/knowledge-card.schema.json';
import levelSchema from '../../src/content/schemas/level.schema.json';
import quizSchema from '../../src/content/schemas/quiz.schema.json';
import sourceSchema from '../../src/content/schemas/source.schema.json';

/** Typordner unterhalb eines Inhaltsordners; der Ordner bestimmt das Schema. */
export const CONTENT_DIRS = ['characters', 'levels', 'dialogues', 'cards', 'quizzes'] as const;
export type ContentDir = (typeof CONTENT_DIRS)[number];

export function isContentDir(name: string): name is ContentDir {
  return (CONTENT_DIRS as readonly string[]).includes(name);
}

/** Alle Inhaltsschemas; `source` ist das gemeinsame Teilschema. */
export const SCHEMAS = {
  source: sourceSchema,
  character: characterSchema,
  level: levelSchema,
  'knowledge-card': knowledgeCardSchema,
  dialogue: dialogueSchema,
  quiz: quizSchema,
} as const;

export type SchemaName = keyof typeof SCHEMAS;

const SCHEMA_BY_DIR: Readonly<Record<ContentDir, SchemaName>> = {
  characters: 'character',
  levels: 'level',
  dialogues: 'dialogue',
  cards: 'knowledge-card',
  quizzes: 'quiz',
};

/** Eine gelesene Inhaltsdatei. `file` ist der Anzeigepfad, der Dateiname ohne `.json` die erwartete ID. */
export interface ContentFile {
  readonly dir: ContentDir;
  readonly file: string;
  readonly data: unknown;
}

/** Ein Fehler mit Datei, JSON-Pointer auf die Stelle und Meldung für die Entwicklung. */
export interface ContentError {
  readonly file: string;
  readonly pointer: string;
  readonly message: string;
}

export interface ValidateOptions {
  /** Prüfdatum als ISO-Datum (JJJJ-MM-TT); kein Abrufdatum darf danach liegen. */
  readonly today: string;
  /** Spieldaten: Beispiel-Adressen in Quellen sind verboten (in Testdaten erlaubt). */
  readonly gameData: boolean;
}

/** Ajv im Strict-Modus mit allen Inhaltsschemas; prüft beim Kompilieren auch die Schemas selbst. */
export function createContentAjv(): Ajv2020 {
  const ajv = new Ajv2020({ strict: true, allErrors: true, discriminator: true });
  addFormats(ajv, ['uri', 'date']);
  for (const schema of Object.values(SCHEMAS)) ajv.addSchema(schema);
  return ajv;
}

function compileValidators(ajv: Ajv2020): Readonly<Record<ContentDir, ValidateFunction>> {
  const compile = (name: SchemaName): ValidateFunction => {
    const validate = ajv.getSchema(SCHEMAS[name].$id);
    if (!validate) throw new Error(`Schema nicht gefunden: ${name}`);
    return validate;
  };
  return {
    characters: compile(SCHEMA_BY_DIR.characters),
    levels: compile(SCHEMA_BY_DIR.levels),
    dialogues: compile(SCHEMA_BY_DIR.dialogues),
    cards: compile(SCHEMA_BY_DIR.cards),
    quizzes: compile(SCHEMA_BY_DIR.quizzes),
  };
}

let validators: Readonly<Record<ContentDir, ValidateFunction>> | undefined;

function getValidators(): Readonly<Record<ContentDir, ValidateFunction>> {
  validators ??= compileValidators(createContentAjv());
  return validators;
}

// ---------------------------------------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------------------------------------

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Dateiname ohne Ordner und ohne `.json`. */
export function idFromFileName(file: string): string {
  const base = file.split(/[\\/]/).pop() ?? file;
  return base.replace(/\.json$/, '');
}

function escapePointer(segment: string | number): string {
  return String(segment).replace(/~/g, '~0').replace(/\//g, '~1');
}

function pointerOf(segments: readonly (string | number)[]): string {
  return segments.map((segment) => `/${escapePointer(segment)}`).join('');
}

/** Ergänzt bei Stellen in einem Quiz die Fragennummer (1-basiert) für die Lesbarkeit. */
function questionHint(pointer: string): string {
  const match = /^\/questions\/(\d+)(\/|$)/.exec(pointer);
  return match ? ` (Frage ${Number(match[1]) + 1})` : '';
}

function schemaErrorToContentError(file: string, error: ErrorObject): ContentError {
  const params = error.params as Record<string, unknown>;
  let pointer = error.instancePath;
  let text: string;
  switch (error.keyword) {
    case 'required':
      pointer = `${pointer}/${escapePointer(String(params.missingProperty))}`;
      text = `Pflichtfeld „${String(params.missingProperty)}“ fehlt`;
      break;
    case 'additionalProperties':
      pointer = `${pointer}/${escapePointer(String(params.additionalProperty))}`;
      text = `Unbekanntes Feld „${String(params.additionalProperty)}“`;
      break;
    case 'enum':
    case 'const':
      text = 'Wert nicht erlaubt';
      break;
    case 'false schema':
      text = 'Feld ist hier nicht erlaubt';
      break;
    case 'format':
      text = `Ungültiges Format (${String(params.format)})`;
      break;
    case 'discriminator':
      pointer = `${pointer}/${escapePointer(String(params.tag))}`;
      text = 'Fehlendes oder unbekanntes Format der Frage';
      break;
    default:
      text = 'Schemafehler';
  }
  return {
    file,
    pointer,
    message: `${text}${questionHint(pointer)} [${error.keyword}: ${error.message ?? ''}]`,
  };
}

/** Löst einen Sprachschlüssel wie i18next auf (Punkt trennt Ebenen). */
export function resolveLocaleKey(locale: unknown, key: string): unknown {
  let current: unknown = locale;
  for (const part of key.split('.')) {
    if (!isObject(current) || !Object.hasOwn(current, part)) return undefined;
    current = current[part];
  }
  return current;
}

/** Wörter sind durch Leerraum getrennte Zeichenfolgen. */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => word !== '').length;
}

/** Reservierte Beispiel-Adressen; in Spieldaten verboten. */
const RESERVED_HOSTS = ['example.org', 'example.com', 'example.net', 'localhost'] as const;

export function isReservedHost(url: string): boolean {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return false;
  }
  return RESERVED_HOSTS.some((reserved) => host === reserved || host.endsWith(`.${reserved}`));
}

/** Aktuelles Datum in Deutschland als ISO-Datum (JJJJ-MM-TT); die CI läuft in UTC. */
export function isoDateInBerlin(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

interface Visit {
  readonly key: string;
  readonly value: unknown;
  readonly path: readonly (string | number)[];
}

/** Durchläuft alle Felder eines Datensatzes; `skip` bricht den Abstieg unter einem Feld ab. */
function walk(
  value: unknown,
  visit: (entry: Visit) => 'skip' | void,
  path: readonly (string | number)[] = [],
): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, visit, [...path, index]));
  } else if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      const childPath = [...path, key];
      if (visit({ key, value: child, path: childPath }) === 'skip') continue;
      walk(child, visit, childPath);
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Prüfung
// ---------------------------------------------------------------------------------------------

/** Schemagültiger Datensatz für Stufe 2. */
interface ValidRecord {
  readonly dir: ContentDir;
  readonly file: string;
  readonly data: JsonObject;
}

/**
 * Prüft alle Inhaltsdateien und liefert alle Fehler auf einmal.
 * Stufe 1: Schema des Ordners und Dateiname = `id`.
 * Stufe 2 (nur schemagültige Datensätze): Querverweise, Stufen, Pfade, Optionen, Textschlüssel,
 * Kartenlänge und plausible Quellen.
 */
export function validateContent(
  files: readonly ContentFile[],
  locale: unknown,
  options: ValidateOptions,
): ContentError[] {
  const errors: ContentError[] = [];
  const valid: ValidRecord[] = [];
  const validatorsByDir = getValidators();

  // Stufe 1
  for (const { dir, file, data } of files) {
    const validate = validatorsByDir[dir];
    if (!validate(data)) {
      for (const error of validate.errors ?? []) {
        const entry = schemaErrorToContentError(file, error);
        errors.push(dir === 'levels' ? withHiddenObjectHint(entry, data) : entry);
      }
      continue;
    }
    if (!isObject(data)) continue;
    const expectedId = idFromFileName(file);
    if (data.id !== expectedId) {
      errors.push({
        file,
        pointer: '/id',
        message: `ID „${String(data.id)}“ passt nicht zum Dateinamen „${expectedId}.json“`,
      });
    }
    valid.push({ dir, file, data });
  }

  // Bekannte IDs je Typ, aus den Dateinamen aller Dateien. So erzeugt ein Formfehler in einem
  // Level keinen Folgefehler „Station ohne Level“ in der Figur.
  const idsOf = (dir: ContentDir): ReadonlySet<string> =>
    new Set(files.filter((entry) => entry.dir === dir).map((entry) => idFromFileName(entry.file)));
  const levelIds = idsOf('levels');
  const cardIds = idsOf('cards');
  const dialogueIds = idsOf('dialogues');
  const quizIds = idsOf('quizzes');

  // Stufe 2
  const stageOwners = new Map<number, string>();
  for (const record of valid) {
    const { dir, file, data } = record;

    if (dir === 'characters') {
      checkCharacter(file, data, levelIds, stageOwners, errors);
    }
    if (dir === 'quizzes') {
      checkQuizOptions(file, data, errors);
      checkQuizQuestions(file, data, locale, errors);
    }
    if (dir === 'levels') {
      checkReaction(file, data, errors);
      checkHiddenObject(file, data, errors);
      checkPuzzle(file, data, errors);
      checkDialogueRef(file, data, dialogueIds, errors);
      checkQuizRef(file, data, quizIds, errors);
    }
    if (dir === 'dialogues') checkDialogue(file, data, locale, errors);
    if (dir === 'cards') checkCardLength(file, data, locale, errors);

    walk(data, ({ key, value, path }) => {
      if (key === 'source') {
        checkSource(file, value, path, options, errors);
        return 'skip';
      }
      if (key === 'cardId' && typeof value === 'string' && !cardIds.has(value)) {
        errors.push({
          file,
          pointer: pointerOf(path),
          message: `Unbekannte Wissenskarte „${value}“${questionHint(pointerOf(path))}`,
        });
      }
      if (key.endsWith('Key') && typeof value === 'string') {
        checkTextKey(file, value, path, locale, errors);
      }
      if (key.endsWith('Keys') && Array.isArray(value)) {
        value.forEach((entry, index) => {
          if (typeof entry === 'string') checkTextKey(file, entry, [...path, index], locale, errors);
        });
      }
    });
  }

  return errors;
}

function checkCharacter(
  file: string,
  data: JsonObject,
  levelIds: ReadonlySet<string>,
  stageOwners: Map<number, string>,
  errors: ContentError[],
): void {
  const stations = Array.isArray(data.stations) ? data.stations : [];
  stations.forEach((station, index) => {
    if (typeof station === 'string' && !levelIds.has(station)) {
      errors.push({
        file,
        pointer: `/stations/${index}`,
        message: `Station „${station}“ hat keine Level-Datei`,
      });
    }
  });

  if (data.available === true && stations.length === 0) {
    errors.push({ file, pointer: '/stations', message: 'Verfügbare Figur ohne Stationen im Pfad' });
  }

  if (typeof data.stage === 'number') {
    const owner = stageOwners.get(data.stage);
    if (owner === undefined) {
      stageOwners.set(data.stage, file);
    } else {
      errors.push({
        file,
        pointer: '/stage',
        message: `Stufe ${data.stage} ist schon an ${owner} vergeben`,
      });
    }
  }
}

function checkQuizOptions(file: string, data: JsonObject, errors: ContentError[]): void {
  const questions = Array.isArray(data.questions) ? data.questions : [];
  questions.forEach((question, index) => {
    if (!isObject(question) || question.format !== 'multiple-choice') return;
    const options = Array.isArray(question.optionKeys) ? question.optionKeys.length : 0;
    const correct = question.correctIndex;
    if (typeof correct === 'number' && correct >= options) {
      errors.push({
        file,
        pointer: `/questions/${index}/correctIndex`,
        message: `Richtige Option ${correct} gibt es nicht, die Frage hat ${options} Optionen (Frage ${index + 1})`,
      });
    }
  });
}

/**
 * Reaktions-Level (Spec `content-validation`): eindeutige Produkt-IDs, mindestens ein veganes und ein
 * nicht veganes Produkt, und kein Erkennungsmerkmal für vegan: Zu jedem nicht veganen Produkt gibt es
 * ein veganes gleicher Form und Farbe, und jeder seiner Preise kommt auch bei einem veganen vor.
 * Pflicht bzw. Verbot des Blocks je Mechanik prüft das Schema.
 */
function checkReaction(file: string, data: JsonObject, errors: ContentError[]): void {
  const reaction = data.reaction;
  if (!isObject(reaction) || !Array.isArray(reaction.products)) return;
  const products = reaction.products.filter(isObject);
  const pointer = (index: number, field?: string): string =>
    `/reaction/products/${index}${field === undefined ? '' : `/${field}`}`;

  const seen = new Set<string>();
  products.forEach((product, index) => {
    const id = String(product.id);
    if (seen.has(id)) {
      errors.push({ file, pointer: pointer(index, 'id'), message: `Produkt-ID „${id}“ kommt im Level mehrfach vor` });
    }
    seen.add(id);
  });

  const vegan = products.filter((product) => product.vegan === true);
  const nonVegan = products.filter((product) => product.vegan === false);
  if (vegan.length === 0 || nonVegan.length === 0) {
    errors.push({
      file,
      pointer: '/reaction/products',
      message: 'Ein Reaktions-Level braucht mindestens ein veganes und ein nicht veganes Produkt',
    });
  }

  products.forEach((product, index) => {
    if (product.vegan !== false) return;
    const id = String(product.id);
    const twin = vegan.some((other) => other.shape === product.shape && other.color === product.color);
    if (!twin) {
      errors.push({
        file,
        pointer: pointer(index),
        message: `Nicht veganes Produkt „${id}“ hat kein veganes Gegenstück mit Form „${String(product.shape)}“ und Farbe ${String(product.color)}`,
      });
    }
    if (!vegan.some((other) => other.price === product.price)) {
      errors.push({
        file,
        pointer: pointer(index, 'price'),
        message: `Preis ${String(product.price)} € von „${id}“ kommt bei keinem veganen Produkt vor und verrät es`,
      });
    }
  });
}

/**
 * Nennt bei Schemafehlern in einem Such-Block die ID der betroffenen Liste bzw. Zutat, damit etwa
 * „Zu lange Liste“ oder „Zutat doppelt in einer Liste“ mit Datei und Liste gemeldet werden.
 */
function withHiddenObjectHint(error: ContentError, data: unknown): ContentError {
  const match = /^\/hiddenObject\/(lists|ingredients)\/(\d+)(\/|$)/.exec(error.pointer);
  if (!match || !isObject(data) || !isObject(data.hiddenObject)) return error;
  const kind = match[1] === 'lists' ? 'lists' : 'ingredients';
  const entries = data.hiddenObject[kind];
  const entry: unknown = Array.isArray(entries) ? entries[Number(match[2])] : undefined;
  if (!isObject(entry) || typeof entry.id !== 'string') return error;
  const label = kind === 'lists' ? 'Liste' : 'Zutat';
  return { ...error, message: `${label} „${entry.id}“: ${error.message}` };
}

/**
 * Such-Level (Spec `content-validation`): eindeutige Zutaten- und Listen-IDs, Listen nennen nur
 * Zutaten des Katalogs, jede Zutat kommt in einer Liste vor, mindestens eine tierische und eine nicht
 * tierische Zutat, Kartenverweise nur an tierischen Zutaten. Pflicht bzw. Verbot des Blocks, Grenzen
 * und doppelte Zutaten in einer Liste prüft das Schema; `cardId` und `nameKey` die generische Prüfung.
 */
function checkHiddenObject(file: string, data: JsonObject, errors: ContentError[]): void {
  const block = data.hiddenObject;
  if (!isObject(block) || !Array.isArray(block.ingredients) || !Array.isArray(block.lists)) return;
  const ingredients = block.ingredients.filter(isObject);
  const lists = block.lists.filter(isObject);

  const ingredientIds = new Set<string>();
  ingredients.forEach((ingredient, index) => {
    const id = String(ingredient.id);
    if (ingredientIds.has(id)) {
      errors.push({
        file,
        pointer: `/hiddenObject/ingredients/${index}/id`,
        message: `Zutaten-ID „${id}“ kommt im Level mehrfach vor`,
      });
    }
    ingredientIds.add(id);
    if (ingredient.animal !== true && ingredient.cardId !== undefined) {
      errors.push({
        file,
        pointer: `/hiddenObject/ingredients/${index}/cardId`,
        message: `Nicht tierische Zutat „${id}“ darf keine Wissenskarte haben`,
      });
    }
  });

  const listIds = new Set<string>();
  const used = new Set<string>();
  lists.forEach((list, index) => {
    const id = String(list.id);
    if (listIds.has(id)) {
      errors.push({
        file,
        pointer: `/hiddenObject/lists/${index}/id`,
        message: `Listen-ID „${id}“ kommt im Level mehrfach vor`,
      });
    }
    listIds.add(id);
    const entries: unknown[] = Array.isArray(list.ingredients) ? list.ingredients : [];
    entries.forEach((entry, position) => {
      const ingredientId = String(entry);
      used.add(ingredientId);
      if (!ingredientIds.has(ingredientId)) {
        errors.push({
          file,
          pointer: `/hiddenObject/lists/${index}/ingredients/${position}`,
          message: `Liste „${id}“ nennt die unbekannte Zutat „${ingredientId}“`,
        });
      }
    });
  });

  ingredients.forEach((ingredient, index) => {
    const id = String(ingredient.id);
    if (!used.has(id)) {
      errors.push({
        file,
        pointer: `/hiddenObject/ingredients/${index}`,
        message: `Zutat „${id}“ kommt in keiner Liste vor`,
      });
    }
  });

  const hasAnimal = ingredients.some((ingredient) => ingredient.animal === true);
  const hasNotAnimal = ingredients.some((ingredient) => ingredient.animal === false);
  if (!hasAnimal || !hasNotAnimal) {
    errors.push({
      file,
      pointer: '/hiddenObject/ingredients',
      message: 'Ein Such-Level braucht mindestens eine tierische und eine nicht tierische Zutat',
    });
  }
}

/**
 * Puzzle-Level (Spec `content-validation`): eindeutige Schritt- und Zutaten-IDs im Level, je Schritt
 * mindestens 2 passende und 1 nicht passende Zutat, passende Zutaten eines Schritts mit verschiedenen
 * Preisen, Kartenverweise nur an nicht passenden Zutaten und die billigsten passenden Zutaten aller
 * Schritte zusammen höchstens so teuer wie das Grundgeld (lösbar ohne Budget). Pflicht bzw. Verbot des
 * Blocks und Grenzen prüft das Schema; `cardId` und die Textschlüssel die generische Prüfung.
 */
function checkPuzzle(file: string, data: JsonObject, errors: ContentError[]): void {
  const block = data.puzzle;
  if (!isObject(block) || !Array.isArray(block.slots)) return;
  const slots = block.slots.filter(isObject);
  const slotIds = new Set<string>();
  const optionIds = new Set<string>();
  let cheapestSum = 0;

  slots.forEach((slot, slotIndex) => {
    const slotId = String(slot.id);
    if (slotIds.has(slotId)) {
      errors.push({ file, pointer: `/puzzle/slots/${slotIndex}/id`, message: `Schritt-ID „${slotId}“ kommt im Level mehrfach vor` });
    }
    slotIds.add(slotId);
    const options = (Array.isArray(slot.options) ? slot.options : []).filter(isObject);
    const pointer = (optionIndex: number, field: string): string => `/puzzle/slots/${slotIndex}/options/${optionIndex}/${field}`;

    options.forEach((option, optionIndex) => {
      const id = String(option.id);
      if (optionIds.has(id)) {
        errors.push({ file, pointer: pointer(optionIndex, 'id'), message: `Zutaten-ID „${id}“ kommt im Level mehrfach vor` });
      }
      optionIds.add(id);
      if (option.fit === true && option.cardId !== undefined) {
        errors.push({ file, pointer: pointer(optionIndex, 'cardId'), message: `Passende Zutat „${id}“ darf keine Wissenskarte haben` });
      }
    });

    const fitting = options.filter((option) => option.fit === true);
    const notFitting = options.filter((option) => option.fit === false);
    if (fitting.length < 2 || notFitting.length < 1) {
      errors.push({
        file,
        pointer: `/puzzle/slots/${slotIndex}/options`,
        message: `Schritt „${slotId}“ braucht mindestens 2 passende und 1 nicht passende Zutat`,
      });
    }
    const prices = fitting.map((option) => Number(option.price));
    if (new Set(prices).size !== prices.length) {
      errors.push({
        file,
        pointer: `/puzzle/slots/${slotIndex}/options`,
        message: `Passende Zutaten im Schritt „${slotId}“ müssen verschiedene Preise haben`,
      });
    }
    if (prices.length > 0) cheapestSum += Math.min(...prices);
  });

  if (typeof block.baseMoney === 'number' && cheapestSum > block.baseMoney) {
    errors.push({
      file,
      pointer: '/puzzle/baseMoney',
      message: `Die billigsten passenden Zutaten kosten zusammen ${cheapestSum} €, das Grundgeld ist nur ${block.baseMoney} €`,
    });
  }
}

/** Dialog-Verweis am Level (Spec `content-validation`); Pflicht bzw. Verbot prüft das Schema. */
function checkDialogueRef(file: string, data: JsonObject, dialogueIds: ReadonlySet<string>, errors: ContentError[]): void {
  if (typeof data.dialogueId !== 'string' || dialogueIds.has(data.dialogueId)) return;
  errors.push({ file, pointer: '/dialogueId', message: `Dialog „${data.dialogueId}“ gibt es nicht im Ordner dialogues` });
}

/** Quiz-Verweis am Level (Spec `content-validation`); Pflicht bzw. Verbot prüft das Schema. */
function checkQuizRef(file: string, data: JsonObject, quizIds: ReadonlySet<string>, errors: ContentError[]): void {
  if (typeof data.quizId !== 'string' || quizIds.has(data.quizId)) return;
  errors.push({ file, pointer: '/quizId', message: `Quiz „${data.quizId}“ gibt es nicht im Ordner quizzes` });
}

/** Grenzen der Quiz-Texte in Zeichen (Spec `content-validation`, „Stimmige Quiz-Fragen“). */
export const QUIZ_LIMITS = Object.freeze({ maxPromptLength: 140, maxOptionLength: 50 });

/**
 * Quizfragen (Spec `content-validation`): jede Frage mit `cardId` (sonst gäbe ein Fehler keine Karte),
 * eindeutige linke und rechte Schlüssel je Zuordnen-Frage und Längen von Prompt, Optionen und Paaren.
 * Vorhandene Karten und Schlüssel prüft die generische Prüfung.
 */
function checkQuizQuestions(file: string, data: JsonObject, locale: unknown, errors: ContentError[]): void {
  const questions = Array.isArray(data.questions) ? data.questions : [];
  const checkLength = (key: unknown, pointer: string, max: number, label: string, number: number): void => {
    if (typeof key !== 'string') return;
    const text = resolveLocaleKey(locale, key);
    if (typeof text === 'string' && text.length > max) {
      errors.push({
        file,
        pointer,
        message: `${label} „${key}“ hat ${text.length} Zeichen, erlaubt sind höchstens ${max} (Frage ${number})`,
      });
    }
  };
  questions.forEach((question, index) => {
    if (!isObject(question)) return;
    const at = `/questions/${index}`;
    const number = index + 1;
    if (question.cardId === undefined) {
      errors.push({ file, pointer: `${at}/cardId`, message: `Frage ${number} hat keine Wissenskarte (cardId)` });
    }
    checkLength(question.promptKey, `${at}/promptKey`, QUIZ_LIMITS.maxPromptLength, 'Fragetext', number);
    const optionKeys: unknown[] = Array.isArray(question.optionKeys) ? question.optionKeys : [];
    optionKeys.forEach((key, optionIndex) => {
      checkLength(key, `${at}/optionKeys/${optionIndex}`, QUIZ_LIMITS.maxOptionLength, 'Option', number);
    });
    const pairs = (Array.isArray(question.pairs) ? question.pairs : []).filter(isObject);
    for (const side of ['leftKey', 'rightKey'] as const) {
      const seen = new Set<string>();
      pairs.forEach((pair, pairIndex) => {
        const key = pair[side];
        const pointer = `${at}/pairs/${pairIndex}/${side}`;
        checkLength(key, pointer, QUIZ_LIMITS.maxOptionLength, 'Paar-Bezeichnung', number);
        if (typeof key !== 'string') return;
        const text = resolveLocaleKey(locale, key);
        const sameText = typeof text === 'string' && [...seen].some((other) => resolveLocaleKey(locale, other) === text);
        if (seen.has(key) || sameText) {
          errors.push({
            file,
            pointer,
            message: `${side === 'leftKey' ? 'Linke' : 'Rechte'} Bezeichnung „${key}“ kommt in Frage ${number} mehrfach vor`,
          });
        }
        seen.add(key);
      });
    }
  });
}

/** Grenzen der Dialoge (design.md, Entscheidung 5); Stimmung in Spielpunkten, Texte in Zeichen. */
export const DIALOGUE_LIMITS = Object.freeze({
  maxMoodChange: 30,
  maxPromptLength: 90,
  maxAnswerLength: 60,
  maxReactionLength: 80,
  /** Höchster Abstand jeder Antwort einer Runde zur längsten, als Anteil von deren Länge. */
  maxAnswerLengthGap: 0.3,
});

/**
 * Dialoge (Spec `content-validation`): je Runde genau eine beste Antwort mit `moodChange` > 0, mindestens
 * eine negative, Beträge ≤ 30, Karten nur an negativen Antworten, Reaktion je Antwort, Längen von Spruch,
 * Antworten und Reaktionen und ähnlich lange Antworten. Vorhandene Karten und Schlüssel prüft die
 * generische Prüfung.
 */
function checkDialogue(file: string, data: JsonObject, locale: unknown, errors: ContentError[]): void {
  const rounds = (Array.isArray(data.rounds) ? data.rounds : []).filter(isObject);
  const textOf = (key: unknown): string | undefined => {
    if (typeof key !== 'string') return undefined;
    const text = resolveLocaleKey(locale, key);
    return typeof text === 'string' ? text : undefined;
  };
  const checkLength = (key: unknown, pointer: string, max: number, label: string): void => {
    const text = textOf(key);
    if (text !== undefined && text.length > max) {
      errors.push({ file, pointer, message: `${label} „${String(key)}“ hat ${text.length} Zeichen, erlaubt sind höchstens ${max}` });
    }
  };

  rounds.forEach((round, roundIndex) => {
    const at = `/rounds/${roundIndex}`;
    const label = `Runde ${roundIndex + 1}`;
    const answers = (Array.isArray(round.answers) ? round.answers : []).filter(isObject);
    const moods = answers.map((answer) => Number(answer.moodChange));
    const best = Math.max(...moods);
    if (moods.filter((mood) => mood === best).length !== 1 || !(best > 0)) {
      errors.push({ file, pointer: `${at}/answers`, message: `${label}: genau eine Antwort braucht den höchsten moodChange, und er muss größer als 0 sein` });
    }
    if (!moods.some((mood) => mood < 0)) {
      errors.push({ file, pointer: `${at}/answers`, message: `${label}: mindestens eine Antwort braucht einen negativen moodChange` });
    }
    checkLength(round.promptKey, `${at}/promptKey`, DIALOGUE_LIMITS.maxPromptLength, 'Spruch');

    answers.forEach((answer, answerIndex) => {
      const pointer = `${at}/answers/${answerIndex}`;
      const mood = Number(answer.moodChange);
      if (Math.abs(mood) > DIALOGUE_LIMITS.maxMoodChange) {
        errors.push({ file, pointer: `${pointer}/moodChange`, message: `${label}, Antwort ${answerIndex + 1}: moodChange ${mood} ist mehr als ±${DIALOGUE_LIMITS.maxMoodChange}` });
      }
      if (answer.cardId !== undefined && !(mood < 0)) {
        errors.push({ file, pointer: `${pointer}/cardId`, message: `${label}, Antwort ${answerIndex + 1}: Karte nur an Antworten mit negativem moodChange` });
      }
      if (answer.reactionKey === undefined) {
        errors.push({ file, pointer: `${pointer}/reactionKey`, message: `${label}, Antwort ${answerIndex + 1} („${String(answer.textKey)}“): Reaktion fehlt` });
      }
      checkLength(answer.textKey, `${pointer}/textKey`, DIALOGUE_LIMITS.maxAnswerLength, 'Antwort');
      checkLength(answer.reactionKey, `${pointer}/reactionKey`, DIALOGUE_LIMITS.maxReactionLength, 'Reaktion');
    });

    const lengths = answers.map((answer) => textOf(answer.textKey)?.length);
    if (lengths.every((length): length is number => length !== undefined) && lengths.length > 0) {
      const longest = Math.max(...lengths);
      const shortest = Math.min(...lengths);
      if (longest - shortest > longest * DIALOGUE_LIMITS.maxAnswerLengthGap) {
        errors.push({
          file,
          pointer: `${at}/answers`,
          message: `${label}: Antworten sind ${shortest} bis ${longest} Zeichen lang, sie dürfen höchstens 30 % kürzer als die längste sein`,
        });
      }
    }
  });
}

const MAX_CARD_WORDS = 40;

function checkCardLength(file: string, data: JsonObject, locale: unknown, errors: ContentError[]): void {
  if (typeof data.textKey !== 'string') return;
  const text = resolveLocaleKey(locale, data.textKey);
  if (typeof text !== 'string') return; // fehlender Schlüssel wird von checkTextKey gemeldet
  const words = countWords(text);
  if (words > MAX_CARD_WORDS) {
    errors.push({
      file,
      pointer: '/textKey',
      message: `Kartentext „${data.textKey}“ hat ${words} Wörter, erlaubt sind höchstens ${MAX_CARD_WORDS}`,
    });
  }
}

function checkTextKey(
  file: string,
  key: string,
  path: readonly (string | number)[],
  locale: unknown,
  errors: ContentError[],
): void {
  const text = resolveLocaleKey(locale, key);
  if (typeof text !== 'string' || text.trim() === '') {
    errors.push({
      file,
      pointer: pointerOf(path),
      message: `Textschlüssel „${key}“ fehlt in der Sprachdatei oder ist leer${questionHint(pointerOf(path))}`,
    });
  }
}

function checkSource(
  file: string,
  source: unknown,
  path: readonly (string | number)[],
  options: ValidateOptions,
  errors: ContentError[],
): void {
  if (!isObject(source)) return;
  const pointer = pointerOf(path);
  if (typeof source.accessed === 'string' && source.accessed > options.today) {
    errors.push({
      file,
      pointer: `${pointer}/accessed`,
      message: `Abrufdatum ${source.accessed} liegt nach dem Prüfdatum ${options.today}${questionHint(pointer)}`,
    });
  }
  if (options.gameData && typeof source.url === 'string' && isReservedHost(source.url)) {
    errors.push({
      file,
      pointer: `${pointer}/url`,
      message: `Beispiel-Adresse ${source.url} ist in Spieldaten nicht erlaubt${questionHint(pointer)}`,
    });
  }
}

/** Lesbare Ausgabe aller Fehler, eine Zeile je Fehler. */
export function formatContentErrors(errors: readonly ContentError[]): string {
  return errors.map((error) => `${error.file}${error.pointer ? ` ${error.pointer}` : ''}: ${error.message}`).join('\n');
}
