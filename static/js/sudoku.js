// ===== SUDOKU MANTIK MOTORU =====

/**
 * NxN Sudoku çözen ve üreten sınıf.
 * N=9 için 3x3 kutular, N=16 için 4x4 kutular.
 */
class SudokuEngine {
  constructor(size) {
    this.size = size;           // 9 veya 16
    this.boxSize = size === 9 ? 3 : 4;
    this.symbols = size === 9
      ? ['1','2','3','4','5','6','7','8','9']
      : NUMS_16;
  }

  // Boş NxN ızgara oluştur
  _emptyGrid() {
    return Array.from({ length: this.size }, () => Array(this.size).fill(''));
  }

  // Satır, sütun, kutu geçerli mi?
  _isValid(grid, row, col, num) {
    const n = this.size;
    const b = this.boxSize;
    // Satır kontrolü
    for (let c = 0; c < n; c++) {
      if (grid[row][c] === num) return false;
    }
    // Sütun kontrolü
    for (let r = 0; r < n; r++) {
      if (grid[r][col] === num) return false;
    }
    // Kutu kontrolü
    const startRow = Math.floor(row / b) * b;
    const startCol = Math.floor(col / b) * b;
    for (let r = startRow; r < startRow + b; r++) {
      for (let c = startCol; c < startCol + b; c++) {
        if (grid[r][c] === num) return false;
      }
    }
    return true;
  }

  // Backtracking ile çözücü
  _solve(grid, random) {
    const n = this.size;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === '') {
          let nums = [...this.symbols];
          if (random) nums = this._shuffle(nums);
          for (let num of nums) {
            if (this._isValid(grid, r, c, num)) {
              grid[r][c] = num;
              if (this._solve(grid, random)) return true;
              grid[r][c] = '';
            }
          }
          return false;
        }
      }
    }
    return true; // Tüm hücreler dolu
  }

  // Dizi karıştır (Fisher-Yates)
  _shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Derin kopya
  _clone(grid) {
    return grid.map(row => [...row]);
  }

  /**
   * Tam çözüm üret
   */
  generateSolution() {
    const grid = this._emptyGrid();
    this._solve(grid, true);
    return grid;
  }

  /**
   * Çözümden bulmaca üret (removeCount hücre sil)
   * Geri döner: { puzzle, solution }
   */
  generatePuzzle(removeCount) {
    const solution = this.generateSolution();
    const puzzle = this._clone(solution);
    const n = this.size;

    // Tüm pozisyonları karıştır
    let positions = [];
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        positions.push([r, c]);
    positions = this._shuffle(positions);

    // Belirtilen sayıda hücreyi boşalt
    let removed = 0;
    for (let [r, c] of positions) {
      if (removed >= removeCount) break;
      puzzle[r][c] = '';
      removed++;
    }

    return { puzzle, solution };
  }

  /**
   * Belirli bir hücre için doğru değeri döndür
   */
  getCellSolution(solution, row, col) {
    return solution[row][col];
  }

  /**
   * Bulmacada hata var mı kontrol et (çözümle karşılaştır)
   */
  isCorrect(puzzle, solution, row, col, value) {
    return solution[row][col] === value;
  }
}
