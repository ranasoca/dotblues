// Don't remove -force from these because detection is VERY slow on low-end Android.
// https://github.com/formatjs/formatjs/issues/4463#issuecomment-2176070577
import '@formatjs/intl-locale/polyfill-force.js'
import '@formatjs/intl-pluralrules/polyfill-force.js'
import '@formatjs/intl-numberformat/polyfill-force.js'
import '@formatjs/intl-displaynames/polyfill-force.js'
import '@formatjs/intl-pluralrules/locale-data/en.js'
import '@formatjs/intl-numberformat/locale-data/en.js'
import '@formatjs/intl-displaynames/locale-data/en.js'

import {useEffect, useState} from 'react'
import {i18n} from '@lingui/core'
import {enUS as defaultLocale} from 'date-fns/locale/en-US'

import {sanitizeAppLanguageSetting} from '#/locale/helpers'
import {AppLanguage} from '#/locale/languages'
import {messages as messagesEn} from '#/locale/locales/en/messages'
import {useLanguagePrefs} from '#/state/preferences'

/**
 * English is the only bundled catalog. To add a language, add it to
 * `AppLanguage`, `lingui.config.ts` and `sanitizeAppLanguageSetting`, then
 * load its catalog, date-fns locale and formatjs locale data here.
 */
export function dynamicActivate(locale: AppLanguage) {
  i18n.loadAndActivate({locale, messages: messagesEn})
  return Promise.resolve(defaultLocale)
}

export function useLocaleLanguage() {
  const {appLanguage} = useLanguagePrefs()
  const [dateLocale, setDateLocale] = useState(defaultLocale)

  useEffect(() => {
    void dynamicActivate(sanitizeAppLanguageSetting(appLanguage)).then(
      locale => {
        setDateLocale(locale ?? defaultLocale)
      },
    )
  }, [appLanguage])

  return dateLocale
}
