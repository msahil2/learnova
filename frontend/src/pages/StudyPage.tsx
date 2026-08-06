import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen, Zap, Brain, AlignLeft, Loader2,
  ChevronDown, FileText,
} from 'lucide-react';
import {
  useDocuments, useGenerateSummary, useGenerateFlashcards,
  useGenerateQuiz, useGenerateBulletNotes,
} from '@/hooks';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { PageSpinner, EmptyState, Card } from '@/components/ui/index';
import { FlashcardViewer } from '@/components/study/FlashcardViewer';
import { QuizPlayer } from '@/components/study/QuizPlayer';
import { Document, Flashcard, Quiz, DifficultyLevel } from '@/types';
import { cn, difficultyColor } from '@/utils';
import { Link } from 'react-router-dom';

type Tool = 'summary' | 'bullets' | 'flashcards' | 'quiz';

export default function StudyPage() {
  const [searchParams] = useSearchParams();
  const preselectedDocId = searchParams.get('documentId') ?? '';

  const [selectedDocId, setSelectedDocId] = useState(preselectedDocId);
  const [activeTool, setActiveTool] = useState<Tool>('summary');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [questionCount, setQuestionCount] = useState(5);
  const [flashcardCount, setFlashcardCount] = useState(10);
  const [summaryFormat, setSummaryFormat] = useState<'paragraph' | 'bullets'>('paragraph');

  const [summaryResult, setSummaryResult] = useState('');
  const [flashcardsResult, setFlashcardsResult] = useState<Flashcard[]>([]);
  const [quizResult, setQuizResult] = useState<Quiz | null>(null);

  const { data: docsData, isLoading: docsLoading } = useDocuments();
  const { mutate: genSummary, isPending: summaryPending } = useGenerateSummary();
  const { mutate: genBullets, isPending: bulletsPending } = useGenerateBulletNotes();
  const { mutate: genFlashcards, isPending: flashcardsPending } = useGenerateFlashcards();
  const { mutate: genQuiz, isPending: quizPending } = useGenerateQuiz();

  const readyDocs = docsData?.items?.filter((d: Document) => d.status === 'READY') ?? [];
  const selectedDoc = readyDocs.find((d: Document) => d.id === selectedDocId);

  const isGenerating = summaryPending || bulletsPending || flashcardsPending || quizPending;

  const generate = () => {
    if (!selectedDocId) return;

    setSummaryResult('');
    setFlashcardsResult([]);
    setQuizResult(null);

    if (activeTool === 'summary') {
      genSummary({ documentId: selectedDocId, format: summaryFormat }, {
        onSuccess: (s) => setSummaryResult(s),
      });
    } else if (activeTool === 'bullets') {
      genBullets(selectedDocId, {
        onSuccess: (s) => setSummaryResult(s),
      });
    } else if (activeTool === 'flashcards') {
      genFlashcards({ documentId: selectedDocId, count: flashcardCount }, {
        onSuccess: (f) => setFlashcardsResult(f),
      });
    } else if (activeTool === 'quiz') {
      genQuiz({ documentId: selectedDocId, type: 'MCQ', difficulty, questionCount }, {
        onSuccess: (q) => setQuizResult(q),
      });
    }
  };

  if (docsLoading) return <PageSpinner />;

  const tools = [
    { id: 'summary',    icon: AlignLeft, label: 'Summary',    desc: 'Paragraph summary' },
    { id: 'bullets',    icon: BookOpen,  label: 'Bullet Notes', desc: 'Structured points' },
    { id: 'flashcards', icon: Zap,       label: 'Flashcards', desc: 'Flip-card review' },
    { id: 'quiz',       icon: Brain,     label: 'MCQ Quiz',   desc: 'Test yourself' },
  ] as const;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title="Study Tools"
        description="Generate AI-powered study materials from your notes"
      />

      {readyDocs.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-7 h-7" />}
          title="No ready documents"
          description="Upload and process a PDF before using study tools."
          action={<Link to="/documents"><Button>Upload PDF</Button></Link>}
        />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left: Controls */}
          <div className="space-y-5">
            {/* Document selector */}
            <Card>
              <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-3">
                Select Document
              </p>
              <div className="relative">
                <select
                  value={selectedDocId}
                  onChange={(e) => {
                    setSelectedDocId(e.target.value);
                    setSummaryResult('');
                    setFlashcardsResult([]);
                    setQuizResult(null);
                  }}
                  className="input appearance-none pr-8"
                >
                  <option value="">Choose a document…</option>
                  {readyDocs.map((doc: Document) => (
                    <option key={doc.id} value={doc.id}>{doc.title}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
              </div>
              {selectedDoc && (
                <p className="text-xs text-surface-400 mt-2">
                  {selectedDoc.pageCount} pages · {selectedDoc.wordCount?.toLocaleString()} words
                </p>
              )}
            </Card>

            {/* Tool selector */}
            <Card>
              <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-3">
                Study Tool
              </p>
              <div className="space-y-1.5">
                {tools.map(({ id, icon: Icon, label, desc }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTool(id as Tool)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors',
                      activeTool === id
                        ? 'bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                        : 'hover:bg-surface-50 dark:hover:bg-surface-800 text-surface-700 dark:text-surface-300'
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="text-xs text-surface-400">{desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </Card>

            {/* Tool-specific options */}
            {activeTool === 'quiz' && (
              <Card>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-3">
                  Quiz Options
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-surface-600 dark:text-surface-400 block mb-1.5">
                      Difficulty
                    </label>
                    <div className="flex gap-2">
                      {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((d) => (
                        <button
                          key={d}
                          onClick={() => setDifficulty(d)}
                          className={cn(
                            'flex-1 py-1.5 rounded-lg text-xs font-medium border-2 transition-all',
                            difficulty === d
                              ? cn('border-transparent', difficultyColor(d))
                              : 'border-surface-200 dark:border-surface-700 text-surface-500'
                          )}
                        >
                          {d.charAt(0) + d.slice(1).toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-surface-600 dark:text-surface-400 block mb-1.5">
                      Questions: {questionCount}
                    </label>
                    <input
                      type="range"
                      min={3} max={15} step={1}
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="w-full accent-brand-600"
                    />
                  </div>
                </div>
              </Card>
            )}

            {activeTool === 'flashcards' && (
              <Card>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-3">
                  Flashcard Options
                </p>
                <label className="text-xs font-medium text-surface-600 dark:text-surface-400 block mb-1.5">
                  Cards: {flashcardCount}
                </label>
                <input
                  type="range"
                  min={5} max={20} step={1}
                  value={flashcardCount}
                  onChange={(e) => setFlashcardCount(Number(e.target.value))}
                  className="w-full accent-brand-600"
                />
              </Card>
            )}

            {activeTool === 'summary' && (
              <Card>
                <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide mb-3">
                  Format
                </p>
                <div className="flex gap-2">
                  {(['paragraph', 'bullets'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setSummaryFormat(f)}
                      className={cn(
                        'flex-1 py-2 rounded-lg text-xs font-medium border-2 transition-all',
                        summaryFormat === f
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                          : 'border-surface-200 dark:border-surface-700 text-surface-500'
                      )}
                    >
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
              </Card>
            )}

            <Button
              className="w-full"
              onClick={generate}
              disabled={!selectedDocId || isGenerating}
              loading={isGenerating}
              icon={isGenerating ? undefined : <Zap className="w-4 h-4" />}
            >
              {isGenerating ? 'Generating with AI…' : 'Generate'}
            </Button>
          </div>

          {/* Right: Results */}
          <div className="lg:col-span-2">
            {isGenerating ? (
              <div className="card flex flex-col items-center justify-center py-20 gap-4">
                <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
                <div className="text-center">
                  <p className="text-sm font-medium text-surface-700 dark:text-surface-300">
                    AI is generating your {activeTool === 'quiz' ? 'quiz' : activeTool}…
                  </p>
                  <p className="text-xs text-surface-400 mt-1">
                    This may take 20–60 seconds depending on document size
                  </p>
                </div>
              </div>
            ) : summaryResult ? (
              <div className="card p-6 prose-chat animate-fade-in">
                <div className="flex items-center gap-2 mb-4 pb-4 border-b border-surface-200 dark:border-surface-800">
                  {activeTool === 'summary' ? <AlignLeft className="w-4 h-4 text-brand-500" /> : <BookOpen className="w-4 h-4 text-brand-500" />}
                  <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                    {activeTool === 'summary' ? 'Summary' : 'Bullet Notes'}: {selectedDoc?.title}
                  </h3>
                </div>
                <div
                  className="text-sm text-surface-700 dark:text-surface-300 leading-relaxed whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: summaryResult.replace(/\n/g, '<br/>') }}
                />
              </div>
            ) : flashcardsResult.length > 0 ? (
              <div className="card p-6 animate-fade-in">
                <div className="flex items-center gap-2 mb-5 pb-4 border-b border-surface-200 dark:border-surface-800">
                  <Zap className="w-4 h-4 text-brand-500" />
                  <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                    {flashcardsResult.length} Flashcards: {selectedDoc?.title}
                  </h3>
                </div>
                <FlashcardViewer cards={flashcardsResult} />
              </div>
            ) : quizResult ? (
              <div className="card p-6 animate-fade-in">
                <div className="flex items-center gap-2 mb-5 pb-4 border-b border-surface-200 dark:border-surface-800">
                  <Brain className="w-4 h-4 text-brand-500" />
                  <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                    {quizResult.title}
                  </h3>
                  <span className={cn('badge ml-auto', difficultyColor(quizResult.difficulty))}>
                    {quizResult.difficulty}
                  </span>
                </div>
                <QuizPlayer quiz={quizResult} />
              </div>
            ) : (
              <div className="card flex flex-col items-center justify-center py-20 text-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-surface-100 dark:bg-surface-800 flex items-center justify-center">
                  <Brain className="w-7 h-7 text-surface-400" />
                </div>
                <p className="text-sm font-medium text-surface-600 dark:text-surface-400">
                  Select a document and tool, then click Generate
                </p>
                <p className="text-xs text-surface-400">
                  AI will analyse your notes and create study materials
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
