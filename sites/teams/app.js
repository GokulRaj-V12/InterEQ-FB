/* Teams clone — Sarah Woods' POV, 1:1 chat with ElevAIte.
   On Send: render Sarah's message, POST it to /trigger (the ElevAIte listener in
   server.js), then poll GET /status until the headed run finishes and render
   ElevAIte's completion reply (#completion-message).
   The page is "dumb": all run state lives in server.js. */

(function () {
  const thread = document.getElementById('message-thread');
  const input = document.getElementById('composer-input');
  const sendBtn = document.getElementById('send-btn');
  const listPreview = document.getElementById('chat-list-preview');
  const attachBtn = document.getElementById('attach-btn');
  const attachInput = document.getElementById('attach-input');
  const attachTray = document.getElementById('attach-tray');

  const POLL_MS = 2000;
  let pollTimer = null;
  let renderedRunId = null;   // last runId whose completion/error bubble is in the thread
  let typingEl = null;
  let lastTrigger = '';       // quoted inside the completion reply

  function now() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  function append(html) {
    const wrap = document.createElement('template');
    wrap.innerHTML = html.trim();
    const node = wrap.content.firstChild;
    thread.appendChild(node);
    thread.scrollTop = thread.scrollHeight;
    return node;
  }

  function systemNote(text, isError) {
    append('<div class="system-note' + (isError ? ' error' : '') + '">' + esc(text) + '</div>');
  }

  /* ---- attachments (cosmetic: rendered client-side, never uploaded — the
          run reads its creatives from assets/ directly) ---- */
  let staged = [];   // [{ file, url }] — url only for images

  function isImage(file) { return /^image\//.test(file.type); }

  function fileChip(name, removable, idx) {
    const ext = name.split('.').pop().toLowerCase();
    const word = ext === 'docx' || ext === 'doc';
    const video = ext === 'mp4' || ext === 'mov';
    const icon = word ? '<span class="file-icon word">W</span>'
               : video ? '<span class="file-icon video">▶</span>'
               : '<span class="file-icon word" style="background:#616161">F</span>';
    return '<div class="chip">' + icon +
           '<span class="file-name">' + esc(name) + '</span>' +
           (removable
             ? '<button class="remove" data-idx="' + idx + '" title="Remove">✕</button>'
             : '<span class="dots">···</span>') +
           '</div>';
  }

  function renderTray() {
    attachTray.innerHTML = staged.map(function (a, i) {
      return isImage(a.file)
        ? '<div class="thumb"><img src="' + a.url + '" alt="' + esc(a.file.name) + '">' +
          '<button class="remove" data-idx="' + i + '" title="Remove">✕</button></div>'
        : fileChip(a.file.name, true, i);
    }).join('');
    attachTray.hidden = staged.length === 0;
  }

  attachBtn.addEventListener('click', function () { attachInput.click(); });
  attachInput.addEventListener('change', function () {
    Array.prototype.forEach.call(attachInput.files, function (file) {
      staged.push({ file: file, url: isImage(file) ? URL.createObjectURL(file) : null });
    });
    attachInput.value = '';
    renderTray();
  });
  attachTray.addEventListener('click', function (e) {
    const btn = e.target.closest('.remove');
    if (!btn) return;
    const removed = staged.splice(Number(btn.dataset.idx), 1)[0];
    if (removed && removed.url) URL.revokeObjectURL(removed.url);
    renderTray();
  });

  function attachmentsHtml(items) {
    const files = items.filter(function (a) { return !isImage(a.file); });
    const images = items.filter(function (a) { return isImage(a.file); });
    let html = '';
    if (files.length) {
      html += '<div class="chips">' +
        files.map(function (a) { return fileChip(a.file.name, false); }).join('') + '</div>';
    }
    if (images.length) {
      html += '<div class="image-strip">' +
        images.map(function (a) {
          return '<img src="' + a.url + '" alt="' + esc(a.file.name) + '">';
        }).join('') + '</div>';
    }
    return html;
  }

  function renderSelfMessage(text, attachments) {
    append(
      '<div class="msg self">' +
        '<div>' +
          '<div class="byline"><span class="who">You</span>' + now() + '</div>' +
          '<div class="bubble"><div class="body">' + esc(text) + '</div>' +
            attachmentsHtml(attachments || []) +
          '</div>' +
        '</div>' +
      '</div>');
    listPreview.textContent = 'You: ' + text.split('\n')[0];
  }

  function showTyping(stepLabel) {
    const label = stepLabel ? 'ElevAIte is working on it — ' + stepLabel : 'ElevAIte is working on it…';
    if (typingEl) {
      typingEl.querySelector('.step-label').textContent = label;
      return;
    }
    typingEl = append(
      '<div class="typing">' +
        '<span class="avatar bot">⚡</span>' +
        '<div class="bubble">' +
          '<div class="dots"><span></span><span></span><span></span></div>' +
          '<div class="step-label">' + esc(label) + '</div>' +
        '</div>' +
      '</div>');
    typingEl.querySelector('.step-label').textContent = label;
  }

  function removeTyping() {
    if (typingEl) { typingEl.remove(); typingEl = null; }
  }

  function quoteBlock(text) {
    if (!text) return '';
    return '<div class="quote"><span class="q-author">Woods, Sarah</span>' +
           '<div class="q-text">' + esc(text) + '</div></div>';
  }

  function renderCompletion(result) {
    const r = result || {};
    const summary =
      '✅ Done — related case <b>' + esc(r.relatedCaseId || '?') + '</b> raised, ' +
      'blue case ' + esc(r.blueCaseId || '') + ' set to <b>Pending Response from User</b>, ' +
      esc(r.closeCaseId || '') + ' closed with the comment “Mocks created, closing case”.';
    append(
      '<div class="msg incoming" id="completion-message">' +
        '<span class="avatar bot">⚡</span>' +
        '<div>' +
          '<div class="byline"><span class="who">ElevAIte</span>' + now() + '</div>' +
          '<div class="bubble">' +
            quoteBlock(r.triggerMessage || lastTrigger) +
            '<div class="body">' + summary + '<br><br>Mockup links:<br>' +
              'Video: <a id="completion-link-video" href="' + esc(r.mockupLinkVideo || '#') + '" target="_blank">' + esc(r.mockupLinkVideo || '—') + '</a><br>' +
              'Carousel: <a id="completion-link-carousel" href="' + esc(r.mockupLinkCarousel || '#') + '" target="_blank">' + esc(r.mockupLinkCarousel || '—') + '</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>');
    listPreview.textContent = 'ElevAIte: ✅ Done — related case ' + (r.relatedCaseId || '') + ' raised';
  }

  function renderError(error) {
    const failedAt = error && error.step ? ' at step: ' + error.step : '';
    append(
      '<div class="msg incoming" id="completion-message">' +
        '<span class="avatar bot">⚡</span>' +
        '<div>' +
          '<div class="byline"><span class="who">ElevAIte</span>' + now() + '</div>' +
          '<div class="bubble"><div class="body">❌ The run failed' + esc(failedAt) +
          '. Check the ElevAIte terminal for details, then send the brief again to retry.</div></div>' +
        '</div>' +
      '</div>');
  }

  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  function handleStatus(s) {
    if (s.state === 'running') {
      showTyping(s.currentStep);
    } else if (s.state === 'done' && s.runId !== renderedRunId) {
      removeTyping();
      renderCompletion(s.result);
      renderedRunId = s.runId;
      stopPolling();
    } else if (s.state === 'error' && s.runId !== renderedRunId) {
      removeTyping();
      renderError(s.error);
      renderedRunId = s.runId;
      stopPolling();
    }
  }

  function startPolling() {
    if (pollTimer) return;
    pollTimer = setInterval(function () {
      fetch('/status')
        .then(function (r) { return r.json(); })
        .then(handleStatus)
        .catch(function () { /* listener briefly unreachable — keep polling */ });
    }, POLL_MS);
  }

  function send() {
    const text = input.value.trim();
    if (!text) return;
    renderSelfMessage(text, staged);
    staged = [];          // objectURLs stay alive — the sent bubble still shows them
    renderTray();
    lastTrigger = text;
    input.value = '';
    input.style.height = 'auto';

    fetch('/trigger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    })
      .then(function (r) {
        if (r.status === 409) {
          systemNote('A run is already in progress — wait for ElevAIte to finish.', true);
        } else if (!r.ok) {
          systemNote('ElevAIte listener returned ' + r.status + '.', true);
        } else {
          showTyping();
          startPolling();
        }
      })
      .catch(function () {
        systemNote('ElevAIte listener is not reachable — is `npm run elevaite` running?', true);
      });
  }

  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  });
  // grow the composer with its content, like Teams
  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 160) + 'px';
  });

  // On load: if a run is already going (page refresh mid-run), resume the indicator.
  // A stale 'done' from an earlier run is marked consumed so it doesn't render unprompted.
  fetch('/status')
    .then(function (r) { return r.json(); })
    .then(function (s) {
      if (s.state === 'running') {
        showTyping(s.currentStep);
        startPolling();
      } else if (s.state === 'done' || s.state === 'error') {
        renderedRunId = s.runId;
      }
    })
    .catch(function () { /* listener not up yet — fine, Send will surface it */ });
})();
