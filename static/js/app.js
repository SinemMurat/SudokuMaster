// ===== ANA UYGULAMA MANTIĞI =====
// HTML, CSS, JavaScript, jQuery ve Bootstrap kullanan Sudoku Oyunu

$(function () {

  // ===================== DURUM DEĞİŞKENLERİ =====================
  let engine, puzzle, solution, currentBoard, noteBoard;
  let selectedCell = null;     // { row, col }
  let lives = 3;
  let hintsLeft = 3;
  let pencilMode = false;
  let history = [];            // { row, col, prev, prevNotes }
  let timerInterval = null;
  let elapsedSeconds = 0;
  let isPaused = false;
  let gridSize = 9;            // 9 veya 16
  let currentLevel = 'easy';
  let gameOver = false;
  let selectedNumber = null;   // Tıklanan sayı vurgulama için

  // ===================== TEMA & AYARLAR =====================
  // Dark mode
  $('#dark-mode-toggle').on('click', function () {
    const isDark = $('html').attr('data-theme') === 'dark';
    $('html').attr('data-theme', isDark ? 'light' : 'dark');
    $(this).find('i').toggleClass('bx-moon bx-sun');
    localStorage.setItem('sudoku-theme', isDark ? 'light' : 'dark');
  });

  // Kaydedilmiş tema
  const savedTheme = localStorage.getItem('sudoku-theme') || 'light';
  $('html').attr('data-theme', savedTheme);
  if (savedTheme === 'dark') {
    $('#dark-mode-toggle i').removeClass('bx-moon').addClass('bx-sun');
  }

  // Yazı boyutu
  $('.size-btn').on('click', function () {
    const size = $(this).data('size');
    $('body').attr('data-fontsize', size);
    $('.size-btn').removeClass('active');
    $(this).addClass('active');
    localStorage.setItem('sudoku-fontsize', size);
  });

  const savedFont = localStorage.getItem('sudoku-fontsize') || 'medium';
  $('body').attr('data-fontsize', savedFont);
  $(`.size-btn[data-size="${savedFont}"]`).addClass('active').siblings().removeClass('active');

  // ===================== GİRİŞ EKRANI =====================
  // Seviye butonları
  $('.level-btn').on('click', function () {
    currentLevel = $(this).data('level');
    gridSize = parseInt($(this).data('size'));
    startNewGame();
  });

  // ===================== OYUN BAŞLAT =====================
  function startNewGame() {
    // Engine oluştur
    engine = new SudokuEngine(gridSize);
    const difficulty = gridSize === 9 ? DIFFICULTY : DIFFICULTY_16;
    const { puzzle: p, solution: s } = engine.generatePuzzle(difficulty[currentLevel].remove);
    puzzle = p;
    solution = s;

    // Mevcut tahta (boş hücreler için '')
    currentBoard = puzzle.map(row => [...row]);

    // Not tahtası: her hücre için set
    noteBoard = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => new Set())
    );

    // Durum sıfırla
    lives = 3;
    hintsLeft = 3;
    pencilMode = false;
    history = [];
    selectedCell = null;
    selectedNumber = null;
    gameOver = false;
    isPaused = false;
    elapsedSeconds = 0;

    // UI güncelle
    updateLivesUI();
    updateHintsUI();
    updateTimerUI();

    $('#badge-level').text(LEVEL_LABELS[currentLevel]);
    $('#badge-size').text(gridSize === 9 ? '9×9' : '16×16');
    $('#btn-pencil').removeClass('active');

    // Ekranları değiştir
    $('#start-screen').addClass('d-none');
    $('#game-screen').removeClass('d-none');
    hideAllOverlays();

    // Tahta ve klavye oluştur
    buildBoard();
    buildNumpad();

    // Zamanlayıcı başlat
    startTimer();
  }

  // ===================== TAHTA OLUŞTUR =====================
  function buildBoard() {
    const $board = $('#sudoku-board');
    $board.empty();
    $board.removeClass('grid-9 grid-16').addClass(`grid-${gridSize}`);

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const val = puzzle[r][c];
        const isGiven = val !== '';

        const $cell = $('<div>')
          .addClass('cell')
          .attr('data-row', r)
          .attr('data-col', c);

        if (isGiven) {
          $cell.addClass('given').text(val);
        }

        $cell.on('click', function () {
          onCellClick(r, c);
        });

        $board.append($cell);
      }
    }
  }

  // ===================== KLAVYE OLUŞTUR =====================
  function buildNumpad() {
    const $pad = $('#numpad');
    $pad.empty();
    $pad.removeClass('pad-9 pad-16').addClass(`pad-${gridSize}`);

    const symbols = gridSize === 9
      ? ['1','2','3','4','5','6','7','8','9']
      : NUMS_16;

    symbols.forEach(sym => {
      $('<div>').addClass('num-key').text(sym)
        .on('click', function () { onNumInput(sym); })
        .appendTo($pad);
    });
  }

  // ===================== HÜCRE TIKLA =====================
  function onCellClick(row, col) {
    if (gameOver || isPaused) return;

    // Eğer aynı hücreye tekrar tıklanırsa seçimi kaldırabiliriz (opsiyonel)
    // Ama kullanıcı "başka yere tıklayana kadar kalsın" dediği için 
    // boş bir hücreye tıklanırsa sayıyı korumak daha mantıklı.

    const cellVal = currentBoard[row][col] || puzzle[row][col];

    // Eğer bir sayının üzerine tıklanırsa o sayıyı seç
    if (cellVal !== '') {
      selectedNumber = cellVal;
    }

    selectedCell = { row, col };
    highlightCells();
  }

  // ===================== VURGULAMA =====================
  function highlightCells() {
    const $cells = $('.cell');
    $cells.removeClass('selected highlighted same-number');

    if (!selectedCell) return;

    const { row: selRow, col: selCol } = selectedCell;

    $cells.each(function () {
      const r = parseInt($(this).attr('data-row'));
      const c = parseInt($(this).attr('data-col'));
      const cellVal = currentBoard[r][c] || puzzle[r][c];

      const sameLine = (r === selRow || c === selCol);

      if (r === selRow && c === selCol) {
        $(this).addClass('selected');
      } else if (sameLine) {
        $(this).addClass('highlighted');
      }

      // Aynı sayıyı vurgula
      if (selectedNumber && cellVal === selectedNumber) {
        $(this).addClass('same-number');
      }
    });
  }

  // ===================== SAYI GİRİŞİ =====================
  function onNumInput(num) {
    if (!selectedCell || gameOver || isPaused) return;
    const { row, col } = selectedCell;

    // Verilen hücreye yazılamaz
    if (puzzle[row][col] !== '') return;

    const $cell = $(`.cell[data-row="${row}"][data-col="${col}"]`);

    // Kalem modu: not ekle/çıkar
    if (pencilMode) {
      saveHistory(row, col);
      const notes = noteBoard[row][col];
      if (notes.has(num)) {
        notes.delete(num);
      } else {
        notes.add(num);
      }
      renderCell(row, col);
      return;
    }

    // Normal mod
    saveHistory(row, col);

    // Notları temizle
    noteBoard[row][col].clear();

    currentBoard[row][col] = num;
    renderCell(row, col);

    // Doğru mu?
    if (solution[row][col] === num) {
      $cell.removeClass('error');
      // Aynı sayı için notları temizle (o satır, sütun, kutudaki hücreler)
      clearRelatedNotes(row, col, num);
      // Seçili sayı vurgulamasını güncelle
      selectedNumber = num;
      highlightCells();
      // Oyun bitti mi?
      checkWin();
    } else {
      $cell.addClass('error');
      loseLife();
    }
  }

  // ===================== HÜCRE RENDER =====================
  function renderCell(row, col) {
    const $cell = $(`.cell[data-row="${row}"][data-col="${col}"]`);
    const val = currentBoard[row][col];
    const notes = noteBoard[row][col];

    $cell.empty().removeClass('error hint-cell user-input');

    if (val !== '') {
      // Normal değer
      $cell.text(val).addClass('user-input');
    } else if (notes.size > 0) {
      // Not modu
      const cols = gridSize === 9 ? 3 : 4;
      const $grid = $('<div>').addClass(`notes-grid${gridSize === 16 ? ' notes-16' : ''}`);
      const symbols = gridSize === 9
        ? ['1','2','3','4','5','6','7','8','9']
        : NUMS_16;
      symbols.forEach(sym => {
        $('<div>').addClass('note-num').text(notes.has(sym) ? sym : '').appendTo($grid);
      });
      $cell.append($grid);
    }
  }

  // ===================== TARİHÇE (GERİ AL) =====================
  function saveHistory(row, col) {
    history.push({
      row, col,
      prev: currentBoard[row][col],
      prevNotes: new Set(noteBoard[row][col])
    });
  }

  $('#btn-undo').on('click', function () {
    if (!history.length || gameOver || isPaused) return;
    const last = history.pop();
    currentBoard[last.row][last.col] = last.prev;
    noteBoard[last.row][last.col] = last.prevNotes;
    renderCell(last.row, last.col);
    const $cell = $(`.cell[data-row="${last.row}"][data-col="${last.col}"]`);
    $cell.removeClass('error');
  });

  // ===================== SİL =====================
  $('#btn-delete').on('click', function () {
    if (!selectedCell || gameOver || isPaused) return;
    const { row, col } = selectedCell;
    if (puzzle[row][col] !== '') return; // Verilen hücre
    saveHistory(row, col);
    currentBoard[row][col] = '';
    noteBoard[row][col].clear();
    renderCell(row, col);
    $(`.cell[data-row="${row}"][data-col="${col}"]`).removeClass('error');
  });

  // ===================== İPUCU =====================
  $('#btn-hint').on('click', function () {
    if (hintsLeft <= 0 || !selectedCell || gameOver || isPaused) return;
    const { row, col } = selectedCell;
    if (puzzle[row][col] !== '') return;

    const correct = solution[row][col];
    saveHistory(row, col);
    currentBoard[row][col] = correct;
    noteBoard[row][col].clear();
    renderCell(row, col);

    const $cell = $(`.cell[data-row="${row}"][data-col="${col}"]`);
    $cell.removeClass('error user-input').addClass('hint-cell');

    hintsLeft--;
    updateHintsUI();
    clearRelatedNotes(row, col, correct);
    checkWin();
  });

  // ===================== KALEM MODU =====================
  $('#btn-pencil').on('click', function () {
    pencilMode = !pencilMode;
    $(this).toggleClass('active', pencilMode);
  });

  // ===================== İLİŞKİLİ NOTLARI TEMİZLE =====================
  function clearRelatedNotes(row, col, num) {
    const b = engine.boxSize;
    const n = gridSize;
    const startRow = Math.floor(row / b) * b;
    const startCol = Math.floor(col / b) * b;

    for (let r = 0; r < n; r++) {
      if (noteBoard[r][col].has(num)) {
        noteBoard[r][col].delete(num);
        if (currentBoard[r][col] === '') renderCell(r, col);
      }
    }
    for (let c = 0; c < n; c++) {
      if (noteBoard[row][c].has(num)) {
        noteBoard[row][c].delete(num);
        if (currentBoard[row][c] === '') renderCell(row, c);
      }
    }
    for (let r = startRow; r < startRow + b; r++) {
      for (let c = startCol; c < startCol + b; c++) {
        if (noteBoard[r][c].has(num)) {
          noteBoard[r][c].delete(num);
          if (currentBoard[r][c] === '') renderCell(r, c);
        }
      }
    }
  }

  // ===================== CANLAR =====================
  function loseLife() {
    lives--;
    updateLivesUI();
    if (lives <= 0) {
      triggerGameOver();
    }
  }

  function updateLivesUI() {
    const $hearts = $('#lives-display i');
    $hearts.each(function (i) {
      $(this).toggleClass('used', i >= lives);
    });
  }

  function updateHintsUI() {
    const $bulbs = $('#hints-display i');
    $bulbs.each(function (i) {
      $(this).toggleClass('used', i >= hintsLeft);
    });
  }

  // ===================== OYUN BİTİŞİ (KAYBETME) =====================
  function triggerGameOver() {
    gameOver = true;
    stopTimer();
    $('#lose-screen').removeClass('d-none');
    let count = 3;
    $('#restart-countdown').text(count);
    const countInterval = setInterval(function () {
      count--;
      $('#restart-countdown').text(count);
      if (count <= 0) {
        clearInterval(countInterval);
        $('#lose-screen').addClass('d-none');
        startNewGame();
      }
    }, 1000);
  }

  // ===================== KAZANMA =====================
  function checkWin() {
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const expected = solution[r][c];
        const actual = currentBoard[r][c] || puzzle[r][c];
        if (actual !== expected) return;
      }
    }
    // Tüm hücreler doğru!
    gameOver = true;
    stopTimer();
    $('#result-time').text(formatTime(elapsedSeconds));
    $('#result-level').text(LEVEL_LABELS[currentLevel] + (gridSize === 16 ? ' (16×16)' : ''));
    $('#win-screen').removeClass('d-none');
  }

  // ===================== DURAKLATMA =====================
  $('#btn-pause').on('click', function () {
    if (gameOver) return;
    isPaused = true;
    stopTimer();
    $('#pause-screen').removeClass('d-none');
    $(this).find('i').removeClass('bx-pause').addClass('bx-play');
  });

  $('#btn-resume').on('click', function () {
    isPaused = false;
    $('#pause-screen').addClass('d-none');
    startTimer();
    $('#btn-pause i').removeClass('bx-play').addClass('bx-pause');
  });

  $('#btn-new-game-pause').on('click', function () {
    $('#pause-screen').addClass('d-none');
    goToStartScreen();
  });

  // ===================== YENİ OYUN / GERİ =====================
  $('#btn-back').on('click', function () {
    stopTimer();
    goToStartScreen();
  });

  $('#btn-new-game-win').on('click', function () {
    $('#win-screen').addClass('d-none');
    goToStartScreen();
  });

  function goToStartScreen() {
    stopTimer();
    gameOver = false;
    isPaused = false;
    $('#game-screen').addClass('d-none');
    $('#start-screen').removeClass('d-none');
    hideAllOverlays();
  }

  function hideAllOverlays() {
    $('#pause-screen, #win-screen, #lose-screen').addClass('d-none');
  }

  // ===================== ZAMANLAYICI =====================
  function startTimer() {
    stopTimer();
    timerInterval = setInterval(function () {
      elapsedSeconds++;
      updateTimerUI();
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerUI() {
    $('#game-timer').text(formatTime(elapsedSeconds));
  }

  function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  // ===================== KLAVYE DESTEĞİ =====================
  $(document).on('keydown', function (e) {
    if (!selectedCell || gameOver || isPaused) return;

    const key = e.key.toUpperCase();

    // Yön tuşları ile gezinme
    if (e.key === 'ArrowUp')    { onCellClick(Math.max(0, selectedCell.row-1), selectedCell.col); return; }
    if (e.key === 'ArrowDown')  { onCellClick(Math.min(gridSize-1, selectedCell.row+1), selectedCell.col); return; }
    if (e.key === 'ArrowLeft')  { onCellClick(selectedCell.row, Math.max(0, selectedCell.col-1)); return; }
    if (e.key === 'ArrowRight') { onCellClick(selectedCell.row, Math.min(gridSize-1, selectedCell.col+1)); return; }

    // Sayı girişi (1-9 ve A-G)
    const validSyms = gridSize === 9
      ? ['1','2','3','4','5','6','7','8','9']
      : NUMS_16;
    if (validSyms.includes(key)) {
      onNumInput(key);
      return;
    }

    // Sil / Backspace
    if (e.key === 'Delete' || e.key === 'Backspace') {
      $('#btn-delete').trigger('click');
    }

    // Z → Geri Al
    if (e.key === 'z' || e.key === 'Z') {
      $('#btn-undo').trigger('click');
    }

    // P → Kalem
    if (e.key === 'p' || e.key === 'P') {
      $('#btn-pencil').trigger('click');
    }
  });

}); // $(function) sonu
