// Counts what a project took, from the Claude Code history on this computer. Reads only counts,
// never prints a message, sends nothing.
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { homedir } from 'node:os';

const files = (dir, out = []) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) files(p, out); else if (e.name.endsWith('.jsonl')) out.push(p); } return out; };
export const folderName = (project) => project.replace(/[^A-Za-z0-9]/g, '-');

/** mentions: also count sessions started elsewhere that work in `project` (slower, reads every session). */
export async function numbers({ project, root = join(homedir(), '.claude', 'projects'), since = 0, until = Infinity, mentions = false, onFile } = {}) {
  if (!existsSync(root)) throw new Error(`no Claude Code history in ${root}`);
  const own = join(root, folderName(project));
  if (!mentions && !existsSync(own)) throw new Error(`no Claude Code session was started in ${project}. Give the folder you started it in, or add --everywhere to count all sessions that mention it`);
  const all = files(mentions ? root : own).filter((f) => statSync(f).mtimeMs >= since);
  const seen = new Set(), days = new Set(), models = {}, tools = {}, tokens = { fresh: 0, written: 0, cacheMade: 0, cacheRead: 0 }; let sessions = 0, helpers = 0, first = Infinity, last = 0;
  for (const f of all) {
    onFile?.(f); let used = f.startsWith(own + '/'); const waiting = []; let counted = false;
    const take = (j) => {
      const t = Date.parse(j.timestamp); if (!(t >= since && t <= until)) return; const m = j.message, u = m.usage;
      if (!counted) { counted = true; /(^|\/)agent-|\/subagents\//.test(f) ? helpers++ : sessions++; }
      first = Math.min(first, t); last = Math.max(last, t); days.add(new Date(t).toLocaleDateString('sv'));
      for (const c of Array.isArray(m.content) ? m.content : []) if (c.type === 'tool_use' && !seen.has(c.id)) { seen.add(c.id); tools[c.name] = (tools[c.name] || 0) + 1; }
      const k = `${m.id}|${j.requestId}`; if (seen.has(k)) return; seen.add(k); // one answer is written on several lines
      models[m.model] = (models[m.model] || 0) + (u.output_tokens || 0); tokens.fresh += u.input_tokens || 0; tokens.written += u.output_tokens || 0; tokens.cacheMade += u.cache_creation_input_tokens || 0; tokens.cacheRead += u.cache_read_input_tokens || 0;
    };
    for await (const line of createInterface({ input: createReadStream(f), crlfDelay: Infinity })) {
      if (!used && line.includes(project)) { used = true; waiting.splice(0).forEach(take); }
      if (!line.includes('"usage"')) continue; let j; try { j = JSON.parse(line); } catch { continue; }
      if (j.type !== 'assistant' || !j.message?.usage) continue; used ? take(j) : waiting.length < 5000 && waiting.push(j);
    }
  }
  const search = Object.entries(tools).filter(([n]) => /search|fetch/i.test(n) && !/ToolSearch/.test(n)).reduce((s, [, v]) => s + v, 0);
  return { sessions, helpers, days: days.size, hours: last > first ? (last - first) / 36e5 : 0, tokens: { ...tokens, all: Object.values(tokens).reduce((a, b) => a + b, 0) }, toolCalls: Object.values(tools).reduce((a, b) => a + b, 0), searchesAndPages: search, tools: Object.fromEntries(Object.entries(tools).sort((a, b) => b[1] - a[1]).slice(0, 12)), models };
}
