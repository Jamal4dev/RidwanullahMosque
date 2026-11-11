(() => {
  const categories = [
    'Qur’an and Tafsir',
    'Hadith and Sunnah',
    'Aqeedah',
    'Fiqh',
    'Seerah',
    'Islamic History',
    'Arabic Language',
    'Islamic Studies for Beginners',
  ];
  const allowedHosts = new Set([
    'islamhouse.com',
    'd1.islamhouse.com',
    'muslim-library.com',
    'www.muslim-library.com',
  ]);
  const books = window.mosqueLibraryBooks;

  function normalizeArabic(value) {
    return value
      .normalize('NFKC')
      .toLocaleLowerCase()
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي');
  }

  function safeExternalUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && allowedHosts.has(url.hostname) && !url.username && !url.password) {
        return url.href;
      }
    } catch (error) {
      console.error('Invalid library URL in catalogue data.', error);
    }

    return null;
  }

  function prepareBook(book) {
    const sourceUrl = safeExternalUrl(book.sourceUrl);
    const readUrl = safeExternalUrl(book.readUrl);
    const downloadUrl = book.downloadUrl ? safeExternalUrl(book.downloadUrl) : null;

    if (!sourceUrl || !readUrl || (book.downloadUrl && !downloadUrl)) {
      console.error(`Skipping catalogue item with an invalid URL: ${book.title}`);
      return null;
    }

    if (!categories.includes(book.category) || !['English', 'Arabic'].includes(book.language)) {
      console.error(`Skipping catalogue item with invalid category or language: ${book.title}`);
      return null;
    }

    return { ...book, sourceUrl, readUrl, downloadUrl };
  }

  function createExternalLink(label, href) {
    const link = document.createElement('a');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    return link;
  }

  function appendDetail(container, label, value, lang) {
    if (!value) return;
    const detail = document.createElement('p');
    detail.className = 'book-detail';
    const heading = document.createElement('strong');
    heading.textContent = `${label}: `;
    const text = document.createElement('span');
    text.textContent = value;
    if (lang === 'Arabic') {
      text.lang = 'ar';
      text.dir = 'rtl';
    }
    detail.append(heading, text);
    container.appendChild(detail);
  }

  function createBookCard(book) {
    const card = document.createElement('article');
    card.className = 'book-card';

    const cover = document.createElement('div');
    cover.className = 'book-cover';
    cover.setAttribute('aria-hidden', 'true');
    const mark = document.createElement('span');
    mark.className = 'book-cover-mark';
    mark.textContent = book.language === 'Arabic' ? 'اقرأ' : 'Read';
    const coverTitle = document.createElement('span');
    coverTitle.className = 'book-cover-title';
    coverTitle.textContent = book.title;
    if (book.language === 'Arabic') {
      coverTitle.lang = 'ar';
      coverTitle.dir = 'rtl';
    }
    cover.append(mark, coverTitle);

    const body = document.createElement('div');
    body.className = 'book-body';
    const labels = document.createElement('div');
    labels.className = 'book-labels';
    const category = document.createElement('span');
    category.className = 'book-label';
    category.textContent = book.category;
    const language = document.createElement('span');
    language.className = 'book-label language-label';
    language.textContent = book.language;
    labels.append(category, language);

    const title = document.createElement('h3');
    title.textContent = book.title;
    if (book.language === 'Arabic') {
      title.lang = 'ar';
      title.dir = 'rtl';
    }

    const description = document.createElement('p');
    description.className = 'book-description';
    description.textContent = book.description;
    if (book.language === 'Arabic') {
      description.lang = 'ar';
      description.dir = 'rtl';
    }

    body.append(labels, title, description);
    appendDetail(body, 'Author', book.author, book.language);
    appendDetail(body, 'Translator', book.translator);
    appendDetail(body, 'Publisher', book.publisher);
    appendDetail(body, 'Edition', book.edition);
    appendDetail(body, 'Translation note', book.translationNote);
    appendDetail(body, 'Source', book.source);

    const links = document.createElement('div');
    links.className = 'book-links';
    links.appendChild(createExternalLink('Read online', book.readUrl));
    if (book.downloadUrl) links.appendChild(createExternalLink('Download PDF', book.downloadUrl));
    if (book.readUrl !== book.sourceUrl) {
      links.appendChild(createExternalLink('Source details', book.sourceUrl));
    }
    body.appendChild(links);
    card.append(cover, body);
    return card;
  }

  function createCategoryChips() {
    const container = document.getElementById('categoryChips');
    const allCategories = ['All categories', ...categories];

    allCategories.forEach((categoryName, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'category-chip';
      button.textContent = categoryName;
      button.dataset.category = index === 0 ? 'all' : categoryName;
      button.setAttribute('aria-pressed', String(index === 0));
      button.addEventListener('click', () => {
        document.getElementById('categoryFilter').value = button.dataset.category;
        renderBooks();
      });
      container.appendChild(button);
    });
  }

  function getMatches() {
    const query = normalizeArabic(document.getElementById('bookSearch').value.trim());
    const selectedCategory = document.getElementById('categoryFilter').value;
    const selectedLanguage = document.getElementById('languageFilter').value;

    return books
      .map(prepareBook)
      .filter(Boolean)
      .filter((book) => {
        const searchFields = [
          book.title,
          book.author,
          book.translator,
          book.publisher,
          book.category,
          book.description,
          book.translationNote,
        ].filter(Boolean);
        const matchesQuery = !query || searchFields
          .some((field) => normalizeArabic(field).includes(query));
        const matchesCategory = selectedCategory === 'all' || book.category === selectedCategory;
        const matchesLanguage = selectedLanguage === 'all' || book.language === selectedLanguage;
        return matchesQuery && matchesCategory && matchesLanguage;
      });
  }

  function renderBooks() {
    const results = document.getElementById('bookResults');
    const count = document.getElementById('resultCount');
    const selectedCategory = document.getElementById('categoryFilter').value;
    const matches = getMatches();

    results.replaceChildren();
    count.textContent = `${matches.length} ${matches.length === 1 ? 'book' : 'books'} found`;
    document.querySelectorAll('.category-chip').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.category === selectedCategory));
    });

    if (matches.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-results';
      empty.textContent = 'No books match these filters yet. Try another search or browse the external library directory.';
      results.appendChild(empty);
      return;
    }

    matches.forEach((book) => results.appendChild(createBookCard(book)));
  }

  function renderFeaturedBooks() {
    const featuredBooks = books
      .map(prepareBook)
      .filter((book) => book?.featured)
      .slice(0, 3);
    const container = document.getElementById('featuredBooks');
    featuredBooks.forEach((book) => container.appendChild(createBookCard(book)));
  }

  function initializeFilters() {
    document.getElementById('libraryFilters').addEventListener('submit', (event) => {
      event.preventDefault();
    });
    document.getElementById('bookSearch').addEventListener('input', renderBooks);
    document.getElementById('categoryFilter').addEventListener('change', renderBooks);
    document.getElementById('languageFilter').addEventListener('change', renderBooks);
    document.getElementById('clearFilters').addEventListener('click', () => {
      document.getElementById('libraryFilters').reset();
      renderBooks();
      document.getElementById('bookSearch').focus();
    });
  }

  function initialize() {
    if (!Array.isArray(books)) {
      throw new Error('Islamic library catalogue data is unavailable.');
    }

    window.mosqueSiteUI.initializeThemeToggle();
    window.mosqueSiteUI.initializeMobileNav();
    createCategoryChips();
    initializeFilters();
    renderFeaturedBooks();
    renderBooks();
  }

  try {
    initialize();
  } catch (error) {
    console.error('Islamic library could not be initialized.', error);
    const results = document.getElementById('bookResults');
    if (results) {
      const message = document.createElement('p');
      message.className = 'empty-results';
      message.textContent = 'The catalogue could not be loaded. Please try again later.';
      results.replaceChildren(message);
    }
  }
})();
