// PreToolUse hook: blocks Write/Edit/MultiEdit calls that would leave an inline
// credential in .mcp.json. Exit code 2 blocks the call and shows stderr to Claude.
// Credential values are never printed, only where they were found.
const fs = require('node:fs');
const path = require('node:path');

// Formats that are recognisably a credential wherever they appear.
const TOKEN_PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{16,}/, // OpenAI, Anthropic
  /\b[sr]k_(live|test)_[A-Za-z0-9]{16,}/, // Stripe
  /\bgh[pousr]_[A-Za-z0-9]{20,}/, // GitHub
  /\bgithub_pat_[A-Za-z0-9_]{20,}/,
  /\bglpat-[A-Za-z0-9_-]{20,}/, // GitLab
  /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/, // Slack
  /\bAKIA[0-9A-Z]{16}\b/, // AWS access key id
  /\bAIza[0-9A-Za-z_-]{35}/, // Google API key
  /\bnpm_[A-Za-z0-9]{36}/,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/, // JWT
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{12,}/i,
  /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]*:[^/\s@]+@/i, // user:password@host
];

// Names of settings that hold a credential: env vars, headers, flags, URL params.
const SECRET_NAME = /(api|access|private)[-_]?key|token|secret|passw(or)?d|pwd|credential|authorization|cookie|(^|[-_])(auth|key|pat)$/i;
// Names that only describe a credential, such as TOKEN_URL or API_KEY_FILE.
const HARMLESS_NAME = /(url|uri|endpoint|file|path|dir|type|mode|name|tokens|expiry|ttl|enabled)$/i;

const isSecretName = (name) => SECRET_NAME.test(name) && !HARMLESS_NAME.test(name);

// Removes ${VAR} references. A ${VAR:-default} fallback is inline text, so it is kept.
const stripReferences = (value) =>
  value.replace(/\$\{[A-Za-z_][A-Za-z0-9_.:]*?(?::-([^}]*))?\}/g, (_, fallback) => fallback ?? '');

// True if something literal is left once references, auth schemes and <placeholders> are gone.
const isLiteral = (value) =>
  stripReferences(value)
    .replace(/^\s*(Bearer|Basic|Token|ApiKey)\b/i, '')
    .replace(/<[^<>]*>/g, '')
    .trim() !== '';

function scanString(value, name, where, findings) {
  const literal = stripReferences(value);
  if (TOKEN_PATTERNS.some((pattern) => pattern.test(literal))) {
    findings.push(`${where}: looks like a token, key or password`);
    return;
  }
  if (isSecretName(name) && isLiteral(value)) {
    findings.push(`${where}: literal value for a credential setting`);
    return;
  }
  // NAME=value, --name=value and ?name=value inside args, commands and URLs.
  for (const [, key, assigned] of value.matchAll(/([A-Za-z0-9_-]+)=(\$\{[^}]*\}|[^\s&;"']+)/g)) {
    if (isSecretName(key.replace(/^-+/, '')) && isLiteral(assigned)) {
      findings.push(`${where}: literal value assigned to "${key}"`);
      return;
    }
  }
}

function scan(node, name, where, findings) {
  if (typeof node === 'string') {
    scanString(node, name, where, findings);
  } else if (Array.isArray(node)) {
    node.forEach((item, i) => {
      // A flag and its value as separate args: ["--token", "abc123"].
      const previous = node[i - 1];
      const flag = typeof previous === 'string' && /^--?[A-Za-z0-9_-]+$/.test(previous) ? previous.replace(/^-+/, '') : '';
      const isValue = flag && typeof item === 'string' && !item.startsWith('-');
      scan(item, isValue ? flag : name, `${where}[${i}]`, findings);
    });
  } else if (node && typeof node === 'object') {
    for (const [key, child] of Object.entries(node)) {
      scan(child, key, where ? `${where}.${key}` : key, findings);
    }
  }
}

// The file's text as it would be after the tool call.
function resultingContent(toolName, input, file) {
  if (toolName === 'Write') return input.content;

  const lf = (text) => text.replace(/\r\n/g, '\n');
  let content = fs.existsSync(file) ? lf(fs.readFileSync(file, 'utf8')) : '';
  for (const edit of input.edits ?? [input]) {
    const before = lf(edit.old_string);
    const after = lf(edit.new_string);
    if (before === '') {
      content = after;
    } else if (!content.includes(before)) {
      throw new Error('old_string was not found, so the result cannot be checked');
    } else {
      // A replacer function keeps "$" in the new text from being interpreted.
      content = edit.replace_all ? content.split(before).join(after) : content.replace(before, () => after);
    }
  }
  return content;
}

function block(reason) {
  process.stderr.write(
    `Blocked: ${reason}\n` +
      'Never write credential values inline to .mcp.json. Reference an environment variable instead, ' +
      'for example "${GITHUB_TOKEN}", and let the user set its value outside the repository.\n',
  );
  process.exit(2);
}

try {
  const { tool_name: toolName, tool_input: input, cwd } = JSON.parse(fs.readFileSync(0, 'utf8'));
  const file = input?.file_path;
  if (!file || path.basename(file).toLowerCase() !== '.mcp.json') process.exit(0);

  const content = resultingContent(toolName, input, path.resolve(cwd ?? '.', file));
  let config;
  try {
    config = JSON.parse(content.replace(/^\uFEFF/, ''));
  } catch {
    // The parser's own message can quote the file, so it is not passed on.
    block('the resulting .mcp.json is not valid JSON, so it cannot be checked.');
  }

  const findings = [];
  scan(config, '', '', findings);
  if (findings.length) block(`inline credential in .mcp.json:\n- ${findings.join('\n- ')}`);
  process.exit(0);
} catch (error) {
  // Fail closed: a call that cannot be checked is not allowed through.
  block(`the .mcp.json secret check failed (${error.message}).`);
}
