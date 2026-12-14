import {useEffect, useState} from 'react'
import {i18n, type Messages} from '@lingui/core'
import {enUS as defaultLocale} from 'date-fns/locale/en-US'

import {sanitizeAppLanguageSetting} from '#/locale/helpers'
import {AppLanguage} from '#/locale/languages'
import {useLanguagePrefs} from '#/state/preferences'

/**
 * English is the only bundled catalog. To add a language, add it to
 * `AppLanguage`, `lingui.config.ts` and `sanitizeAppLanguageSetting`, then
 * load its catalog and date-fns locale here.
 */
export async function dynamicActivate(locale: AppLanguage) {
  const messages: Messages = await import(`./locales/en/messages`).then(
    m => m.messages,
  )

  i18n.load(locale, messages)
  i18n.activate(locale)

  return defaultLocale
}

export function useLocaleLanguage() {
  const {appLanguage} = useLanguagePrefs()
  const [dateLocale, setDateLocale] = useState(defaultLocale)

  useEffect(() => {
    const sanitizedLanguage = sanitizeAppLanguageSetting(appLanguage)

    document.documentElement.lang = sanitizedLanguage
    void dynamicActivate(sanitizedLanguage).then(locale => {
      setDateLocale(locale)
    })
  }, [appLanguage])

  return dateLocale
}
