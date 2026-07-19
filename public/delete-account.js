/* FeedWink — self-service account deletion.
   Same-origin calls to the REST API. No external deps.

   Flow:
     1. POST /api/auth/signin  -> verifies identity, returns a JWT
     2. DELETE /api/auth/me    -> permanently deletes the account + all data
*/
(function () {
  'use strict';

  var token = null;

  var stepSignin = document.getElementById('step-signin');
  var stepConfirm = document.getElementById('step-confirm');
  var stepDone = document.getElementById('step-done');

  var signinForm = document.getElementById('signin-form');
  var signinBtn = document.getElementById('signin-btn');
  var signinAlert = document.getElementById('signin-alert');

  var confirmForm = document.getElementById('confirm-form');
  var confirmText = document.getElementById('confirm-text');
  var deleteBtn = document.getElementById('delete-btn');
  var confirmAlert = document.getElementById('confirm-alert');
  var confirmEmail = document.getElementById('confirm-email');

  function showAlert(el, message, type) {
    el.textContent = message;
    el.className = 'da-alert is-' + type;
  }
  function clearAlert(el) {
    el.textContent = '';
    el.className = 'da-alert';
  }
  function goToStep(el) {
    [stepSignin, stepConfirm, stepDone].forEach(function (s) { s.hidden = true; });
    el.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* -------------------------- Step 1: sign in --------------------------- */
  signinForm.addEventListener('submit', function (e) {
    e.preventDefault();
    clearAlert(signinAlert);

    var email = document.getElementById('email').value.trim();
    var password = document.getElementById('password').value;

    if (!email || !password) {
      showAlert(signinAlert, 'Please enter your email and password.', 'error');
      return;
    }

    signinBtn.disabled = true;
    signinBtn.textContent = 'Verifying…';

    fetch('/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    })
      .then(function (res) {
        return res.json().then(function (body) { return { ok: res.ok, body: body }; });
      })
      .then(function (r) {
        if (!r.ok || !r.body || !r.body.token) {
          var msg = (r.body && r.body.error) || 'Invalid email or password. Please try again.';
          showAlert(signinAlert, msg, 'error');
          return;
        }
        token = r.body.token;
        if (r.body.user && r.body.user.email) {
          confirmEmail.textContent = r.body.user.email;
        } else {
          confirmEmail.textContent = email;
        }
        goToStep(stepConfirm);
      })
      .catch(function () {
        showAlert(signinAlert, 'Something went wrong. Please check your connection and try again.', 'error');
      })
      .finally(function () {
        signinBtn.disabled = false;
        signinBtn.textContent = 'Continue';
      });
  });

  /* ------------------- Step 2: type-to-confirm gate --------------------- */
  confirmText.addEventListener('input', function () {
    deleteBtn.disabled = confirmText.value.trim().toUpperCase() !== 'DELETE';
  });

  /* -------------------- Step 2: perform deletion ------------------------ */
  confirmForm.addEventListener('submit', function (e) {
    e.preventDefault();
    clearAlert(confirmAlert);

    if (confirmText.value.trim().toUpperCase() !== 'DELETE') {
      showAlert(confirmAlert, 'Please type DELETE to confirm.', 'error');
      return;
    }
    if (!token) {
      showAlert(confirmAlert, 'Your session expired. Please sign in again.', 'error');
      goToStep(stepSignin);
      return;
    }

    deleteBtn.disabled = true;
    deleteBtn.textContent = 'Deleting…';

    fetch('/api/auth/me', {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + token }
    })
      .then(function (res) {
        return res.json().then(function (body) { return { ok: res.ok, body: body }; })
          .catch(function () { return { ok: res.ok, body: null }; });
      })
      .then(function (r) {
        if (!r.ok) {
          var msg = (r.body && r.body.error) || 'We could not delete your account. Please try again.';
          showAlert(confirmAlert, msg, 'error');
          deleteBtn.disabled = false;
          deleteBtn.textContent = 'Permanently delete my account';
          return;
        }
        token = null;
        goToStep(stepDone);
      })
      .catch(function () {
        showAlert(confirmAlert, 'Something went wrong. Please check your connection and try again.', 'error');
        deleteBtn.disabled = false;
        deleteBtn.textContent = 'Permanently delete my account';
      });
  });
})();
