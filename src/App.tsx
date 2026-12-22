import { useCallback, useMemo, useState } from 'react';
import { INSTRUMENTS } from './catalog/instruments.ts';
import { DOC_PAGES } from './docs/pages.ts';
import { ChatPanel } from './ui/ChatPanel.tsx';
import { ConnectionBar } from './ui/ConnectionBar.tsx';

function money(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price);
}

export function App() {
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

  const instruments = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return INSTRUMENTS;
    }
    return INSTRUMENTS.filter((instrument) => (
      `${instrument.name} ${instrument.summary} ${instrument.category} ${instrument.environments.join(' ')}`
        .toLowerCase()
        .includes(needle)
    ));
  }, [query]);

  const ask = useCallback((question: string) => {
    setDraft(question);
    setChatOpen(true);
  }, []);

  return (
    <div className={chatOpen ? 'shell chat-open' : 'shell'}>
      <div className="site">
        <header className="site-head">
          <a className="brand" href="#top">
            <span className="brand-mark" aria-hidden="true" />
            Meridian
          </a>
          <nav>
            <a href="#catalog">Catalog</a>
            <a href="#docs">Docs</a>
          </nav>
          <ConnectionBar />
          <button type="button" className="chat-launch" onClick={() => setChatOpen(true)}>
            Ask Meridian
          </button>
        </header>

        <main id="top">
          <section className="hero">
            <p className="eyebrow">Field instruments</p>
            <h1>Ask the catalog with the AI you already pay for.</h1>
            <p className="lede">
              Meridian sells eight field instruments and a short set of docs.
              The chat on this page answers on your own ChatGPT, Claude, Gemini, or OpenRouter account.
              The shop holds no model key.
            </p>
            <form
              className="ask-bar"
              onSubmit={(event) => {
                event.preventDefault();
                ask(query.trim() || 'Which instrument should I take on an alpine ridge?');
              }}
            >
              <label className="sr-only" htmlFor="site-search">Search or ask</label>
              <input
                id="site-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search instruments, or ask a question"
              />
              <button type="submit">Ask</button>
            </form>
          </section>

          <section id="catalog" className="catalog">
            <div className="section-head">
              <h2>Catalog</h2>
              <p>{instruments.length} instruments</p>
            </div>
            {instruments.length === 0 ? (
              <p className="empty">No instrument matches that search. Ask the chat to relax the filters.</p>
            ) : (
              <ul className="instrument-grid">
                {instruments.map((instrument) => (
                  <li key={instrument.slug}>
                    <article className="instrument-card">
                      <p className="eyebrow">{instrument.category}</p>
                      <h3>{instrument.name}</h3>
                      <p>{instrument.summary}</p>
                      <p className="meta">
                        {money(instrument.price)} · {instrument.environments.join(', ')}
                        {instrument.inStock ? '' : ' · out of stock'}
                      </p>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => ask(`Tell me about the ${instrument.name}.`)}
                      >
                        Ask about this
                      </button>
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="docs" className="docs">
            <div className="section-head">
              <h2>Docs</h2>
              <p>Field notes the chat can open</p>
            </div>
            <ul className="doc-list">
              {DOC_PAGES.map((page) => (
                <li key={page.slug}>
                  <article>
                    <h3>{page.title}</h3>
                    <p>{page.summary}</p>
                    <p className="doc-body">{page.body}</p>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>

      <ChatPanel draft={draft} onClose={() => setChatOpen(false)} />
    </div>
  );
}
