/*
 * Every page on the site is one entry here. To target a new keyword, add an entry:
 * pick the path from the keyword plan, write a title, description, h1 and intro,
 * and point it at a puzzle engine with options. build.js does the rest
 * (HTML, breadcrumbs, structured data, sitemap, internal links).
 */

// Shared copy per puzzle engine. Pages can override any of it.
const ENGINES = {
  sudoku: {
    name: 'Sudoku', colour: '#2443d6',
    howto: ['Fill every empty square with a number.', 'Each row, column and box must contain every number exactly once.', 'Tap a square, then tap a number. Use Notes to pencil in candidates.', 'Stuck? Hint fills one correct square. Undo takes back your last move.'],
    tips: ['Start with the rows, columns and boxes that are nearly full.', 'Look for the only place a number can go in a box ("hidden singles").', 'Turn on Notes and pencil in candidates once the easy squares run out.'],
    faq: [['Is this sudoku really free?', 'Yes. Every puzzle is free to play with no sign-up, on phone, tablet or computer.'],
      ['Does every puzzle have one solution?', 'Yes. Each grid is checked by a solver before you see it, so there is always exactly one answer and you never need to guess.'],
      ['Can I play with a keyboard?', 'Yes. Use the arrow keys to move, numbers to fill, Backspace to clear, N for notes and Ctrl+Z to undo.']]
  },
  wordsearch: {
    name: 'Word search', colour: '#ff6b4a',
    howto: ['Find every word in the list hidden in the grid.', 'Words run in straight lines: across, down and, on harder levels, diagonally and backwards.', 'Press on the first letter and drag to the last letter to mark a word.', 'Found words are crossed off the list. Find them all to finish.'],
    tips: ['Scan for unusual letters such as Q, X, Z or double letters.', 'Look for the first letter of a word, then check all eight directions around it.', 'Long words are easier to spot, so find those first.'],
    faq: [['Does it work on phones and tablets?', 'Yes. Drag your finger across the letters, just as you would with a mouse.'],
      ['How many words are hidden?', 'Easy puzzles hide 8 words, medium 12 and hard 16.'],
      ['Can I print it?', 'Printable versions are coming soon. For now every puzzle can be played free online.']]
  },
  crossword: {
    name: 'Crossword', colour: '#19a7a0',
    howto: ['Read a clue and type your answer into the grid.', 'Tap a square to choose it, tap again to switch between across and down.', 'Press Enter or Tab to jump to the next clue.', 'Check marks wrong letters in red. Reveal shows a letter, a word or the whole grid.'],
    tips: ['Fill in the answers you are sure of first; crossing letters help with the rest.', 'The number in brackets tells you how many letters the answer has.', 'Plural clues usually have plural answers.'],
    faq: [['Is there a new crossword every time?', 'Yes. Press New crossword for a fresh grid built from hundreds of clues. The daily crossword is the same for everyone each day.'],
      ['Are these cryptic crosswords?', 'No, these are quick crosswords with straightforward general knowledge clues. A beginner cryptic section is planned.'],
      ['Can I play on my phone?', 'Yes. Tap a square and your keyboard opens.']]
  },
  jigsaw: {
    name: 'Jigsaw', colour: '#8e5bd9',
    howto: ['Drag the pieces from the tray onto the board.', 'A piece clicks into place when it is near its correct spot.', 'Use the faint guide picture on the board, or turn it off for a challenge.', 'Choose from 12 to 150 pieces. Scatter shuffles the loose pieces.'],
    tips: ['Find the four corners and the straight edges first.', 'Sort pieces by colour: sky, water, buildings.', 'Turn the guide picture off once you are confident.'],
    faq: [['Are the jigsaws free?', 'Yes, every jigsaw is free to play online with no download.'],
      ['How many pieces can I choose?', '12, 24, 48, 100 or 150 pieces. Fewer pieces means bigger pieces.'],
      ['Where do the pictures come from?', 'Our pictures are painted by the site itself, so you get a new original picture every time you press New picture.']]
  },
  nonogram: {
    name: 'Nonogram', colour: '#e84f9b',
    howto: ['Shade squares so each row and column matches its number clues.', 'A clue of 3 1 means a run of three shaded squares, a gap, then one more.', 'Tap or drag to shade. Switch to mark ✕ to note squares that must stay empty.', 'Clues turn grey when their line is right. Shade every line to reveal the picture.'],
    tips: ['Start with big clues: in a 10-wide row, a clue of 8 means the middle 6 squares must be shaded.', 'Mark ✕ on squares you know are empty; it makes the next steps clearer.', 'Lines with a 0 clue are completely empty.'],
    faq: [['What is a nonogram?', 'A nonogram (also called picross, griddler or paint by numbers) is a logic puzzle where number clues tell you which squares to shade to reveal a picture.'],
      ['Can I right-click to mark empty squares?', 'Yes. On a computer, right-click marks ✕. On a phone, use the Tap to button.'],
      ['What sizes are there?', 'Easy 5×5, medium 10×10 and hard 15×15.']]
  },
  crowns: {
    name: 'Crowns', colour: '#ffb000',
    howto: ['Place one crown in every row, every column and every colour region.', 'Crowns cannot touch, not even diagonally.', 'Tap once to mark ✕ where a crown cannot go, twice for a crown, three times to clear.', 'Clashing crowns turn red.'],
    tips: ['Start with the smallest region: its crown has the fewest places to go.', 'If a region sits entirely in one row, no other region can use that row.', 'Mark ✕ around every crown you place; it rules out all eight neighbours.'],
    faq: [['Is this like the queens puzzle?', 'Yes. Crowns is our own take on the classic queens-style logic puzzle (also known as star battle with one star), with unlimited free puzzles.'],
      ['Does every puzzle have one answer?', 'We check each puzzle with a solver and almost all have exactly one solution. Any arrangement that follows the rules counts as solved.'],
      ['Is there a daily crowns puzzle?', 'Yes, see the daily puzzles page for the same crowns puzzle as everyone else today.']]
  },
  binairo: {
    name: 'Binairo', colour: '#ff9f1c',
    howto: ['Fill every square with a sun or a moon.', 'Each row and column has the same number of suns and moons.', 'No more than two of the same symbol can sit next to each other in a line.', 'Tap a square to cycle sun, moon, empty. Mistakes are outlined in red.'],
    tips: ['Two suns side by side means the squares either side must be moons.', 'A gap between two suns (sun, empty, sun) must be a moon.', 'Once a row has half its suns, the rest of the row is moons.'],
    faq: [['What is binairo?', 'Binairo (also called takuzu, binary puzzle or sun and moon puzzle) is a logic puzzle where you fill a grid with two symbols following three simple rules.'],
      ['Is it like the tango puzzle?', 'It uses the same sun and moon idea. Ours is the classic binairo rule set with unlimited free puzzles.'],
      ['What sizes are there?', 'Easy 6×6, medium 8×8 and hard 10×10.']]
  },
  quiz: {
    name: 'Quiz', colour: '#e5383b',
    howto: ['Read the question and tap the answer you think is right.', 'You will see straight away whether you were right, and the correct answer if not.', 'Each game is 10 questions picked at random from the full list below.', 'Play a single round, or press Play 10 more for a fresh mix.'],
    tips: ['Hosting a quiz at home? Use the full list of questions and answers below the game.', 'Split into teams of two to four for the best party atmosphere.', 'Read every option before you answer: some are deliberately close.'],
    faq: [['Can I use these questions for my own quiz?', 'Yes. The full list of questions and answers is below the game, free for home, pub, school and work quizzes.'],
      ['Are the answers checked?', 'Yes. Every answer has been checked, but if you spot a problem please let us know.'],
      ['Is it suitable for families?', 'Yes. The questions are family-friendly and suit teenagers and adults. Younger children may need a helping hand.']]
  },
  codeword: {
    name: 'Codeword', colour: '#2a9d8f',
    howto: ['Every letter of the alphabet has been swapped for a number from 1 to 26.', 'A few letters are given to start you off.', 'Tap a square, then tap a letter. Every square with the same number fills in at once.', 'Work out the words, crack the code and fill the whole grid to win.'],
    tips: ['Look for short words with given letters, such as a three-letter word ending in E.', 'Common letters (E, T, A, O) usually have the most squares.', 'Use the code key under the grid to keep track of which numbers you have cracked.'],
    faq: [['What is a codeword puzzle?', 'A codeword (sometimes called a cipher crossword) is a crossword with no clues. Each letter is replaced by a number and you crack the code using the letters you are given.'],
      ['Is every codeword different?', 'Yes. A new grid and a new code are made every time you press New codeword.'],
      ['Can I use a keyboard?', 'Yes. Click a square and type a letter. Backspace clears it.']]
  },
  printsheet: {
    name: 'Printable puzzles', colour: '#5a6180',
    howto: ['Press Print to print the sheet, or choose Save as PDF in the print window.', 'Press New puzzles for a fresh set. Every sheet is different.', 'Tick or untick Include answers to add or remove the answer page.', 'Pages are laid out for A4 paper.'],
    tips: ['Printing for a group? Press New puzzles between prints so everyone gets a different sheet.', 'Save a few sheets as PDFs for journeys or waiting rooms.', 'Turn off the answers before printing for competitions.'],
    faq: [['Are the printable puzzles free?', 'Yes. Print as many as you like for personal, school or care home use.'],
      ['Can I get a PDF?', 'Yes. Press Print and choose Save as PDF (or Microsoft Print to PDF) as the printer.'],
      ['Are the answers included?', 'Yes. Answers print on a separate last page, and you can switch them off.']]
  },
  solitaire: {
    name: 'Solitaire', colour: '#1d6343',
    howto: ['Build four piles on the foundations at the top right, one for each suit, from Ace up to King.', 'On the seven columns, stack cards downwards in alternating colours, such as a red 6 on a black 7.', 'Only a King, or a run that starts with a King, can go into an empty column.', 'Tap the stock at the top left to turn over cards. When it runs out, tap the empty space to turn the pile back over.', 'Drag cards to move them, or tap a card to send it to the best place. Win by getting all 52 cards onto the foundations.'],
    tips: ['Turn over face-down cards whenever you can. They hide the cards you need.', 'Do not rush low cards onto the foundations if a card of the other colour may need to sit on them.', 'Only empty a column when you have a King ready to fill it.', 'Stuck? Press Hint, or undo as many moves as you like. Keyboard: D or Space turns the stock, Z undoes, H gives a hint.'],
    faq: [['Is this solitaire free?', 'Yes. It is free to play with no download and no sign-up, on phone, tablet or computer.'],
      ['Is solitaire the same as patience?', 'Yes. In the UK the card game is traditionally called patience, and in America solitaire. This is Klondike, the version most people know.'],
      ['Can every game be won?', 'Not every shuffle can be won. With Winnable deals switched on, our solver plays each deal through before you see it, so there is always a way to win.'],
      ['What is the difference between turn 1 and turn 3?', 'Turn 1 deals one card at a time from the stock and is the easier game. Turn 3 deals three at a time and only the top one can be played, which makes it much harder.'],
      ['Does it save my game?', 'Yes. Your game, stats and winning streak are saved in your own browser, so you can close the page and carry on later.']]
  },
  freecell: {
    name: 'FreeCell', colour: '#1d6343',
    howto: ['All 52 cards are dealt face up into eight columns. Build four piles on the foundations, one per suit, from Ace up to King.', 'On the columns, stack cards downwards in alternating colours, such as a red 9 on a black 10.', 'The four free cells at the top left each hold one card while you rearrange.', 'You can move a run of cards at once if you have enough free cells and empty columns to do it one card at a time.', 'Drag cards, or tap a card to send it to the best place. Cards that are no longer needed go home on their own.'],
    tips: ['Free the Aces and Twos early.', 'Free cells are precious: try to empty them again quickly.', 'An empty column is worth more than a free cell, because it doubles the size of run you can move.', 'Plan a few moves ahead before filling the last free cell.'],
    faq: [['Can every FreeCell game be won?', 'Almost. Very nearly every deal can be solved with careful play, so if you get stuck, undo a few moves and try another route.'],
      ['How many cards can I move at once?', 'One more than the number of empty free cells, doubled for each empty column. The game works this out for you.'],
      ['Does it save my game?', 'Yes. Your game and stats are saved in your own browser, so you can come back later.']]
  },
  spider: {
    name: 'Spider solitaire', colour: '#1d6343',
    howto: ['Spider is played with two packs. Build runs from King down to Ace in the same suit; each finished run leaves the table.', 'You can put any card on a card one higher, whatever the suit, but only a run all in one suit can be moved together.', 'Any card or run can go into an empty column.', 'When you are stuck, tap the stock to deal one more card onto every column. Every column needs at least one card first.', 'Clear all eight runs to win. Choose 1, 2 or 4 suits to set the difficulty.'],
    tips: ['Start with 1 suit while you learn; 4 suits is a real challenge.', 'Build in the same suit whenever you can. Mixed-suit stacks are hard to move later.', 'Empty columns are your most powerful tool, so use them to sort cards rather than to park a King.', 'Turn over face-down cards before dealing from the stock.'],
    faq: [['How many suits should I play with?', 'One suit is relaxing and usually winnable. Two suits is a good challenge. Four suits is for experts.'],
      ['How is the score worked out?', 'You start with 500 points, lose one point for each move and gain 100 for every finished run.'],
      ['Can I undo?', 'Yes, as many times as you like, including dealing from the stock.']]
  },
  mahjong: {
    name: 'Mahjong solitaire', colour: '#1d6343',
    howto: ['Clear the board by matching pairs of identical tiles.', 'A tile can only be picked if nothing sits on top of it and its left or right side is open.', 'Any flower matches any other flower, and any season matches any other season.', 'Tap one tile, then its partner. Matched tiles are removed.', 'Stuck? Press Hint to see a pair, or Shuffle to mix the tiles that are left.'],
    tips: ['Work from the top of the pile and from the ends of long rows.', 'When three or four of the same tile are free, think about which pair to take first.', 'Clear tiles that are blocking several others early.', 'Every board can be cleared, so if you get stuck, undo a few moves and try a different pair.'],
    faq: [['Is this the mahjong played with four players?', 'No. This is mahjong solitaire, a one-player matching game played with the same tiles.'],
      ['Can every board be cleared?', 'Yes. Each board is built from a solution, so there is always a way to clear it.'],
      ['Does it work on phones?', 'Yes. On narrow screens the tiles are laid out in a taller shape so they stay large enough to tap.']]
  },
  sliding: {
    name: 'Sliding puzzle', colour: '#2443d6',
    howto: ['Slide the tiles into order from 1 in the top left.', 'Tap a tile next to the gap to slide it. Tap further along the same row or column to slide several.', 'Arrow keys also work.', 'Tiles in the right place turn orange.'],
    tips: ['Solve the top row first, then the left column, then repeat on the smaller puzzle that is left.', 'Place the last two tiles of a row together as a pair.', 'Do not disturb the rows you have finished.'],
    faq: [['Is every puzzle solvable?', 'Yes. The board is shuffled using real moves, so it can always be solved.'],
      ['What sizes are there?', '3×3 (the 8 puzzle), 4×4 (the classic 15 puzzle), 5×5 and 6×6.']]
  }
};

// Navigation sections, in the order of the keyword plan.
const SECTIONS = [
  { path: '/sudoku/', label: 'Sudoku' },
  { path: '/word-search/', label: 'Word search' },
  { path: '/crosswords/', label: 'Crosswords' },
  { path: '/jigsaw-puzzles/', label: 'Jigsaws' },
  { path: '/games/', label: 'Games', also: ['/solitaire/'] },
  { path: '/logic-puzzles/', label: 'Logic puzzles' },
  { path: '/quiz/', label: 'Quizzes' },
  { path: '/printable/', label: 'Printable' },
  { path: '/kids/', label: 'Kids' },
  { path: '/seniors/', label: 'Seniors' },
  { path: '/daily/', label: 'Daily puzzles', cls: 'daily' }
];

const P = (path, engine, opts, title, description, h1, intro, extra) => Object.assign({ path, engine, opts, title, description, h1, intro }, extra || {});

const QUIZZES = { 'christmas-quiz': require('./data/christmas-quiz') };

const PAGES = [
  // ---------- Sudoku ----------
  P('/sudoku/', 'sudoku', { level: 'medium' }, 'Free Sudoku Online: Play Unlimited Puzzles | Free Online Puzzles',
    'Play free sudoku online with unlimited puzzles from easy to expert. Notes, hints, undo and a timer. No sign-up, works on any device.',
    'Free sudoku online', 'Classic 9×9 sudoku. Press New puzzle and you get a different grid every time. Pick a difficulty below, or try the smaller 6×6 and 4×4 grids.',
    { hub: true, keyword: 'free sudoku online UK' }),
  P('/sudoku/easy/', 'sudoku', { level: 'easy' }, 'Easy Sudoku Online Free | Free Online Puzzles',
    'Easy sudoku puzzles to play free online, with 40 starting numbers so you can relax and solve. Unlimited puzzles, hints and notes.',
    'Easy sudoku', 'About 40 numbers already filled in, so most squares fall out from simple scanning. A good grid to warm up on, or to teach someone the rules.'),
  P('/sudoku/hard/', 'sudoku', { level: 'hard' }, 'Hard Sudoku Free Online | Free Online Puzzles',
    'Hard sudoku puzzles free online with around 27 clues. Unlimited grids, each with one unique solution. Notes, undo and timer.',
    'Hard sudoku', 'Fewer clues and deeper logic. You will need notes and patience for these.', { keyword: 'hard sudoku free online' }),
  P('/sudoku/expert/', 'sudoku', { level: 'expert' }, 'Expert Sudoku Online: The Hardest Free Puzzles | Free Online Puzzles',
    'Expert sudoku online with as few as 23 clues. Unlimited free puzzles for experienced solvers, each with one unique solution.',
    'Expert sudoku', 'Our toughest grids, starting from just 23 numbers. Every puzzle is checked to have a single solution.', { keyword: 'expert sudoku online' }),
  P('/sudoku/6x6/', 'sudoku', { level: 'medium', size: 6 }, '6x6 Sudoku Online Free | Free Online Puzzles',
    'Play 6x6 sudoku free online. Fill each row, column and 2×3 box with 1 to 6. A quicker sudoku that is great for beginners and children.',
    '6×6 sudoku', 'The numbers 1 to 6 in six 2×3 boxes. Takes a few minutes rather than twenty, and it is how a lot of children learn sudoku at school.', { keyword: '6x6 sudoku' }),
  P('/sudoku/beginners/', 'sudoku', { level: 'easy' }, 'Sudoku for Beginners: How to Solve Sudoku | Free Online Puzzles',
    'New to sudoku? Learn how to solve sudoku step by step, then practise on free easy puzzles with hints and mistake checking.',
    'Sudoku for beginners', 'Never played before? Read the four rules and three techniques below, then practise on an easy grid. Mistakes are highlighted so you can learn as you go.',
    { keyword: 'sudoku for beginners / how to solve sudoku',
      guide: [['The rules', 'Every row, every column and every 3×3 box must contain the numbers 1 to 9 exactly once. That is all.'],
        ['Technique 1: scanning', 'Pick a number, say 5. Look at a box without a 5 and cross out every row and column that already has one. If only one square is left, the 5 goes there.'],
        ['Technique 2: the last number', 'If a row, column or box has eight numbers filled in, the missing one is easy to find.'],
        ['Technique 3: notes', 'When scanning stops working, switch Notes on and write every possible number in each square. When a square has only one note left, that is the answer.']] }),

  // ---------- Word search ----------
  P('/word-search/', 'wordsearch', { theme: 'random', level: 'medium' }, 'Free Word Search Puzzles Online | Free Online Puzzles',
    'Play free word search puzzles online. Dozens of themes from animals to Christmas, three difficulty levels and unlimited new grids.',
    'Free word search puzzles', 'Find the hidden words by dragging across the letters. Each press of New puzzle builds a fresh grid. Pick a theme below for something specific.',
    { hub: true, keyword: 'wordsearch online free' }),
  P('/word-search/christmas/', 'wordsearch', { theme: 'christmas', level: 'medium' }, 'Christmas Word Search: Free Online Puzzle | Free Online Puzzles',
    'Free Christmas word search puzzle to play online. Find reindeer, tinsel, crackers and more festive words. Unlimited new grids.',
    'Christmas word search', 'Snowmen, mince pies, crackers and carols: find all the festive words hidden in the grid. A new puzzle every time you play.', { keyword: 'christmas word search' }),
  P('/word-search/burns-night/', 'wordsearch', { theme: 'burns', level: 'medium', label: 'Burns Night' }, 'Burns Night Word Search: Free Puzzle | Free Online Puzzles',
    'Free Burns Night word search for 25 January. Find haggis, neeps, tatties, bagpipes and more Scottish words. Play online free.',
    'Burns Night word search', 'Celebrate Robert Burns on 25 January with haggis, neeps, tatties and tartan hidden in the grid.', { keyword: 'burns night word search' }),
  P('/word-search/pancake-day/', 'wordsearch', { theme: 'pancake', level: 'easy', label: 'Pancake Day' }, 'Pancake Day Word Search: Free Online Puzzle | Free Online Puzzles',
    'Free Pancake Day word search for Shrove Tuesday. Find batter, lemon, syrup and more. Easy grids for kids and adults.',
    'Pancake Day word search', 'Flip, toss and find the pancake words. A quick Shrove Tuesday puzzle for the whole family.', { keyword: 'pancake day word search' }),
  P('/word-search/easter/', 'wordsearch', { theme: 'easter', level: 'medium' }, 'Easter Word Search: Free Online Puzzle | Free Online Puzzles',
    'Free Easter word search to play online. Bunnies, chicks, eggs and daffodils hidden in a new grid every time.',
    'Easter word search', 'Hunt for the Easter words instead of eggs: bunnies, bonnets, blossom and simnel cake.', { keyword: 'easter word search' }),
  P('/word-search/halloween/', 'wordsearch', { theme: 'halloween', level: 'medium' }, 'Halloween Word Search: Free Spooky Puzzle | Free Online Puzzles',
    'Free Halloween word search with pumpkins, ghosts, witches and more. Play online with unlimited new grids.',
    'Halloween word search', 'Pumpkins, potions and haunted houses hidden in a spooky grid.', { keyword: 'halloween word search' }),
  P('/word-search/bonfire-night/', 'wordsearch', { theme: 'bonfire', level: 'medium', label: 'Bonfire Night' }, 'Bonfire Night Word Search: Free Puzzle | Free Online Puzzles',
    'Free Bonfire Night word search for 5 November. Fireworks, sparklers, Guy Fawkes and parkin. Play online free.',
    'Bonfire Night word search', 'Remember, remember the fifth of November with fireworks, sparklers and toffee apples hidden in the grid.', { keyword: 'bonfire night word search' }),
  P('/word-search/remembrance-day/', 'wordsearch', { theme: 'remembrance', level: 'medium', label: 'Remembrance Day' }, 'Remembrance Day Word Search: Free Puzzle | Free Online Puzzles',
    'Free Remembrance Day word search with poppies, the cenotaph, armistice and more. Suitable for schools and families.',
    'Remembrance Day word search', 'A respectful word search for Remembrance Sunday and Armistice Day, suitable for classrooms and families.', { keyword: 'remembrance day word search' }),
  P('/word-search/football/', 'wordsearch', { theme: 'football', level: 'medium' }, 'Football Word Search: Free Online Puzzle | Free Online Puzzles',
    'Free football word search. Find penalty, striker, offside, referee and more. Play online with unlimited grids.',
    'Football word search', 'Penalties, derbies and dribbles: find all the football words before the final whistle.', { keyword: 'football word search' }),
  P('/word-search/animals/', 'wordsearch', { theme: 'animals', level: 'medium' }, 'Animal Word Search: Free Online Puzzle | Free Online Puzzles',
    'Free animal word search with British wildlife and zoo favourites. Badgers, hedgehogs, giraffes and more.',
    'Animal word search', 'From hedgehogs to kangaroos, find all the animals hiding in the grid.'),
  P('/word-search/hard/', 'wordsearch', { theme: 'countries', level: 'hard', label: 'Countries' }, 'Hard Word Search for Adults: Free Online | Free Online Puzzles',
    'A hard word search for adults: 15×15 grids with 16 words hidden in all eight directions, including backwards. Free online.',
    'Hard word search for adults', 'Big 15×15 grids with words running in all eight directions, including backwards and diagonally up.', { keyword: 'hard word search for adults' }),

  // ---------- Crosswords ----------
  P('/crosswords/', 'crossword', {}, 'Free Quick Crossword Online | Free Online Puzzles',
    'Play a free quick crossword online. General knowledge clues, a new grid every time, with check and reveal. No sign-up.',
    'Free quick crossword', 'Straightforward general knowledge clues in a compact grid. Press New crossword for another, or try kriss kross and the mini crossword.',
    { hub: true, keyword: 'free quick crossword' }),
  P('/crosswords/kriss-kross/', 'crossword', { mode: 'krisskross' }, 'Kriss Kross Puzzle Online Free | Free Online Puzzles',
    'Play kriss kross puzzles free online. Fit every word from the list into the grid. A new puzzle every time, no clues needed.',
    'Kriss kross puzzle', 'No clues here: you get the words, grouped by length, and must work out where each one fits. Start with the lengths that only have one word.', { keyword: 'kriss kross puzzle online' }),
  P('/crosswords/general-knowledge/', 'crossword', { size: 'large' }, 'General Knowledge Crossword: Free Online | Free Online Puzzles',
    'A bigger general knowledge crossword to play free online, with around 16 clues per grid and a fresh puzzle every time.',
    'General knowledge crossword', 'A larger grid with more clues across history, geography, nature, sport and the kitchen.', { keyword: 'general knowledge crossword' }),
  P('/crosswords/mini/', 'crossword', { size: 'mini' }, 'Mini Crossword Free: Quick 5-Minute Puzzles | Free Online Puzzles',
    'Free mini crossword puzzles you can finish in five minutes. Seven clues, a small grid and a new puzzle every time.',
    'Mini crossword', 'Seven clues and a small grid. Ideal for a quick break.', { keyword: 'mini crossword free' }),

  // ---------- Codeword ----------
  P('/crosswords/codeword/', 'codeword', {}, 'Codeword Puzzles Online Free | Free Online Puzzles',
    'Play codeword puzzles free online. Every letter is a number: use the letters you are given to crack the code and fill the grid. New puzzle every time.',
    'Codeword puzzles', 'A crossword with no clues. Each letter has been swapped for a number, and you crack the code from the letters you are given.', { keyword: 'codeword puzzles online free' }),

  // ---------- Quizzes ----------
  P('/quiz/', null, null, 'Free Quizzes with Answers | Free Online Puzzles',
    'Free online quizzes with questions and answers: Christmas quiz, general knowledge and more. Play online or use the questions for your own quiz night.',
    'Free quizzes', 'Play online for a score, or use the questions and answers for your own quiz at home, in the pub or at school.',
    { hub: true, children: ['/quiz/christmas-quiz-questions/', '/crosswords/general-knowledge/', '/logic-puzzles/crowns/'] }),
  P('/quiz/christmas-quiz-questions/', 'quiz', { bank: 'christmas', count: 10 }, 'Christmas Quiz Questions and Answers 2026 | Free Online Puzzles',
    '49 Christmas quiz questions and answers in five rounds: traditions, film and TV, music, food and drink, and general knowledge. Play online or use them for your own quiz.',
    'Christmas quiz questions and answers', 'Play 10 random questions for a score, or scroll down for all 49 questions and answers in five rounds, ready for your family or office quiz.',
    { keyword: 'christmas quiz questions', quizBank: 'christmas-quiz' }),

  // ---------- Printable ----------
  P('/printable/', null, null, 'Free Printable Puzzles: Sudoku, Word Search, Crosswords | Free Online Puzzles',
    'Free printable puzzles for adults, seniors and kids: sudoku 6 per page, word searches, crosswords and a puzzle book with answers. Print or save as PDF.',
    'Free printable puzzles', 'Fresh puzzles laid out for A4, with answers on the last page. Print as many as you like or save them as PDFs.',
    { hub: true, keyword: 'free printable puzzles for adults', children: ['/printable/puzzle-book/', '/printable/sudoku-6-per-page/', '/printable/word-search-for-adults/', '/printable/crossword-puzzles-for-adults/', '/printable/large-print-sudoku/', '/printable/christmas-word-search/'] }),
  P('/printable/sudoku-6-per-page/', 'printsheet', { type: 'sudoku', perPage: 6, count: 6, level: 'medium' }, 'Printable Sudoku 6 Per Page (Free, with Answers) | Free Online Puzzles',
    'Free printable sudoku, 6 puzzles per A4 page with answers. A new set every time. Print or save as PDF.',
    'Printable sudoku, 6 per page', 'Six medium sudoku puzzles on one A4 sheet, with the answers on the next page.', { keyword: 'printable sudoku 6 per page' }),
  P('/printable/large-print-sudoku/', 'printsheet', { type: 'sudoku', perPage: 1, count: 4, level: 'easy', large: true }, 'Large Print Sudoku Printable (Free) | Free Online Puzzles',
    'Free large print sudoku to print: one big, easy puzzle per A4 page, with answers. Ideal for seniors.',
    'Large print sudoku to print', 'One big, clear sudoku per page, four pages per set, plus answers.', { keyword: 'large print sudoku printable' }),
  P('/printable/word-search-for-adults/', 'printsheet', { type: 'wordsearch', theme: 'random', level: 'hard', count: 2 }, 'Printable Word Search for Adults (Free) | Free Online Puzzles',
    'Free printable word search puzzles for adults: two 15x15 grids with 16 words each, in all directions. Answers included.',
    'Printable word search for adults', 'Two challenging word searches per set, with words in all eight directions.', { keyword: 'printable word search for adults' }),
  P('/printable/christmas-word-search/', 'printsheet', { type: 'wordsearch', theme: 'christmas', level: 'medium', count: 2, title: 'Christmas word search' }, 'Christmas Word Search Printable (Free) | Free Online Puzzles',
    'Free printable Christmas word search with answers. Two festive puzzles per set, great for classrooms and family gatherings.',
    'Christmas word search to print', 'Two festive word searches with answers. Print a new set for every table.', { keyword: 'christmas word search printable' }),
  P('/printable/crossword-puzzles-for-adults/', 'printsheet', { type: 'crossword', target: 16 }, 'Printable Crossword Puzzles for Adults (Free) | Free Online Puzzles',
    'Free printable crossword puzzles for adults with general knowledge clues and answers. A new crossword every time.',
    'Printable crosswords for adults', 'A general knowledge crossword on one page, with the answers on the next.', { keyword: 'printable crossword puzzles for adults' }),
  P('/printable/puzzle-book/', 'printsheet', { type: 'book' }, 'Free Printable Puzzle Book (PDF) | Free Online Puzzles',
    'A free printable puzzle book: sudoku, word searches and a crossword over five pages, with answers. Print it or save it as a PDF.',
    'Free printable puzzle book', 'Five pages of mixed puzzles plus answers. Save as PDF for a puzzle book you can take anywhere.', { keyword: 'printable puzzle book pdf free' }),

  // ---------- Jigsaws ----------
  P('/jigsaw-puzzles/', 'jigsaw', { pieces: 24 }, 'Free Jigsaw Puzzles Online | Free Online Puzzles',
    'Play free jigsaw puzzles online with real interlocking pieces. Choose 12 to 150 pieces. Landscapes, cities, balloons and more.',
    'Free jigsaw puzzles online', 'Drag the pieces onto the board and they snap into place. Choose your number of pieces and press New picture for a fresh image.',
    { hub: true, keyword: 'free jigsaw puzzles online' }),
  P('/jigsaw-puzzles/100-piece/', 'jigsaw', { pieces: 100 }, '100 Piece Jigsaw Online Free | Free Online Puzzles',
    'Play a 100 piece jigsaw puzzle free online. Real interlocking pieces, a guide picture and a timer. New pictures every time.',
    '100 piece jigsaw', 'A hundred pieces, which most people finish in half an hour or so. Do the edges first.', { keyword: '100 piece jigsaw online' }),
  P('/jigsaw-puzzles/christmas/', 'jigsaw', { pieces: 48, scene: 'christmas' }, 'Christmas Jigsaw Puzzles Free Online | Free Online Puzzles',
    'Free Christmas jigsaw puzzles online. Snowy villages and decorated trees with real interlocking pieces. 12 to 150 pieces.',
    'Christmas jigsaw puzzles', 'Snowy cottages, twinkling trees and falling snow. Press New picture for another festive scene.', { keyword: 'christmas jigsaw puzzles free online' }),

  // ---------- Solitaire ----------
  P('/solitaire/', 'solitaire', { draw: 1 }, 'Solitaire Free Online: Classic Klondike Patience | Free Online Puzzles',
    'Play classic solitaire (patience) free online. Klondike with turn 1 or turn 3, winnable deals, unlimited undo and hints. No download, no sign-up.',
    'Free solitaire', 'Classic Klondike patience, the card game everyone knows. Drag cards or tap them to move, undo as often as you like, and keep Winnable deals switched on so every game can be won.',
    { hub: true, keyword: 'solitaire free online / patience card game' }),
  P('/solitaire/turn-3/', 'solitaire', { draw: 3 }, 'Solitaire Turn 3: Free Klondike Draw Three Online | Free Online Puzzles',
    'Play Klondike solitaire turn 3 (draw three) free online. The classic harder way to play patience, with undo, hints and winnable deals.',
    'Solitaire turn 3', 'The traditional, harder way to play: three cards come off the stock at a time, and only the top one can be played.', { keyword: 'solitaire turn 3' }),

  P('/solitaire/spider/', 'spider', { suits: 1 }, 'Spider Solitaire Free Online: 1, 2 or 4 Suits | Free Online Puzzles',
    'Play spider solitaire free online with 1, 2 or 4 suits. Drag or tap to move, unlimited undo and hints. No download, no sign-up.',
    'Spider solitaire', 'Two packs, ten columns and eight runs to build from King down to Ace. Start with one suit, then try two or four when you are ready.', { keyword: 'spider solitaire free' }),
  P('/solitaire/freecell/', 'freecell', {}, 'FreeCell Solitaire Free Online | Free Online Puzzles',
    'Play FreeCell solitaire free online. All cards face up, four free cells, unlimited undo and hints. Nearly every deal can be won.',
    'FreeCell', 'Every card is face up from the start, so it is all about planning. Use the four free cells to shuffle cards around and build each suit home.', { keyword: 'freecell solitaire' }),

  // ---------- Games ----------
  P('/games/', null, null, 'Free Online Games: Solitaire, Mahjong and Card Games | Free Online Puzzles',
    'Free online games to play in your browser: solitaire, spider solitaire, FreeCell and mahjong. No download, no sign-up.',
    'Free online games', 'Classic card and tile games to play in your browser, on any device. No downloads, no sign-up, and your game is saved if you need to stop.',
    { hub: true, keyword: 'free online games', children: ['/solitaire/', '/solitaire/spider/', '/solitaire/freecell/', '/games/mahjong/', '/solitaire/turn-3/', '/daily/solitaire/'] }),
  P('/games/mahjong/', 'mahjong', {}, 'Mahjong Solitaire Free Online | Free Online Puzzles',
    'Play mahjong solitaire free online. Match pairs of free tiles to clear the board. Every board can be cleared. Hints, undo and shuffle.',
    'Mahjong solitaire', 'Match pairs of identical tiles to clear the board. A tile is free when nothing is on top of it and one side is open. Every board can be cleared.', { keyword: 'mahjong solitaire free' }),

  // ---------- Logic puzzles ----------
  P('/logic-puzzles/', null, null, 'Free Logic Puzzles Online | Free Online Puzzles',
    'Free logic puzzles to play online: nonograms, crowns (queens-style), binairo and sliding puzzles. Unlimited puzzles, no sign-up.',
    'Free logic puzzles', 'No words and no sums, just working things out. Every one can be solved without guessing.',
    { hub: true, keyword: 'logic puzzles for adults free', children: ['/logic-puzzles/crowns/', '/logic-puzzles/binairo/', '/logic-puzzles/nonogram/', '/logic-puzzles/sliding-puzzle/', '/sudoku/'] }),
  P('/logic-puzzles/crowns/', 'crowns', { level: 'medium' }, 'Crowns Puzzle Unlimited: Free Queens-Style Logic Game | Free Online Puzzles',
    'Play unlimited crowns puzzles free. Place one crown in every row, column and colour region with no two touching. A queens-style logic puzzle.',
    'Crowns puzzle', 'One crown per row, column and colour, and no two crowns touching. Unlimited puzzles in three sizes.', { keyword: 'queens puzzle unlimited' }),
  P('/logic-puzzles/binairo/', 'binairo', { level: 'easy' }, 'Binairo Puzzle Online: Sun and Moon Logic Game | Free Online Puzzles',
    'Play binairo free online. Fill the grid with suns and moons, equal numbers in each line, never three in a row. Unlimited puzzles.',
    'Binairo (sun and moon puzzle)', 'Three simple rules, endless puzzles. Fill the grid with suns and moons.', { keyword: 'binairo puzzle online / tango puzzle unlimited' }),
  P('/logic-puzzles/nonogram/', 'nonogram', { level: 'medium' }, 'Nonogram Online Free: Picture Logic Puzzles | Free Online Puzzles',
    'Play nonograms free online. Use the number clues to shade squares and reveal a picture. 5×5, 10×10 and 15×15 grids.',
    'Nonogram online', 'Also called picross or paint by numbers. Use the clues to shade the right squares.', { keyword: 'nonogram online free / picross online' }),
  P('/logic-puzzles/sliding-puzzle/', 'sliding', { size: 4 }, 'Sliding Puzzle Online: Free 15 Puzzle | Free Online Puzzles',
    'Play the classic sliding tile puzzle free online. 3×3, 4×4 (the 15 puzzle), 5×5 and 6×6. Moves counter and timer.',
    'Sliding puzzle', 'The classic 15 puzzle and its bigger and smaller cousins. Slide the tiles back into order.'),

  // ---------- Kids ----------
  P('/kids/', null, null, 'Free Puzzles for Kids Online | Free Online Puzzles',
    'Free online puzzles for kids: 4x4 sudoku, animal and phonics word searches, KS1 and KS2 word searches and jigsaws.',
    'Free puzzles for kids', 'Word searches built from the KS1 and KS2 spelling lists, phonics sounds, and a 4×4 sudoku for little ones. Big buttons and nothing to sign up for.',
    { hub: true, keyword: 'puzzles for kids free online', children: ['/kids/4x4-sudoku/', '/kids/animal-word-search/', '/kids/phonics-word-search/', '/kids/ks1-word-search/', '/kids/ks2-word-search/', '/sudoku/6x6/', '/jigsaw-puzzles/'] }),
  P('/kids/4x4-sudoku/', 'sudoku', { level: 'easy', size: 4, large: true }, '4x4 Sudoku for Kids: Free Online | Free Online Puzzles',
    'Free 4x4 sudoku for kids. Fill each row, column and box with 1 to 4. The perfect first sudoku for young children.',
    '4×4 sudoku for kids', 'A first sudoku for young children. Only the numbers 1 to 4, big squares, and wrong answers turn red.', { keyword: '4x4 sudoku for kids' }),
  P('/kids/animal-word-search/', 'wordsearch', { theme: 'kids', level: 'easy', large: true, label: 'Animals and things' }, 'Animal Word Search for Kids: Free Online | Free Online Puzzles',
    'Easy animal word search for kids. Short words, big letters and words only going across and down. Free to play online.',
    'Animal word search for kids', 'Short, simple words with big letters. Words only go across and down.', { keyword: 'animal word search for kids' }),
  P('/kids/phonics-word-search/', 'wordsearch', { theme: 'phonics', level: 'easy', large: true, label: 'Phonics' }, 'Phonics Word Search: Free Online Puzzle | Free Online Puzzles',
    'Free phonics word search with sh, ch, th, ng and ck words. Great practice for Reception and Year 1. Play online.',
    'Phonics word search', 'Practise digraphs like sh, ch, th, ng and ck. Say each word out loud as you find it.', { keyword: 'phonics word search' }),
  P('/kids/ks1-word-search/', 'wordsearch', { theme: 'ks1', level: 'easy', large: true, label: 'KS1 common words' }, 'KS1 Word Search: Free Common Exception Words | Free Online Puzzles',
    'Free KS1 word search with common exception words like said, have, people and school. Play online, ideal for Years 1 and 2.',
    'KS1 word search', 'Common exception words from the Year 1 and Year 2 lists, hidden in an easy grid.', { keyword: 'ks1 word search' }),
  P('/kids/ks2-word-search/', 'wordsearch', { theme: 'ks2', level: 'medium', label: 'KS2 spellings' }, 'KS2 Word Search: Free Spelling Practice | Free Online Puzzles',
    'Free KS2 word search with words from the Year 3 to 6 statutory spelling lists. Play online for spelling practice.',
    'KS2 word search', 'Tricky spellings from the KS2 statutory word lists, from accident to extreme.', { keyword: 'ks2 word search' }),

  // ---------- Seniors ----------
  P('/seniors/', null, null, 'Free Puzzles for Seniors: Large Print Brain Games | Free Online Puzzles',
    'Free puzzles for seniors with large print and easy controls: word search, sudoku, crosswords and jigsaws. Brain games, no sign-up.',
    'Free puzzles for seniors', 'Big letters and numbers, plain controls and no clock counting down. Take as long as you like.',
    { hub: true, keyword: 'brain games for seniors free', children: ['/seniors/large-print-word-search/', '/seniors/large-print-sudoku/', '/seniors/easy-crossword/', '/seniors/jigsaw-puzzles/', '/solitaire/', '/crosswords/kriss-kross/', '/printable/large-print-sudoku/', '/printable/puzzle-book/'] }),
  P('/seniors/large-print-word-search/', 'wordsearch', { theme: 'random', level: 'easy', large: true }, 'Large Print Word Search for Seniors: Free Online | Free Online Puzzles',
    'Large print word search puzzles for seniors. Big letters, easy grids and words going across and down. Free online.',
    'Large print word search', 'Extra-large letters in a 9×9 grid, with words going across and down only.', { keyword: 'large print word search for seniors' }),
  P('/seniors/large-print-sudoku/', 'sudoku', { level: 'easy', large: true }, 'Large Print Sudoku: Free Online | Free Online Puzzles',
    'Large print sudoku to play online free. Big numbers, easy puzzles and helpful mistake highlighting.',
    'Large print sudoku', 'Big, clear numbers on an easy grid. Mistakes are highlighted so nothing gets frustrating.', { keyword: 'large print sudoku printable' }),
  P('/seniors/easy-crossword/', 'crossword', { size: 'mini', large: true }, 'Easy Crossword Puzzles for Seniors: Free Online | Free Online Puzzles',
    'Easy crossword puzzles for seniors with large print and gentle general knowledge clues. Free to play online.',
    'Easy crosswords for seniors', 'Large letters and friendly clues in a small grid.', { keyword: 'easy crossword puzzles for seniors' }),
  P('/seniors/jigsaw-puzzles/', 'jigsaw', { pieces: 12 }, 'Jigsaw Puzzles for Seniors: Free Online, Large Pieces | Free Online Puzzles',
    'Free online jigsaw puzzles for seniors with large pieces. Start with 12 pieces and work up. Pieces snap into place.',
    'Jigsaw puzzles for seniors', 'Big pieces that snap into place easily. Start with 12 and work up when you are ready.', { keyword: 'jigsaw puzzles for seniors online free' }),

  // ---------- Daily ----------
  P('/daily/', null, null, 'Daily Puzzles: Free New Puzzles Every Day | Free Online Puzzles',
    'Free daily puzzles: a new sudoku, crossword, codeword, word search, jigsaw, crowns puzzle and solitaire deal every day, the same for everyone.',
    'Daily puzzles', 'Seven new puzzles every day, the same for everyone. Come back tomorrow for the next set.',
    { hub: true, daily: true, keyword: 'daily puzzles free', children: ['/daily/sudoku/', '/daily/crossword/', '/daily/word-search/', '/daily/jigsaw/', '/daily/crowns/', '/daily/codeword/', '/daily/solitaire/'] }),
  P('/daily/sudoku/', 'sudoku', { level: 'medium', daily: true }, 'Daily Sudoku Free: Today\'s Puzzle | Free Online Puzzles',
    'Play today\'s free daily sudoku. A new medium puzzle every day, the same for everyone.', 'Daily sudoku', 'Today\'s sudoku. Same puzzle for everyone, new every day at midnight.', { blurb: 'Medium difficulty, 9×9.', keyword: 'daily sudoku free', doneKey: 'sudoku-daily' }),
  P('/daily/crossword/', 'crossword', { daily: true }, 'Daily Quick Crossword Free | Free Online Puzzles',
    'Play today\'s free daily quick crossword. General knowledge clues, new every day.', 'Daily crossword', 'Today\'s quick crossword. New every day at midnight.', { blurb: 'General knowledge clues, one grid.', doneKey: 'crossword-daily' }),
  P('/daily/word-search/', 'wordsearch', { theme: 'random', level: 'medium', daily: true }, 'Daily Word Search Free | Free Online Puzzles',
    'Play today\'s free daily word search. A new themed puzzle every day.', 'Daily word search', 'Today\'s themed word search. New every day at midnight.', { blurb: 'A different theme each day.', doneKey: 'wordsearch-daily' }),
  P('/daily/jigsaw/', 'jigsaw', { pieces: 48, daily: true }, 'Daily Jigsaw Puzzle Free | Free Online Puzzles',
    'Play today\'s free daily jigsaw puzzle online. A new picture every day.', 'Daily jigsaw', 'Today\'s picture, in as many pieces as you like.', { blurb: 'One picture, cut as fine as you want.', keyword: 'daily jigsaw puzzle free', doneKey: 'jigsaw-daily' }),
  P('/daily/crowns/', 'crowns', { level: 'medium', daily: true }, 'Daily Crowns Puzzle | Free Online Puzzles',
    'Play today\'s free daily crowns logic puzzle. One crown per row, column and region.', 'Daily crowns', 'Today\'s crowns puzzle. New every day at midnight.', { blurb: 'One crown in every row, column and colour.', doneKey: 'crowns-daily' }),
  P('/daily/codeword/', 'codeword', { daily: true }, 'Daily Codeword Puzzle Free | Free Online Puzzles',
    'Play today\'s free daily codeword. Crack the number code to fill the grid. New every day.', 'Daily codeword', 'Today\'s codeword. New every day at midnight.', { blurb: 'Crack the number code, letter by letter.', doneKey: 'codeword-daily' }),
  P('/daily/solitaire/', 'solitaire', { draw: 1, daily: true }, 'Daily Solitaire Free: Today\'s Deal | Free Online Puzzles',
    'Play today\'s free daily solitaire. A winnable Klondike patience deal every day, the same for everyone.', 'Daily solitaire', 'Today\'s deal is the same for everyone and can always be won. New every day at midnight.', { blurb: 'A winnable deal, turn one card at a time.', keyword: 'daily solitaire', doneKey: 'solitaire-daily' })
];

// CONTACT_EMAIL: set this to show a contact line on the About and Privacy pages.
const CONTACT_EMAIL = '';
const contact = CONTACT_EMAIL ? `<p>You can email me at <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>` : '';
const STATIC = [
  { path: '/about/', title: 'About Free Online Puzzles', description: 'Who runs freeonlinepuzzles.co.uk and why: a one-person UK puzzle site with no sign-up and no paywalls.', h1: 'About this site',
    body: '<p>Hello, I\'m Jim, and I run Free Online Puzzles from here in the UK.</p>'
      + '<p>I started it because finding a decent sudoku or word search online usually means getting past pop-ups, sign-up boxes and apps that want your email address first. I wanted somewhere you could open a page and just start, the way you would with the puzzle page of a newspaper.</p>'
      + '<p>The puzzles are made by the site itself rather than copied out of books. Each sudoku grid is checked so it has only one answer, the crosswords are put together from a clue list that keeps growing, and the jigsaw pictures are drawn by the site too. There are themed ones for the British calendar as well, from Burns Night through to Bonfire Night and Christmas.</p>'
      + '<p>It is a one-person site, so if something is broken, a clue is wrong, or there is a puzzle you would like that I haven\'t got, please tell me.</p>' + contact },
  { path: '/privacy/', title: 'Privacy and Cookies | Free Online Puzzles', description: 'How freeonlinepuzzles.co.uk handles your data: no accounts, no cookies, progress saved on your own device.', h1: 'Privacy and cookies',
    body: '<p class="muted">Last updated 21 December 2026.</p>'
      + '<h2>The short version</h2><p>This site does not set cookies, has no accounts and never asks for your name or email address.</p>'
      + '<h2>Your puzzle progress</h2><p>Your progress, best times and settings are kept in your own browser\'s local storage, on your device. They are not sent to me. Clearing your browser data removes them.</p>'
      + '<h2>Hosting</h2><p>The site is hosted by Cloudflare, which handles basic request information such as IP addresses in order to deliver pages and block attacks. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare\'s privacy policy</a>.</p>'
      + '<h2>Advertising</h2><p>There are no adverts on the site at the moment. If that changes, this page will be updated first, and visitors in the UK and EEA will be asked for consent before any advertising cookies are set.</p>'
      + (contact ? '<h2>Questions</h2>' + contact : '') }
];

module.exports = { ENGINES, SECTIONS, PAGES, STATIC, QUIZZES };
