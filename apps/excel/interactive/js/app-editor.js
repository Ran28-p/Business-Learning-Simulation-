/* app-editor.js — adaptor editor: memakai CodeMirror 6 (vendor/codemirror) bila tersedia; jika gagal dimuat, jatuh ke <textarea> polos
 * dengan antarmuka yang sama (getValue, setValue, focus, setReadOnly, markLine, getBreakpoints, setBreakpoints, insert, indent, outdent, format). */
(function (g) {
  'use strict';
  function formatText(code) {
    if (g.CM6VBA && g.CM6VBA.formatText) return g.CM6VBA.formatText(code);
    let depth = 0; const out = [];
    for (const raw of code.split('\n')) {
      const t = raw.trim(); if (!t) { out.push(''); continue; }
      const l = t.toLowerCase().replace(/'.*$/, '').trim(); let pre = 0;
      if (/^end\s+select\b/.test(l)) depth -= 2; else if (/^(end\s+(if|sub|function|with)\b|next\b|loop\b|wend\b)/.test(l)) depth -= 1; else if (/^(else\b|elseif\b|case\b)/.test(l)) pre = -1;
      if (depth < 0) depth = 0;
      out.push('    '.repeat(Math.max(0, depth + pre)) + t);
      if (/^(public\s+|private\s+|friend\s+|static\s+)?(sub|function)\b/.test(l) || /^if\b.*\bthen$/.test(l) || /^(for|do|while|with)\b/.test(l)) depth += 1; else if (/^select\s+case\b/.test(l)) depth += 2;
    }
    return out.join('\n');
  }

  function createPlain(parent, opts) {
    const ta = document.createElement('textarea');
    ta.id = 'xlVbaAnswer'; ta.className = 'xl-plain-editor'; ta.setAttribute('wrap', 'off'); ta.setAttribute('spellcheck', 'false'); ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('aria-label', opts.label || 'Kode makro VBA');
    if (opts.describedBy) ta.setAttribute('aria-describedby', opts.describedBy);
    ta.value = opts.doc || ''; parent.appendChild(ta);
    let trap = true;
    ta.addEventListener('input', () => { if (opts.onChange) opts.onChange(ta.value); });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'F5' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); if (opts.onRun) opts.onRun(); return; }
      if (e.key === 'Escape') { trap = false; return; }
      if (e.key === 'Tab' && trap) { e.preventDefault(); api.insert('    '); return; }
      trap = true;
    });
    const api = {
      plain: true,
      getValue: () => ta.value, setValue(t) { ta.value = t; }, focus: () => ta.focus(), setReadOnly(b) { ta.readOnly = !!b; },
      markLine() {}, getBreakpoints: () => [], setBreakpoints() {},
      insert(t) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); },
      indent() { api.insert('    '); }, outdent() {},
      format() { ta.value = formatText(ta.value); ta.dispatchEvent(new Event('input', { bubbles: true })); },
      destroy() { ta.remove(); },
    };
    return api;
  }

  g.VBAEditor = {
    create(parent, opts) {
      if (g.CM6VBA && typeof g.CM6VBA.create === 'function') {
        try { const ed = g.CM6VBA.create(parent, opts); ed.plain = false; return ed; } catch (e) { if (g.console) g.console.warn('CodeMirror gagal dimulai, memakai editor polos:', e); parent.textContent = ''; }
      }
      return createPlain(parent, opts);
    },
    formatText,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
