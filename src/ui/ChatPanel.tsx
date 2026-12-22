import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { McpToolSource } from '@tensorpass/aiconnect';
import { ConnectButton, useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import { AnswerText } from '../chat/answerText.tsx';
import { SYSTEM_PROMPT } from '../tools/definitions.ts';
import { cardsForTurn } from '../tools/parseResults.ts';
import { ResultCards } from './ResultCards.tsx';
import { ToolSteps } from './ToolSteps.tsx';

const SUGGESTIONS = [
  'A navigation instrument for an alpine ridge under $250',
  'Which instruments work on the coast?',
  'How do I calibrate the Ridge Altimeter?',
];

export function ChatPanel({ draft, onClose }: { draft: string; onClose?: () => void }) {
  const tools = useMemo(() => new McpToolSource('/api/mcp', 'Meridian'), []);
  const {
    turns, send, stop, reset, dropFailedTurn, busy, error, answering, free, linkAllowed,
  } = useAiChat({ system: SYSTEM_PROMPT, tools });
  const { state, openPicker } = useAiConnect();
  const [question, setQuestion] = useState('');
  const [appliedDraft, setAppliedDraft] = useState('');
  const pending = useRef<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  if (draft && draft !== appliedDraft) {
    setAppliedDraft(draft);
    setQuestion(draft);
  }

  useEffect(() => {
    if (!answering || !pending.current) {
      return;
    }
    const next = pending.current;
    pending.current = null;
    void send(next);
  }, [answering, send]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [turns, busy]);

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) {
      return;
    }
    if (!answering) {
      pending.current = trimmed;
      setQuestion(trimmed);
      openPicker();
      return;
    }
    void send(trimmed);
    setQuestion('');
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(question);
  };

  const retry = () => {
    const last = turns.at(-1)?.question ?? '';
    dropFailedTurn();
    if (last) {
      void send(last);
    }
  };

  return (
    <aside className="chat-panel" aria-label="Ask Meridian">
      <header className="chat-head">
        <div>
          <p className="eyebrow">Ask Meridian</p>
          <h2>Answers from your own AI</h2>
        </div>
        <div className="chat-head-actions">
          {turns.length > 0 ? (
            <button type="button" className="text-button" onClick={reset}>New chat</button>
          ) : null}
          {onClose ? (
            <button type="button" className="text-button chat-close-inline" onClick={onClose}>Close</button>
          ) : null}
        </div>
      </header>

      <div className="chat-scroll" ref={scroller}>
        {turns.length === 0 ? (
          <div className="chat-empty">
            <p>
              Connect ChatGPT, Claude, Gemini, or another account in AI Wallet.
              Meridian never sees the key. The model searches this catalog and these docs through the site MCP server.
            </p>
            {!answering ? <ConnectButton /> : null}
            {state.status === 'noWallet' ? (
              <p className="hint">No wallet in this browser? The connect window also offers OpenRouter.</p>
            ) : null}
            <ul className="suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <li key={suggestion}>
                  <button type="button" onClick={() => ask(suggestion)}>{suggestion}</button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {turns.map((turn, index) => {
          const live = busy && index === turns.length - 1;
          return (
            <article key={`${turn.question}-${index}`} className="turn">
              <p className="question">{turn.question}</p>
              <ToolSteps tools={turn.tools} />
              {turn.answer ? <AnswerText text={turn.answer} linkAllowed={linkAllowed} /> : null}
              {live && !turn.answer ? <p className="streaming" role="status">Writing an answer…</p> : null}
              <ResultCards cards={cardsForTurn(turn)} />
              {turn.stopped ? <p className="hint">You stopped this answer.</p> : null}
              {turn.blocked ? <p className="hint">This answer was replaced by the site safety check.</p> : null}
            </article>
          );
        })}

        {error ? (
          <p className="chat-error" role="alert">
            {error}{' '}
            <button type="button" className="text-button" onClick={retry}>Ask again</button>
          </p>
        ) : null}
      </div>

      <form className="composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="question">Ask a question</label>
        <textarea
          id="question"
          rows={2}
          value={question}
          placeholder={answering ? 'Ask about an instrument or a doc' : 'Ask a question, then connect your AI'}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              ask(question);
            }
          }}
        />
        {busy ? (
          <button type="button" onClick={stop}>Stop</button>
        ) : (
          <button type="submit" disabled={!question.trim()}>Send</button>
        )}
      </form>
      {free && free.left !== null && !free.ended ? (
        <p className="hint free-line">{free.left} free answers left on this site.</p>
      ) : null}
    </aside>
  );
}
