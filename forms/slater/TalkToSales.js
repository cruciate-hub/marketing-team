const emailInput = document.getElementById('business-email');
const firstNameInput = document.getElementById('first-name');
const lastNameInput = document.getElementById('last-name');
const usersInput = document.getElementById('monthly-active-users');
const companyInput = document.getElementById('company');
const useCaseInput = document.getElementById('use-case');
const attributionInput = document.getElementById('self-reported-attribution');
const pricingAnnouncement = document.querySelector('.form_pricing-announcement');
const formElement = emailInput ? emailInput.closest('form') : null;
const submitButton = formElement ? formElement.querySelector('input[type="submit"]') : null;

if (emailInput) {
  emailInput.type = 'email';
  emailInput.setAttribute('autocomplete', 'email');
}

if (submitButton) {
  submitButton.disabled = true;
  submitButton.style.opacity = '0.5';
  submitButton.style.pointerEvents = 'none';
  submitButton.style.cursor = 'not-allowed';
}

const emailRegex =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

function createErrorElement(inputElement, errorId) {
  const existing = document.getElementById(errorId);
  if (existing) return existing;
  const errorDiv = document.createElement('div');
  errorDiv.id = errorId;
  errorDiv.className = 'field-error';
  errorDiv.style.cssText = 'color: #dc3545; font-size: 12px; margin-top: 5px; display: none;';
  errorDiv.setAttribute('role', 'alert');
  errorDiv.setAttribute('aria-live', 'polite');
  inputElement.parentElement.appendChild(errorDiv);
  inputElement.setAttribute('aria-describedby', errorId);
  return errorDiv;
}

const emailError = createErrorElement(emailInput, 'email-error');
const nameFields = [
  [firstNameInput, createErrorElement(firstNameInput, 'first-name-error'), 'first name'],
  [lastNameInput, createErrorElement(lastNameInput, 'last-name-error'), 'last name']
];

function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// The e-mail rules (free-mail, throwaway and fake domains) live in one place:
// forms.js in the site footer (window.SPForms). This file only shows the result.
function validateEmail(email) {
  if (!email) return { isValid: null, message: '' };
  const guard = window.SPForms;
  if (guard && typeof guard.emailProblem === 'function') {
    const problem = guard.emailProblem(email);
    return { isValid: !problem, message: problem };
  }
  // forms.js is not on the page: check the format only
  const parts = email.split('@');
  if (parts.length !== 2) return {
    isValid: false,
    message: 'Please enter a valid email address format'
  };
  if (!parts[1].includes('.')) return {
    isValid: false,
    message: 'Please enter a complete email address with domain'
  };
  if (!emailRegex.test(email)) return {
    isValid: false,
    message: 'Please enter a valid email address format'
  };
  return { isValid: true, message: '' };
}

function validateName(name, label) {
  if (!name) return { isValid: null, message: '' };
  // Same name rule as forms.js in the site footer (it also accepts the curved apostrophe phones type: O’Brien)
  const guard = window.SPForms;
  if (guard && typeof guard.nameProblem === 'function') {
    const problem = guard.nameProblem(name, label);
    return { isValid: !problem, message: problem };
  }
  if (!/^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u.test(name)) {
    return { isValid: false, message: 'Please enter a valid ' + label };
  }
  return { isValid: true, message: '' };
}

function updateFieldValidation(inputElement, errorElement, validation) {
  if (validation.isValid === null) {
    errorElement.textContent = '';
    errorElement.style.display = 'none';
    inputElement.style.borderColor = '';
    inputElement.classList.remove('invalid', 'valid');
  } else if (validation.isValid) {
    errorElement.textContent = '';
    errorElement.style.display = 'none';
    inputElement.style.borderColor = '';
    inputElement.classList.remove('invalid');
    inputElement.classList.add('valid');
  } else {
    errorElement.textContent = validation.message;
    errorElement.style.display = 'block';
    inputElement.style.borderColor = '#dc3545';
    inputElement.classList.remove('valid');
    inputElement.classList.add('invalid');
  }
}

// A field can already hold a value when this file starts (slow connection, Back button): count it
let attributionReady = !!attributionInput && attributionInput.value.trim().length > 0;

function isFormValid() {
  const emailVal = validateEmail(emailInput.value.trim().toLowerCase());
  const namesValid = nameFields.every(([el, , label]) => validateName(el.value.trim(), label)
    .isValid === true);
  const companyFilled = companyInput.value.trim().length >= 2;
  const usersFilled = usersInput.value !== '';
  const useCaseFilled = useCaseInput.value.trim().length > 0;
  const attrFilled = attributionReady;

  return emailVal.isValid === true &&
    namesValid &&
    companyFilled &&
    usersFilled &&
    useCaseFilled &&
    attrFilled;
}

function updateSubmitButton() {
  if (!submitButton) return;
  const valid = isFormValid();
  submitButton.disabled = !valid;
  submitButton.style.opacity = valid ? '1' : '0.5';
  submitButton.style.pointerEvents = valid ? 'auto' : 'none';
  submitButton.style.cursor = valid ? 'pointer' : 'not-allowed';
}

function allRequiredFilled() {
  return [emailInput, usersInput, companyInput, useCaseInput, ...nameFields.map(([el]) => el)]
    .every(
      f => f.value
      .trim() !== '') &&
    attributionReady;
}

function evaluatePricing() {
  const showPricing = usersInput.value === 'Less than 25k' && allRequiredFilled();
  pricingAnnouncement.style.display = showPricing ? 'block' : 'none';
  updateSubmitButton();
}

function setValidBorder(field) {
  if (field.value.trim().length > 0) {
    field.classList.add('valid');
  } else {
    field.classList.remove('valid');
  }
}

const debouncedValidate = debounce(() => {
  if (emailInput.value.trim()) updateFieldValidation(emailInput, emailError, validateEmail(
    emailInput.value.trim().toLowerCase()));
  nameFields.forEach(([el, err, label]) => {
    if (el.value.trim()) updateFieldValidation(el, err, validateName(el.value.trim(),
      label));
  });
  evaluatePricing();
}, 1200);

emailInput.addEventListener('input', () => {
  emailError.style.display = 'none';
  emailInput.classList.remove('invalid', 'valid');
  debouncedValidate();
});

nameFields.forEach(([el, err, label]) => {
  el.addEventListener('input', () => {
    err.style.display = 'none';
    el.classList.remove('invalid', 'valid');
    debouncedValidate();
  });
  el.addEventListener('blur', () => {
    if (el.value.trim()) updateFieldValidation(el, err, validateName(el.value.trim(),
      label));
    updateSubmitButton();
  });
});

emailInput.addEventListener('blur', () => {
  if (emailInput.value.trim()) updateFieldValidation(emailInput, emailError, validateEmail(
    emailInput.value.trim().toLowerCase()));
  updateSubmitButton();
});

companyInput.addEventListener('input', function () {
  this.classList.toggle('valid', this.value.trim().length >= 2);
  this.classList.remove('invalid');
  evaluatePricing();
});

usersInput.addEventListener('change', function () {
  this.classList.toggle('valid', this.value !== '');
  evaluatePricing();
});

useCaseInput.addEventListener('input', function () {
  evaluatePricing();
});

useCaseInput.addEventListener('blur', function () {
  if (this.value.trim().length > 0) {
    this.classList.add('valid');
  } else {
    this.classList.remove('valid');
  }
  evaluatePricing();
});

attributionInput.addEventListener('input', () => {
  attributionReady = attributionInput.value.trim().length > 0;
  setValidBorder(attributionInput);
  evaluatePricing();
});

// Init states
pricingAnnouncement.style.display = 'none';
if (companyInput.value.trim().length >= 2) companyInput.classList.add('valid');
if (usersInput.value) usersInput.classList.add('valid');
updateSubmitButton();
