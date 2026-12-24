'use strict';

const ADMIN_USER_ID = '0f8da9f5-6540-4835-983e-0a5547efe17e';
const supabaseClient = window.mosqueSupabase;
const loginView = document.getElementById('loginView');
const dashboardView = document.getElementById('dashboardView');
const loginForm = document.getElementById('loginForm');
const loginButton = document.getElementById('loginButton');
const loginButtonLabel = loginButton.querySelector('.button-label');
const loginMessage = document.getElementById('loginMessage');
const passwordInput = document.getElementById('password');
const passwordToggle = document.getElementById('passwordToggle');
const logoutButton = document.getElementById('logoutButton');
const dashboardMessage = document.getElementById('dashboardMessage');
const welcomeMessage = document.getElementById('welcomeMessage');
const iqamahForm = document.getElementById('iqamahForm');
const saveIqamahButton = document.getElementById('saveIqamahButton');
const saveIqamahButtonLabel = saveIqamahButton.querySelector('.button-label');
const updatedAt = document.getElementById('updatedAt');
const IQAMAH_FIELDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

let activeUserId = null;
let accessDenied = false;
let rejectingUnauthorisedUser = false;
let iqamahLoadGeneration = 0;
let iqamahSettingsLoaded = false;
let isSavingIqamah = false;
let originalIqamahValues = null;

function setRoute(isDashboard) {
  const hash = isDashboard ? '#dashboard' : '';
  if (window.location.hash !== hash) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
  }
}

function showLogin(message = '') {
  loginView.hidden = false;
  dashboardView.hidden = true;
  loginMessage.textContent = message;
  setDashboardMessage('');
  setRoute(false);
}

function showDashboard() {
  loginView.hidden = true;
  dashboardView.hidden = false;
  setDashboardMessage('');
  welcomeMessage.textContent = 'Welcome to the mosque administration area.';
  setRoute(true);
}

function setDashboardMessage(message, isSuccess = false) {
  dashboardMessage.textContent = message;
  dashboardMessage.classList.toggle('is-success', isSuccess);
}

function setIqamahFieldsDisabled(isDisabled) {
  for (const field of IQAMAH_FIELDS) {
    iqamahForm.elements[field].disabled = isDisabled;
  }
}

function setIqamahSaving(isSaving) {
  isSavingIqamah = isSaving;
  updateIqamahSaveButton();
  saveIqamahButton.classList.toggle('is-loading', isSaving);
  saveIqamahButton.setAttribute('aria-busy', String(isSaving));
  saveIqamahButtonLabel.textContent = isSaving ? 'Saving…' : 'Save changes';
  setIqamahFieldsDisabled(isSaving || !iqamahSettingsLoaded);
}

function normalizeTimeValue(value) {
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) {
    return null;
  }
  return value.slice(0, 5);
}

function getIqamahValues() {
  return Object.fromEntries(IQAMAH_FIELDS.map((field) => [
    field,
    iqamahForm.elements[field].value,
  ]));
}

function getInvalidIqamahField(values) {
  return IQAMAH_FIELDS.find((field) => (
    !values[field]
    || !iqamahForm.elements[field].validity.valid
    || normalizeTimeValue(values[field]) === null
  ));
}

function hasIqamahChanges(values = getIqamahValues()) {
  return Boolean(
    iqamahSettingsLoaded
    && originalIqamahValues
    && !getInvalidIqamahField(values)
    && IQAMAH_FIELDS.some((field) => (
      normalizeTimeValue(values[field]) !== originalIqamahValues[field]
    )),
  );
}

function updateIqamahSaveButton() {
  saveIqamahButton.disabled = isSavingIqamah || !hasIqamahChanges();
}

function normalizeDatabaseTime(value, prayer) {
  if (typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)) {
    throw new Error(`Supabase returned an invalid time for ${prayer}.`);
  }
  return value.slice(0, 5);
}

function populateIqamahSettings(settings) {
  for (const field of IQAMAH_FIELDS) {
    iqamahForm.elements[field].value = normalizeDatabaseTime(settings[field], field);
  }
  originalIqamahValues = getIqamahValues();

  if (typeof settings.updated_at === 'string' && settings.updated_at.trim()) {
    const updatedDate = new Date(settings.updated_at);
    if (Number.isNaN(updatedDate.getTime())) {
      updatedAt.removeAttribute('datetime');
      updatedAt.textContent = 'Not available';
    } else {
      updatedAt.dateTime = settings.updated_at;
      updatedAt.textContent = updatedDate.toLocaleString(undefined, {
        timeZone: 'Africa/Lagos',
      });
    }
  } else {
    updatedAt.removeAttribute('datetime');
    updatedAt.textContent = 'Not available';
  }
}

async function loadIqamahSettings() {
  const generation = ++iqamahLoadGeneration;
  iqamahSettingsLoaded = false;
  originalIqamahValues = null;
  setIqamahSaving(false);
  for (const field of IQAMAH_FIELDS) {
    iqamahForm.elements[field].value = '';
  }
  updatedAt.textContent = 'Loading…';
  updatedAt.removeAttribute('datetime');
  setDashboardMessage('Loading saved Iqamah times…');

  if (!supabaseClient) {
    setDashboardMessage('The database service is unavailable. Please try again later.');
    return;
  }

  try {
    const { data, error } = await supabaseClient
      .from('iqamah_settings')
      .select('fajr, dhuhr, asr, maghrib, isha, updated_at')
      .eq('id', 1)
      .maybeSingle();

    if (generation !== iqamahLoadGeneration || activeUserId !== ADMIN_USER_ID) {
      return;
    }
    if (error) {
      throw error;
    }
    if (!data) {
      console.error('No Iqamah settings row was found for id = 1.');
      setDashboardMessage('The Iqamah settings row (id = 1) is missing.');
      updatedAt.textContent = 'Not available';
      return;
    }

    populateIqamahSettings(data);
    iqamahSettingsLoaded = true;
    setIqamahSaving(false);
    setDashboardMessage('');
  } catch (error) {
    if (generation !== iqamahLoadGeneration) {
      return;
    }
    console.error('Unable to load Iqamah settings from Supabase.', error);
    setDashboardMessage('Unable to load Iqamah times. Check your connection and database access, then refresh the dashboard.');
    updatedAt.textContent = 'Not available';
  }
}

async function verifyAdministratorSession() {
  const { data, error } = await supabaseClient.auth.getUser();
  if (error) {
    throw error;
  }
  if (!data.user) {
    activeUserId = null;
    showLogin('Your administrator session has expired. Please sign in again.');
    return false;
  }
  if (data.user.id !== ADMIN_USER_ID) {
    await handleSession({ user: data.user });
    return false;
  }
  return activeUserId === ADMIN_USER_ID;
}

function setLoginLoading(isLoading) {
  loginButton.disabled = isLoading;
  loginButton.classList.toggle('is-loading', isLoading);
  loginButton.setAttribute('aria-busy', String(isLoading));
  loginButtonLabel.textContent = isLoading ? 'Signing in…' : 'Sign in';
}

function getLoginErrorMessage(error) {
  const message = typeof error?.message === 'string' ? error.message.toLowerCase() : '';
  if (
    error?.status === 400
    || message.includes('invalid login credentials')
    || message.includes('invalid credentials')
  ) {
    return 'The email address or password is incorrect.';
  }
  if (
    error?.status === 0
    || message.includes('failed to fetch')
    || message.includes('network')
    || message.includes('timeout')
  ) {
    return 'Unable to connect to the sign-in service. Check your connection and try again.';
  }
  return 'Sign-in could not be completed. Please try again.';
}

async function handleSession(session) {
  const user = session?.user;
  if (!user) {
    iqamahLoadGeneration += 1;
    iqamahSettingsLoaded = false;
    originalIqamahValues = null;
    setIqamahSaving(false);
    if (activeUserId) {
      activeUserId = null;
      showLogin();
    } else if (!accessDenied && !loginMessage.textContent) {
      showLogin();
    }
    return;
  }

  if (user.id !== ADMIN_USER_ID) {
    iqamahLoadGeneration += 1;
    iqamahSettingsLoaded = false;
    originalIqamahValues = null;
    setIqamahSaving(false);
    activeUserId = null;
    accessDenied = true;
    showLogin('Access denied. This account is not authorised to use the administrator dashboard.');

    if (!rejectingUnauthorisedUser) {
      rejectingUnauthorisedUser = true;
      try {
        const { error } = await supabaseClient.auth.signOut();
        if (error) {
          throw error;
        }
      } catch (error) {
        loginMessage.textContent = 'Access denied. This account could not be signed out automatically; please sign out and contact the site administrator.';
        console.error('Unable to sign out an unauthorised Supabase user.', error);
      } finally {
        rejectingUnauthorisedUser = false;
      }
    }
    return;
  }

  const isNewAuthorizedSession = activeUserId !== user.id;
  accessDenied = false;
  activeUserId = user.id;
  showDashboard();
  if (isNewAuthorizedSession) {
    void loadIqamahSettings();
  }
}

iqamahForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isSavingIqamah || !iqamahSettingsLoaded || !originalIqamahValues) {
    return;
  }

  const values = getIqamahValues();
  const invalidField = getInvalidIqamahField(values);
  if (invalidField) {
    setDashboardMessage('Enter a valid time for all five prayers before saving.');
    iqamahForm.elements[invalidField].reportValidity();
    return;
  }
  if (!hasIqamahChanges(values)) {
    updateIqamahSaveButton();
    return;
  }

  setIqamahSaving(true);
  setDashboardMessage('');
  try {
    if (!supabaseClient) {
      throw new Error('The database service is unavailable.');
    }

    const isAuthorized = await verifyAdministratorSession();
    if (!isAuthorized) {
      return;
    }

    const valuesToSave = getIqamahValues();
    const invalidFieldToSave = getInvalidIqamahField(valuesToSave);
    if (invalidFieldToSave) {
      setDashboardMessage('Enter a valid time for all five prayers before saving.');
      iqamahForm.elements[invalidFieldToSave].reportValidity();
      return;
    }
    if (!hasIqamahChanges(valuesToSave)) {
      return;
    }

    const { data, error } = await supabaseClient
      .from('iqamah_settings')
      .update(valuesToSave)
      .eq('id', 1)
      .select('fajr, dhuhr, asr, maghrib, isha, updated_at')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      console.error('Supabase did not return an updated Iqamah settings row for id = 1.');
      setDashboardMessage('No Iqamah settings row was updated (id = 1). No changes were confirmed.');
      return;
    }

    populateIqamahSettings(data);
    setDashboardMessage('Iqamah times saved successfully.', true);
  } catch (error) {
    console.error('Unable to save Iqamah settings to Supabase.', error);
    setDashboardMessage('Unable to save Iqamah times. Check your connection and database permissions, then try again.');
  } finally {
    setIqamahSaving(false);
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginMessage.textContent = '';
  accessDenied = false;
  setLoginLoading(true);

  if (!supabaseClient) {
    loginMessage.textContent = 'The sign-in service is unavailable. Please try again later.';
    setLoginLoading(false);
    return;
  }

  const formData = new FormData(loginForm);
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: String(formData.get('email')).trim(),
      password: String(formData.get('password')),
    });

    if (error) {
      loginMessage.textContent = getLoginErrorMessage(error);
      return;
    }

    await handleSession(data.session);
    passwordInput.value = '';
  } catch (error) {
    loginMessage.textContent = getLoginErrorMessage(error);
    console.error('Unable to sign in to the administrator dashboard.', error);
  } finally {
    setLoginLoading(false);
  }
});

passwordToggle.addEventListener('click', () => {
  const showPassword = passwordInput.type === 'password';
  passwordInput.type = showPassword ? 'text' : 'password';
  passwordToggle.textContent = showPassword ? 'Hide' : 'Show';
  passwordToggle.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
  passwordToggle.setAttribute('aria-pressed', String(showPassword));
});

logoutButton.addEventListener('click', async () => {
  if (!supabaseClient) {
    setDashboardMessage('The sign-out service is unavailable. Please try again later.');
    return;
  }

  logoutButton.disabled = true;
  setDashboardMessage('');
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      setDashboardMessage('Unable to log out. Please try again.');
      console.error('Unable to sign out of the administrator dashboard.', error);
      return;
    }

    activeUserId = null;
    passwordInput.value = '';
    showLogin('You have been logged out.');
  } catch (error) {
    setDashboardMessage('Unable to log out. Check your connection and try again.');
    console.error('Unable to sign out of the administrator dashboard.', error);
  } finally {
    logoutButton.disabled = false;
  }
});

for (const field of IQAMAH_FIELDS) {
  iqamahForm.elements[field].addEventListener('input', updateIqamahSaveButton);
  iqamahForm.elements[field].addEventListener('change', updateIqamahSaveButton);
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    window.setTimeout(() => {
      void handleSession(session);
    }, 0);
  });

  supabaseClient.auth.getSession()
    .then(({ data, error }) => {
      if (error) {
        showLogin('Unable to check your sign-in session. Please refresh the page and try again.');
        console.error('Unable to check the administrator session.', error);
        return;
      }
      return handleSession(data.session);
    })
    .catch((error) => {
      showLogin('Unable to connect to the sign-in service. Check your connection and try again.');
      console.error('Unable to check the administrator session.', error);
    });
} else {
  showLogin('The sign-in service is unavailable. Please try again later.');
}
