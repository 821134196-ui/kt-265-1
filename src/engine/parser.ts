import type { Token, TokenType } from './token-types';
import type { ASTNode } from './ast-types';
import { isBuiltinFunction, isConstant } from './token-types';

export interface ParseResult {
  ast: ASTNode | null;
  error: { message: string; start: number; end: number } | null;
}

class Parser {
  private tokens: Token[];
  private pos: number;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
    this.pos = 0;
  }

  parse(): ParseResult {
    try {
      if (this.tokens.length === 0 || (this.tokens.length === 1 && this.tokens[0].type === 'EOF')) {
        return { ast: null, error: { message: '表达式为空', start: 0, end: 0 } };
      }
      const ast = this.parseExpression();
      if (this.current().type !== 'EOF') {
        const tok = this.current();
        return { ast: null, error: { message: `意外的符号 '${tok.value}'`, start: tok.start, end: tok.end } };
      }
      return { ast, error: null };
    } catch (e: any) {
      return { ast: null, error: { message: e.message || '解析错误', start: e.start ?? 0, end: e.end ?? 0 } };
    }
  }

  private current(): Token {
    return this.tokens[this.pos] || this.tokens[this.tokens.length - 1];
  }

  private peek(): Token {
    return this.tokens[this.pos] || this.tokens[this.tokens.length - 1];
  }

  private advance(): Token {
    const tok = this.tokens[this.pos];
    this.pos++;
    return tok;
  }

  private expect(type: TokenType): Token {
    const tok = this.current();
    if (tok.type !== type) {
      throw { message: `期望 ${type}，得到 '${tok.value}'`, start: tok.start, end: tok.end };
    }
    return this.advance();
  }

  private parseExpression(): ASTNode {
    return this.parseAdditive();
  }

  private parseAdditive(): ASTNode {
    let left = this.parseMultiplicative();
    while (this.current().type === 'PLUS' || this.current().type === 'MINUS') {
      const op = this.advance().value as '+' | '-';
      const right = this.parseMultiplicative();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMultiplicative(): ASTNode {
    let left = this.parseImplicitMult();
    while (this.current().type === 'STAR' || this.current().type === 'SLASH') {
      const op = this.advance().value as '*' | '/';
      const right = this.parseImplicitMult();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseImplicitMult(): ASTNode {
    let left = this.parsePower();
    while (this.canImplicitMultiply()) {
      const right = this.parsePower();
      left = { kind: 'binary', op: '*', left, right };
    }
    return left;
  }

  private canImplicitMultiply(): boolean {
    const cur = this.current().type;
    return cur === 'IDENTIFIER' || cur === 'NUMBER' || cur === 'LPAREN';
  }

  private parsePower(): ASTNode {
    let base = this.parseUnary();
    if (this.current().type === 'CARET') {
      this.advance();
      const exp = this.parseUnary();
      base = { kind: 'binary', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parseUnary(): ASTNode {
    if (this.current().type === 'MINUS') {
      this.advance();
      const operand = this.parseUnary();
      return { kind: 'unary', op: '-', operand };
    }
    if (this.current().type === 'PLUS') {
      this.advance();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): ASTNode {
    const tok = this.current();

    if (tok.type === 'NUMBER') {
      this.advance();
      return { kind: 'number', value: parseFloat(tok.value) };
    }

    if (tok.type === 'IDENTIFIER') {
      this.advance();
      const name = tok.value;

      if (this.current().type === 'LPAREN' && isBuiltinFunction(name)) {
        this.advance();
        const args: ASTNode[] = [];
        if (this.current().type !== 'RPAREN') {
          args.push(this.parseExpression());
          while (this.current().type === 'COMMA') {
            this.advance();
            args.push(this.parseExpression());
          }
        }
        this.expect('RPAREN');
        return { kind: 'function', name, args };
      }

      if (isConstant(name)) {
        const constVal = name === 'pi' ? Math.PI : Math.E;
        return { kind: 'number', value: constVal };
      }

      return { kind: 'identifier', name };
    }

    if (tok.type === 'LPAREN') {
      this.advance();
      const expr = this.parseExpression();
      this.expect('RPAREN');
      return expr;
    }

    throw { message: `意外的符号 '${tok.value}'`, start: tok.start, end: tok.end };
  }
}

export function parse(tokens: Token[]): ParseResult {
  const parser = new Parser(tokens);
  return parser.parse();
}
