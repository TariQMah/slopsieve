import { t } from '../lib/i18n';

const MARK = `
<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
  <path d="M3 4.5h18l-6.7 8.2v6.1l-4.6 2v-8.1L3 4.5Z" fill="#14150F"/>
  <circle cx="9" cy="7" r="1.1" fill="#C8F53F"/>
  <circle cx="14.5" cy="7" r="1.1" fill="#C8F53F"/>
</svg>`;

const STYLE = `
:host { all: initial; }
.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(430px, calc(100vw - 28px));
  box-sizing: border-box;
  padding: 9px 9px 9px 11px;
  background: #14150F;
  color: #F5F1E6;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.32);
  font: 500 13px/1.35 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  pointer-events: auto;
}
.toast[hidden] { display: none; }
.mark {
  width: 24px; height: 24px; flex: none;
  display: grid; place-items: center;
  border-radius: 7px;
  background: #C8F53F;
}
.text { flex: 1; min-width: 0; }
.btn {
  flex: none;
  border: 0;
  border-radius: 8px;
  padding: 6px 10px;
  font: inherit;
  font-weight: 650;
  cursor: pointer;
}
.btn:focus-visible { outline: 2px solid #C8F53F; outline-offset: 2px; }
.show { background: #C8F53F; color: #14150F; }
.show:hover { background: #D6FA62; }
.close {
  width: 26px; height: 26px; padding: 0;
  background: transparent; color: #B9BCAD;
  font-size: 18px; line-height: 1;
}
.close:hover { color: #F5F1E6; }
@media (prefers-reduced-motion: no-preference) {
  .toast { animation: ss-in 160ms ease-out; }
  @keyframes ss-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
}
`;

export interface SieveToastHandlers {
  onToggle: () => void;
  onClose: () => void;
}

export class SieveToast {
  readonly host: HTMLDivElement;
  private readonly root: ShadowRoot;
  private readonly toast: HTMLDivElement;
  private readonly text: HTMLSpanElement;
  private readonly toggle: HTMLButtonElement;
  private readonly close: HTMLButtonElement;

  constructor(handlers: SieveToastHandlers) {
    this.host = document.createElement('div');
    this.host.id = 'slopsieve-toast-host';
    this.host.setAttribute('data-slopsieve-ui', '1');
    this.host.style.cssText =
      'position:fixed;right:18px;bottom:18px;z-index:2147483647;pointer-events:none;';
    this.root = this.host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = STYLE;
    this.root.appendChild(style);

    this.toast = document.createElement('div');
    this.toast.className = 'toast';
    this.toast.setAttribute('role', 'status');
    this.toast.hidden = true;

    const mark = document.createElement('span');
    mark.className = 'mark';
    mark.innerHTML = MARK;

    this.text = document.createElement('span');
    this.text.className = 'text';

    this.toggle = document.createElement('button');
    this.toggle.type = 'button';
    this.toggle.className = 'btn show';
    this.toggle.addEventListener('click', handlers.onToggle);

    this.close = document.createElement('button');
    this.close.type = 'button';
    this.close.className = 'btn close';
    this.close.textContent = '×';
    this.close.setAttribute('aria-label', t('toastClose'));
    this.close.addEventListener('click', handlers.onClose);

    this.toast.append(mark, this.text, this.toggle, this.close);
    this.root.appendChild(this.toast);
    (document.documentElement || document.body).appendChild(this.host);
  }

  update(text: string, toggleLabel: string, visible: boolean, revealed: boolean): void {
    this.text.textContent = text;
    this.toggle.textContent = toggleLabel;
    this.toggle.setAttribute('aria-pressed', String(revealed));
    this.toast.hidden = !visible;
  }

  hide(): void {
    this.toast.hidden = true;
  }

  remove(): void {
    this.host.remove();
  }
}
