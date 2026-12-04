export type QueryNode =
  | { type: "term"; value: string }
  | { type: "and" | "or"; left: QueryNode; right: QueryNode }
  | { type: "not"; child: QueryNode };

export interface ParsedQuery {
  ast: QueryNode | null;
  chips: { label: string; kind: "term" | "and" | "or" | "not" | "paren" }[];
  error?: string;
  terms: string[];
}

type Token = { kind: "term" | "and" | "or" | "not" | "lparen" | "rparen"; value: string };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ kind: ch === "(" ? "lparen" : "rparen", value: ch });
      i += 1;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let value = "";
      while (j < input.length && input[j] !== '"') {
        value += input[j];
        j += 1;
      }
      tokens.push({ kind: "term", value: value.trim() });
      i = j + 1;
      continue;
    }
    let j = i;
    let value = "";
    while (j < input.length && !/[\s()"]/.test(input[j])) {
      value += input[j];
      j += 1;
    }
    const upper = value.toUpperCase();
    if (upper === "AND" || upper === "OR" || upper === "NOT") {
      tokens.push({ kind: upper.toLowerCase() as "and" | "or" | "not", value: upper });
    } else if (value) {
      tokens.push({ kind: "term", value });
    }
    i = j;
  }
  return tokens;
}

export function parseQuery(input: string): ParsedQuery {
  const tokens = tokenize(input);
  const chips: ParsedQuery["chips"] = [];
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseOr(): QueryNode | null {
    let left = parseAnd();
    while (peek()?.kind === "or") {
      consume();
      chips.push({ label: "OR", kind: "or" });
      const right = parseAnd();
      if (!right) return left;
      left = left ? { type: "or", left, right } : right;
    }
    return left;
  }

  function parseAnd(): QueryNode | null {
    let left = parseUnary();
    while (true) {
      const token = peek();
      if (!token) break;
      if (token.kind === "and") {
        consume();
        chips.push({ label: "AND", kind: "and" });
        const right = parseUnary();
        if (right) left = left ? { type: "and", left, right } : right;
        continue;
      }
      if (token.kind === "term" || token.kind === "lparen" || token.kind === "not") {
        const right = parseUnary();
        if (right) left = left ? { type: "and", left, right } : right;
        continue;
      }
      break;
    }
    return left;
  }

  function parseUnary(): QueryNode | null {
    const token = peek();
    if (!token) return null;
    if (token.kind === "not") {
      consume();
      chips.push({ label: "NOT", kind: "not" });
      const child = parseUnary();
      return child ? { type: "not", child } : null;
    }
    if (token.kind === "lparen") {
      consume();
      chips.push({ label: "(", kind: "paren" });
      const inner = parseOr();
      if (peek()?.kind === "rparen") {
        consume();
        chips.push({ label: ")", kind: "paren" });
      }
      return inner;
    }
    if (token.kind === "term") {
      consume();
      chips.push({ label: token.value, kind: "term" });
      return { type: "term", value: token.value };
    }
    consume();
    return null;
  }

  const ast = parseOr();
  const terms = chips.filter((c) => c.kind === "term").map((c) => c.label);

  if (tokens.length === 0) return { ast: null, chips: [], terms: [] };

  if (pos !== tokens.length) {
    return { ast, chips, error: "Unexpected token — check your parentheses and operators.", terms };
  }
  if (tokens.filter((t) => t.kind === "lparen").length !== tokens.filter((t) => t.kind === "rparen").length) {
    return { ast, chips, error: "Unbalanced parentheses in the query.", terms };
  }
  return { ast, chips, terms };
}

export function evaluateQuery(node: QueryNode, haystack: string): boolean {
  const text = haystack.toLowerCase();
  switch (node.type) {
    case "term":
      return text.includes(node.value.toLowerCase());
    case "and":
      return evaluateQuery(node.left, text) && evaluateQuery(node.right, text);
    case "or":
      return evaluateQuery(node.left, text) || evaluateQuery(node.right, text);
    case "not":
      return !evaluateQuery(node.child, text);
    default:
      return false;
  }
}
