// oyunun zorluk seviyeleri ve temel ayarları

// 9x9 sudoku için boş bırakılacak hücre sayıları
const DIFFICULTY = {
  easy:   { remove: 46 },  // 81 dolu - 35 boş = 46
  medium: { remove: 53 },  // 81 dolu - 28 boş = 53
  hard:   { remove: 59 },  // 81 dolu - 22 boş = 59
  expert: { remove: 64 }   // 81 dolu - 17 boş = 64
};

// 16x16 sudoku için boş bırakılacak hücre sayıları
const DIFFICULTY_16 = {
  easy:   { remove: 120 },
  medium: { remove: 140 },
  hard:   { remove: 160 },
  expert: { remove: 180 }
};

// arayüzde gösterilecek zorluk isimleri
const LEVEL_LABELS = {
  easy:   'Kolay',
  medium: 'Orta',
  hard:   'Zor',
  expert: 'Uzman'
};

// 16x16 modu için kullanılacak semboller (1-9 ve A-G)
const NUMS_16 = ['1','2','3','4','5','6','7','8','9','A','B','C','D','E','F','G'];