export type BinaryOp = '+' | '-' | '*' | '/' | '^';
export type UnaryOp = '-';

export interface NumberNode {
  kind: 'number';
  value: number;
}

export interface IdentifierNode {
  kind: 'identifier';
  name: string;
}

export interface BinaryNode {
  kind: 'binary';
  op: BinaryOp;
  left: ASTNode;
  right: ASTNode;
}

export interface UnaryNode {
  kind: 'unary';
  op: UnaryOp;
  operand: ASTNode;
}

export interface FunctionCallNode {
  kind: 'function';
  name: string;
  args: ASTNode[];
}

export type ASTNode = NumberNode | IdentifierNode | BinaryNode | UnaryNode | FunctionCallNode;

export function extractParameters(node: ASTNode, knownVars: Set<string>): Set<string> {
  const params = new Set<string>();

  function walk(n: ASTNode) {
    switch (n.kind) {
      case 'number':
        break;
      case 'identifier':
        if (!knownVars.has(n.name)) {
          params.add(n.name);
        }
        break;
      case 'binary':
        walk(n.left);
        walk(n.right);
        break;
      case 'unary':
        walk(n.operand);
        break;
      case 'function':
        for (const arg of n.args) {
          walk(arg);
        }
        break;
    }
  }

  walk(node);
  return params;
}
