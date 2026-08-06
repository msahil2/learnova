import { useState } from 'react';
import { FileText, Trash2, MessageSquare, BookOpen, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { Document } from '@/types';
import { cn, formatRelative, statusColor } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/index';
import { PdfViewerButton } from '@/components/pdf/PdfViewer';
import { useCreateChat, useDeleteDocument } from '@/hooks';

interface DocumentCardProps {
  doc: Document;
  onStudy: (doc: Document) => void;
}

const statusIcon: Record<string, React.ReactNode> = {
  READY:      <CheckCircle className="w-3.5 h-3.5" />,
  PROCESSING: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
  FAILED:     <AlertCircle className="w-3.5 h-3.5" />,
};

export function DocumentCard({ doc, onStudy }: DocumentCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { mutate: createChat, isPending: chatPending } = useCreateChat();
  const { mutate: deleteDoc, isPending: deletePending } = useDeleteDocument();

  return (
    <>
      <div className="card group hover:shadow-card-hover transition-all duration-200 flex flex-col">
        <div className="p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/40 flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100 truncate">{doc.title}</h3>
            <p className="text-xs text-surface-400 mt-0.5">{formatRelative(doc.createdAt)}</p>
          </div>
        </div>

        <div className="px-4 pb-3 flex items-center gap-3 flex-wrap">
          <span className={cn('badge', statusColor(doc.status))}>
            {statusIcon[doc.status]}
            {doc.status.charAt(0) + doc.status.slice(1).toLowerCase()}
          </span>
          {doc.pageCount && <span className="text-xs text-surface-400">{doc.pageCount} pages</span>}
          {doc.wordCount && <span className="text-xs text-surface-400">{doc.wordCount.toLocaleString()} words</span>}
        </div>

        {/* View PDF button */}
        {doc.status === 'READY' && (
          <div className="px-4 pb-2">
            <PdfViewerButton documentId={doc.id} documentTitle={doc.title} />
          </div>
        )}

        <div className="px-4 pb-4 flex gap-2 mt-auto">
          <Button
            variant="primary" size="sm"
            icon={<MessageSquare className="w-3.5 h-3.5" />}
            loading={chatPending}
            disabled={doc.status !== 'READY'}
            onClick={() => createChat({ documentId: doc.id })}
            className="flex-1"
          >
            Chat
          </Button>
          <Button
            variant="secondary" size="sm"
            icon={<BookOpen className="w-3.5 h-3.5" />}
            disabled={doc.status !== 'READY'}
            onClick={() => onStudy(doc)}
            className="flex-1"
          >
            Study
          </Button>
          <Button
            variant="ghost" size="sm"
            onClick={() => setConfirmDelete(true)}
            className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 px-2"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete document?">
        <p className="text-sm text-surface-600 dark:text-surface-400 mb-5">
          This will permanently delete <strong>{doc.title}</strong> and all associated chats and quizzes.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button
            variant="danger" loading={deletePending}
            onClick={() => { deleteDoc(doc.id); setConfirmDelete(false); }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}
