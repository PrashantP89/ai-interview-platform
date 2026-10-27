import { useEffect, useRef, useState } from "react";
import { Badge, Button, Spinner, Textarea } from "@fluentui/react-components";
import { askAssistant } from "../api/assistant";
import { buildAssistantHistory } from "../assistantHistory";
import type { AssistantTurn } from "../assistantHistory";
import ReactMarkdown from "react-markdown";

type AssistantPanelProps = {
  attemptId: string;
  selectedPath: string | null;
};

export function AssistantPanel({
  attemptId,
  selectedPath,
}: AssistantPanelProps) {
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const conversation = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => activeRequest.current?.abort();
  }, []);

  useEffect(() => {
    if (followLatest.current && conversation.current) {
      conversation.current.scrollTop = conversation.current.scrollHeight;
    }
  }, [turns]);

  async function handleSend() {
    const question = message.trim();

    if (!question || activeRequest.current) return;

    const controller = new AbortController();
    activeRequest.current = controller;

    const history = buildAssistantHistory(turns);
    const id = crypto.randomUUID();
    followLatest.current = true;
    setTurns((current) => [...current, { id, question, file: selectedPath, reply: '', status: 'pending' }]);
    setIsSending(true);
    setError(null);

    try {
      const response = await askAssistant(
        attemptId,
        {
          message: question,
          filePath: selectedPath,
          history,
        },
        controller.signal,
      );

      if (!controller.signal.aborted) {
        setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, reply: response.reply, status: 'success' } : turn));
        setMessage("");
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, status: 'error' } : turn));
        setError(
          error instanceof Error
            ? error.message
            : "Could not contact the assistant.",
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSending(false);
      }

      if (activeRequest.current === controller) {
        activeRequest.current = null;
      }
    }
  }
  return (
    <section className="assistant-panel" aria-labelledby="assistant-heading">
      <header className="assistant-header">
        <div className="assistant-title"><span aria-hidden="true">✦</span><h2 id="assistant-heading">Assistant</h2></div>
        <Badge appearance="outline">Ask only</Badge>
      </header>

      <div ref={conversation} className="assistant-conversation" tabIndex={0} aria-label="Assistant conversation"
        onScroll={(event) => {
          const element = event.currentTarget;
          followLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 64;
        }}>
        {turns.length === 0 ? (
          <div className="assistant-empty">
            <span className="assistant-empty-icon" aria-hidden="true">✦</span>
            <h3>A second perspective</h3>
            <p>Explore the code, understand a failure, or talk through your approach.</p>
            <div className="assistant-suggestions">
              {["Explain the task without giving me the solution", "Walk me through the selected file", "What edge cases should I test?"].map((prompt) => (
                <Button key={prompt} appearance="secondary" onClick={() => setMessage(prompt)}>{prompt}</Button>
              ))}
            </div>
            <p className="assistant-scope">You write the code. The assistant offers guidance.</p>
          </div>
        ) : (
          turns.map((turn) => (
            <div className="assistant-turn" key={turn.id}>
              <div className="assistant-question"><span className="assistant-message-author">You</span><p>{turn.question}</p>
                <small>Shared: task requirements{turn.file ? ` + saved ${turn.file}` : ""}</small>
              </div>
              <div className="assistant-answer">
                <span className="assistant-message-author">✦ Assistant</span>
                {turn.status === 'pending' ? <Spinner size="tiny" label="Thinking…" /> : turn.status === 'success' ? <ReactMarkdown>{turn.reply}</ReactMarkdown> : <p>Request failed. Your question remains in the composer for retry.</p>}
              </div>
            </div>
          ))
        )}
      </div>

      <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); void handleSend(); }}>
        <div className="assistant-context" title={selectedPath ?? 'Task requirements only'}>
          <span>Context</span><strong>{selectedPath ? selectedPath.split('/').pop() : 'Task requirements'}</strong>
        </div>
        <label className="assistant-input-label" htmlFor="assistant-message">Ask about your task or code</label>
        <Textarea
          className="assistant-input"
          id="assistant-message"
          value={message}
          onChange={(_event, data) => setMessage(data.value)}
          placeholder="Ask a question…"
          maxLength={4000}
          resize="none"
          disabled={isSending}
        />
        {error && <p className="assistant-error" role="alert">{error}</p>}
        <div className="assistant-composer-actions">
          <span>{message.length.toLocaleString()} / 4,000</span>
          <Button type="submit" appearance="primary" disabled={!message.trim() || isSending}>
            {isSending ? 'Asking…' : 'Send ↑'}
          </Button>
        </div>
        <p className="assistant-footnote">Saved file only · No edits or commands<br />Recent chat is shared for follow-ups. History clears when you leave or refresh. AI can make mistakes.</p>
      </form>
    </section>
  );
}
