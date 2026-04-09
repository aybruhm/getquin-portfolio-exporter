import { Transaction } from '../types';

/**
 * Simple expression parser for safe evaluation of mathematical formulas.
 * Supports basic arithmetic (+, -, *, /) and whitelisted field references.
 */
class ExpressionParser {
  private tokens: Token[] = [];
  private position = 0;
  private allowedFields = ['units', 'price', 'costs', 'taxes'];

  private tokenize(expr: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;

    while (i < expr.length) {
      // Skip whitespace
      if (/\s/.test(expr[i])) {
        i++;
        continue;
      }

      // Numbers
      if (/\d/.test(expr[i])) {
        let num = '';
        while (i < expr.length && /[\d.]/.test(expr[i])) {
          num += expr[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: parseFloat(num) });
      }
      // Field identifiers
      else if (/[a-zA-Z_]/.test(expr[i])) {
        let field = '';
        while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
          field += expr[i];
          i++;
        }
        if (!this.allowedFields.includes(field)) {
          throw new Error(`Field "${field}" is not allowed`);
        }
        tokens.push({ type: 'FIELD', value: field });
      }
      // Operators
      else if ('+-*/()'.includes(expr[i])) {
        if (expr[i] === '+') tokens.push({ type: 'OPERATOR', value: '+' });
        else if (expr[i] === '-') tokens.push({ type: 'OPERATOR', value: '-' });
        else if (expr[i] === '*') tokens.push({ type: 'OPERATOR', value: '*' });
        else if (expr[i] === '/') tokens.push({ type: 'OPERATOR', value: '/' });
        else if (expr[i] === '(') tokens.push({ type: 'LPAREN', value: '(' });
        else if (expr[i] === ')') tokens.push({ type: 'RPAREN', value: ')' });
        i++;
      } else {
        throw new Error(`Unexpected character: ${expr[i]}`);
      }
    }

    return tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private consume(): Token | undefined {
    return this.tokens[this.position++];
  }

  private parseExpression(): ASTNode {
    return this.parseAdditive();
  }

  private parseAdditive(): ASTNode {
    let left = this.parseMultiplicative();

    while (this.peek() && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume()!.value as '+' | '-';
      const right = this.parseMultiplicative();
      left = { type: 'BinaryOp', operator: op, left, right };
    }

    return left;
  }

  private parseMultiplicative(): ASTNode {
    let left = this.parsePrimary();

    while (this.peek() && (this.peek()?.value === '*' || this.peek()?.value === '/')) {
      const op = this.consume()!.value as '*' | '/';
      const right = this.parsePrimary();
      left = { type: 'BinaryOp', operator: op, left, right };
    }

    return left;
  }

  private parsePrimary(): ASTNode {
    const token = this.peek();

    if (!token) {
      throw new Error('Unexpected end of expression');
    }

    if (token.type === 'NUMBER') {
      this.consume();
      return { type: 'Number', value: token.value as number };
    }

    if (token.type === 'FIELD') {
      this.consume();
      return { type: 'Field', name: token.value as string };
    }

    if (token.type === 'LPAREN') {
      this.consume();
      const expr = this.parseExpression();
      if (this.peek()?.type !== 'RPAREN') {
        throw new Error('Expected closing parenthesis');
      }
      this.consume();
      return expr;
    }

    if (token.type === 'OPERATOR' && token.value === '-') {
      this.consume();
      const operand = this.parsePrimary();
      return { type: 'UnaryOp', operator: '-', operand };
    }

    throw new Error(`Unexpected token: ${token.type}`);
  }

  parse(expr: string): ASTNode {
    this.tokens = this.tokenize(expr);
    this.position = 0;
    return this.parseExpression();
  }
}

interface Token {
  type: 'NUMBER' | 'FIELD' | 'OPERATOR' | 'LPAREN' | 'RPAREN';
  value: string | number;
}

type ASTNode =
  | { type: 'Number'; value: number }
  | { type: 'Field'; name: string }
  | { type: 'BinaryOp'; operator: '+' | '-' | '*' | '/'; left: ASTNode; right: ASTNode }
  | { type: 'UnaryOp'; operator: '-'; operand: ASTNode };

/**
 * Evaluates an AST node given a transaction context.
 */
function evaluateAST(node: ASTNode, transaction: Transaction): number {
  if (node.type === 'Number') {
    return node.value;
  }

  if (node.type === 'Field') {
    const value = (transaction as any)[node.name];
    if (typeof value !== 'number') {
      throw new Error(`Field "${node.name}" is not a number`);
    }
    return value;
  }

  if (node.type === 'UnaryOp') {
    const operand = evaluateAST(node.operand, transaction);
    if (node.operator === '-') {
      return -operand;
    }
  }

  if (node.type === 'BinaryOp') {
    const left = evaluateAST(node.left, transaction);
    const right = evaluateAST(node.right, transaction);

    switch (node.operator) {
      case '+':
        return left + right;
      case '-':
        return left - right;
      case '*':
        return left * right;
      case '/':
        if (right === 0) {
          throw new Error('Division by zero');
        }
        return left / right;
    }
  }

  throw new Error('Unknown AST node type');
}

/**
 * Safely evaluates a mathematical formula using fields from the transaction object.
 * Supports basic arithmetic operations and whitelisted fields.
 * Uses a safe expression parser instead of Function constructor.
 * @param formula The formula string (e.g., "(units * price) + costs")
 * @param transaction The transaction object
 * @returns The computed number or undefined if invalid
 */
export function computeField(formula: string, transaction: Transaction): number | undefined {
  try {
    const parser = new ExpressionParser();
    const ast = parser.parse(formula);
    const result = evaluateAST(ast, transaction);

    // Ensure result is a valid finite number
    return typeof result === 'number' && isFinite(result) ? result : undefined;
  } catch (error) {
    // Return undefined on any parse or evaluation error
    return undefined;
  }
}
