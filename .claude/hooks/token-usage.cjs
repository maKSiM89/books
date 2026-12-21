// Stop hook: prints token usage for the interaction that just finished.
const fs = require('fs');

let raw = '';
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  try {
    const { transcript_path } = JSON.parse(raw);
    const lines = fs.readFileSync(transcript_path, 'utf8').split('\n').filter(Boolean);
    const entries = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);

    const isPrompt = (e) =>
      e.type === 'user' && !e.isSidechain &&
      !(Array.isArray(e.message?.content) && e.message.content.some((c) => c.type === 'tool_result'));

    let start = 0;
    entries.forEach((e, i) => { if (isPrompt(e)) start = i; });

    const seen = new Map(); // dedupe streamed chunks by message id (last wins)
    entries.slice(start).forEach((e, i) => {
      if (e.type === 'assistant' && e.message?.usage) seen.set(e.message.id || `n${i}`, e.message.usage);
    });

    const t = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 };
    let lastCtx = 0;
    for (const u of seen.values()) {
      t.input += u.input_tokens || 0;
      t.output += u.output_tokens || 0;
      t.cacheWrite += u.cache_creation_input_tokens || 0;
      t.cacheRead += u.cache_read_input_tokens || 0;
      lastCtx = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
    }
    const calls = seen.size;
    if (!calls) return;

    const totalIn = t.input + t.cacheWrite + t.cacheRead;
    const hit = totalIn ? Math.round((t.cacheRead / totalIn) * 100) : 0;
    const f = (n) => n.toLocaleString('en-US');
    const tips = [];
    if (lastCtx > 100000) tips.push('context >100k: run /compact or /clear between unrelated tasks');
    if (calls > 15) tips.push(`${calls} model calls: narrow the task or delegate searches to a subagent`);
    if (totalIn > 20000 && hit < 50) tips.push(`cache hit ${hit}%: avoid editing CLAUDE.md/tools/model mid-session`);
    if (t.output > 8000) tips.push('large output: ask for concise answers or a smaller scope');

    const msg =
      `Tokens this interaction (${calls} calls): in ${f(t.input)} | out ${f(t.output)} | ` +
      `cache write ${f(t.cacheWrite)} | cache read ${f(t.cacheRead)} (hit ${hit}%) | context now ~${f(lastCtx)}` +
      (tips.length ? `\nQuick tips: ${tips.join('; ')}. Run the token-advisor agent for doc-backed advice.` : '');
    process.stdout.write(JSON.stringify({ systemMessage: msg }));
  } catch (err) {
    process.stderr.write(`token-usage hook error: ${err.message}\n`);
  }
});
