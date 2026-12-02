/** HelpAssistant.jsx - floating Q&A chat backed by the offline FAQ matcher. */
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ask, suggestionsFor } from '../../lib/helpAssistant';

export default function HelpAssistant() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [log, setLog] = useState([]);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function send(question) {
    const q = question.trim();
    if (!q) return;
    setLog((l) => [...l, { who: 'me', text: q }, { who: 'bot', result: ask(q) }]);
    setText('');
  }

  if (!open)
    return (
      <button className="fab" aria-label="Open help assistant" onClick={() => setOpen(true)}>
        ?
      </button>
    );

  return (
    <aside className="assistant" role="dialog" aria-label="Help assistant">
      <header>
        <strong>Help Assistant</strong>
        <button className="btn ghost" onClick={() => setOpen(false)} aria-label="Close help assistant">
          ✕
        </button>
      </header>
      <div className="log" aria-live="polite">
        {log.length === 0 && <p className="muted">Ask me how the app works. Works offline!</p>}
        {log.map((m, i) =>
          m.who === 'me' ? (
            <p key={i} className="me">{m.text}</p>
          ) : (
            <div key={i} className="bot">
              {m.result.type === 'answer' && (
                <>
                  <p>{m.result.item.a}</p>
                  {m.result.item.route && (
                    <button className="btn" onClick={() => { navigate(m.result.item.route); setOpen(false); }}>
                      Take me there
                    </button>
                  )}
                </>
              )}
              {m.result.type === 'unsure' && (
                <>
                  <p>I am not sure. Did you mean…?</p>
                  {m.result.suggestions.map((s) => (
                    <button key={s.q} className="btn ghost" onClick={() => send(s.q)}>{s.q}</button>
                  ))}
                </>
              )}
              {m.result.type === 'empty' && <p>Type a question first.</p>}
            </div>
          ),
        )}
      </div>
      <div className="suggest">
        {suggestionsFor(pathname).map((s) => (
          <button key={s.q} className="btn ghost" onClick={() => send(s.q)}>{s.q}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <label htmlFor="ask" className="sr-only">Your question</label>
        <input id="ask" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question…" maxLength={120} />
        <button className="btn" type="submit">Ask</button>
      </form>
    </aside>
  );
}
