export { tokenize, isBuiltinFunction, isConstant } from './token-types';
export type { Token, TokenType } from './token-types';
export { parse } from './parser';
export type { ParseResult } from './parser';
export { evaluate, evaluateBatch, evaluateBatch2D } from './evaluator';
export { extractParameters } from './ast-types';
export type { ASTNode, BinaryNode, UnaryNode, NumberNode, IdentifierNode, FunctionCallNode, BinaryOp, UnaryOp } from './ast-types';

import { tokenize } from './token-types';
import { parse } from './parser';
import type { ASTNode } from './ast-types';
import type { ParseError } from '@/types';

export interface CompileResult {
  ast: ASTNode | null;
  error: ParseError | null;
}

export function compileExpression(input: string): CompileResult {
  try {
    const tokens = tokenize(input);
    const result = parse(tokens);
    if (result.error) {
      return {
        ast: null,
        error: {
          message: result.error.message,
          start: result.error.start,
          end: result.error.end,
        },
      };
    }
    return { ast: result.ast, error: null };
  } catch (e: any) {
    return {
      ast: null,
      error: {
        message: e.message || '未知错误',
        start: e.start ?? 0,
        end: e.end ?? 0,
      },
    };
  }
}
