import { useState } from 'react';
import { t, type UiLang } from '../i18n/translations.js';

export function CopyButton(props: { text: string; lang: UiLang; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(props.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = props.text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button type="button" className="btn btn-sm" onClick={handleCopy}>
      {copied ? t(props.lang, 'copiedBtn') : props.label ?? t(props.lang, 'copyBtn')}
    </button>
  );
}
