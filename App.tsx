import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { ContentView } from './components/ContentView';
import { CommentaryModal } from './components/CommentaryModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ThemeToggle } from './components/ThemeToggle';
import { Spinner } from './components/Spinner';
import { BibleBook, VerseData, Commentary, SelectedVerse } from './types';
import { BIBLE_BOOKS } from './constants';
import { getChapterText, getVerseCommentary } from './services/geminiService';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [selectedBook, setSelectedBook] = useState<BibleBook | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [selectedVerse, setSelectedVerse] = useState<SelectedVerse | null>(null);
  
  const [chapterContent, setChapterContent] = useState<VerseData[]>([]);
  const [commentary, setCommentary] = useState<Commentary | null>(null);
  
  const [isChapterLoading, setIsChapterLoading] = useState(false);
  const [isCommentaryLoading, setIsCommentaryLoading] = useState(false);
  
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('bible-theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('bible-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  const fetchChapter = useCallback(async () => {
    if (!selectedBook || selectedChapter === null) return;

    setIsChapterLoading(true);
    setError(null);
    setChapterContent([]);
    try {
      const content = await getChapterText(selectedBook.name, selectedChapter);
      setChapterContent(content);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Falha ao carregar o capítulo. Verifique sua conexão ou a configuração da API.');
    } finally {
      setIsChapterLoading(false);
    }
  }, [selectedBook, selectedChapter]);

  useEffect(() => {
    fetchChapter();
  }, [fetchChapter]);

  const handleSelectChapter = (book: BibleBook, chapter: number) => {
    setSelectedBook(book);
    setSelectedChapter(chapter);
    setSelectedVerse(null);
    setCommentary(null);
  };

  const handleSelectVerse = async (verseData: VerseData) => {
    if (!selectedBook || selectedChapter === null) return;
    
    setSelectedVerse({ book: selectedBook.name, chapter: selectedChapter, verse: verseData.verse });
    setIsCommentaryLoading(true);
    setCommentary(null);
    setError(null);

    try {
      const fetchedCommentary = await getVerseCommentary(selectedBook.name, selectedChapter, verseData.verse, verseData.text);
      setCommentary(fetchedCommentary);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Falha ao gerar o comentário. A API pode estar indisponível.');
      // Close modal on error
      setSelectedVerse(null);
    } finally {
      setIsCommentaryLoading(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedVerse(null);
    setCommentary(null);
  };

  return (
    <div className={`flex h-screen font-sans bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300`}>
      <Sidebar 
        books={BIBLE_BOOKS} 
        selectedBook={selectedBook}
        selectedChapter={selectedChapter}
        onSelectChapter={handleSelectChapter} 
      />
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm z-10">
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-200">
            {selectedBook ? `${selectedBook.name} ${selectedChapter}` : 'Bíblia Teológica Interativa'}
          </h1>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </header>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
            {isChapterLoading && <div className="flex justify-center items-center h-full"><Spinner /></div>}
            {error && !isChapterLoading && <div className="text-center text-red-500 mt-8">{error}</div>}
            {!isChapterLoading && !error && chapterContent.length > 0 && (
              <ContentView 
                verses={chapterContent}
                onSelectVerse={handleSelectVerse}
              />
            )}
            {!selectedBook && !isChapterLoading && !error && (
              <WelcomeScreen />
            )}
        </div>
      </main>

      {selectedVerse && (
        <CommentaryModal 
          isOpen={!!selectedVerse}
          onClose={handleCloseModal}
          verse={selectedVerse}
          commentary={commentary}
          isLoading={isCommentaryLoading}
        />
      )}
    </div>
  );
}
