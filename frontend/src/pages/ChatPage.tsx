import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, FileText, Trash2 } from 'lucide-react';
import { useChat, useSendMessage, useDeleteChat } from '@/hooks';
import { PageSpinner } from '@/components/ui/index';
import { MessageBubble, TypingIndicator } from '@/components/chat/MessageBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { Message } from '@/types';
import { cn } from '@/utils';

export default function ChatPage() {
  const { chatId } = useParams<{ chatId: string }>();
  const { data: chat, isLoading } = useChat(chatId!);
  const { mutate: sendMessage, isPending: isSending } = useSendMessage(chatId!);
  const { mutate: deleteChat } = useDeleteChat();
  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat?.messages?.length, optimisticMessages.length, isSending]);

  const handleSend = (question: string) => {
    // Optimistically show user message
    const tempMsg: Message = {
      id: `temp-${Date.now()}`,
      chatId: chatId!,
      role: 'USER',
      content: question,
      createdAt: new Date().toISOString(),
    };
    setOptimisticMessages([tempMsg]);

    sendMessage(question, {
      onSuccess: () => setOptimisticMessages([]),
      onError: () => setOptimisticMessages([]),
    });
  };

  if (isLoading) return <PageSpinner />;
  if (!chat) return (
    <div className="p-6 text-center">
      <p className="text-surface-500">Chat not found.</p>
      <Link to="/chat" className="text-brand-600 text-sm mt-2 inline-block hover:underline">
        ← Back to chats
      </Link>
    </div>
  );

  const allMessages = [...(chat.messages ?? []), ...optimisticMessages];

  return (
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-surface-900 border-b border-surface-200 dark:border-surface-800 flex-shrink-0">
        <Link
          to="/chat"
          className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-surface-900 dark:text-surface-100 truncate">
            {chat.title}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-surface-400">
            <FileText className="w-3 h-3" />
            <span className="truncate">{chat.document?.title}</span>
          </div>
        </div>

        <button
          onClick={() => deleteChat(chatId!)}
          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 text-surface-400 hover:text-red-500 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
        {allMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-16">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center mb-4">
              <FileText className="w-7 h-7 text-brand-500" />
            </div>
            <h3 className="text-base font-semibold text-surface-800 dark:text-surface-200 mb-1">
              Chat with your notes
            </h3>
            <p className="text-sm text-surface-400 max-w-xs">
              Ask any question about <strong>{chat.document?.title}</strong> and get AI-powered answers backed by your notes.
            </p>
            <div className="mt-6 grid sm:grid-cols-2 gap-2 w-full max-w-md">
              {[
                'Summarize the key concepts',
                'What are the main topics?',
                'Explain the most important definitions',
                'Give me examples from the notes',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => handleSend(suggestion)}
                  className="text-left px-3 py-2.5 rounded-xl border border-surface-200 dark:border-surface-700 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/20 text-xs text-surface-600 dark:text-surface-400 transition-all"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {allMessages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isSending && !optimisticMessages.length && <TypingIndicator />}
            {isSending && <TypingIndicator />}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        loading={isSending}
        disabled={isSending}
        placeholder={`Ask about ${chat.document?.title ?? 'your notes'}…`}
      />
    </div>
  );
}
