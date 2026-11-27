'use strict';
// Babel plugin: rewrites
//   let a = 1; let b = 2; refreshers([a, b]);
// into
//   const _r = useRefreshers({ a: 1, b: 2 });
// and turns every use of `a` / `b` (reads, assignments, ++) into `_r.a` / `_r.b`.
const LIB = 'refreshers-js';

module.exports = function refreshersPlugin({ types: t }) {
  function handle(fnPath) {
    const body = fnPath.get('body');
    if (!body.isBlockStatement()) return;

    const stmt = body.get('body').find(
      (s) =>
        s.isExpressionStatement() &&
        t.isCallExpression(s.node.expression) &&
        t.isIdentifier(s.node.expression.callee, { name: 'refreshers' })
    );
    if (!stmt) return;

    const call = stmt.get('expression');
    const importBinding = fnPath.scope.getBinding('refreshers');
    if (
      !importBinding ||
      !importBinding.path.isImportSpecifier() ||
      importBinding.path.parent.source.value !== LIB
    ) {
      return;
    }
    const arg = call.node.arguments[0];
    if (!t.isArrayExpression(arg) || !arg.elements.every((e) => t.isIdentifier(e))) {
      throw call.buildCodeFrameError('refreshers([...]) takes an array of plain variable names.');
    }

    const storeId = fnPath.scope.generateUidIdentifier('r');
    const useId = fnPath.scope.generateUidIdentifier('useRefreshers');
    const props = [];
    const bindings = [];

    for (const el of arg.elements) {
      const binding = fnPath.scope.getBinding(el.name);
      const declarator = binding && binding.path;
      if (
        !declarator ||
        !declarator.isVariableDeclarator() ||
        declarator.parent.kind !== 'let' ||
        !t.isIdentifier(declarator.node.id) ||
        declarator.scope !== fnPath.scope
      ) {
        throw stmt.buildCodeFrameError(
          `refreshers: "${el.name}" must be declared with \`let\` at the top of this component.`
        );
      }
      props.push(t.objectProperty(t.identifier(el.name), declarator.node.init || t.identifier('undefined')));
      bindings.push({ name: el.name, binding, declarator });
    }

    const member = (name) => t.memberExpression(t.cloneNode(storeId), t.identifier(name));

    for (const { name, binding } of bindings) {
      for (const ref of binding.referencePaths) {
        if (ref.parentPath.isObjectProperty({ shorthand: true })) ref.parentPath.node.shorthand = false;
        ref.replaceWith(member(name));
      }
      for (const v of binding.constantViolations) {
        if (v.isAssignmentExpression() && t.isIdentifier(v.node.left, { name })) {
          v.get('left').replaceWith(member(name));
        } else if (v.isUpdateExpression()) {
          v.get('argument').replaceWith(member(name));
        } else {
          throw v.buildCodeFrameError(`refreshers: unsupported assignment to "${name}".`);
        }
      }
    }

    for (const { declarator } of bindings) {
      const decl = declarator.parentPath;
      declarator.remove();
      if (decl.node && decl.node.declarations.length === 0) decl.remove();
    }

    // Reuse the user's import: add `useRefreshers` next to `refreshers`.
    importBinding.path.parentPath.pushContainer(
      'specifiers',
      t.importSpecifier(useId, t.identifier('useRefreshers'))
    );

    stmt.replaceWith(
      t.variableDeclaration('const', [
        t.variableDeclarator(storeId, t.callExpression(useId, [t.objectExpression(props)])),
      ])
    );
  }

  return {
    name: 'refreshers-js',
    visitor: {
      Function: handle,
    },
  };
};
