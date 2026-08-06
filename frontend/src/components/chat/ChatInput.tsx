import { useState, useRef, KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { cn } from '@/utils';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  loading?: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, disabled, loading, placeholder }: ChatInputProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || loading) return;
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  return (
    <div className="flex items-end gap-2 p-4 bg-white dark:bg-surface-900 border-t border-surface-200 dark:border-surface-800">
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onInput={handleInput}
          placeholder={placeholder ?? 'Ask anything about your notes… (Enter to send)'}
          rows={1}
          disabled={disabled || loading}
          className={cn(
            'w-full resize-none px-4 py-3 rounded-xl text-sm',
            'bg-surface-50 dark:bg-surface-800',
            'border border-surface-200 dark:border-surface-700',
            'text-surface-900 dark:text-surface-100',
            'placeholder:text-surface-400',
            'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent',
            'transition-all duration-150 leading-relaxed',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'max-h-40 overflow-y-auto'
          )}
        />
        <p className="absolute bottom-2 right-3 text-[10px] text-surface-300 dark:text-surface-600 select-none">
          Shift+↵ for new line
        </p>
      </div>

      <button
        onClick={handleSend}
        disabled={!value.trim() || disabled || loading}
        className={cn(
          'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
          'transition-all duration-150',
          value.trim() && !disabled && !loading
            ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-glow-sm'
            : 'bg-surface-100 dark:bg-surface-800 text-surface-400 cursor-not-allowed'
        )}
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <Send className="w-4 h-4" />
        )}
      </button>
    </div>
  );
}
