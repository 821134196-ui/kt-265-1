export type TokenType =
  | 'NUMBER'
  | 'IDENTIFIER'
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'CARET'
  | 'LPAREN'
  | 'RPAREN'
  | 'COMMA'
  | 'EQUALS'
  | 'EOF';

export interface Token {
  type: TokenType;
  value: string;
  start: number;
  end: number;
}

const KEYWORDS = new Set(['pi', 'e']);
const BUILTIN_FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'ln', 'log', 'log2', 'log10', 'exp',
  'sqrt', 'cbrt', 'abs', 'floor', 'ceil', 'round', 'sign',
  'max', 'min', 'pow',
  'sec', 'csc', 'cot',
]);

export function isBuiltinFunction(name: string): boolean {
  return BUILTIN_FUNCTIONS.has(name);
}

export function isConstant(name: string): boolean {
  return KEYWORDS.has(name);
}

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    if (input[i] === ' ' || input[i] === '\t' || input[i] === '\n' || input[i] === '\r') {
      i++;
      continue;
    }

    const start = i;

    if ((input[i] >= '0' && input[i] <= '9') || (input[i] === '.' && i + 1 < input.length && input[i + 1] >= '0' && input[i + 1] <= '9')) {
      let num = '';
      while (i < input.length && ((input[i] >= '0' && input[i] <= '9') || input[i] === '.')) {
        num += input[i];
        i++;
      }
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        num += input[i];
        i++;
        if (i < input.length && (input[i] === '+' || input[i] === '-')) {
          num += input[i];
          i++;
        }
        while (i < input.length && input[i] >= '0' && input[i] <= '9') {
          num += input[i];
          i++;
        }
      }
      tokens.push({ type: 'NUMBER', value: num, start, end: i });
      continue;
    }

    if ((input[i] >= 'a' && input[i] <= 'z') || (input[i] >= 'A' && input[i] <= 'Z') || input[i] === '_') {
      let ident = '';
      while (i < input.length && ((input[i] >= 'a' && input[i] <= 'z') || (input[i] >= 'A' && input[i] <= 'Z') || (input[i] >= '0' && input[i] <= '9') || input[i] === '_')) {
        ident += input[i];
        i++;
      }
      tokens.push({ type: 'IDENTIFIER', value: ident, start, end: i });
      continue;
    }

    switch (input[i]) {
      case '+': tokens.push({ type: 'PLUS', value: '+', start, end: i + 1 }); break;
      case '-': tokens.push({ type: 'MINUS', value: '-', start, end: i + 1 }); break;
      case '*': tokens.push({ type: 'STAR', value: '*', start, end: i + 1 }); break;
      case '/': tokens.push({ type: 'SLASH', value: '/', start, end: i + 1 }); break;
      case '^': tokens.push({ type: 'CARET', value: '^', start, end: i + 1 }); break;
      case '(': tokens.push({ type: 'LPAREN', value: '(', start, end: i + 1 }); break;
      case ')': tokens.push({ type: 'RPAREN', value: ')', start, end: i + 1 }); break;
      case ',': tokens.push({ type: 'COMMA', value: ',', start, end: i + 1 }); break;
      case '=': tokens.push({ type: 'EQUALS', value: '=', start, end: i + 1 }); break;
      default:
        throw { message: `意外字符 '${input[i]}'`, start: i, end: i + 1 };
    }
    i++;
  }

  tokens.push({ type: 'EOF', value: '', start: i, end: i });
  return tokens;
}
