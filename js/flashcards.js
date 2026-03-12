/* =============================================
   Flashcards with Spaced Repetition
   ============================================= */
const Flashcards = (() => {
    let currentDeckId = null;
    let studyQueue = [];
    let studyIndex = 0;
    let isFlipped = false;
    let els = {};

    function init() {
        els = {
            deckName: document.getElementById('fc-deck-name'),
            deckAddBtn: document.getElementById('fc-deck-add-btn'),
            deckList: document.getElementById('fc-deck-list'),
            reviewCount: document.getElementById('fc-review-count'),
            addForm: document.getElementById('fc-add-form'),
            frontInput: document.getElementById('fc-front'),
            backInput: document.getElementById('fc-back'),
            cardAddBtn: document.getElementById('fc-card-add-btn'),
            study: document.getElementById('fc-study'),
            cardInner: document.getElementById('fc-card-inner'),
            frontText: document.getElementById('fc-card-front-text'),
            backText: document.getElementById('fc-card-back-text'),
            rating: document.getElementById('fc-rating'),
            progressFill: document.getElementById('fc-progress-fill'),
            counter: document.getElementById('fc-counter'),
            empty: document.getElementById('fc-empty'),
            cardList: document.getElementById('fc-card-list'),
            cardListTitle: document.getElementById('fc-card-list-title'),
            cardsContainer: document.getElementById('fc-cards-container'),
            startStudy: document.getElementById('fc-start-study'),
            startReview: document.getElementById('fc-start-review'),
        };

        els.deckAddBtn.addEventListener('click', addDeck);
        els.deckName.addEventListener('keydown', e => { if (e.key === 'Enter') addDeck(); });
        els.cardAddBtn.addEventListener('click', addCard);
        els.startStudy.addEventListener('click', () => startStudy(false));
        els.startReview.addEventListener('click', () => startStudy(true));

        renderDecks();
        updateReviewCount();
    }

    // --- Deck Management ---
    function addDeck() {
        const name = els.deckName.value.trim();
        if (!name) return;
        const decks = Storage.getFlashDecks();
        decks.push({ id: 'deck_' + Date.now(), name, cards: [] });
        Storage.saveFlashDecks(decks);
        els.deckName.value = '';
        renderDecks();
    }

    function selectDeck(id) {
        currentDeckId = id;
        renderDecks();
        showDeckCards();
    }

    function deleteDeck(id) {
        let decks = Storage.getFlashDecks();
        decks = decks.filter(d => d.id !== id);
        Storage.saveFlashDecks(decks);
        if (currentDeckId === id) { currentDeckId = null; showEmpty(); }
        renderDecks();
        updateReviewCount();
    }

    function renderDecks() {
        const decks = Storage.getFlashDecks();
        els.deckList.innerHTML = decks.map(d => `
            <div class="fc-deck-item ${d.id === currentDeckId ? 'active' : ''}" onclick="Flashcards.selectDeck('${d.id}')">
                <span>📇</span>
                <span style="flex:1">${esc(d.name)}</span>
                <span class="fc-deck-count">${d.cards.length}枚</span>
                <button class="fc-deck-delete" onclick="event.stopPropagation();Flashcards.deleteDeck('${d.id}')">✕</button>
            </div>
        `).join('');
    }

    // --- Card Management ---
    function addCard() {
        const front = els.frontInput.value.trim();
        const back = els.backInput.value.trim();
        if (!front || !back || !currentDeckId) return;

        const decks = Storage.getFlashDecks();
        const deck = decks.find(d => d.id === currentDeckId);
        if (!deck) return;

        deck.cards.push({
            id: 'card_' + Date.now(),
            front, back,
            // Spaced repetition fields
            interval: 0,       // days until next review
            easeFactor: 2.5,   // SM-2 ease factor
            nextReview: Storage.getDateString(new Date()), // review today
            reviewCount: 0,
        });

        Storage.saveFlashDecks(decks);
        els.frontInput.value = '';
        els.backInput.value = '';
        showDeckCards();
        updateReviewCount();
        showToast('カードを追加しました');
    }

    function deleteCard(cardId) {
        const decks = Storage.getFlashDecks();
        const deck = decks.find(d => d.id === currentDeckId);
        if (!deck) return;
        deck.cards = deck.cards.filter(c => c.id !== cardId);
        Storage.saveFlashDecks(decks);
        showDeckCards();
        updateReviewCount();
    }

    function showDeckCards() {
        els.empty.style.display = 'none';
        els.study.style.display = 'none';
        els.addForm.style.display = '';
        els.cardList.style.display = '';

        const decks = Storage.getFlashDecks();
        const deck = decks.find(d => d.id === currentDeckId);
        if (!deck) return;

        els.cardListTitle.textContent = `${deck.name} (${deck.cards.length}枚)`;

        if (deck.cards.length === 0) {
            els.cardsContainer.innerHTML = '<p class="text-muted text-center mt-2">カードがありません。上のフォームから追加してください。</p>';
        } else {
            els.cardsContainer.innerHTML = deck.cards.map(c => {
                const nextStr = c.nextReview <= Storage.getDateString(new Date()) ? '📌 要復習' : `次: ${c.nextReview}`;
                return `<div class="fc-list-item">
                    <span class="fc-list-front">${esc(c.front)}</span>
                    <span class="fc-list-back">${esc(c.back)}</span>
                    <span class="fc-list-next">${nextStr}</span>
                    <button class="fc-list-delete" onclick="Flashcards.deleteCard('${c.id}')">✕</button>
                </div>`;
            }).join('');
        }
    }

    function showEmpty() {
        els.empty.style.display = '';
        els.study.style.display = 'none';
        els.addForm.style.display = 'none';
        els.cardList.style.display = 'none';
    }

    // --- Study Mode ---
    function startStudy(reviewOnly) {
        const decks = Storage.getFlashDecks();
        const deck = decks.find(d => d.id === currentDeckId);
        if (!deck || deck.cards.length === 0) return;

        const today = Storage.getDateString(new Date());
        if (reviewOnly) {
            studyQueue = deck.cards.filter(c => c.nextReview <= today);
            if (studyQueue.length === 0) {
                showToast('復習するカードはありません');
                return;
            }
        } else {
            studyQueue = [...deck.cards];
        }

        studyIndex = 0;
        isFlipped = false;
        els.addForm.style.display = 'none';
        els.cardList.style.display = 'none';
        els.study.style.display = '';
        showCurrentCard();
    }

    function showCurrentCard() {
        if (studyIndex >= studyQueue.length) {
            // Study complete
            els.study.style.display = 'none';
            showDeckCards();
            showToast('学習完了！お疲れ様でした 🎉');
            updateReviewCount();
            return;
        }

        const card = studyQueue[studyIndex];
        els.frontText.textContent = card.front;
        els.backText.textContent = card.back;
        els.cardInner.classList.remove('flipped');
        els.rating.style.display = 'none';
        isFlipped = false;

        // Progress
        els.progressFill.style.width = ((studyIndex / studyQueue.length) * 100) + '%';
        els.counter.textContent = `${studyIndex + 1} / ${studyQueue.length}`;
    }

    function flipCard() {
        isFlipped = !isFlipped;
        els.cardInner.classList.toggle('flipped', isFlipped);
        if (isFlipped) els.rating.style.display = '';
    }

    // --- SM-2 Spaced Repetition ---
    function rateCard(quality) {
        // quality: 1=forgot, 2=hard, 3=good, 4=perfect
        const card = studyQueue[studyIndex];
        const decks = Storage.getFlashDecks();
        const deck = decks.find(d => d.id === currentDeckId);
        const actualCard = deck.cards.find(c => c.id === card.id);

        if (actualCard) {
            const q = quality - 1; // 0-3 mapped to SM-2 quality 0-5
            const sm2q = [0, 2, 4, 5][q]; // map to SM-2 scale

            if (sm2q < 3) {
                // Reset
                actualCard.interval = 0;
                actualCard.reviewCount = 0;
            } else {
                actualCard.reviewCount++;
                if (actualCard.reviewCount === 1) {
                    actualCard.interval = 1;
                } else if (actualCard.reviewCount === 2) {
                    actualCard.interval = 3;
                } else {
                    actualCard.interval = Math.round(actualCard.interval * actualCard.easeFactor);
                }
            }

            // Update ease factor
            actualCard.easeFactor = Math.max(1.3,
                actualCard.easeFactor + (0.1 - (5 - sm2q) * (0.08 + (5 - sm2q) * 0.02))
            );

            // Next review date
            const next = new Date();
            next.setDate(next.getDate() + Math.max(1, actualCard.interval));
            actualCard.nextReview = Storage.getDateString(next);

            Storage.saveFlashDecks(decks);
        }

        studyIndex++;
        showCurrentCard();
    }

    // --- Review Count ---
    function updateReviewCount() {
        const decks = Storage.getFlashDecks();
        const today = Storage.getDateString(new Date());
        let count = 0;
        decks.forEach(d => {
            d.cards.forEach(c => {
                if (c.nextReview <= today) count++;
            });
        });
        els.reviewCount.textContent = `📌 復習: ${count}枚`;
    }

    function refresh() { renderDecks(); updateReviewCount(); }

    function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

    return { init, refresh, selectDeck, deleteDeck, deleteCard, flipCard, rateCard };
})();
