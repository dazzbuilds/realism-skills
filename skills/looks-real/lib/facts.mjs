// Counts KNOWN, RELATIVE and GUESS in a facts file and finds claims without a source.
export function facts(md) {
  const out = { known: 0, relative: 0, guess: 0, problems: [] };
  md.split('\n').forEach((line, i) => {
    if (!/^\s*[|\-*]/.test(line) || /^\s*\|[\s:|-]+\|?\s*$/.test(line)) return;
    const m = line.match(/\b(KNOWN|RELATIVE|GUESS)\b/);
    if (!m) { if (/^\s*\|/.test(line) && !/label/i.test(line)) out.problems.push([i + 1, 'no label', line.trim()]); return; }
    if (/^\s*[-*|]?\s*\**(KNOWN|RELATIVE|GUESS)\**\s*=/.test(line)) return; // the line that explains the labels
    out[m[1].toLowerCase()]++;
    if (m[1] === 'KNOWN' && !/https?:\/\/|doi\.org|\bdoi:|ISBN/i.test(line)) out.problems.push([i + 1, 'KNOWN without a source', line.trim()]);
    if (m[1] === 'RELATIVE' && !/RELATIVE\s*[:(]\s*\w/.test(line)) out.problems.push([i + 1, 'RELATIVE to what?', line.trim()]);
  });
  return out;
}
