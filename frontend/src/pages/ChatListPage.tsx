import { MessageSquare, Plus, Trash2, FileText } from 'lucide-react';
import { useChats, useDeleteChat, useDocuments } from '@/hooks';
import { PageSpinner, EmptyState, Modal } from '@/components/ui/index';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { useCreateChat } from '@/hooks';
import { cn, formatRelative } from '@/utils';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Document } from '@/types';

function NewChatModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: docsData, isLoading } = useDocuments();
  const { mutate: createChat, isPending } = useCreateChat();

  const readyDocs = docsData?.items?.filter((d: Document) => d.status === 'READY') ?? [];

  return (
    <Modal open={open} onClose={onClose} title="Start a new chat">
      <p className="text-sm text-surface-500 mb-4">
        Choose a document to chat with:
      </p>
      {isLoading ? (
        <PageSpinner />
      ) : readyDocs.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm text-surface-500">No ready documents found.</p>
          <Link to="/documents" className="text-brand-600 text-sm mt-2 inline-block hover:underline">
            Upload a PDF first →
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {readyDocs.map((doc: Document) => (
            <button
              key={doc.id}
              onClick={() => { createChat({ documentId: doc.id }); onClose(); }}
              disabled={isPending}
              className="w-full flex items-center gap-3 p-3 rounded-xl border border-surface-200 dark:border-surface-700 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/20 transition-all text-left group"
            >
              <div className="w-9 h-9 rounded-lg bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center flex-shrink-0">
                <FileText className="w-4.5 h-4.5 text-brand-600 dark:text-brand-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-surface-900 dark:text-surface-100 truncate">
                  {doc.title}
                </p>
                <p className="text-xs text-surface-400">
                  {doc.pageCount ? `${doc.pageCount} pages · ` : ''}
                  {formatRelative(doc.createdAt)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

export default function ChatListPage() {
  const [newChatOpen, setNewChatOpen] = useState(false);
  const { data: chats, isLoading } = useChats();
  const { mutate: deleteChat } = useDeleteChat();

  if (isLoading) return <PageSpinner />;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <PageHeader
        title="Chats"
        description="AI conversations with your notes"
        actions={
          <Button
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setNewChatOpen(true)}
          >
            New chat
          </Button>
        }
      />

      {!chats?.length ? (
        <EmptyState
          icon={<MessageSquare className="w-7 h-7" />}
          title="No chats yet"
          description="Start a conversation with any of your uploaded PDFs."
          action={
            <Button icon={<Plus className="w-4 h-4" />} onClick={() => setNewChatOpen(true)}>
              Start your first chat
            </Button>
          }
        />
      ) : (
        <div className="space-y-2">
          {chats.map((chat) => (
            <div
              key={chat.id}
              className="flex items-center gap-3 p-4 card hover:shadow-card-hover transition-all group"
            >
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center flex-shrink-0">
                <MessageSquare className="w-4.5 h-4.5 text-brand-600 dark:text-brand-400" />
              </div>

              <Link to={`/chat/${chat.id}`} className="flex-1 min-w-0">
                <p className="text-sm font-medium text-surface-900 dark:text-surface-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                  {chat.title}
                </p>
                <p className="text-xs text-surface-400 mt-0.5">
                  {chat.document?.title} · {formatRelative(chat.updatedAt)}
                </p>
              </Link>

              <button
                onClick={() => deleteChat(chat.id)}
                className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 text-red-500 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <NewChatModal open={newChatOpen} onClose={() => setNewChatOpen(false)} />
    </div>
  );
}
