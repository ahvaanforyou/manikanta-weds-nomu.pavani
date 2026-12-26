/**
 * MODERN INDIAN ENGAGEMENT INVITATION — JAVASCRIPT
 * Pure Vanilla JavaScript implementation
 * Includes: Centralized Config, Envelope Opening, Countdown, RSVP, Event Directions
 */

'use strict';

/* ==========================================================================
   CENTRALIZED ENGAGEMENT CONFIGURATION
   All editable invitation parameters are organized here.
   ========================================================================== */
const WEDDING_CONFIG = {
  couple: {
    partner1: 'Manikanta',
    partner2: 'Nomu Pavani',
    initials: 'M & N',
    fullName: 'Manikanta & Nomu Pavani',
    groomParents: ['Sri Balla Venkateswara Rao', 'Smt Parvathi'],
    brideParents: ['Sri Ulisetti Venkateswara Rao', 'Smt Venkata Lakshmi']
  },
  // Engagement Date & Time: 30 December 2026 at 2:03 PM Asia/Kolkata
  date: '2026-12-30T14:03:00+05:30',
  formattedDate: '30 December 2026',
  venue: {
    name: 'Engagement',
    address: '',
    mapsUrl: 'https://maps.app.goo.gl/ui4oKinft3QGPCyBA'
  },
  rsvp: {
    enabled: true,         // Toggle false to completely hide RSVP section & links
    webAppUrl: 'https://script.google.com/macros/s/AKfycbzQ5OEg56wkmY8tGa4o3gv9smQ57ftQBbZtqyqhBgi_TNAhu2WRntPLaJ-l4mlrZkBc8g/exec'
  },
  events: [
    {
      title: 'Engagement',
      date: '30 December 2026',
      time: '2:03 PM',
      venue: 'Engagement location',
      mapsUrl: 'https://maps.app.goo.gl/ui4oKinft3QGPCyBA',
    }
  ]
};

/* ==========================================================================
   APP INITIALIZATION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  // Lock body scroll initially until envelope is opened
  document.body.classList.add('is-locked');

  initOpeningInvitation();
  initMobileNavigation();
  initCountdown();
  initEventDirections();
  initBackgroundAudio();
  initVenueSection();
  initRsvpSection();
});

function initMobileNavigation() {
  const header = document.querySelector('.site-header');
  const menuButton = document.getElementById('menu-toggle');
  const nav = document.getElementById('header-nav');
  if (!header || !menuButton || !nav) return;

  const mobileViewport = window.matchMedia('(max-width: 768px)');

  function setMenuOpen(isOpen) {
    nav.classList.toggle('is-open', isOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  }

  menuButton.addEventListener('click', () => {
    setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
  });

  nav.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('click', (event) => {
    if (menuButton.getAttribute('aria-expanded') === 'true' && !header.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      menuButton.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (!mobileViewport.matches) setMenuOpen(false);
  });
}

/* ==========================================================================
   1. OPENING INVITATION (ENVELOPE EXPERIENCE)
   ========================================================================== */
function initOpeningInvitation() {
  const overlay = document.getElementById('envelope-overlay');
  const envelope = document.getElementById('envelope');
  const openBtn = document.getElementById('open-envelope-btn');
  const mainContent = document.getElementById('main-content');

  if (!overlay || !envelope || !mainContent) return;

  let isOpening = false;
  const card = envelope.querySelector('.envelope-card-preview');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const revealInvitation = () => {
    overlay.classList.add('fade-out');
    overlay.style.pointerEvents = 'none';
    document.body.classList.remove('is-locked');
  };

  let audioStartPending = false;
  const startBackgroundMusic = () => {
    const audio = document.getElementById('wedding-background-music');
    if (!audio || !audio.paused || audioStartPending) return;

    audio.loop = true;
    audio.muted = false;
    if (audio.volume <= 0) audio.volume = 1;
    audioStartPending = true;

    const getAudioState = () => ({
      src: audio.src,
      currentSrc: audio.currentSrc,
      paused: audio.paused,
      muted: audio.muted,
      volume: audio.volume,
      readyState: audio.readyState,
      networkState: audio.networkState,
      currentTime: audio.currentTime,
      error: audio.error ? { code: audio.error.code, message: audio.error.message } : null
    });

    try {
      const playback = audio.play();
      if (playback && typeof playback.then === 'function') {
        playback.then(() => {
          audioStartPending = false;
          const state = getAudioState();
          if (state.paused || state.muted || state.volume <= 0) {
            console.error('Background music play() resolved without audible playback.', state);
          } else {
            console.info('Background music is playing.', state);
          }
        }).catch((error) => {
          audioStartPending = false;
          console.error('Background music failed to play from the invitation cover.', error, getAudioState());
        });
      } else {
        audioStartPending = false;
        console.warn('The browser did not provide a playback Promise.', getAudioState());
      }
    } catch (error) {
      audioStartPending = false;
      console.error('Background music failed to start from the invitation cover.', error, getAudioState());
    }
  };

  const triggerOpen = () => {
    if (isOpening) return;
    isOpening = true;

    if (card) {
      const envelopeRect = envelope.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const safeTop = 12;
      const desiredGap = 10;
      // Place the card above the envelope, clamping its top inside the viewport.
      const finalTop = Math.max(safeTop, envelopeRect.top - cardRect.height - desiredGap);
      const rise = Math.max(0, cardRect.top - finalTop);
      envelope.style.setProperty('--card-rise', `${rise}px`);
    }

    // Trigger visual opening animation on the envelope
    envelope.classList.add('is-opening');
    
    // Prepare main content to be visible
    mainContent.classList.remove('is-hidden');

    if (reducedMotion.matches || !card) {
      revealInvitation();
      overlay.addEventListener('transitionend', (event) => {
        if (event.target === overlay && event.propertyName === 'opacity') overlay.classList.add('is-hidden');
      }, { once: true });
      return;
    }

    // Let the card finish emerging before fading the opening screen away.
    const finishOpening = (event) => {
      if (event.target !== card || event.propertyName !== 'transform') return;
      card.removeEventListener('transitionend', finishOpening);
      revealInvitation();
      overlay.addEventListener('transitionend', (fadeEvent) => {
        if (fadeEvent.target === overlay && fadeEvent.propertyName === 'opacity') overlay.classList.add('is-hidden');
      }, { once: true });
    };
    card.addEventListener('transitionend', finishOpening);

    // Safety fallback: guaranteed unlock after 1200ms so scrolling is never trapped
    setTimeout(() => {
      revealInvitation();
      overlay.classList.add('is-hidden');
    }, 1200);
  };

  // Both cover interactions share one opening and audio path.
  const handleOpenInteraction = () => {
    triggerOpen();
    startBackgroundMusic();
  };

  envelope.addEventListener('click', handleOpenInteraction);
  if (openBtn) openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleOpenInteraction();
  });

  // Keyboard accessibility: Enter or Space on envelope
  envelope.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpenInteraction();
    }
  });
}

/* ==========================================================================
   2. COUNTDOWN TIMER
   ========================================================================== */
function initCountdown() {
  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');
  const gridEl = document.getElementById('countdown-grid');
  const expiredMsg = document.getElementById('countdown-expired-msg');

  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

  const targetDate = new Date(WEDDING_CONFIG.date).getTime();

  function updateCountdown() {
    const now = new Date().getTime();
    const distance = targetDate - now;

    if (isNaN(distance) || distance <= 0) {
      // Date has arrived or passed
      daysEl.textContent = '00';
      hoursEl.textContent = '00';
      minutesEl.textContent = '00';
      secondsEl.textContent = '00';

      if (gridEl) gridEl.classList.add('is-hidden');
      if (expiredMsg) expiredMsg.classList.remove('is-hidden');
      return;
    }

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);

    daysEl.textContent = String(Math.max(0, days)).padStart(2, '0');
    hoursEl.textContent = String(Math.max(0, hours)).padStart(2, '0');
    minutesEl.textContent = String(Math.max(0, minutes)).padStart(2, '0');
    secondsEl.textContent = String(Math.max(0, seconds)).padStart(2, '0');
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);
}

/* ==========================================================================
   3. EVENT DIRECTIONS LINKS
   ========================================================================== */
function initEventDirections() {
  const directionsLinks = document.querySelectorAll('.event-directions-link');

  directionsLinks.forEach((link) => {
    const index = Number(link.getAttribute('data-event-index'));
    const event = WEDDING_CONFIG.events[index];
    if (!event) return;

    if (event.mapsUrl) {
      link.href = event.mapsUrl;
      link.hidden = false;
      return;
    }

    const venueName = typeof event.venue === 'string' ? event.venue.trim() : '';
    const eventAddress = typeof event.venueAddress === 'string' ? event.venueAddress.trim() : '';
    const configuredAddress = venueName === WEDDING_CONFIG.venue.name
      ? String(WEDDING_CONFIG.venue.address || '').trim()
      : '';
    const venueAddress = eventAddress || configuredAddress;
    if (!venueAddress) {
      link.hidden = true;
      return;
    }

    const destination = [venueName, venueAddress].filter(Boolean).join(', ');
    link.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
    link.hidden = false;

    const addressDisplay = document.querySelector(`[data-event-address-index="${index}"]`);
    if (addressDisplay && venueAddress) {
      addressDisplay.textContent = venueAddress;
      addressDisplay.hidden = false;
    }
  });

}

/* ==========================================================================
   BACKGROUND MUSIC
   ========================================================================== */
function initBackgroundAudio() {
  const audio = document.getElementById('wedding-background-music');
  const toggle = document.getElementById('audio-toggle');
  const status = document.getElementById('audio-status');
  if (!audio || !toggle) return;

  let playbackRequested = false;

  const setPlaybackState = (isPlaying) => {
    toggle.setAttribute('aria-pressed', String(isPlaying));
    const label = isPlaying ? 'Turn background music off' : 'Turn background music on';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  };

  toggle.addEventListener('click', async () => {
    if (playbackRequested || !audio.paused) {
      playbackRequested = false;
      audio.pause();
      setPlaybackState(false);
      return;
    }

    playbackRequested = true;
    if (status) status.textContent = '';

    try {
      await audio.play();
      setPlaybackState(true);
    } catch (error) {
      playbackRequested = false;
      setPlaybackState(false);
      toggle.setAttribute('aria-label', 'Try starting background music again');
      toggle.title = 'Background music could not be played. Try again.';
      if (status) status.textContent = 'Background music could not be played. You can try again.';
    }
  });

  audio.addEventListener('play', () => setPlaybackState(true));
  audio.addEventListener('pause', () => {
    playbackRequested = false;
    setPlaybackState(false);
  });
  audio.addEventListener('error', () => {
    playbackRequested = false;
    setPlaybackState(false);
    toggle.setAttribute('aria-label', 'Try starting background music again');
    toggle.title = 'Background music could not be loaded. Try again.';
    if (status) status.textContent = 'Background music could not be loaded. You can try again.';
  });
}

/* ==========================================================================
   4. VENUE SECTION
   ========================================================================== */
function initVenueSection() {
  const venueNameEl = document.getElementById('venue-name-display');
  const venueAddressEl = document.getElementById('venue-address-display');
  const directionsBtn = document.getElementById('venue-directions-btn');
  const copyBtn = document.getElementById('copy-address-btn');
  const copyText = document.getElementById('copy-btn-text');

  if (venueNameEl) venueNameEl.textContent = WEDDING_CONFIG.venue.name;
  if (venueAddressEl && WEDDING_CONFIG.venue.address) venueAddressEl.textContent = WEDDING_CONFIG.venue.address;
  if (directionsBtn) directionsBtn.href = WEDDING_CONFIG.venue.mapsUrl;

  if (copyBtn && copyText) {
    copyBtn.addEventListener('click', async () => {
      const fullAddress = WEDDING_CONFIG.venue.mapsUrl;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(fullAddress);
        } else {
          // Fallback for older browsers / iframe contexts
          const textArea = document.createElement('textarea');
          textArea.value = fullAddress;
          textArea.style.position = 'fixed';
          textArea.style.left = '-9999px';
          document.body.appendChild(textArea);
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
        }

        const original = copyText.textContent;
        copyText.textContent = 'Link Copied!';
        setTimeout(() => {
          copyText.textContent = original;
        }, 2200);
      } catch (err) {
        console.warn('Could not copy the location link: ', err);
      }
    });
  }
}

/* ==========================================================================
   6. RSVP FORM & VALIDATION
   ========================================================================== */
function initRsvpSection() {
  const rsvpSection = document.getElementById('rsvp');
  const rsvpNavLink = document.getElementById('nav-rsvp-link');
  const rsvpHeroBtn = document.getElementById('hero-rsvp-btn');

  // Check if RSVP is enabled in config
  if (!WEDDING_CONFIG.rsvp.enabled) {
    if (rsvpSection) rsvpSection.classList.add('is-hidden');
    if (rsvpNavLink) rsvpNavLink.classList.add('is-hidden');
    if (rsvpHeroBtn) rsvpHeroBtn.classList.add('is-hidden');
    return;
  }

  const form = document.getElementById('rsvp-form');
  const guestNameInput = document.getElementById('guest-name');
  const attendanceAccept = document.getElementById('attendance-accept');
  const attendanceDecline = document.getElementById('attendance-decline');
  const guestNotes = document.getElementById('guest-notes');

  const guestNameError = document.getElementById('guest-name-error');
  const attendanceError = document.getElementById('attendance-error');
  const submitError = document.getElementById('rsvp-submit-error');

  const submitBtn = document.getElementById('rsvp-submit-btn');
  const submitSpinner = document.getElementById('submit-spinner');
  const submitBtnLabel = document.getElementById('submit-btn-label');

  const confirmationBox = document.getElementById('rsvp-confirmation');
  const confirmedNameEl = document.getElementById('confirmed-guest-name');
  const confirmedMsgEl = document.getElementById('confirmed-message');
  const editBtn = document.getElementById('rsvp-edit-btn');
  let isSubmitting = false;

  if (!form) return;

  [attendanceAccept, attendanceDecline].forEach((radio) => {
    if (radio) radio.addEventListener('change', () => {
      attendanceError.textContent = '';
      if (submitError) submitError.textContent = '';
    });
  });

  // Clear errors on input
  guestNameInput.addEventListener('input', () => {
    guestNameInput.classList.remove('is-invalid');
    guestNameError.textContent = '';
    if (submitError) submitError.textContent = '';
  });

  // Form submission handler
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    let isValid = true;
    const guestName = guestNameInput.value.trim();
    const attendance = attendanceAccept.checked ? attendanceAccept.value : (attendanceDecline.checked ? attendanceDecline.value : null);

    // Validate Guest Name
    if (!guestName || guestName.length < 2) {
      guestNameInput.classList.add('is-invalid');
      guestNameError.textContent = 'Please enter your full name.';
      isValid = false;
    } else {
      guestNameInput.classList.remove('is-invalid');
      guestNameError.textContent = '';
    }

    // Validate Attendance Selection
    if (!attendance) {
      attendanceError.textContent = 'Please indicate whether you can attend.';
      isValid = false;
    } else {
      attendanceError.textContent = '';
    }

    if (!isValid) return;

    if (submitError) submitError.textContent = '';
    const rsvpPayload = {
      guestName,
      attendance,
      message: guestNotes ? guestNotes.value.trim() : ''
    };

    isSubmitting = true;
    submitBtn.disabled = true;
    if (submitSpinner) submitSpinner.classList.remove('is-hidden');
    if (submitBtnLabel) submitBtnLabel.textContent = 'Sending RSVP...';

    try {
      await submitRsvp(rsvpPayload);

      // Display Confirmation
      form.classList.add('is-hidden');
      confirmationBox.classList.remove('is-hidden');

      if (confirmedNameEl) confirmedNameEl.textContent = guestName;

      confirmedMsgEl.textContent = attendance === 'Attending'
        ? 'We are overjoyed that you will be joining us for our special day!'
        : 'Thank you for letting us know. You will be dearly missed, and we hold your warm wishes in our hearts.';

    } catch (err) {
      console.error('RSVP Submission error:', err);
      if (submitError) submitError.textContent = err.message || 'There was an issue submitting your RSVP. Please try again.';
    } finally {
      isSubmitting = false;
      submitBtn.disabled = false;
      if (submitSpinner) submitSpinner.classList.add('is-hidden');
      if (submitBtnLabel) submitBtnLabel.textContent = 'Send RSVP';
    }
  });

  // Edit response button
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      confirmationBox.classList.add('is-hidden');
      form.classList.remove('is-hidden');
    });
  }
}

/** Sends the three RSVP fields to Apps Script and waits for its stored/error reply. */
async function submitRsvp(data) {
  const endpoint = WEDDING_CONFIG.rsvp.webAppUrl.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
    throw new Error('RSVP submissions are not configured yet. Please try again later.');
  }

  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let responseFrameLoaded = false;
  const frame = document.createElement('iframe');
  frame.name = `rsvp-response-${nonce}`;
  frame.title = 'RSVP submission response';
  frame.hidden = true;
  frame.addEventListener('load', () => {
    responseFrameLoaded = true;
    console.info('[RSVP] response iframe navigated');
  });
  document.body.appendChild(frame);

  const requestForm = document.createElement('form');
  requestForm.method = 'POST';
  requestForm.action = endpoint;
  requestForm.target = frame.name;
  requestForm.hidden = true;
  Object.entries({ ...data, nonce }).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value);
    requestForm.appendChild(input);
  });
  document.body.appendChild(requestForm);

  try {
    return await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        console.warn('[RSVP] timed out waiting for backend reply', { responseFrameLoaded });
        finish(new Error('The RSVP service did not respond. Please try again.'));
      }, 30000);
      function finish(error, result) {
        window.clearTimeout(timeout);
        window.removeEventListener('message', onMessage);
        if (error) reject(error);
        else resolve(result);
      }
      function onMessage(event) {
        const eventData = event.data;
        const messageTypeMatches = Boolean(eventData && eventData.type === 'rsvp-result');
        const sourceMatchesOuterFrame = event.source === frame.contentWindow;
        const sourceMatchesNestedFrame = !sourceMatchesOuterFrame &&
          isWindowInFrameTree(event.source, frame.contentWindow);
        const originMatchesAppsScript = isTrustedAppsScriptReplyOrigin(event.origin);
        const nonceMatches = Boolean(eventData && eventData.nonce === nonce);
        const successValueIsBoolean = Boolean(eventData && typeof eventData.success === 'boolean');
        console.info('[RSVP] message listener received event', {
          origin: event.origin,
          sourceMatchesOuterFrame,
          sourceMatchesNestedFrame,
          originMatchesAppsScript,
          messageTypeMatches,
          nonceMatches,
          successValueIsBoolean
        });
        if (!sourceMatchesOuterFrame && !sourceMatchesNestedFrame) {
          console.warn('[RSVP] response rejected: source is outside response iframe tree');
          return;
        }
        if (!originMatchesAppsScript) {
          console.warn('[RSVP] response rejected: Apps Script origin check failed');
          return;
        }
        if (!messageTypeMatches) {
          console.warn('[RSVP] response rejected: message type check failed');
          return;
        }
        if (!nonceMatches) {
          console.warn('[RSVP] response rejected: nonce check failed');
          return;
        }
        if (!successValueIsBoolean) {
          console.warn('[RSVP] response rejected: success flag was not boolean');
          return;
        }
        if (eventData.success === true) finish(null, eventData);
        else finish(new Error(eventData.message || 'Your RSVP could not be saved. Please try again.'));
      }
      window.addEventListener('message', onMessage);
      console.info('[RSVP] response listener active (diagnostic v3); submitting request to Apps Script');
      requestForm.submit();
    });
  } finally {
    requestForm.remove();
    frame.remove();
  }
}

/** Accept the submitting iframe itself or an HtmlService sandbox nested inside it. */
function isWindowInFrameTree(candidate, rootWindow) {
  if (!candidate || !rootWindow) return false;
  const pendingWindows = [rootWindow];
  const visitedWindows = new Set();

  while (pendingWindows.length > 0 && visitedWindows.size < 64) {
    const currentWindow = pendingWindows.shift();
    if (currentWindow === candidate) return true;
    if (visitedWindows.has(currentWindow)) continue;
    visitedWindows.add(currentWindow);

    try {
      for (let index = 0; index < currentWindow.length; index += 1) {
        pendingWindows.push(currentWindow.frames[index]);
      }
    } catch (error) {
      // Cross-origin access may hide a nested frame; origin and nonce checks still apply.
    }
  }
  return false;
}

/** Only Google Apps Script response hosts are allowed to answer the form. */
function isTrustedAppsScriptReplyOrigin(origin) {
  try {
    const parsedOrigin = new URL(origin);
    const host = parsedOrigin.hostname.toLowerCase();
    return parsedOrigin.protocol === 'https:' && (
      host === 'script.google.com' ||
      host === 'script.googleusercontent.com' ||
      host.endsWith('-script.googleusercontent.com')
    );
  } catch (error) {
    return false;
  }
}
