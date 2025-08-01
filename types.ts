
export interface BibleBook {
  name: string;
  chapters: number;
  testament: 'old' | 'new';
}

export interface VerseData {
  verse: number;
  text: string;
}

export interface Commentary {
  theological: string;
  exegetical: string;
  applicative: string;
}

export interface SelectedVerse {
  book: string;
  chapter: number;
  verse: number;
}
