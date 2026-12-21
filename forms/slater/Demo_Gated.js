(function () {
  // ─── CONFIG ──────────────────────────────────────────────
  var COOKIE_NAME = 'demo_popup_dismissed';
  var POPUP_ID = 'demo_pop-up';
  var FORM_ID = 'wf-form-gated-demo';
  var EMAIL_INPUT_ID = 'demo-email';
  var POPUP_DELAY = 1000;

  // ─── REGEX ───────────────────────────────────────────────
  var emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  // ─── HELPERS ─────────────────────────────────────────────
  var validationTimeout;
  var hasSubmitted = false;

  function setCookie(name, value) {
    var expires = new Date(Date.now() + 365 * 864e5).toUTCString();
    document.cookie = name + '=' + value + '; expires=' + expires + '; path=/';
  }

  function getCookie(name) {
    var match = document.cookie.match('(^| )' + name + '=([^;]+)');
    return match ? match[2] : null;
  }

  // ─── EMAIL VALIDATION ────────────────────────────────────

  // The e-mail rules (free-mail, throwaway and fake domains) live in one place:
  // forms.js in the site footer (window.SPForms). This file only shows the result.
  function validateEmail(email) {
    if (!email) return { isValid: null, message: '' };

    var guard = window.SPForms;
    if (guard && typeof guard.emailProblem === 'function') {
      var problem = guard.emailProblem(email);
      return { isValid: !problem, message: problem };
    }

    // forms.js is not on the page: check the format only
    var emailParts = email.split('@');
    if (emailParts.length !== 2) {
      return { isValid: false, message: 'Please enter a valid email address format' };
    }
    if (!emailParts[1].includes('.')) {
      return { isValid: false, message: 'Please enter a complete email address with domain' };
    }
    if (!emailRegex.test(email)) {
      return { isValid: false, message: 'Please enter a valid email address format' };
    }
    return { isValid: true, message: '' };
  }

  // ─── AUTO-FILL HIDDEN FIELDS ─────────────────────────────

  function autoFillFields(email) {
    var firstNameField = document.getElementById('First-name');
    var lastNameField = document.getElementById('Last-name');
    var companyField = document.getElementById('Company');
    var companyWebsiteField = document.getElementById('Company-website');

    if (!companyField) return;

    var parts = email.split('@');
    if (parts.length !== 2) { clearAutoFill(); return; }

    var localPart = parts[0];
    var domain = parts[1].toLowerCase();
    var domainParts = domain.split('.');
    var tld = domainParts[domainParts.length - 1];
    var isValidDomain = domain.includes('.') && tld.length >= 2;

    var guard = window.SPForms;
    var isForbidden = !!(guard && typeof guard.domainBlocked === 'function' && guard.domainBlocked(domain));

    if (isValidDomain && !isForbidden) {
      var companyName = domainParts[0];
      companyField.value = companyName.charAt(0).toUpperCase() + companyName.slice(1);
      if (companyWebsiteField) companyWebsiteField.value = 'https://www.' + domain + '/';

      var nameParts = localPart.split('.');
      if (firstNameField) {
        var fn = nameParts[0] || '';
        firstNameField.value = fn.charAt(0).toUpperCase() + fn.slice(1);
      }
      if (lastNameField) {
        var ln = nameParts[1] || '';
        lastNameField.value = ln ? ln.charAt(0).toUpperCase() + ln.slice(1) : '';
      }
    } else {
      clearAutoFill();
    }
  }

  function clearAutoFill() {
    var companyField = document.getElementById('Company');
    var companyWebsiteField = document.getElementById('Company-website');
    var firstNameField = document.getElementById('First-name');
    var lastNameField = document.getElementById('Last-name');
    if (companyField) companyField.value = 'Unknown';
    if (companyWebsiteField) companyWebsiteField.value = '';
    if (firstNameField) firstNameField.value = '';
    if (lastNameField) lastNameField.value = '';
  }

  // ─── AUTOCOMPLETE STYLES ─────────────────────────────────

  function addAutocompleteStyles() {
    var style = document.createElement('style');
    style.textContent =
      '#' + EMAIL_INPUT_ID + ':-webkit-autofill,' +
      '#' + EMAIL_INPUT_ID + ':-webkit-autofill:hover,' +
      '#' + EMAIL_INPUT_ID + ':-webkit-autofill:focus {' +
      '  -webkit-text-fill-color: white !important;' +
      '  -webkit-box-shadow: 0 0 0px 1000px transparent inset;' +
      '  background-color: transparent !important;' +
      '  transition: background-color 5000s ease-in-out 0s;' +
      '  font-size: 1rem !important;' +
      '}';
    document.head.appendChild(style);
  }

  // ─── POPUP ANIMATIONS ────────────────────────────────────

  function fadeInPopup() {
    var popup = document.getElementById(POPUP_ID);
    var popupContent = document.querySelector('.demo_pop-up_content');
    var popupOverlay = document.querySelector('.demo_pop-up_overlay');

    if (popup) {
      popup.style.display = 'flex';
      if (popupOverlay) {
        popupOverlay.style.display = 'block';
        popupOverlay.style.opacity = '0';
      }
    }

    setTimeout(function () {
      if (popupContent) {
        popupContent.style.opacity = '1';
        popupContent.style.transition = 'opacity 0.5s ease-in-out';
      }
      if (popupOverlay) {
        popupOverlay.style.opacity = '1';
        popupOverlay.style.transition = 'opacity 0.5s ease-in-out';
      }
    }, 100);
  }

  function fadeOutPopup(callback) {
    var popupContent = document.querySelector('.demo_pop-up_content');
    var popupOverlay = document.querySelector('.demo_pop-up_overlay');

    if (popupContent) {
      popupContent.style.transition = 'opacity 1s ease-in-out';
      popupContent.style.opacity = '0';
    }
    if (popupOverlay) {
      popupOverlay.style.transition = 'opacity 1s ease-in-out';
      popupOverlay.style.opacity = '0';
    }

    setTimeout(function () {
      var popup = document.getElementById(POPUP_ID);
      if (popup) popup.style.display = 'none';
      if (popupOverlay) {
        popupOverlay.style.display = 'none';
        popupOverlay.style.pointerEvents = 'none';
      }
      if (popupContent) popupContent.style.display = 'none';
      if (callback) callback();
    }, 1000);
  }

  // ─── INIT ────────────────────────────────────────────────

  var popup = document.getElementById(POPUP_ID);
  var form = document.getElementById(FORM_ID);
  var emailInput = document.getElementById(EMAIL_INPUT_ID);

  if (!popup || !form || !emailInput) return;

  var companyInit = document.getElementById('Company');
  if (companyInit) companyInit.value = 'Unknown';

  if (getCookie(COOKIE_NAME)) {
    popup.style.display = 'none';
    return;
  }

  // Clone form to strip Webflow's native handlers
  var oldForm = form.cloneNode(true);
  form.parentNode.replaceChild(oldForm, form);
  var newForm = document.getElementById(FORM_ID);
  var newEmailInput = document.getElementById(EMAIL_INPUT_ID);
  var newSubmitButton = newForm.querySelector('[type="submit"]');
  var formContent = document.querySelector('.demo_form-block_content');

  setTimeout(function () {
    addAutocompleteStyles();
    fadeInPopup();
    if (newEmailInput) newEmailInput.focus({ preventScroll: true });
  }, POPUP_DELAY);

  // Error display
  var errorDiv = document.getElementById('email-error');
  if (!errorDiv && formContent) {
    errorDiv = document.createElement('div');
    errorDiv.id = 'email-error';
    errorDiv.style.cssText = 'color: #dc3545; font-size: 0.9rem; margin-top: 5px; display: none;';
    errorDiv.setAttribute('role', 'alert');
    formContent.appendChild(errorDiv);
  }

  // ─── VALIDATION UI ───────────────────────────────────────

  function updateValidation(immediate) {
    var email = newEmailInput.value.trim().toLowerCase();
    var validation = validateEmail(email);
    clearTimeout(validationTimeout);

    if (validation.isValid === null) {
      errorDiv.style.display = 'none';
      newEmailInput.style.borderColor = '';
      newEmailInput.classList.remove('invalid', 'valid');
      if (newSubmitButton) newSubmitButton.disabled = true;
      clearAutoFill();
    } else if (validation.isValid) {
      errorDiv.style.display = 'none';
      newEmailInput.style.borderColor = '';
      newEmailInput.classList.remove('invalid');
      newEmailInput.classList.add('valid');
      if (newSubmitButton) newSubmitButton.disabled = false;
      autoFillFields(email);
    } else {
      newEmailInput.classList.remove('valid');
      if (newSubmitButton) newSubmitButton.disabled = true;
      clearAutoFill();

      if (immediate) {
        errorDiv.textContent = validation.message;
        errorDiv.style.display = 'block';
        newEmailInput.style.borderColor = '#dc3545';
        newEmailInput.classList.add('invalid');
      } else {
        validationTimeout = setTimeout(function () {
          errorDiv.textContent = validation.message;
          errorDiv.style.display = 'block';
          newEmailInput.style.borderColor = '#dc3545';
          newEmailInput.classList.add('invalid');
        }, 800);
      }
    }

    return validation.isValid;
  }

  // ─── EVENT LISTENERS ─────────────────────────────────────

  newEmailInput.setAttribute('autocomplete', 'email');
  if (newSubmitButton) newSubmitButton.disabled = true;

  newEmailInput.addEventListener('input', function () {
    errorDiv.style.display = 'none';
    newEmailInput.style.borderColor = '';
    updateValidation(false);
  });

  newEmailInput.addEventListener('blur', function () {
    if (this.value.trim()) updateValidation(true);
  });

  function handleSubmit(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (hasSubmitted) return;

    var isValid = updateValidation(true);
    if (!isValid) {
      newEmailInput.focus({ preventScroll: true });
      return;
    }

    hasSubmitted = true;
    if (newSubmitButton) newSubmitButton.disabled = true;

    setCookie(COOKIE_NAME, '1');

    if (window.optibaseSendConversionEvent) {
      window.optibaseSendConversionEvent('demo_form_submission');
    }

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'event': 'demo_form_submission' });

    fetch(newForm.action, {
        method: 'POST',
        body: new FormData(newForm),
        headers: { 'Accept': 'application/json' }
      })
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP error! status: ' + response.status);
        return response.json();
      })
      .then(function () {
        fadeOutPopup();
      })
      .catch(function (error) {
        console.error('Form submission error:', error);
        errorDiv.textContent = 'Submission failed. Please try again.';
        errorDiv.style.display = 'block';
        hasSubmitted = false;
        if (newSubmitButton) newSubmitButton.disabled = false;
      });
  }

  newForm.onsubmit = function (e) {
    e.preventDefault();
    handleSubmit(e);
    return false;
  };

  newSubmitButton.addEventListener('click', function (e) {
    e.preventDefault();
    handleSubmit(e);
  });

  newEmailInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  });
})();


