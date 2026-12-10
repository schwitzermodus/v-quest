import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '../../../scripts/content/loadContentDir';
import {
  countWords,
  formatContentErrors,
  isoDateInBerlin,
  validateContent,
  type ContentDir,
  type ContentError,
  type ContentFile,
  type ValidateOptions,
} from '../../../scripts/content/validateContent';
import fixtureLocale from '../../fixtures/content/valid/locale.json';

const FIXTURE_DATA = fileURLToPath(new URL('../../fixtures/content/valid/data', import.meta.url));
const loaded = loadContentDir(FIXTURE_DATA);
const TEST_OPTIONS: ValidateOptions = { today: '2026-12-06', gameData: false };

type Json = Record<string, unknown>;

function obj(value: unknown): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('Objekt erwartet');
  return value as Json;
}

function arr(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Liste erwartet');
  return value;
}

interface MutableFile {
  dir: ContentDir;
  file: string;
  data: unknown;
}

/** Veränderbare Kopie des Beispielsatzes. */
function copy(): MutableFile[] {
  return structuredClone(loaded.files) as MutableFile[];
}

function fileOf(files: MutableFile[], name: string): MutableFile {
  const found = files.find((entry) => entry.file.endsWith(`/${name}.json`));
  if (!found) throw new Error(`Datei ${name} fehlt im Beispielsatz`);
  return found;
}

/** Daten einer Datei des Beispielsatzes (zum Verändern). */
function dataOf(files: MutableFile[], name: string): Json {
  return obj(fileOf(files, name).data);
}

function copyLocale(): Json {
  return structuredClone(fixtureLocale) as Json;
}

function validate(
  files: readonly ContentFile[],
  locale: unknown = fixtureLocale,
  options: ValidateOptions = TEST_OPTIONS,
): ContentError[] {
  return validateContent(files, locale, options);
}

/** Erwartet mindestens einen Fehler, alle in der genannten Datei. */
function expectErrorsIn(errors: readonly ContentError[], name: string): void {
  expect(errors.length, formatContentErrors(errors)).toBeGreaterThan(0);
  for (const error of errors) expect(error.file).toMatch(new RegExp(`/${name}\\.json$`));
}

function sourceOf(files: MutableFile[]): Json {
  return obj(dataOf(files, 'beispielkarte').source);
}

function questionsOf(files: MutableFile[]): unknown[] {
  return arr(dataOf(files, 'beispielquiz').questions);
}

describe('validateContent – Beispielsatz', () => {
  it('lädt ohne Ladefehler', () => {
    expect(loaded.errors).toEqual([]);
    expect(loaded.files).toHaveLength(9);
  });

  it('Gültige Daten: keine Fehler', () => {
    expect(validate(loaded.files)).toEqual([]);
  });
});

describe('Schema je Inhaltstyp', () => {
  it('Pflichtfeld fehlt: Fehler mit Datei und fehlendem Feld', () => {
    const files = copy();
    const level = structuredClone(dataOf(files, 'test-01'));
    level.id = 'jonas-02';
    delete level.mechanic;
    files.push({ dir: 'levels', file: 'data/levels/jonas-02.json', data: level });
    const errors = validate(files).filter((error) => error.pointer === '/mechanic');
    expect(errors).toHaveLength(1);
    expect(errors[0]?.file).toBe('data/levels/jonas-02.json');
    expect(errors[0]?.message).toContain('mechanic');
  });

  it('Unbekanntes Feld: Fehler mit Datei und Feldname', () => {
    const files = copy();
    dataOf(files, 'testfigur').nmeKey = 'characters.testfigur.name';
    const errors = validate(files);
    expectErrorsIn(errors, 'testfigur');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/nmeKey' }));
    expect(errors[0]?.message).toContain('nmeKey');
  });

  it('Unbekannte Mechanik ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-01').mechanic = 'cooking';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-01');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/mechanic' }));
  });

  it('Falscher Typ ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'testfigur').stage = '3';
    expectErrorsIn(validate(files), 'testfigur');
  });
});

describe('Lebensbereich und Lebenswerte je Level', () => {
  it('Minispiel ohne Lebensbereich ist ein Fehler', () => {
    const files = copy();
    delete dataOf(files, 'test-01').area;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-01');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/area' }));
  });

  it('Quiz mit Lebensbereich ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-02').area = 'social';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-02');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/area' }));
  });

  it('Quiz mit betroffenen Lebenswerten ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-02').affectedLifeValues = ['budget'];
    expectErrorsIn(validate(files), 'test-02');
  });

  it.each([[['happiness']], [['budget', 'budget']]])('Unbekannter oder doppelter Lebenswert %j', (values) => {
    const files = copy();
    dataOf(files, 'test-01').affectedLifeValues = values;
    expectErrorsIn(validate(files), 'test-01');
  });
});

describe('Dateien und IDs', () => {
  it('Dateiname passt nicht zur ID: Fehler mit dieser Datei', () => {
    const files = copy();
    const level = structuredClone(dataOf(files, 'test-01'));
    level.id = 'jonas-3';
    files.push({ dir: 'levels', file: 'data/levels/jonas-03.json', data: level });
    const errors = validate(files);
    expect(errors).toEqual([expect.objectContaining({ file: 'data/levels/jonas-03.json', pointer: '/id' })]);
  });

  it.each(['Test_01', 'test--01', 'test-'])('ID mit ungültigen Zeichen %s ist ein Fehler', (id) => {
    const files = copy();
    dataOf(files, 'test-01').id = id;
    expectErrorsIn(validate(files), 'test-01');
  });
});

describe('Quellenpflicht', () => {
  it('Karte ohne Quelle: Fehler mit Datei der Karte', () => {
    const files = copy();
    delete dataOf(files, 'beispielkarte').source;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispielkarte');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/source' }));
  });

  it('Dritte Quizfrage ohne Quelle: Fehler mit Datei des Quiz und betroffener Frage', () => {
    const files = copy();
    delete obj(questionsOf(files)[2]).source;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/questions/2/source' }));
    expect(errors.find((error) => error.pointer === '/questions/2/source')?.message).toContain('Frage 3');
  });

  it('Quelle ohne Abrufdatum ist ein Fehler', () => {
    const files = copy();
    delete sourceOf(files).accessed;
    expectErrorsIn(validate(files), 'beispielkarte');
  });

  it('Quelle mit leerem Titel ist ein Fehler', () => {
    const files = copy();
    sourceOf(files).title = '';
    expectErrorsIn(validate(files), 'beispielkarte');
  });

  it.each(['05.12.2026', '2026-02-30'])('Falsches Datumsformat %s ist ein Fehler', (accessed) => {
    const files = copy();
    sourceOf(files).accessed = accessed;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispielkarte');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/source/accessed' }));
  });

  it.each(['http://example.org', 'keine Adresse'])('Keine https-Adresse %s ist ein Fehler', (url) => {
    const files = copy();
    sourceOf(files).url = url;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispielkarte');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/source/url' }));
  });

  it('Vollständige Quelle: kein Fehler für die Karte', () => {
    const files = copy();
    Object.assign(sourceOf(files), {
      url: 'https://example.org/andere-quelle',
      title: 'Andere Beispielquelle',
      accessed: '2026-12-06',
    });
    expect(validate(files)).toEqual([]);
  });
});

describe('Aufbau von Dialogen', () => {
  it('Runde mit zwei Antworten ist ein Fehler', () => {
    const files = copy();
    const round = obj(arr(dataOf(files, 'beispieldialog').rounds)[0]);
    round.answers = arr(round.answers).slice(0, 2);
    expectErrorsIn(validate(files), 'beispieldialog');
  });

  it('Stimmungsänderung außerhalb von −100 bis 100 ist ein Fehler', () => {
    const files = copy();
    const round = obj(arr(dataOf(files, 'beispieldialog').rounds)[0]);
    obj(arr(round.answers)[1]).moodChange = 101;
    expectErrorsIn(validate(files), 'beispieldialog');
  });

  it('Gültiger Dialog: kein Fehler', () => {
    expect(validate(loaded.files).filter((error) => error.file.endsWith('beispieldialog.json'))).toEqual([]);
  });
});

describe('Aufbau von Quiz', () => {
  it('Quiz mit vier Fragen ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'beispielquiz').questions = questionsOf(files).slice(0, 4);
    expectErrorsIn(validate(files), 'beispielquiz');
  });

  it('Unbekanntes Format ist ein Fehler', () => {
    const files = copy();
    obj(questionsOf(files)[1]).format = 'essay';
    const errors = validate(files);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/questions/1/format' }));
  });

  it('Gültiges Quiz: fünf Fragen in drei Formaten, kein Fehler', () => {
    const formats = new Set(questionsOf(copy()).map((question) => obj(question).format));
    expect(formats).toEqual(new Set(['multiple-choice', 'true-false', 'matching']));
    expect(validate(loaded.files).filter((error) => error.file.endsWith('beispielquiz.json'))).toEqual([]);
  });

  it('Richtige Option fehlt: Fehler mit Datei und betroffener Frage', () => {
    const files = copy();
    const question = obj(questionsOf(files)[0]);
    expect(arr(question.optionKeys)).toHaveLength(3);
    question.correctIndex = 3;
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors[0]?.pointer).toBe('/questions/0/correctIndex');
    expect(errors[0]?.message).toContain('Frage 1');
  });
});

describe('Querverweise', () => {
  it('Station ohne Level: Fehler mit Datei der Figur und der Station', () => {
    const files = copy();
    arr(dataOf(files, 'testfigur').stations).push('jonas-09');
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'testfigur');
    expect(errors[0]?.message).toContain('jonas-09');
  });

  it('Doppelte Station ist ein Fehler', () => {
    const files = copy();
    arr(dataOf(files, 'testfigur').stations).push('test-01');
    expectErrorsIn(validate(files), 'testfigur');
  });

  it('Unbekannte Wissenskarte im Dialog: Fehler mit Datei des Dialogs und Karten-ID', () => {
    const files = copy();
    const round = obj(arr(dataOf(files, 'beispieldialog').rounds)[0]);
    obj(arr(round.answers)[2]).cardId = 'gibt-es-nicht';
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispieldialog');
    expect(errors[0]?.message).toContain('gibt-es-nicht');
  });

  it('Unbekannte Wissenskarte im Quiz ist ein Fehler', () => {
    const files = copy();
    obj(questionsOf(files)[0]).cardId = 'gibt-es-nicht';
    expectErrorsIn(validate(files), 'beispielquiz');
  });

  it('Stufe doppelt vergeben ist ein Fehler', () => {
    const files = copy();
    const other = structuredClone(dataOf(files, 'testfigur'));
    other.id = 'zweitfigur';
    other.color = '#654321';
    files.push({ dir: 'characters', file: 'data/characters/zweitfigur.json', data: other });
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.pointer).toBe('/stage');
    expect(errors[0]?.message).toContain('3');
  });
});

describe('Verfügbare Figur hat einen Pfad', () => {
  it('Verfügbar ohne Stationen: Fehler mit Datei der Figur', () => {
    const files = copy();
    dataOf(files, 'testfigur').stations = [];
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'testfigur');
  });

  it('Nicht verfügbare Figur ohne Stationen ist erlaubt', () => {
    const files = copy();
    Object.assign(dataOf(files, 'testfigur'), { stations: [], available: false });
    expect(validate(files)).toEqual([]);
  });
});

describe('Texte nur über Schlüssel', () => {
  it('Schlüssel fehlt: Fehler mit Datei und fehlendem Schlüssel', () => {
    const files = copy();
    dataOf(files, 'test-01').titleKey = 'levels.test-01.untertitel';
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'test-01');
    expect(errors[0]?.message).toContain('levels.test-01.untertitel');
  });

  it('Leerer Text gilt als fehlend', () => {
    const locale = copyLocale();
    obj(obj(locale.levels)['test-02']).title = '  ';
    expectErrorsIn(validate(loaded.files, locale), 'test-02');
  });

  it('Schlüssel in Listen (…Keys) werden geprüft', () => {
    const locale = copyLocale();
    delete obj(obj(locale.quizzes).beispielquiz).q5;
    const errors = validate(loaded.files, locale);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors.map((error) => error.pointer)).toEqual([
      '/questions/4/promptKey',
      '/questions/4/optionKeys/0',
      '/questions/4/optionKeys/1',
    ]);
  });

  it('Schlüssel vorhanden: kein Fehler; Angaben der Quelle sind keine Schlüssel', () => {
    expect(validate(loaded.files)).toEqual([]);
  });
});

describe('Kurze Wissenskarten', () => {
  const words = (count: number): string => Array.from({ length: count }, (_, index) => `Wort${index}`).join(' ');

  function withCardText(text: string): ContentError[] {
    const locale = copyLocale();
    obj(obj(locale.cards).beispielkarte).text = text;
    return validate(loaded.files, locale);
  }

  it('Karte mit 40 Wörtern: kein Fehler', () => {
    expect(withCardText(words(40))).toEqual([]);
  });

  it('Karte mit 41 Wörtern: Fehler mit Datei der Karte und Wortzahl', () => {
    const errors = withCardText(words(41));
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispielkarte');
    expect(errors[0]?.message).toContain('41');
  });

  it('Wörter sind durch Leerraum getrennt', () => {
    expect(countWords('  Kuchen   ohne\nEi – lecker ')).toBe(5);
  });
});

describe('Keine Folgefehler aus Formfehlern', () => {
  it('Dialog mit Schemafehler meldet keinen unbekannten Kartenverweis', () => {
    const files = copy();
    const dialogue = dataOf(files, 'beispieldialog');
    dialogue.extra = true;
    const round = obj(arr(dialogue.rounds)[0]);
    obj(arr(round.answers)[0]).cardId = 'gibt-es-nicht';
    const errors = validate(files);
    expect(errors).toEqual([expect.objectContaining({ pointer: '/extra' })]);
  });

  it('Level mit Schemafehler erzeugt keinen Fehler „Station ohne Level“ in der Figur', () => {
    const files = copy();
    delete dataOf(files, 'test-01').titleKey;
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'test-01');
  });
});

describe('Plausible Quellen', () => {
  it('Abrufdatum in der Zukunft: Fehler mit Datei und Abrufdatum', () => {
    const files = copy();
    sourceOf(files).accessed = '2026-12-07';
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispielkarte');
    expect(errors[0]?.message).toContain('2026-12-07');
  });

  it('Abrufdatum in der Zukunft in einer Quizfrage nennt die Frage', () => {
    const files = copy();
    obj(obj(questionsOf(files)[3]).source).accessed = '2027-01-01';
    const errors = validate(files);
    expect(errors).toEqual([expect.objectContaining({ pointer: '/questions/3/source/accessed' })]);
    expect(errors[0]?.message).toContain('Frage 4');
  });

  it('Abrufdatum am Prüftag: kein Fehler', () => {
    const files = copy();
    sourceOf(files).accessed = '2026-12-06';
    expect(validate(files)).toEqual([]);
  });

  it.each(['https://www.example.org/quelle', 'https://localhost/quelle', 'https://EXAMPLE.com/x'])(
    'Beispiel-Adresse %s in Spieldaten: Fehler mit Datei der Karte',
    (url) => {
      const files = copy();
      // Nur die Karte prüfen, damit die Quiz-Quellen des Beispielsatzes nicht mitzählen
      const card = files.filter((entry) => entry.dir === 'cards');
      sourceOf(files).url = url;
      const errors = validate(card, fixtureLocale, { today: '2026-12-06', gameData: true });
      expect(errors).toHaveLength(1);
      expectErrorsIn(errors, 'beispielkarte');
      expect(errors[0]?.pointer).toBe('/source/url');
    },
  );

  it('Echte Adresse in Spieldaten: kein Fehler', () => {
    const files = copy();
    sourceOf(files).url = 'https://www.umweltbundesamt.de/';
    const card = files.filter((entry) => entry.dir === 'cards');
    expect(validate(card, fixtureLocale, { today: '2026-12-06', gameData: true })).toEqual([]);
  });

  it('Beispiel-Adresse in Testdaten: kein Fehler', () => {
    const files = copy();
    sourceOf(files).url = 'https://example.org/quelle';
    expect(validate(files, fixtureLocale, { today: '2026-12-06', gameData: false })).toEqual([]);
  });

  it('heute in Europe/Berlin: 2026-12-06T23:30:00Z ist dort schon der 2026-12-07', () => {
    expect(isoDateInBerlin(new Date('2026-12-06T23:30:00Z'))).toBe('2026-12-07');
    expect(isoDateInBerlin(new Date('2026-12-06T22:59:00Z'))).toBe('2026-12-06');
    expect(isoDateInBerlin(new Date('2026-07-01T22:30:00Z'))).toBe('2026-07-02');
  });
});

describe('formatContentErrors', () => {
  it('gibt je Fehler eine Zeile mit Datei, Stelle und Meldung aus', () => {
    expect(
      formatContentErrors([
        { file: 'a.json', pointer: '/x', message: 'kaputt' },
        { file: 'b.json', pointer: '', message: 'fehlt' },
      ]),
    ).toBe('a.json /x: kaputt\nb.json: fehlt');
  });
});

describe('Aufbau von Reaktions-Leveln', () => {
  function productsOf(files: MutableFile[]): Json[] {
    return arr(obj(dataOf(files, 'test-03').reaction).products).map(obj);
  }

  it('Zwillinge vorhanden: der Beispielsatz mit Reaktions-Level besteht', () => {
    const files = copy();
    expect(validate(files)).toEqual([]);
    expect(productsOf(files).filter((product) => product.vegan === false)).toHaveLength(1);
  });

  it('Reaktions-Level ohne Block: Fehler mit Datei und fehlendem Feld', () => {
    const files = copy();
    delete dataOf(files, 'test-03').reaction;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/reaction' }));
    expect(errors.find((error) => error.pointer === '/reaction')?.message).toContain('reaction');
  });

  it('Block im falschen Level: Puzzle mit Reaktions-Block ist ein Fehler', () => {
    const files = copy();
    const level = dataOf(files, 'test-01');
    level.mechanic = 'puzzle';
    level.reaction = structuredClone(dataOf(files, 'test-03').reaction);
    const errors = validate(files);
    expectErrorsIn(errors, 'test-01');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/reaction' }));
  });

  it('Kein Feld für eine Karte bei durchgerutschten Produkten', () => {
    const files = copy();
    obj(dataOf(files, 'test-03').reaction).missedCardId = 'beispielkarte';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/reaction/missedCardId' }));
  });

  it('Temposteigerung über 50 % ist ein Fehler', () => {
    const files = copy();
    obj(dataOf(files, 'test-03').reaction).tempoIncreasePercent = 51;
    expectErrorsIn(validate(files), 'test-03');
  });

  it('Preis außerhalb 1 bis 9 oder nicht ganzzahlig ist ein Fehler', () => {
    for (const price of [0, 10, 1.5]) {
      const files = copy();
      const product = productsOf(files)[1];
      if (product) product.price = price;
      expectErrorsIn(validate(files), 'test-03');
    }
  });

  it('Doppelte Produkt-ID: Fehler mit Datei und Produkt-ID', () => {
    const files = copy();
    const products = productsOf(files);
    const second = products[2];
    if (second) second.id = 'testprodukt-b';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    const error = errors.find((entry) => entry.pointer === '/reaction/products/2/id');
    expect(error?.message).toContain('testprodukt-b');
  });

  it('Unbekannte Karte am Produkt: Fehler mit Datei und Karten-ID', () => {
    const files = copy();
    const product = productsOf(files)[0];
    if (product) product.cardId = 'gibt-es-nicht';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    const error = errors.find((entry) => entry.pointer === '/reaction/products/0/cardId');
    expect(error?.message).toContain('gibt-es-nicht');
  });

  it('Fehlender Produktname: Fehler mit Datei und Schlüssel', () => {
    const files = copy();
    const locale = copyLocale();
    delete obj(locale.products)['testprodukt-c'];
    const errors = validate(files, locale);
    expectErrorsIn(errors, 'test-03');
    const error = errors.find((entry) => entry.pointer === '/reaction/products/2/nameKey');
    expect(error?.message).toContain('products.testprodukt-c');
  });

  it('Nur vegane Produkte ist ein Fehler', () => {
    const files = copy();
    const product = productsOf(files)[0];
    if (product) {
      product.vegan = true;
      delete product.cardId;
    }
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/reaction/products' }));
  });

  it('Zwilling fehlt: Kuhmilch als Flasche in Hellblau ohne vegane Flasche in Hellblau', () => {
    const files = copy();
    const products = productsOf(files);
    const twin = products[1];
    if (twin) twin.color = '#C98B5B';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    const error = errors.find((entry) => entry.pointer === '/reaction/products/0');
    expect(error?.message).toContain('testprodukt-a');
  });

  it('Preis nur bei nicht veganen Produkten: Fehler mit Datei und Produkt-ID', () => {
    const files = copy();
    const product = productsOf(files)[0];
    if (product) product.price = 3;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    const error = errors.find((entry) => entry.pointer === '/reaction/products/0/price');
    expect(error?.message).toContain('testprodukt-a');
  });
});

describe('Aufbau von Such-Leveln', () => {
  function blockOf(files: MutableFile[]): Json {
    return obj(dataOf(files, 'test-04').hiddenObject);
  }
  function ingredientsOf(files: MutableFile[]): Json[] {
    return arr(blockOf(files).ingredients).map(obj);
  }
  function listsOf(files: MutableFile[]): Json[] {
    return arr(blockOf(files).lists).map(obj);
  }
  function messageAt(errors: readonly ContentError[], pointer: string): string {
    return errors.find((error) => error.pointer === pointer)?.message ?? '';
  }

  it('Stimmige Listen: der Beispielsatz mit Such-Level besteht', () => {
    expect(validate(copy())).toEqual([]);
  });

  it('Such-Level ohne Block: Fehler mit Datei und fehlendem Feld', () => {
    const files = copy();
    delete dataOf(files, 'test-04').hiddenObject;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject')).toContain('hiddenObject');
  });

  it('Block im falschen Level: Reaktions-Level mit Such-Block ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-03').hiddenObject = structuredClone(blockOf(files));
    const errors = validate(files);
    expectErrorsIn(errors, 'test-03');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/hiddenObject' }));
  });

  it('Grundzeit außerhalb 30 bis 120 ist ein Fehler', () => {
    for (const seconds of [29, 121, 60.5]) {
      const files = copy();
      blockOf(files).baseSeconds = seconds;
      expectErrorsIn(validate(files), 'test-04');
    }
  });

  it('Doppelte Zutaten-ID: Fehler mit Datei und Zutaten-ID', () => {
    const files = copy();
    const third = ingredientsOf(files)[2];
    if (third) third.id = 'testzutat-b';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/ingredients/2/id')).toContain('testzutat-b');
  });

  it('Doppelte Listen-ID: Fehler mit Datei und Listen-ID', () => {
    const files = copy();
    const second = listsOf(files)[1];
    if (second) second.id = 'testliste-a';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/lists/1/id')).toContain('testliste-a');
  });

  it('Unbekannte Karte an einer Zutat: Fehler mit Datei und Karten-ID', () => {
    const files = copy();
    const first = ingredientsOf(files)[0];
    if (first) first.cardId = 'gibt-es-nicht';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/ingredients/0/cardId')).toContain('gibt-es-nicht');
  });

  it('Fehlender Zutatenname: Fehler mit Datei und Schlüssel', () => {
    const files = copy();
    const locale = copyLocale();
    delete obj(locale.ingredients)['testzutat-c'];
    const errors = validate(files, locale);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/ingredients/2/nameKey')).toContain('ingredients.testzutat-c');
  });

  it('Fehlender Listenname: Fehler mit Datei und Schlüssel', () => {
    const files = copy();
    const locale = copyLocale();
    delete obj(locale.ingredientLists)['testliste-b'];
    const errors = validate(files, locale);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/lists/1/nameKey')).toContain('ingredientLists.testliste-b');
  });

  it('Unbekannte Zutat in einer Liste: Fehler mit Datei, Liste und Zutaten-ID', () => {
    const files = copy();
    const list = listsOf(files)[0];
    if (list) list.ingredients = ['testzutat-a', 'testzutat-b', 'testzutat-c', 'gibt-es-nicht'];
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    const message = messageAt(errors, '/hiddenObject/lists/0/ingredients/3');
    expect(message).toContain('testliste-a');
    expect(message).toContain('gibt-es-nicht');
  });

  it('Zutat doppelt in einer Liste: Fehler mit Datei und Liste', () => {
    const files = copy();
    const list = listsOf(files)[0];
    if (list) list.ingredients = ['testzutat-a', 'testzutat-b', 'testzutat-a'];
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(errors.some((error) => error.pointer.startsWith('/hiddenObject/lists/0') && error.message.includes('testliste-a'))).toBe(true);
  });

  it('Zu lange Liste: 9 Zutaten sind ein Fehler mit Datei und Liste', () => {
    const files = copy();
    const block = blockOf(files);
    const extra = ['e', 'f', 'g', 'h', 'i', 'j'].map((letter) => ({
      id: `testzutat-${letter}`,
      nameKey: 'ingredients.testzutat-b',
      animal: false,
    }));
    block.ingredients = [...arr(block.ingredients), ...extra];
    const list = listsOf(files)[0];
    if (list) list.ingredients = ['testzutat-a', 'testzutat-b', 'testzutat-c', ...extra.map((entry) => entry.id)];
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(errors.some((error) => error.pointer.startsWith('/hiddenObject/lists/0') && error.message.includes('testliste-a'))).toBe(true);
  });

  it('Zu kurze Liste: 2 Zutaten sind ein Fehler', () => {
    const files = copy();
    const list = listsOf(files)[0];
    if (list) list.ingredients = ['testzutat-a', 'testzutat-b'];
    expectErrorsIn(validate(files), 'test-04');
  });

  it('Ungenutzte Zutat: Fehler mit Datei und Zutaten-ID', () => {
    const files = copy();
    const block = blockOf(files);
    block.ingredients = [...arr(block.ingredients), { id: 'testzutat-e', nameKey: 'ingredients.testzutat-b', animal: false }];
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/ingredients/4')).toContain('testzutat-e');
  });

  it('Karte an nicht tierischer Zutat: Fehler mit Datei und Zutaten-ID', () => {
    const files = copy();
    const second = ingredientsOf(files)[1];
    if (second) second.cardId = 'beispielkarte';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(messageAt(errors, '/hiddenObject/ingredients/1/cardId')).toContain('testzutat-b');
  });

  it('Nur nicht tierische Zutaten sind ein Fehler', () => {
    const files = copy();
    for (const ingredient of ingredientsOf(files)) {
      ingredient.animal = false;
      delete ingredient.cardId;
    }
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/hiddenObject/ingredients' }));
  });

  it('Unbekanntes Feld im Such-Block ist ein Fehler', () => {
    const files = copy();
    blockOf(files).label = 'Freitext';
    expectErrorsIn(validate(files), 'test-04');
  });
});

describe('Aufbau von Puzzle-Leveln', () => {
  function blockOf(files: MutableFile[]): Json {
    return obj(dataOf(files, 'test-05').puzzle);
  }
  function slotsOf(files: MutableFile[]): Json[] {
    return arr(blockOf(files).slots).map(obj);
  }
  function optionsOf(files: MutableFile[], slot = 0): Json[] {
    return arr(slotsOf(files)[slot]?.options).map(obj);
  }
  function messageAt(errors: readonly ContentError[], pointer: string): string {
    return errors.find((error) => error.pointer === pointer)?.message ?? '';
  }

  it('Stimmige Zutaten: der Beispielsatz mit Puzzle-Level besteht', () => {
    expect(validate(copy())).toEqual([]);
  });

  it('Puzzle-Level ohne Block: Fehler mit Datei und fehlendem Feld', () => {
    const files = copy();
    delete dataOf(files, 'test-05').puzzle;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle')).toContain('puzzle');
  });

  it('Block im falschen Level: Such-Level mit Puzzle-Block ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-04').puzzle = structuredClone(blockOf(files));
    const errors = validate(files);
    expectErrorsIn(errors, 'test-04');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/puzzle' }));
  });

  it('Grenzen: Grundgeld 1 bis 20, 1 bis 4 Schritte, genau 4 Zutaten, Preis 0 bis 9', () => {
    for (const money of [0, 21, 4.5]) {
      const files = copy();
      blockOf(files).baseMoney = money;
      expectErrorsIn(validate(files), 'test-05');
    }
    const noSlots = copy();
    blockOf(noSlots).slots = [];
    expectErrorsIn(validate(noSlots), 'test-05');
    const fiveSlots = copy();
    const first = slotsOf(fiveSlots)[0];
    blockOf(fiveSlots).slots = [1, 2, 3, 4, 5].map((n) => ({
      ...structuredClone(first),
      id: `schritt-${n}`,
      options: optionsOf(fiveSlots).map((option) => ({ ...option, id: `${String(option.id)}-${n}` })),
    }));
    expectErrorsIn(validate(fiveSlots), 'test-05');
    const threeOptions = copy();
    const slot = slotsOf(threeOptions)[0];
    if (slot) slot.options = optionsOf(threeOptions).slice(0, 3);
    expectErrorsIn(validate(threeOptions), 'test-05');
    for (const price of [-1, 10, 1.5]) {
      const files = copy();
      const option = optionsOf(files)[1];
      if (option) option.price = price;
      expectErrorsIn(validate(files), 'test-05');
    }
  });

  it('Doppelte Zutaten-ID: Fehler mit Datei und Zutaten-ID', () => {
    const files = copy();
    const option = optionsOf(files, 1)[0];
    if (option) option.id = 'testwahl-a';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/1/options/0/id')).toContain('testwahl-a');
  });

  it('Doppelte Schritt-ID: Fehler mit Datei und Schritt-ID', () => {
    const files = copy();
    const second = slotsOf(files)[1];
    if (second) second.id = 'testschritt-a';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/1/id')).toContain('testschritt-a');
  });

  it('Fehlender Name: Fehler mit Datei und Schlüssel', () => {
    const files = copy();
    const locale = copyLocale();
    delete obj(locale.puzzleOptions)['testwahl-c'];
    const errors = validate(files, locale);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/0/options/2/nameKey')).toContain('puzzleOptions.testwahl-c');
  });

  it('Fehlende Frage und fehlender Schrittname: Fehler mit Datei und Schlüssel', () => {
    const files = copy();
    const locale = copyLocale();
    delete obj(obj(locale.puzzle).prompts)['testschritt-b'];
    delete obj(locale.puzzleSlots)['testschritt-a'];
    const errors = validate(files, locale);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/1/promptKey')).toContain('puzzle.prompts.testschritt-b');
    expect(messageAt(errors, '/puzzle/slots/0/labelKey')).toContain('puzzleSlots.testschritt-a');
  });

  it('Schritt ohne nicht passende Zutat: Fehler mit Datei und Schritt', () => {
    const files = copy();
    for (const option of optionsOf(files)) {
      option.fit = true;
      delete option.cardId;
    }
    const fourth = optionsOf(files)[3];
    if (fourth) fourth.price = 4;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/0/options')).toContain('testschritt-a');
  });

  it('Schritt mit nur einer passenden Zutat: Fehler mit Datei und Schritt', () => {
    const files = copy();
    const options = optionsOf(files, 1);
    if (options[1]) options[1].fit = false;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/1/options')).toContain('testschritt-b');
  });

  it('Passende Zutaten mit gleichem Preis: Fehler mit Datei und Schritt', () => {
    const files = copy();
    const second = optionsOf(files)[1];
    if (second) second.price = 1;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/0/options')).toContain('testschritt-a');
  });

  it('Karte an passender Zutat: Fehler mit Datei und Zutaten-ID', () => {
    const files = copy();
    const first = optionsOf(files)[0];
    if (first) first.cardId = 'beispielkarte';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/0/options/0/cardId')).toContain('testwahl-a');
  });

  it('Unbekannte Karte: Fehler mit Datei und Karten-ID', () => {
    const files = copy();
    const fourth = optionsOf(files)[3];
    if (fourth) fourth.cardId = 'gibt-es-nicht';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/slots/0/options/3/cardId')).toContain('gibt-es-nicht');
  });

  it('Zu knappes Grundgeld: billigste passende Zutaten 5 €, Grundgeld 4 € ist ein Fehler', () => {
    const files = copy();
    const cheapest = optionsOf(files, 1)[0];
    if (cheapest) cheapest.price = 4;
    const second = optionsOf(files, 1)[1];
    if (second) second.price = 5;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(messageAt(errors, '/puzzle/baseMoney')).toContain('5 €');
  });

  it('Unbekanntes Feld im Puzzle-Block ist ein Fehler', () => {
    const files = copy();
    blockOf(files).label = 'Freitext';
    expectErrorsIn(validate(files), 'test-05');
  });
});

describe('Dialog-Verweis an Dialog-Leveln', () => {
  it('Dialog-Level ohne Verweis: Fehler mit Datei und fehlendem Feld', () => {
    const files = copy();
    delete dataOf(files, 'test-01').dialogueId;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-01');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/dialogueId' }));
    expect(errors.find((error) => error.pointer === '/dialogueId')?.message).toContain('dialogueId');
  });

  it('Verweis im falschen Level: Puzzle-Level mit dialogueId ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-05').dialogueId = 'beispieldialog';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-05');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/dialogueId' }));
  });

  it('Dialog fehlt: Fehler mit Datei des Levels und Dialog-ID', () => {
    const files = copy();
    dataOf(files, 'test-01').dialogueId = 'gibt-es-nicht';
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'test-01');
    expect(errors[0]?.pointer).toBe('/dialogueId');
    expect(errors[0]?.message).toContain('gibt-es-nicht');
  });

  it('Dateiname eines Dialogs muss seiner ID entsprechen', () => {
    const files = copy();
    dataOf(files, 'beispieldialog').id = 'anderer-dialog';
    const errors = validate(files);
    expectErrorsIn(errors, 'beispieldialog');
    expect(errors[0]?.pointer).toBe('/id');
  });
});

describe('Quiz-Verweis an Quiz-Leveln', () => {
  it('Quiz-Level ohne Verweis: Fehler mit Datei und fehlendem Feld', () => {
    const files = copy();
    delete dataOf(files, 'test-02').quizId;
    const errors = validate(files);
    expectErrorsIn(errors, 'test-02');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/quizId' }));
    expect(errors.find((error) => error.pointer === '/quizId')?.message).toContain('quizId');
  });

  it('Verweis im falschen Level: Dialog-Level mit quizId ist ein Fehler', () => {
    const files = copy();
    dataOf(files, 'test-01').quizId = 'beispielquiz';
    const errors = validate(files);
    expectErrorsIn(errors, 'test-01');
    expect(errors).toContainEqual(expect.objectContaining({ pointer: '/quizId' }));
  });

  it('Quiz fehlt: Fehler mit Datei des Levels und Quiz-ID', () => {
    const files = copy();
    dataOf(files, 'test-02').quizId = 'gibt-es-nicht';
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'test-02');
    expect(errors[0]?.pointer).toBe('/quizId');
    expect(errors[0]?.message).toContain('gibt-es-nicht');
  });

  it('Dateiname eines Quiz muss seiner ID entsprechen', () => {
    const files = copy();
    dataOf(files, 'beispielquiz').id = 'anderes-quiz';
    const errors = validate(files);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors[0]?.pointer).toBe('/id');
  });
});

describe('Stimmige Quiz-Fragen', () => {
  function pairsOf(files: MutableFile[]): Json[] {
    return arr(obj(questionsOf(files)[2]).pairs).map(obj);
  }

  it('Frage ohne Karte: Fehler mit Datei und Frage', () => {
    const files = copy();
    delete obj(questionsOf(files)[1]).cardId;
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors[0]?.pointer).toBe('/questions/1/cardId');
    expect(errors[0]?.message).toContain('Frage 2');
  });

  it('Doppelte rechte Bezeichnung: zwei Paare mit demselben rechten Schlüssel sind ein Fehler', () => {
    const files = copy();
    const pairs = pairsOf(files);
    const first = pairs[0];
    const second = pairs[1];
    if (first === undefined || second === undefined) throw new Error('Paare fehlen');
    second.rightKey = first.rightKey;
    const errors = validate(files);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors[0]?.pointer).toBe('/questions/2/pairs/1/rightKey');
  });

  it('Doppelte linke Bezeichnung (gleicher Text unter anderem Schlüssel) ist ein Fehler', () => {
    const locale = copyLocale();
    const q3 = obj(obj(obj(locale.quizzes).beispielquiz).q3);
    q3.left2 = q3.left1;
    const errors = validate(loaded.files, locale);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.pointer).toBe('/questions/2/pairs/1/leftKey');
  });

  it('Zu langer Prompt: 141 Zeichen sind ein Fehler mit Datei und Frage, 140 sind erlaubt', () => {
    const locale = copyLocale();
    const q1 = obj(obj(obj(locale.quizzes).beispielquiz).q1);
    q1.prompt = 'x'.repeat(140);
    expect(validate(loaded.files, locale)).toEqual([]);
    q1.prompt = 'x'.repeat(141);
    const errors = validate(loaded.files, locale);
    expect(errors).toHaveLength(1);
    expectErrorsIn(errors, 'beispielquiz');
    expect(errors[0]?.pointer).toBe('/questions/0/promptKey');
    expect(errors[0]?.message).toContain('Frage 1');
  });

  it('Zu lange Option oder Paar-Bezeichnung: 51 Zeichen sind ein Fehler', () => {
    const locale = copyLocale();
    const quiz = obj(obj(locale.quizzes).beispielquiz);
    obj(quiz.q5).option2 = 'x'.repeat(51);
    obj(quiz.q3).right2 = 'y'.repeat(51);
    const errors = validate(loaded.files, locale);
    expect(errors.map((error) => error.pointer).sort()).toEqual(['/questions/2/pairs/1/rightKey', '/questions/4/optionKeys/1']);
  });

  it('Gültiges Quiz-Level: der Beispielsatz mit Quiz-Verweis meldet keinen Fehler', () => {
    expect(dataOf(copy(), 'test-02').quizId).toBe('beispielquiz');
    expect(validate(loaded.files)).toEqual([]);
  });
});

describe('Stimmige Dialoge und ihre Texte', () => {
  function answersOf(files: MutableFile[]): Json[] {
    return arr(obj(arr(dataOf(files, 'beispieldialog').rounds)[0]).answers).map(obj);
  }
  function messageAt(errors: readonly ContentError[], pointer: string): string {
    return errors.find((error) => error.pointer === pointer)?.message ?? '';
  }
  function localeWith(key: string, text: string): Json {
    const locale = copyLocale();
    obj(obj(obj(locale.dialogues).beispieldialog).round1)[key] = text;
    return locale;
  }

  it('Gültiger Dialog: kein Fehler für diesen Dialog', () => {
    expect(validate(copy())).toEqual([]);
  });

  it('Zwei beste Antworten: Fehler mit Datei und Runde', () => {
    const files = copy();
    const second = answersOf(files)[1];
    if (second) second.moodChange = 20;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers')).toContain('Runde 1');
  });

  it('Beste Antwort mit 0 ist ein Fehler', () => {
    const files = copy();
    const first = answersOf(files)[0];
    if (first) first.moodChange = 0;
    const second = answersOf(files)[1];
    if (second) second.moodChange = -5;
    expectErrorsIn(validate(files), 'beispieldialog');
  });

  it('Keine negative Antwort: Fehler mit Datei und Runde', () => {
    const files = copy();
    const third = answersOf(files)[2];
    if (third) {
      third.moodChange = 5;
      delete third.cardId;
    }
    const errors = validate(files);
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers')).toContain('negativ');
  });

  it('Betrag über 30 ist ein Fehler', () => {
    const files = copy();
    const third = answersOf(files)[2];
    if (third) third.moodChange = -31;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers/2/moodChange')).toContain('-31');
  });

  it('Karte an freundlicher Antwort: Fehler mit Datei und Antwort', () => {
    const files = copy();
    const first = answersOf(files)[0];
    if (first) first.cardId = 'beispielkarte';
    const errors = validate(files);
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers/0/cardId')).toContain('Antwort 1');
  });

  it('Karte an ausweichender Antwort ist ein Fehler', () => {
    const files = copy();
    const second = answersOf(files)[1];
    if (second) second.cardId = 'beispielkarte';
    expect(messageAt(validate(files), '/rounds/0/answers/1/cardId')).toContain('negativ');
  });

  it('Reaktion fehlt: ohne reactionKey Fehler mit Datei und Schlüssel der Antwort', () => {
    const files = copy();
    const second = answersOf(files)[1];
    if (second) delete second.reactionKey;
    const errors = validate(files);
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers/1/reactionKey')).toContain('dialogues.beispieldialog.round1.answer2');
  });

  it('Reaktion fehlt: Schlüssel ohne Text ist ein Fehler mit Datei und Schlüssel', () => {
    const errors = validate(copy(), localeWith('reaction2', ''));
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers/1/reactionKey')).toContain('dialogues.beispieldialog.round1.reaction2');
  });

  it('Antwort zu lang: 61 Zeichen sind ein Fehler mit Datei und Schlüssel, 60 nicht', () => {
    const errors = validate(copy(), localeWith('answer1', 'x'.repeat(61)));
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers/0/textKey')).toContain('dialogues.beispieldialog.round1.answer1');
    const base = copyLocale();
    const round = obj(obj(obj(base.dialogues).beispieldialog).round1);
    round.answer1 = 'x'.repeat(60);
    round.answer2 = 'y'.repeat(50);
    round.answer3 = 'z'.repeat(45);
    expect(validate(copy(), base)).toEqual([]);
  });

  it('Spruch über 90 und Reaktion über 80 Zeichen sind Fehler', () => {
    expect(messageAt(validate(copy(), localeWith('prompt', 'x'.repeat(91))), '/rounds/0/promptKey')).toContain('91');
    expect(messageAt(validate(copy(), localeWith('reaction1', 'x'.repeat(81))), '/rounds/0/answers/0/reactionKey')).toContain('81');
  });

  it('Antworten unterschiedlich lang: mehr als 30 % kürzer als die längste ist ein Fehler', () => {
    const locale = copyLocale();
    const round = obj(obj(obj(locale.dialogues).beispieldialog).round1);
    round.answer1 = 'x'.repeat(50);
    round.answer2 = 'y'.repeat(35);
    round.answer3 = 'z'.repeat(40);
    expect(validate(copy(), locale)).toEqual([]);
    round.answer2 = 'y'.repeat(34);
    const errors = validate(copy(), locale);
    expectErrorsIn(errors, 'beispieldialog');
    expect(messageAt(errors, '/rounds/0/answers')).toContain('30 %');
  });
});
