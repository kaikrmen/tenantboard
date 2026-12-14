import { switchLanguage, useLanguage, useWords } from '../language.js';
import { languages, type Language } from '../words.js';

/** A neon plate with both names. Only the language that is on has current. */
export function LanguageSwitch() {
  const current = useLanguage();
  const words = useWords();
  return (
    <div className="languages" role="group" aria-label={words.language}>
      {(Object.keys(languages) as Language[]).map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-pressed={language === current}
          onClick={() => void switchLanguage(language)}
        >
          {languages[language].name}
        </button>
      ))}
    </div>
  );
}
