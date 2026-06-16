import type { ASTNode } from './ast-types';

const MATH_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  acosh: Math.acosh,
  atanh: Math.atanh,
  ln: Math.log,
  log: Math.log10,
  log2: Math.log2,
  log10: Math.log10,
  exp: Math.exp,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  sign: Math.sign,
  max: Math.max,
  min: Math.min,
  pow: Math.pow,
  sec: (x: number) => 1 / Math.cos(x),
  csc: (x: number) => 1 / Math.sin(x),
  cot: (x: number) => Math.cos(x) / Math.sin(x),
};

export function evaluate(node: ASTNode, vars: Record<string, number> = {}): number {
  switch (node.kind) {
    case 'number':
      return node.value;

    case 'identifier': {
      if (node.name in vars) return vars[node.name];
      if (node.name === 'pi') return Math.PI;
      if (node.name === 'e') return Math.E;
      return NaN;
    }

    case 'binary': {
      const left = evaluate(node.left, vars);
      const right = evaluate(node.right, vars);
      switch (node.op) {
        case '+': return left + right;
        case '-': return left - right;
        case '*': return left * right;
        case '/': return right === 0 ? NaN : left / right;
        case '^': return Math.pow(left, right);
        default: return NaN;
      }
    }

    case 'unary': {
      const operand = evaluate(node.operand, vars);
      switch (node.op) {
        case '-': return -operand;
        default: return NaN;
      }
    }

    case 'function': {
      const fn = MATH_FUNCTIONS[node.name];
      if (!fn) return NaN;
      const args = node.args.map(a => evaluate(a, vars));
      try {
        return fn(...args);
      } catch {
        return NaN;
      }
    }
  }
}

export function evaluateBatch(
  node: ASTNode,
  varName: string,
  values: number[],
  extraVars: Record<string, number> = {}
): number[] {
  const results = new Array(values.length);
  for (let i = 0; i < values.length; i++) {
    results[i] = evaluate(node, { ...extraVars, [varName]: values[i] });
  }
  return results;
}

export function evaluateBatch2D(
  node: ASTNode,
  varX: string,
  varY: string,
  xValues: number[],
  yValues: number[],
  extraVars: Record<string, number> = {}
): number[][] {
  const results: number[][] = [];
  for (let j = 0; j < yValues.length; j++) {
    const row: number[] = [];
    for (let i = 0; i < xValues.length; i++) {
      row.push(evaluate(node, { ...extraVars, [varX]: xValues[i], [varY]: yValues[j] }));
    }
    results.push(row);
  }
  return results;
}
