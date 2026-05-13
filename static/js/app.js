// ana oyun mantığı ve arayüz etkileşimleri

$(function () {

  // oyun durum değişkenleri
  let engine, puzzle, solution, currentBoard, noteBoard;
  let selectedCell = null; 
  let lives = 3;
  let hintsLeft = 3;
  let pencilMode = false;
  let history = []; 
  let timerInterval = null;
  let elapsedSeconds = 0;
  let isPaused = false;
  let gridSize = 9; 
  let currentLevel = 'easy';
  let gameOver = false;
  let selectedNumber = null; 

  // karanlık/aydınlık tema geçişi
  $('#dark-mode-toggle').on('click', function () {
    const isDark = $('html').attr('data-theme') === 'dark';
    $('html').attr('data-theme', isDark ? 'light' : 'dark');
    $(this).find('i').toggleClass('bx-moon bx-sun');
    //Kullanıcının tercihini tarayıcı hafızasına kaydeder
    localStorage.setItem('sudoku-theme', isDark ? 'light' : 'dark');
  });

  // kaydedilmiş temayı yükler
  const savedTheme = localStorage.getItem('sudoku-theme') || 'light';
  $('html').attr('data-theme', savedTheme);
  if (savedTheme === 'dark') {
    $('#dark-mode-toggle i').removeClass('bx-moon').addClass('bx-sun');
  }

  // yazı boyutu ayarları
  $('.size-btn').on('click', function () {
    const size = $(this).data('size');
    $('body').attr('data-fontsize', size);
    $('.size-btn').removeClass('active');
    $(this).addClass('active');
    localStorage.setItem('sudoku-fontsize', size);
  });
  //sayfa yüklendiğinde kaydedilmiş yazı boyutunu uygular
  const savedFont = localStorage.getItem('sudoku-fontsize') || 'medium';
  $('body').attr('data-fontsize', savedFont);
  $(`.size-btn[data-size="${savedFont}"]`).addClass('active').siblings().removeClass('active');

  // zorluk seviyesi seçimi ve oyunu başlatma
  $('.level-btn').on('click', function () {
    currentLevel = $(this).data('level');
    gridSize = parseInt($(this).data('size'));
    startNewGame();
  });

  // yeni oyun kurulumu
  function startNewGame() {
    engine = new SudokuEngine(gridSize);
    
    // constant.js dosyasından zorluk ayarlarını çekiyoruz
    const difficulty = gridSize === 9 ? DIFFICULTY : DIFFICULTY_16;
    const { puzzle: p, solution: s } = engine.generatePuzzle(difficulty[currentLevel].remove);
    puzzle = p;
    solution = s;

    // tahtanın kopyasını oluşturur
    currentBoard = puzzle.map(row => [...row]);

    // notlar için boş setler oluşturur
    noteBoard = Array.from({ length: gridSize }, () =>
      Array.from({ length: gridSize }, () => new Set())
    );

    // oyun başı değerleri sıfırlar
    lives = 3;
    hintsLeft = 3;
    pencilMode = false;
    history = [];
    selectedCell = null;
    selectedNumber = null;
    gameOver = false;
    isPaused = false;
    elapsedSeconds = 0;
   //arayüz güncellenir
    updateLivesUI();
    updateHintsUI();
    updateTimerUI();

    $('#badge-level').text(LEVEL_LABELS[currentLevel]);
    $('#badge-size').text(gridSize === 9 ? '9×9' : '16×16');
    $('#btn-pencil').removeClass('active');

    // ekran geçişleri
    $('#start-screen').addClass('d-none');
    $('#game-screen').removeClass('d-none');
    hideAllOverlays();
    //board ve sayı tuşları oluşturulur,zamanlayıcı başlatılır
    buildBoard();
    buildNumpad();
    startTimer();
  }

  // html tarafında sudoku ızgarasını oluşturma
  function buildBoard() {
    const $board = $('#sudoku-board');
    $board.empty();
    $board.removeClass('grid-9 grid-16').addClass(`grid-${gridSize}`);
    //ızgara boyutuna göre CSS sınıfları ayarlanır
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

  // sayı giriş butonlarını oluşturma
  function buildNumpad() {
    const $pad = $('#numpad');
    $pad.empty();
    $pad.removeClass('pad-9 pad-16').addClass(`pad-${gridSize}`);
    //9x9 veya 16x16 olmasına göre rakam/harf listesi belirlenir
    const symbols = gridSize === 9
      ? ['1','2','3','4','5','6','7','8','9']
      : NUMS_16;

    symbols.forEach(sym => {
      $('<div>').addClass('num-key').text(sym)
        .on('click', function () { onNumInput(sym); })
        .appendTo($pad);
    });
  }
  //hücreye tıklanınca yapılacak işlemler
  function onCellClick(row, col) {
    if (gameOver || isPaused) return;

    const cellVal = currentBoard[row][col] || puzzle[row][col];
    if (cellVal !== '') {
      selectedNumber = cellVal;
    }

    selectedCell = { row, col };
    highlightCells();
  }

  // seçili hücreyi, aynı satır/sütunu ve aynı sayıları renklendirme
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

      if (selectedNumber && cellVal === selectedNumber) {
        $(this).addClass('same-number');
      }
    });
  }

  // kullanıcı klavyeden veya butondan sayı girdiğinde
  function onNumInput(num) {
    if (!selectedCell || gameOver || isPaused) return;
    const { row, col } = selectedCell;

    if (puzzle[row][col] !== '') return; // sabit sayılar değiştirilemez

    const $cell = $(`.cell[data-row="${row}"][data-col="${col}"]`);

    if (pencilMode) {
      saveHistory(row, col);
      const notes = noteBoard[row][col];
      notes.has(num) ? notes.delete(num) : notes.add(num);
      renderCell(row, col);
      return;
    }

    saveHistory(row, col);
    noteBoard[row][col].clear();
    currentBoard[row][col] = num;
    renderCell(row, col);

    // girilen sayı doğru mu kontrol eder
    if (solution[row][col] === num) {
      $cell.removeClass('error');
      clearRelatedNotes(row, col, num);
      selectedNumber = num;
      highlightCells();
      checkWin();
    } else {
      $cell.addClass('error');
      loseLife();
    }
  }

  // hücre içeriğini (sayı veya notlar) ekrana basar
  function renderCell(row, col) {
    const $cell = $(`.cell[data-row="${row}"][data-col="${col}"]`);
    const val = currentBoard[row][col];
    const notes = noteBoard[row][col];

    $cell.empty().removeClass('error hint-cell user-input');

    if (val !== '') {
      $cell.text(val).addClass('user-input');
    } else if (notes.size > 0) {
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

  // geri alma işlemi için hamleyi kaydeder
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
    $(`.cell[data-row="${last.row}"][data-col="${last.col}"]`).removeClass('error');
  });

  // hücre temizleme
  $('#btn-delete').on('click', function () {
    if (!selectedCell || gameOver || isPaused) return;
    const { row, col } = selectedCell;
    if (puzzle[row][col] !== '') return; 
    
    saveHistory(row, col);
    currentBoard[row][col] = '';
    noteBoard[row][col].clear();
    renderCell(row, col);
    $(`.cell[data-row="${row}"][data-col="${col}"]`).removeClass('error');
  });

  // ipucu sistemi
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

  $('#btn-pencil').on('click', function () {
    pencilMode = !pencilMode;
    $(this).toggleClass('active', pencilMode);
  });

  // doğru sayı girildiğinde çevredeki gereksiz notları temizler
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

  // can azalması ve kaybetme durumu
  function loseLife() {
    lives--;
    updateLivesUI();
    if (lives <= 0) {
      triggerGameOver();
    }
  }
  //can göstergesi olan kalpler güncellenir
  function updateLivesUI() {
    const $hearts = $('#lives-display i');
    $hearts.each(function (i) {
      $(this).toggleClass('used', i >= lives);
    });
  }
  //ipucu göstergesi güncellenir
  function updateHintsUI() {
    const $bulbs = $('#hints-display i');
    $bulbs.each(function (i) {
      $(this).toggleClass('used', i >= hintsLeft);
    });
  }
  //oyun bittiğinde tetiklenir
  function triggerGameOver() {
    gameOver = true;
    stopTimer();
    $('#lose-screen').removeClass('d-none');
    //3'ten geriye sayıp oyunu otomatik olarak baştan başlatır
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

  // tüm hücreler doğru mu kontrol eder
  function checkWin() {
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const expected = solution[r][c];
        const actual = currentBoard[r][c] || puzzle[r][c];
        if (actual !== expected) return;
      }
    }
    //tüm hücreler doğruysa kazandın ekranını gösterir
    gameOver = true;
    stopTimer();
    $('#result-time').text(formatTime(elapsedSeconds));
    $('#result-level').text(LEVEL_LABELS[currentLevel] + (gridSize === 16 ? ' (16×16)' : ''));
    $('#win-screen').removeClass('d-none');
  }

  // duraklatma ve menü geçişleri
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
  //ana ekrana dönme butonları
  $('#btn-new-game-pause, #btn-back, #btn-new-game-win').on('click', function () {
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

  // süre tutucu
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
  //saniye 00.00 formatına çevrilir
  function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  // bilgisayar klavyesi ile etkileşim
  $(document).on('keydown', function (e) {
    if (!selectedCell || gameOver || isPaused) return;

    const key = e.key.toUpperCase();
   //ok tuşları ile hücreler arasında gezinme sağlanır
    if (e.key === 'ArrowUp')    { onCellClick(Math.max(0, selectedCell.row-1), selectedCell.col); return; }
    if (e.key === 'ArrowDown')  { onCellClick(Math.min(gridSize-1, selectedCell.row+1), selectedCell.col); return; }
    if (e.key === 'ArrowLeft')  { onCellClick(selectedCell.row, Math.max(0, selectedCell.col-1)); return; }
    if (e.key === 'ArrowRight') { onCellClick(selectedCell.row, Math.min(gridSize-1, selectedCell.col+1)); return; }
    //sayı veya harf girişi kontrolü
    const validSyms = gridSize === 9
      ? ['1','2','3','4','5','6','7','8','9']
      : NUMS_16;
      
    if (validSyms.includes(key)) {
      onNumInput(key);
      return;
    }
    //kısayol tuşları(silme,geri al,kalem)
    if (e.key === 'Delete' || e.key === 'Backspace') {
      $('#btn-delete').trigger('click');
    }
    if (e.key === 'z' || e.key === 'Z') {
      $('#btn-undo').trigger('click');
    }
    if (e.key === 'p' || e.key === 'P') {
      $('#btn-pencil').trigger('click');
    }
  });

});