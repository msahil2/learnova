import { useState, useRef } from 'react';
import { Search, Zap, Type, Layers, FileText, ExternalLink, Loader2 } from 'lucide-react';
import { useSearch } from '@/hooks';
import { SearchResult } from '@/services';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/index';
import { cn } from '@/utils';
import { useCreateChat } from '@/hooks';

type SearchMode = 'semantic' | 'keyword' | 'hybrid';

const modeConfig: Record<SearchMode, { icon: React.ReactNode; label: string; desc: string }> = {
  hybrid:   { icon: <Layers className="w-4 h-4" />,  label: 'Hybrid',   desc: 'Semantic + keyword' },
  semantic: { icon: <Zap className="w-4 h-4" />,    label: 'Semantic', desc: 'Meaning-based' },
  keyword:  { icon: <Type className="w-4 h-4" />,   label: 'Keyword',  desc: 'Exact match' },
};

function ResultCard({ result, onChat }: { result: SearchResult; onChat: (docId: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const preview = result.content.length > 200 ? result.content.slice(0, 200) + '…' : result.content;

  // Highlight matched keywords
  const scorePercent = Math.round(result.score * 100);

  return (
    <div className="card p-4 hover:shadow-card-hover transition-all duration-200 animate-fade-in">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center flex-shrink-0">
            <FileText className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
          </div>
          <span className="text-sm font-semibold text-surface-900 dark:text-surface-100 truncate">
            {result.documentTitle}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={cn(
            'badge text-xs',
            result.matchType === 'semantic'
              ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
          )}>
            {result.matchType === 'semantic' ? <Zap className="w-3 h-3" /> : <Type className="w-3 h-3" />}
            {scorePercent}%
          </span>
        </div>
      </div>

      {/* Content excerpt */}
      <p className="text-sm text-surface-600 dark:text-surface-400 leading-relaxed">
        {expanded ? result.content : preview}
      </p>

      <div className="flex items-center gap-2 mt-3">
        {result.content.length > 200 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
        <span className="text-xs text-surface-300 dark:text-surface-600">·</span>
        <span className="text-xs text-surface-400">Chunk {result.chunkIndex + 1}</span>
        <div className="ml-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChat(result.documentId)}
            icon={<ExternalLink className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Chat with doc
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  const [query, setQuery]   = useState('');
  const [mode, setMode]     = useState<SearchMode>('hybrid');
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { mutate: doSearch, data: results, isPending } = useSearch();
  const { mutate: createChat } = useCreateChat();

  const handleSearch = () => {
    if (!query.trim()) return;
    setHasSearched(true);
    doSearch({ query: query.trim(), mode, topK: 10 });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <PageHeader
        title="Semantic Search"
        description="Search across all your documents using AI-powered understanding"
      />

      {/* Search bar */}
      <div className="card p-4 mb-6">
        <div className="flex gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search your notes… e.g. 'mitochondria function' or 'Newton laws'"
              className="input pl-9"
              autoFocus
            />
          </div>
          <Button
            onClick={handleSearch}
            disabled={!query.trim() || isPending}
            loading={isPending}
            icon={<Search className="w-4 h-4" />}
          >
            Search
          </Button>
        </div>

        {/* Mode selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-surface-500 mr-1">Search mode:</span>
          {(Object.keys(modeConfig) as SearchMode[]).map((m) => {
            const cfg = modeConfig[m];
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-all',
                  mode === m
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                    : 'border-surface-200 dark:border-surface-700 text-surface-500 hover:border-brand-300'
                )}
                title={cfg.desc}
              >
                {cfg.icon}
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {isPending ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
          <div className="text-center">
            <p className="text-sm font-medium text-surface-700 dark:text-surface-300">
              Searching your notes…
            </p>
            <p className="text-xs text-surface-400 mt-1">
              {mode === 'semantic' || mode === 'hybrid'
                ? 'Generating embeddings and computing similarity'
                : 'Scanning for keyword matches'}
            </p>
          </div>
        </div>
      ) : results ? (
        <div>
          {/* Stats bar */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-surface-600 dark:text-surface-400">
              <span className="font-semibold text-surface-900 dark:text-surface-100">
                {results.totalResults}
              </span>{' '}
              result{results.totalResults !== 1 ? 's' : ''} for{' '}
              <span className="font-mono text-brand-600 dark:text-brand-400">"{results.query}"</span>
            </p>
            <span className={cn(
              'badge',
              results.searchType === 'hybrid'
                ? 'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-400'
                : results.searchType === 'semantic'
                ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
            )}>
              {modeConfig[results.searchType]?.icon}
              {results.searchType}
            </span>
          </div>

          {results.results.length === 0 ? (
            <EmptyState
              icon={<Search className="w-7 h-7" />}
              title="No results found"
              description={`No relevant content found for "${results.query}". Try different keywords or switch to keyword mode.`}
            />
          ) : (
            <div className="space-y-3">
              {results.results.map((result, i) => (
                <ResultCard
                  key={`${result.documentId}-${result.chunkIndex}-${i}`}
                  result={result}
                  onChat={(docId) => createChat({ documentId: docId })}
                />
              ))}
            </div>
          )}
        </div>
      ) : !hasSearched ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-brand-400" />
          </div>
          <h3 className="text-base font-semibold text-surface-800 dark:text-surface-200 mb-2">
            Search your knowledge base
          </h3>
          <p className="text-sm text-surface-400 max-w-sm mx-auto mb-6">
            Find specific concepts, definitions, or facts across all your uploaded PDFs.
            Semantic search understands meaning, not just exact words.
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              'What is photosynthesis?',
              'Newton\'s laws of motion',
              'Machine learning algorithms',
              'Cell membrane structure',
            ].map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => { setQuery(suggestion); setTimeout(handleSearch, 100); }}
                className="px-3 py-1.5 text-xs rounded-lg border border-surface-200 dark:border-surface-700 hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/20 text-surface-600 dark:text-surface-400 transition-all"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
