/* MKR Innovation: mobile menu, smooth scrolling, legal dialogs, copy address */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Current year in the footer */
  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  /* Mobile menu */
  var toggle = document.getElementById('menu-toggle');
  var menu = document.getElementById('mobile-menu');

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    var iconOpen = toggle.querySelector('.icon-open');
    var iconClose = toggle.querySelector('.icon-close');
    if (iconOpen) iconOpen.classList.toggle('hidden', open);
    if (iconClose) iconClose.classList.toggle('hidden', !open);
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 768) setMenu(false);
    });
  }

  /* Smooth scrolling for in-page links, moving focus to the target */
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();

    /* The header is sticky, so "back to top" scrolls the window itself */
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      }
      return;
    }

    target.scrollIntoView({
      behavior: reduceMotion.matches ? 'auto' : 'smooth',
      block: 'start'
    });

    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });

    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', '#' + id);
    }
  });

  /* Legal dialogs (Privacy policy, Terms of use) */
  var lastOpener = null;

  function openDialog(dialog, opener) {
    lastOpener = opener || null;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('dialog-open');
    var body = dialog.querySelector('.legal-body');
    if (body) body.scrollTop = 0;
  }

  function closeDialog(dialog) {
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      onDialogClosed();
    }
  }

  function onDialogClosed() {
    document.documentElement.classList.remove('dialog-open');
    if (lastOpener) {
      lastOpener.focus();
      lastOpener = null;
    }
  }

  document.querySelectorAll('[data-dialog-open]').forEach(function (button) {
    button.addEventListener('click', function () {
      var dialog = document.getElementById(button.getAttribute('data-dialog-open'));
      if (dialog) openDialog(dialog, button);
    });
  });

  document.querySelectorAll('dialog').forEach(function (dialog) {
    dialog.addEventListener('close', onDialogClosed);

    dialog.querySelectorAll('[data-dialog-close]').forEach(function (button) {
      button.addEventListener('click', function () {
        closeDialog(dialog);
      });
    });

    /* Close when the backdrop (outside the panel) is clicked */
    dialog.addEventListener('click', function (event) {
      if (event.target !== dialog) return;
      var rect = dialog.getBoundingClientRect();
      var inside =
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) closeDialog(dialog);
    });
  });

  /* Copy the registered office address */
  var copyBtn = document.getElementById('copy-address');
  var copyStatus = document.getElementById('copy-status');
  var addressEl = document.getElementById('postal-address');

  function showCopyStatus(message) {
    if (!copyStatus) return;
    copyStatus.textContent = message;
    window.clearTimeout(showCopyStatus.timer);
    showCopyStatus.timer = window.setTimeout(function () {
      copyStatus.textContent = '';
    }, 4000);
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  if (copyBtn && addressEl) {
    copyBtn.addEventListener('click', function () {
      var text = addressEl.innerText
        .split('\n')
        .map(function (line) { return line.trim(); })
        .filter(Boolean)
        .join('\n');

      var success = function () { showCopyStatus('Address copied.'); };
      var failure = function () { showCopyStatus('Copying is not available here. Please select the address and copy it manually.'); };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(success, function () {
          if (fallbackCopy(text)) { success(); } else { failure(); }
        });
      } else if (fallbackCopy(text)) {
        success();
      } else {
        failure();
      }
    });
  }
})();
