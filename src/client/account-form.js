import { t as tr } from '../i18n/index.js'
import { esc } from './expansion.js'

// Password managers can remember a form's identity across DOM replacements.
// Render only the selected form and keep its credential IDs and names distinct.
export function accountForm(login, last, rules) {
  const account = `type="text" autocomplete="username" autocapitalize="off" autocorrect="off"
    spellcheck="false" maxlength="16" minlength="3" required value="${esc(last || '')}"`
  const password = 'type="password" minlength="12" maxlength="128" required'
  const feedback = `${rules}<div class="notice" role="alert"></div>`

  if (login) {
    return `<form id="loginForm" name="login" method="post" autocomplete="on" aria-label="${tr('entry.signIn')}" hidden>
      <label for="username">${tr('entry.accountName')}
        <input id="username" name="username" ${account}></label>
      <label for="current-password">${tr('entry.password')}
        <input id="current-password" name="password" autocomplete="current-password" ${password}></label>
      <small>${tr('entry.signInWithYourFirstMage')} ${tr('entry.separateProgress')}</small>
      ${feedback}
      <button type="submit" class="primary">${tr('entry.signInAndPlay')}</button>
      <button type="submit" class="framed" id="chooseCharacters">${tr('entry.yourCharacters')}</button>
      <button type="button" class="separate" data-do="recovery">${tr('entry.recovery')}</button>
    </form>`
  }

  return `<form id="accountForm" name="register" method="post" autocomplete="on" aria-label="${tr('entry.createAccount')}" hidden>
    <label for="accountName">${tr('entry.mageName')}
      <input id="accountName" name="registration-username" ${account} placeholder="${tr('entry.316Characters')}"></label>
    <label for="pass">${tr('entry.newPassword')}
      <input id="pass" name="new-password" autocomplete="new-password" ${password} placeholder="${tr('entry.12128Characters')}"></label>
    <label for="passAgain">${tr('entry.confirmPassword')}
      <input id="passAgain" name="confirm-password" autocomplete="new-password" type="password"
        maxlength="128" required placeholder="${tr('entry.repeatPassword')}"></label>
    <small>${tr('entry.yourFirstMageSPublicName')} ${tr('entry.separateProgress')}</small>
    ${feedback}
    <button type="submit" class="primary">${tr('entry.createEnter')}</button>
  </form>`
}
