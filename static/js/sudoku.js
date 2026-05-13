

class SudokuEngine {
    constructor(size) {
        this.size = size; // 9 veya 16
        this.boxSize = size === 9 ? 3 : 4;
        this.symbols = size === 9 
            ? ['1','2','3','4','5','6','7','8','9'] 
            : NUMS_16;
    }

    // Boş bir matris oluşturur
    createEmptyGrid() {
        return Array.from({ length: this.size }, () => Array(this.size).fill(''));
    }

    // Satır, sütun ve kutu kurallarına göre sayı uygun mu kontrol eder
    isValid(grid, row, col, num) {
        const n = this.size;
        const b = this.boxSize;

        for (let i = 0; i < n; i++) {
            // Satır ve sütun kontrolü
            if (grid[row][i] === num || grid[i][col] === num) return false;
        }

        // Bulunduğu küçük kutuyu kontrol eder
        const startRow = Math.floor(row / b) * b;
        const startCol = Math.floor(col / b) * b;
        for (let r = startRow; r < startRow + b; r++) {
            for (let c = startCol; c < startCol + b; c++) {
                if (grid[r][c] === num) return false;
            }
        }
        return true;
    }

    // Backtracking algoritması ile tabloyu çözer/doldurur
    solve(grid, random = false) {
        const n = this.size;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (grid[r][c] === '') {
                    let nums = [...this.symbols];
                    if (random) nums = this.shuffle(nums);

                    for (let num of nums) {
                        if (this.isValid(grid, r, c, num)) {
                            grid[r][c] = num;
                            if (this.solve(grid, random)) return true;
                            grid[r][c] = ''; // Geri adım (backtrack)
                        }
                    }
                    return false;
                }
            }
        }
        return true;
    }

    // Dizideki elemanların yerini rastgele değiştirir
    shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // Matrisin kopyasını oluşturur
    cloneGrid(grid) {
        return grid.map(row => [...row]);
    }

    // Tamamlanmış bir sudoku çözümü üretir
    generateSolution() {
        const grid = this.createEmptyGrid();
        this.solve(grid, true);
        return grid;
    }

    // Çözülmüş tablodan belirli sayıda hücreyi silerek bulmaca oluşturur
    generatePuzzle(removeCount) {
        const solution = this.generateSolution();
        const puzzle = this.cloneGrid(solution);
        const n = this.size;

        let positions = [];
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                positions.push([r, c]);
            }
        }
        positions = this.shuffle(positions);

        let removed = 0;
        for (let [r, c] of positions) {
            if (removed >= removeCount) break;
            puzzle[r][c] = '';
            removed++;
        }

        return { puzzle, solution };
    }

    // Kullanıcının girdiği değerin doğruluğunu kontrol eder
    checkValue(solution, row, col, value) {
        return solution[row][col] === value;
    }
}