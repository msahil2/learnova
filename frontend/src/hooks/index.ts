import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { authApi, documentsApi, chatsApi, studyApi, analyticsApi } from '@/services';
import { useAuthStore } from '@/store/auth.store';
import { getErrorMessage } from '@/utils';
import { DifficultyLevel, QuizType } from '@/types';

// ════════════════════════════════════════════════════════════════════════════
//  AUTH
// ════════════════════════════════════════════════════════════════════════════
export function useLogin() {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login({ email, password }),
    onSuccess: (res) => {
      const { user, tokens } = res.data.data;
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      navigate('/dashboard');
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useRegister() {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: { name: string; email: string; password: string }) =>
      authApi.register(data),
    onSuccess: (res) => {
      const { user, tokens } = res.data.data;
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      navigate('/dashboard');
      toast.success('Account created! Welcome to Learnova 🎓');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useLogout() {
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      logout();
      queryClient.clear();
      navigate('/login');
      toast.success('Logged out');
    },
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  DOCUMENTS
// ════════════════════════════════════════════════════════════════════════════
export function useDocuments(page = 1) {
  return useQuery({
    queryKey: ['documents', page],
    queryFn: () => documentsApi.list(page).then((r) => r.data.data),
  });
}

export function useDocument(id: string) {
  return useQuery({
    queryKey: ['document', id],
    queryFn: () => documentsApi.get(id).then((r) => r.data.data),
    enabled: !!id,
    refetchInterval: (query) => {
      // Poll while processing
      return query.state.data?.status === 'PROCESSING' ? 3000 : false;
    },
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => documentsApi.upload(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('PDF uploaded! Processing in background…');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => documentsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      toast.success('Document deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  CHATS
// ════════════════════════════════════════════════════════════════════════════
export function useChats() {
  return useQuery({
    queryKey: ['chats'],
    queryFn: () => chatsApi.list().then((r) => r.data.data),
  });
}

export function useChat(chatId: string) {
  return useQuery({
    queryKey: ['chat', chatId],
    queryFn: () => chatsApi.get(chatId).then((r) => r.data.data),
    enabled: !!chatId,
  });
}

export function useCreateChat() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: ({ documentId, title }: { documentId: string; title?: string }) =>
      chatsApi.create(documentId, title),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      navigate(`/chat/${res.data.data.id}`);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useSendMessage(chatId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (question: string) => chatsApi.sendMessage(chatId, question),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', chatId] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteChat() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (chatId: string) => chatsApi.delete(chatId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chats'] });
      navigate('/documents');
      toast.success('Chat deleted');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  STUDY TOOLS
// ════════════════════════════════════════════════════════════════════════════
export function useGenerateSummary() {
  return useMutation({
    mutationFn: ({ documentId, format }: { documentId: string; format: 'paragraph' | 'bullets' }) =>
      studyApi.generateSummary(documentId, format).then((r) => r.data.data.summary),
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useGenerateFlashcards() {
  return useMutation({
    mutationFn: ({ documentId, count }: { documentId: string; count?: number }) =>
      studyApi.generateFlashcards(documentId, count).then((r) => r.data.data.flashcards),
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useGenerateBulletNotes() {
  return useMutation({
    mutationFn: (documentId: string) =>
      studyApi.generateBulletNotes(documentId).then((r) => r.data.data.notes),
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useGenerateQuiz() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      documentId: string;
      type: QuizType;
      difficulty: DifficultyLevel;
      questionCount?: number;
    }) => studyApi.generateQuiz(data).then((r) => r.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });
      toast.success('Quiz generated!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useSubmitQuiz() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      quizId,
      answers,
      timeTakenSecs,
    }: {
      quizId: string;
      answers: number[];
      timeTakenSecs?: number;
    }) => studyApi.submitQuiz(quizId, answers, timeTakenSecs).then((r) => r.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quiz-results'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useQuizzes() {
  return useQuery({
    queryKey: ['quizzes'],
    queryFn: () => studyApi.getQuizzes().then((r) => r.data.data),
  });
}

export function useQuizResults() {
  return useQuery({
    queryKey: ['quiz-results'],
    queryFn: () => studyApi.getQuizResults().then((r) => r.data.data),
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  ANALYTICS
// ════════════════════════════════════════════════════════════════════════════
export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => analyticsApi.dashboard().then((r) => r.data.data),
  });
}

// ════════════════════════════════════════════════════════════════════════════
//  SEARCH
// ════════════════════════════════════════════════════════════════════════════
import { searchApi, SearchResponse } from '@/services';

export function useSearch() {
  return useMutation({
    mutationFn: ({
      query,
      mode,
      topK,
    }: {
      query: string;
      mode?: 'semantic' | 'keyword' | 'hybrid';
      topK?: number;
    }): Promise<SearchResponse> =>
      searchApi.search(query, mode, topK).then((r) => r.data.data),
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
