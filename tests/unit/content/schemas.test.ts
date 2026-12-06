import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadContentDir } from '../../../scripts/content/loadContentDir';
import { createContentAjv, SCHEMAS, type ContentDir } from '../../../scripts/content/validateContent';
import { LIFE_VALUE_KEYS } from '../../../src/core';

const FIXTURE_DATA = fileURLToPath(new URL('../../fixtures/content/valid/data', import.meta.url));

const SCHEMA_ID_BY_DIR: Readonly<Record<ContentDir, string>> = {
  characters: SCHEMAS.character.$id,
  levels: SCHEMAS.level.$id,
  dialogues: SCHEMAS.dialogue.$id,
  cards: SCHEMAS['knowledge-card'].$id,
  quizzes: SCHEMAS.quiz.$id,
};

describe('Inhaltsschemas', () => {
  it('kompilieren mit Ajv im Strict-Modus ohne Fehler', () => {
    const ajv = createContentAjv();
    for (const schema of Object.values(SCHEMAS)) {
      expect(() => ajv.getSchema(schema.$id), schema.$id).not.toThrow();
      expect(ajv.getSchema(schema.$id), schema.$id).toBeTypeOf('function');
    }
  });

  it('akzeptieren jede Datei des Beispielsatzes', () => {
    const ajv = createContentAjv();
    const { files, errors } = loadContentDir(FIXTURE_DATA);
    expect(errors).toEqual([]);
    expect(new Set(files.map((file) => file.dir))).toEqual(
      new Set(['characters', 'levels', 'dialogues', 'cards', 'quizzes']),
    );
    for (const { dir, file, data } of files) {
      const validate = ajv.getSchema(SCHEMA_ID_BY_DIR[dir]);
      expect(validate?.(data), `${file}: ${JSON.stringify(validate?.errors)}`).toBe(true);
    }
  });

  it('Lebenswerte im Level-Schema sind gleich LIFE_VALUE_KEYS aus src/core', () => {
    expect(SCHEMAS.level.properties.affectedLifeValues.items.enum).toEqual([...LIFE_VALUE_KEYS]);
  });
});

// ---------------------------------------------------------------------------------------------
// Meta-Test: Kein Schema erlaubt Freitext (Konvention für Textschlüssel, design.md Entscheidung 5)
// ---------------------------------------------------------------------------------------------

type SchemaNode = Record<string, unknown>;

function isNode(value: unknown): value is SchemaNode {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const SOURCE_SCHEMA_FILE = 'source.schema.json';
const CONSTRAINTS = ['enum', 'const', 'pattern', 'format'] as const;

function isKeyName(name: string): boolean {
  return name === 'id' || name.endsWith('Key') || name.endsWith('Keys');
}

/**
 * Findet Text-Eigenschaften ohne Einschränkung. Läuft rekursiv über properties, items, oneOf,
 * anyOf, allOf, if/then/else, not, $defs und aufgelöste $ref (außer dem Teilschema `source`).
 * Liefert je Fund „<Schema>: <Pfad im Schema>“.
 */
function findFreeTextFields(
  schemaName: string,
  root: SchemaNode,
  others: readonly SchemaNode[] = [],
): string[] {
  const findings: string[] = [];
  const visitedRefs = new Set<string>();

  /** Löst einen Verweis auf; `undefined` für das Teilschema `source` (ausgenommen). */
  const resolveRef = (ref: string, base: SchemaNode): SchemaNode | 'source' | undefined => {
    const [file, fragment = ''] = ref.split('#');
    let target: unknown = base;
    if (file) {
      if (file.endsWith(SOURCE_SCHEMA_FILE)) return 'source';
      target = others.find((schema) => String(schema.$id).endsWith(`/${file}`));
    }
    for (const part of fragment.split('/').filter((segment) => segment !== '')) {
      target = isNode(target) ? target[part] : undefined;
    }
    if (!isNode(target)) throw new Error(`${schemaName}: Verweis ${ref} nicht auflösbar`);
    return target;
  };

  /** Schema eines Feldes samt aufgelöster Verweise (für Typ und Einschränkungen). */
  const effective = (node: SchemaNode): SchemaNode | 'source' => {
    if (typeof node.$ref !== 'string') return node;
    const target = resolveRef(node.$ref, root);
    if (target === 'source' || target === undefined) return 'source';
    const resolved = effective(target);
    return resolved === 'source' ? 'source' : { ...resolved, ...node, $ref: undefined };
  };

  const allowsType = (node: SchemaNode, type: string): boolean =>
    node.type === undefined || node.type === type || (Array.isArray(node.type) && node.type.includes(type));
  const isConstrained = (node: SchemaNode): boolean => CONSTRAINTS.some((keyword) => keyword in node);

  const checkProperty = (name: string, schema: unknown, path: string): void => {
    if (!isNode(schema)) return;
    const node = effective(schema);
    if (node === 'source' || isKeyName(name)) return;
    if (allowsType(node, 'string') && !isConstrained(node)) findings.push(`${schemaName}: ${path}`);
    if (node.type === 'array' || (Array.isArray(node.type) && node.type.includes('array'))) {
      if (node.items === undefined) {
        if (node.maxItems !== 0) findings.push(`${schemaName}: ${path}/items`);
      } else if (isNode(node.items)) {
        const items = effective(node.items);
        if (items !== 'source' && allowsType(items, 'string') && !isConstrained(items)) {
          findings.push(`${schemaName}: ${path}/items`);
        }
      }
    }
  };

  const visit = (node: unknown, path: string): void => {
    if (!isNode(node)) return;
    if (typeof node.$ref === 'string') {
      const target = resolveRef(node.$ref, root);
      if (target !== 'source' && target !== undefined && !visitedRefs.has(node.$ref)) {
        visitedRefs.add(node.$ref);
        visit(target, `${path}→${node.$ref}`);
      }
    }
    if (isNode(node.properties)) {
      for (const [name, child] of Object.entries(node.properties)) {
        const childPath = `${path}/properties/${name}`;
        checkProperty(name, child, childPath);
        visit(child, childPath);
      }
    }
    for (const keyword of ['items', 'if', 'then', 'else', 'not'] as const) {
      visit(node[keyword], `${path}/${keyword}`);
    }
    for (const keyword of ['oneOf', 'anyOf', 'allOf'] as const) {
      const list = node[keyword];
      if (Array.isArray(list)) list.forEach((child, index) => visit(child, `${path}/${keyword}/${index}`));
    }
    if (isNode(node.$defs)) {
      for (const [name, child] of Object.entries(node.$defs)) visit(child, `${path}/$defs/${name}`);
    }
  };

  visit(root, '#');
  return findings;
}

describe('Schemas erlauben keinen Freitext', () => {
  const allSchemas = Object.values(SCHEMAS) as unknown as SchemaNode[];

  it.each(Object.keys(SCHEMAS).filter((name) => name !== 'source'))(
    'Schema %s hat nur IDs, Schlüssel oder eingeschränkte Textfelder',
    (name) => {
      const schema = SCHEMAS[name as keyof typeof SCHEMAS] as unknown as SchemaNode;
      expect(findFreeTextFields(name, schema, allSchemas)).toEqual([]);
    },
  );

  it('schlägt für ein Textfeld label ohne Einschränkung fehl und nennt Schema und Feld', () => {
    const schema: SchemaNode = {
      $id: 'https://schwitzermodus.github.io/v-quest/schemas/test.schema.json',
      type: 'object',
      properties: {
        id: { type: 'string', pattern: '^[a-z]+$' },
        rounds: {
          type: 'array',
          items: { $ref: '#/$defs/round' },
        },
      },
      $defs: {
        round: {
          type: 'object',
          properties: { label: { type: 'string' }, promptKey: { type: 'string' } },
        },
      },
    };
    expect(findFreeTextFields('test', schema, allSchemas)).toEqual([
      'test: #/properties/rounds/items→#/$defs/round/properties/label',
      'test: #/$defs/round/properties/label',
    ]);
  });

  it('findet auch eine Liste uneingeschränkter Texte und ein Freitextfeld in if/then', () => {
    const schema: SchemaNode = {
      type: 'object',
      properties: { tags: { type: 'array', items: { type: 'string' } } },
      if: { properties: { id: { const: 'x' } } },
      then: { properties: { note: { type: 'string', minLength: 1 } } },
    };
    expect(findFreeTextFields('test', schema)).toEqual([
      'test: #/properties/tags/items',
      'test: #/then/properties/note',
    ]);
  });

  it('akzeptiert eingeschränkte Felder wie Mechanik, Farbe oder Abrufdatum', () => {
    const schema: SchemaNode = {
      type: 'object',
      properties: {
        id: { type: 'string' },
        mechanic: { enum: ['quiz'] },
        color: { type: 'string', pattern: '^#[0-9A-F]{6}$' },
        accessed: { type: 'string', format: 'date' },
        titleKey: { type: 'string' },
        optionKeys: { type: 'array', items: { type: 'string' } },
        source: { $ref: 'source.schema.json' },
      },
    };
    expect(findFreeTextFields('test', schema)).toEqual([]);
  });
});
