import { useCallback, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { cn, formatFileSize } from '@/utils';
import { Button } from '@/components/ui/Button';
import { useUploadDocument } from '@/hooks';

interface UploadZoneProps {
  onSuccess?: () => void;
}

export function UploadZone({ onSuccess }: UploadZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { mutate: upload, isPending } = useUploadDocument();

  const handleFile = useCallback((file: File) => {
    if (file.type !== 'application/pdf') {
      import('react-hot-toast').then(({ default: toast }) =>
        toast.error('Only PDF files are supported')
      );
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      import('react-hot-toast').then(({ default: toast }) =>
        toast.error('File must be under 20 MB')
      );
      return;
    }
    setSelectedFile(file);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleUpload = () => {
    if (!selectedFile) return;
    upload(selectedFile, {
      onSuccess: () => {
        setSelectedFile(null);
        onSuccess?.();
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <label
        className={cn(
          'flex flex-col items-center justify-center w-full h-40 rounded-xl cursor-pointer',
          'border-2 border-dashed transition-colors duration-150',
          dragOver
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/20'
            : 'border-surface-200 dark:border-surface-700 hover:border-brand-400 hover:bg-surface-50 dark:hover:bg-surface-800/50',
          isPending && 'pointer-events-none opacity-60'
        )}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={onInputChange}
          disabled={isPending}
        />
        <Upload className={cn(
          'w-8 h-8 mb-2 transition-colors',
          dragOver ? 'text-brand-500' : 'text-surface-400'
        )} />
        <p className="text-sm font-medium text-surface-600 dark:text-surface-400">
          {dragOver ? 'Drop your PDF here' : 'Drag & drop or click to upload'}
        </p>
        <p className="text-xs text-surface-400 mt-1">PDF files only · max 20 MB</p>
      </label>

      {/* Selected file preview */}
      {selectedFile && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-brand-50 dark:bg-brand-950/20 border border-brand-200 dark:border-brand-900">
          <FileText className="w-5 h-5 text-brand-600 dark:text-brand-400 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-surface-900 dark:text-surface-100 truncate">
              {selectedFile.name}
            </p>
            <p className="text-xs text-surface-400">{formatFileSize(selectedFile.size)}</p>
          </div>
          <button
            onClick={() => setSelectedFile(null)}
            className="p-1 rounded hover:bg-brand-100 dark:hover:bg-brand-900/30 text-surface-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload button */}
      <Button
        className="w-full"
        onClick={handleUpload}
        disabled={!selectedFile || isPending}
        loading={isPending}
        icon={<Upload className="w-4 h-4" />}
      >
        {isPending ? 'Uploading…' : 'Upload PDF'}
      </Button>
    </div>
  );
}
