import { useState } from 'react';
import { FileText, Upload } from 'lucide-react';
import { useDocuments } from '@/hooks';
import { PageSpinner, EmptyState, Modal } from '@/components/ui/index';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { DocumentCard } from '@/components/documents/DocumentCard';
import { UploadZone } from '@/components/documents/UploadZone';
import { Document } from '@/types';
import { useNavigate } from 'react-router-dom';

export default function DocumentsPage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [page] = useState(1);
  const { data, isLoading } = useDocuments(page);
  const navigate = useNavigate();

  const handleStudy = (doc: Document) => {
    navigate(`/study?documentId=${doc.id}`);
  };

  if (isLoading) return <PageSpinner />;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title="My Documents"
        description={`${data?.total ?? 0} PDF${data?.total !== 1 ? 's' : ''} uploaded`}
        actions={
          <Button
            icon={<Upload className="w-4 h-4" />}
            onClick={() => setUploadOpen(true)}
          >
            Upload PDF
          </Button>
        }
      />

      {!data?.items?.length ? (
        <EmptyState
          icon={<FileText className="w-7 h-7" />}
          title="No documents yet"
          description="Upload your first PDF to start chatting with your notes and generating study materials."
          action={
            <Button
              icon={<Upload className="w-4 h-4" />}
              onClick={() => setUploadOpen(true)}
            >
              Upload your first PDF
            </Button>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.items.map((doc) => (
            <DocumentCard key={doc.id} doc={doc} onStudy={handleStudy} />
          ))}
        </div>
      )}

      {/* Upload modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload PDF"
      >
        <UploadZone onSuccess={() => setUploadOpen(false)} />
      </Modal>
    </div>
  );
}
