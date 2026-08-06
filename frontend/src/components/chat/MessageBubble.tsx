import { Message, RetrievedSource } from '@/types';
import { cn, formatRelative } from '@/utils';
import { GraduationCap, User, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

interface MessageBubbleProps {
  message: Message;
}

function SourcesPanel({ sources }: { sources: RetrievedSource[] }) {
  const [open, setOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-surface-400 hover:text-surface-600 dark:hover:text-surface-300 transition-colors"
      >
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {sources.length} source chunk{sources.length > 1 ? 's' : ''}
      </button>

      {open && (
        <div className="mt-2 space-y-2">
          {sources.map((src, i) => (
            <div
              key={i}
              className="p-2.5 rounded-lg bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-surface-500">Chunk {src.chunkIndex + 1}</span>
                <span className="text-xs text-brand-500 font-mono">
                  {(src.score * 100).toFixed(0)}% match
                </span>
              </div>
              <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed line-clamp-3">
                {src.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'USER';

  return (
    <div className={cn('flex gap-3 animate-fade-in', isUser ? 'flex-row-reverse' : 'flex-row')}>
      {/* Avatar */}
      <div
        className={cn(
          'w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
          isUser
            ? 'bg-brand-600 text-white'
            : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400'
        )}
      >
        {isUser
          ? <User className="w-3.5 h-3.5" />
          : <GraduationCap className="w-3.5 h-3.5" />
        }
      </div>

      {/* Bubble */}
      <div className={cn('max-w-[75%] min-w-0', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'px-4 py-3 rounded-2xl text-sm leading-relaxed',
            isUser
              ? 'bg-brand-600 text-white rounded-tr-sm'
              : 'bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 text-surface-900 dark:text-surface-100 rounded-tl-sm prose-chat'
          )}
          dangerouslySetInnerHTML={!isUser ? { __html: formatContent(message.content) } : undefined}
        >
          {isUser ? message.content : undefined}
        </div>

        {/* Sources for assistant messages */}
        {!isUser && message.sources && (
          <div className="px-1">
            <SourcesPanel sources={message.sources} />
          </div>
        )}

        <p className={cn(
          'text-xs text-surface-400 mt-1 px-1',
          isUser ? 'text-right' : 'text-left'
        )}>
          {formatRelative(message.createdAt)}
        </p>
      </div>
    </div>
  );
}

// Minimal safe formatter — converts newlines and **bold**
function formatContent(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br />')
    .replace(/^(.+)$/, '<p>$1</p>');
}

export function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="w-7 h-7 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center flex-shrink-0">
        <GraduationCap className="w-3.5 h-3.5 text-surface-500" />
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800">
        <div className="flex items-center gap-1 h-4">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </div>
      </div>
    </div>
  );
}
