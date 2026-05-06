// ===== SABITLER =====

// Zorluk seviyelerine göre kaç hücre BOŞ bırakılacak (9x9)
const DIFFICULTY = {
  easy:   { remove: 46 },  // 81-35 = 46 boş
  medium: { remove: 53 },  // 81-28 = 53 boş
  hard:   { remove: 59 },  // 81-22 = 59 boş
  expert: { remove: 64 }   // 81-17 = 64 boş
};

// 16x16 için
const DIFFICULTY_16 = {
  easy:   { remove: 120 },
  medium: { remove: 140 },
  hard:   { remove: 160 },
  expert: { remove: 180 }
};

// Zorluk etiketleri (Türkçe)
const LEVEL_LABELS = {
  easy:   'Kolay',
  medium: 'Orta',
  hard:   'Zor',
  expert: 'Uzman'
};

// 16x16 rakamları: 1-9 ve A-G
const NUMS_16 = ['1','2','3','4','5','6','7','8','9','A','B','C','D','E','F','G'];
