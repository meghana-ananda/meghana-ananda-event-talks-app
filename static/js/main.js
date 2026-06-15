document.addEventListener('DOMContentLoaded', () => {
    const refreshBtn = document.getElementById('refresh-btn');
    const spinner = document.getElementById('spinner');
    const statusBadge = document.getElementById('status-badge');
    const errorBanner = document.getElementById('error-banner');
    const errorMsg = document.getElementById('error-msg');
    const notesList = document.getElementById('notes-list');
    
    // Tweet composer elements
    const composerBody = document.getElementById('composer-body');
    const composerInstruction = document.querySelector('.composer-instruction');
    const tweetText = document.getElementById('tweet-text');
    const charCount = document.getElementById('char-count');
    const tweetSubmitBtn = document.getElementById('tweet-submit-btn');

    let allNotes = [];
    let selectedNote = null;

    // Load initial feed
    fetchReleaseNotes();

    // Event listeners
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    
    tweetText.addEventListener('input', () => {
        const len = tweetText.value.length;
        charCount.textContent = len;
        if (len > 280) {
            charCount.style.color = '#ef4444';
            tweetSubmitBtn.disabled = true;
        } else {
            charCount.style.color = '#9ca3af';
            tweetSubmitBtn.disabled = false;
        }
    });

    tweetSubmitBtn.addEventListener('click', () => {
        const text = encodeURIComponent(tweetText.value);
        const twitterUrl = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(twitterUrl, '_blank');
    });

    // Fetch feed from Flask API
    async function fetchReleaseNotes() {
        // Start spinner
        spinner.classList.add('spinning');
        refreshBtn.disabled = true;
        statusBadge.textContent = 'Updating...';
        errorBanner.classList.add('hidden');
        
        // Show skeleton loaders if container is empty or refreshing
        showSkeletons();

        try {
            const response = await fetch('/api/release-notes');
            const result = await response.json();
            
            if (result.success) {
                allNotes = result.data;
                renderNotes(allNotes);
                statusBadge.textContent = `${allNotes.length} Updates`;
            } else {
                showError(result.error || 'Server returned an error');
            }
        } catch (err) {
            showError('Network error: ' + err.message);
        } finally {
            spinner.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    function showSkeletons() {
        notesList.innerHTML = `
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
        `;
    }

    function showError(msg) {
        errorMsg.textContent = msg;
        errorBanner.classList.remove('hidden');
        statusBadge.textContent = 'Error';
        notesList.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--text-secondary);">No updates loaded due to error.</div>`;
    }

    // Render cards
    function renderNotes(notes) {
        if (!notes || notes.length === 0) {
            notesList.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--text-secondary);">No release notes found.</div>`;
            return;
        }

        notesList.innerHTML = '';
        notes.forEach((note, index) => {
            const card = document.createElement('div');
            card.className = 'note-card';
            card.dataset.index = index;

            // Generate clean text for content
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = note.content;
            const plainTextContent = tempDiv.textContent || tempDiv.innerText || '';

            card.innerHTML = `
                <div class="note-header">
                    <h3>${escapeHtml(note.title)}</h3>
                    <span class="note-date">${escapeHtml(note.date)}</span>
                </div>
                <div class="note-content">${note.content}</div>
                <div class="note-actions">
                    <button class="btn-card-action tweet-direct" data-index="${index}">
                        <i class="fa-brands fa-x-twitter"></i> Tweet This
                    </button>
                    ${note.link ? `<a href="${escapeHtml(note.link)}" target="_blank" class="btn-card-action"><i class="fa-solid fa-arrow-up-right-from-square"></i> View Source</a>` : ''}
                </div>
            `;

            // Selection event listener
            card.addEventListener('click', (e) => {
                // If clicked a button inside, let the button handler work
                if (e.target.closest('.btn-card-action') || e.target.closest('a')) {
                    return;
                }
                selectCard(card, note);
            });

            // Card direct Tweet button listener
            card.querySelector('.tweet-direct').addEventListener('click', (e) => {
                e.stopPropagation();
                selectCard(card, note);
                // Scroll composer into view on mobile
                if (window.innerWidth <= 1024) {
                    document.getElementById('composer-card').scrollIntoView({ behavior: 'smooth' });
                }
            });

            notesList.appendChild(card);
        });
    }

    function selectCard(cardElement, note) {
        // Deselect current
        document.querySelectorAll('.note-card').forEach(c => c.classList.remove('selected'));
        
        // Select new card
        cardElement.classList.add('selected');
        selectedNote = note;

        // Populate Composer
        composerInstruction.classList.add('hidden');
        composerBody.classList.remove('hidden');

        // Draft Tweet text
        const cleanTitle = note.title.replace(/[\r\n]+/g, ' ').trim();
        const hashTags = "#BigQuery #GoogleCloud";
        
        // Create readable excerpt
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = note.content;
        let plainText = tempDiv.textContent || tempDiv.innerText || '';
        plainText = plainText.replace(/[\r\n]+/g, ' ').trim();
        
        // Build base text
        let baseText = `📢 BigQuery Update: ${cleanTitle}\n\n`;
        let suffix = `\n\nRead more: ${note.link || ''}\n${hashTags}`;
        
        // Calculate remaining room for text content
        const maxChars = 280;
        const reservedLen = baseText.length + suffix.length;
        const availableLen = maxChars - reservedLen;

        if (availableLen > 20 && plainText.length > 0) {
            let excerpt = plainText;
            if (excerpt.length > availableLen) {
                excerpt = excerpt.substring(0, availableLen - 3) + '...';
            }
            tweetText.value = `${baseText}"${excerpt}"${suffix}`;
        } else {
            tweetText.value = `${baseText.trim()}${suffix}`;
        }

        // Trigger input event to update characters count
        tweetText.dispatchEvent(new Event('input'));
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.innerText = text;
        return div.innerHTML;
    }
});
