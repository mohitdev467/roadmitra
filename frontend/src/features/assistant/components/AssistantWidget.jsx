import { Button, Input, Tag, Tooltip } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { TbMessageChatbot, TbSend, TbSparkles, TbX } from 'react-icons/tb';
import { useAuth } from '@/app/hooks';
import { useAssistantChatMutation, useAssistantStatusQuery } from '../api/assistantApi';

const DEFAULT_SUGGESTIONS = {
  MECHANIC: [
    'Commission kyun katta hai?',
    'Wallet dues limit kitni hai?',
    'Meri active job status?',
    'Cash job kaise settle hota hai?',
  ],
  CUSTOMER: [
    'Meri booking kahan tak pahunchi?',
    'Car puncture ka price kitna hai?',
    'Convenience fee kyun lagti hai?',
    'RSA membership ke fayde kya hain?',
  ],
  GUEST: [
    'Bike aur Car visit fee kitni hai?',
    'Convenience fee kyun lagti hai?',
    'Gaadi start nahi ho rahi, kya book karu?',
    'RSA membership plans kya hain?',
  ],
};

function renderFormatted(text) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <div key={i} className="rm-ai__line">
        {parts.map((part, j) =>
          part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : <span key={j}>{part}</span>,
        )}
      </div>
    );
  });
}

export default function AssistantWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Namaste! Main **RoadMitra AI Assistant** hoon. Pricing, booking status, RSA membership ya gaadi ki problem ke baare me Hindi, Hinglish ya English me poochhein!',
    },
  ]);
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS.GUEST);
  const [mode, setMode] = useState(null);
  const [chat, { isLoading }] = useAssistantChatMutation();
  const { data: status } = useAssistantStatusQuery(undefined, { skip: !open });
  const endRef = useRef(null);

  useEffect(() => {
    const key = user?.role === 'MECHANIC' ? 'MECHANIC' : user?.role === 'CUSTOMER' ? 'CUSTOMER' : 'GUEST';
    setSuggestions(DEFAULT_SUGGESTIONS[key]);
  }, [user?.role]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, isLoading]);

  const send = async (text) => {
    const trimmed = (text ?? input).trim();
    if (!trimmed || isLoading) return;
    const history = messages.slice(1).slice(-6);
    setMessages([...messages, { role: 'user', content: trimmed }]);
    setInput('');
    try {
      const res = await chat({ message: trimmed, history }).unwrap();
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
      setMode(res.mode);
      if (res.suggestions?.length) setSuggestions(res.suggestions);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Abhi server se connect nahi ho paya. Thodi der baad dobara try karein.' },
      ]);
    }
  };

  const activeMode = status?.ollamaOnline || mode === 'ollama' ? 'ollama' : 'smart';

  return (
    <div className="rm-ai">
      {open && (
        <div className="rm-ai__panel" role="dialog" aria-label="RoadMitra AI Assistant">
          <div className="rm-ai__head">
            <div className="rm-ai__head-left">
              <span className="rm-ai__avatar">
                <TbSparkles size={18} />
              </span>
              <div>
                <div className="rm-ai__title">RoadMitra Assistant</div>
                <div className="rm-ai__sub">
                  <span className="rm-ai__dot" />
                  {activeMode === 'ollama' ? 'AI Assistant · Hindi / English' : 'Smart Assistant · Hindi / English'}
                </div>
              </div>
            </div>
            <Button
              type="text"
              size="small"
              icon={<TbX size={18} />}
              className="rm-ai__close"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            />
          </div>

          <div className="rm-ai__body">
            {messages.map((m, idx) => (
              <div key={idx} className={`rm-ai__msg rm-ai__msg--${m.role}`}>
                <div className="rm-ai__bubble">{renderFormatted(m.content)}</div>
              </div>
            ))}
            {isLoading && (
              <div className="rm-ai__msg rm-ai__msg--assistant">
                <div className="rm-ai__bubble rm-ai__typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="rm-ai__chips">
            {suggestions.map((s) => (
              <Tag key={s} className="rm-ai__chip" onClick={() => send(s)}>
                {s}
              </Tag>
            ))}
          </div>

          <form
            className="rm-ai__foot"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hindi, Hinglish ya English me poochhein..."
              maxLength={400}
              disabled={isLoading}
              size="middle"
            />
            <Button type="primary" htmlType="submit" icon={<TbSend />} loading={isLoading} disabled={!input.trim()} aria-label="Send" />
          </form>
        </div>
      )}

      <Tooltip title={open ? 'Close assistant' : 'RoadMitra AI Help (Hindi / English)'} placement="left">
        <button
          type="button"
          className={`rm-ai__fab ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle RoadMitra AI Assistant"
        >
          {open ? <TbX size={24} /> : <TbMessageChatbot size={26} />}
        </button>
      </Tooltip>
    </div>
  );
}
