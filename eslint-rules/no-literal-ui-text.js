/**
 * Verbietet fest einprogrammierte Texte in sichtbaren Phaser-Textobjekten.
 * Texte müssen über t('schluessel') aus locales/de.json kommen.
 *
 * Gemeldet werden String-Literale und Template-Literale mit Buchstaben als
 *   - 3. Argument von  *.add.text(x, y, TEXT)  /  *.make.text(...)  /  *.add.bitmapText(x, y, font, TEXT) (4. Arg.)
 *   - 1. Argument von  *.setText(TEXT)
 * Erlaubt: leere Strings, Strings ohne Buchstaben (z. B. "3", "×", "–").
 */

const LETTER = /\p{L}/u;

function literalText(node) {
  if (!node) return null;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral') return node.quasis.map((q) => q.value.cooked ?? '').join('');
  return null;
}

function calleeName(callee) {
  if (callee.type !== 'MemberExpression' || callee.computed) return null;
  return callee.property.type === 'Identifier' ? callee.property.name : null;
}

function calleeObjectName(callee) {
  const obj = callee.object;
  if (obj?.type === 'MemberExpression' && !obj.computed && obj.property.type === 'Identifier') {
    return obj.property.name;
  }
  return null;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'problem',
    docs: { description: 'Sichtbare Texte müssen aus der Sprachdatei kommen (t()).' },
    messages: {
      literal: 'Fest einprogrammierter Text „{{text}}“. Bitte über t(\'…\') aus locales/de.json laden.',
    },
    schema: [],
  },
  create(context) {
    function check(argNode) {
      const text = literalText(argNode);
      if (text !== null && LETTER.test(text)) {
        context.report({ node: argNode, messageId: 'literal', data: { text: text.slice(0, 40) } });
      }
    }
    return {
      CallExpression(node) {
        const name = calleeName(node.callee);
        if (!name) return;
        const owner = calleeObjectName(node.callee);
        if (name === 'setText') {
          check(node.arguments[0]);
        } else if (name === 'text' && (owner === 'add' || owner === 'make')) {
          check(node.arguments[2]);
        } else if (name === 'bitmapText' && owner === 'add') {
          check(node.arguments[3]);
        }
      },
    };
  },
};
