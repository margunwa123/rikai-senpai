/**
 * RikaiSenpai Search: a Ctrl+K overlay that instantly searches the offline
 * dictionary from any web page.
 *
 * This is its own content script (see manifest.json) and must stay
 * self-contained: content scripts are classic scripts so it can't import
 * runtime values from other modules.
 */

const hostId = 'rikaisenpai-search-host';
// Dictionary lookups are local so there is no need to debounce, but a long
// paste shouldn't walk the whole index.
const maxQueryLength = 30;
const unreachableMessage =
  'Could not reach the Rikaisenpai dictionary. Reload the extension in chrome://extensions, then refresh this page.';

const styles = `
  :host {
    all: initial;
  }
  #panel {
    backdrop-filter: blur(12px);
    background: rgba(0, 0, 0, 0.7);
    box-shadow: -8px 0 32px rgba(0, 0, 0, 0.35);
    box-sizing: border-box;
    color: #fff;
    display: flex;
    flex-direction: column;
    font: normal 14px/1.5 sans-serif;
    gap: 16px;
    height: 100vh;
    padding: 24px 20px;
    position: fixed;
    right: 0;
    top: 0;
    width: min(420px, 100vw);
    -webkit-backdrop-filter: blur(12px);
  }
  #query {
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.3);
    border-radius: 8px;
    box-sizing: border-box;
    color: #fff;
    font: inherit;
    font-size: 16px;
    outline: none;
    padding: 12px 14px;
    width: 100%;
  }
  #query:focus {
    border-color: #fff;
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.25);
  }
  #query::placeholder {
    color: rgba(255, 255, 255, 0.6);
  }
  #results {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 12px;
    overflow-y: auto;
    padding-right: 4px;
  }
  .result {
    background: rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    padding: 10px 14px;
  }
  .message {
    color: rgba(255, 255, 255, 0.7);
    padding: 4px 2px;
  }
  .w-kanji {
    font-size: 20px;
    margin-right: 0.5em;
  }
  .w-kana {
    color: rgba(255, 255, 255, 0.85);
    font-size: 16px;
  }
  .w-conj {
    color: rgba(255, 255, 255, 0.6);
    font-size: 12px;
  }
  .w-def {
    color: rgba(255, 255, 255, 0.8);
    font-size: 13px;
  }
`;

class RikaiSenpaiSearch {
  private host?: HTMLDivElement;
  private input?: HTMLInputElement;
  private results?: HTMLDivElement;
  private previouslyFocused?: HTMLElement;
  private requestId = 0;

  get isOpen() {
    return this.host !== undefined;
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keypress', this.stopOverlayKeys, true);
    window.addEventListener('keyup', this.stopOverlayKeys, true);
  }

  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  open() {
    if (this.host) {
      return;
    }
    const active = document.activeElement;
    this.previouslyFocused =
      active instanceof HTMLElement && active !== document.body
        ? active
        : undefined;

    const host = document.createElement('div');
    host.id = hostId;
    host.lang = 'ja';
    host.style.setProperty('all', 'initial', 'important');
    host.style.setProperty('z-index', '2147483647', 'important');
    host.style.setProperty('position', 'fixed', 'important');
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = styles;

    const panel = document.createElement('div');
    panel.id = 'panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'RikaiSenpai Search');

    const input = document.createElement('input');
    input.id = 'query';
    input.type = 'search';
    input.placeholder = 'RikaiSenpai Search';
    input.setAttribute('aria-label', 'RikaiSenpai Search');
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.addEventListener('input', this.onInput);

    const results = document.createElement('div');
    results.id = 'results';
    results.setAttribute('aria-live', 'polite');

    panel.append(input, results);
    shadow.append(style, panel);
    document.documentElement.append(host);

    this.host = host;
    this.input = input;
    this.results = results;
    input.focus();
  }

  close() {
    this.requestId++;
    this.host?.remove();
    this.host = undefined;
    this.input = undefined;
    this.results = undefined;
    const previous = this.previouslyFocused;
    this.previouslyFocused = undefined;
    if (previous?.isConnected) {
      previous.focus({ preventScroll: true });
    }
  }

  /** Hands keyboard focus back to the page, leaving the overlay open. */
  private returnFocusToPage() {
    this.input?.blur();
    const previous = this.previouslyFocused;
    this.previouslyFocused = undefined;
    if (previous?.isConnected) {
      previous.focus({ preventScroll: true });
    }
  }

  private fromOverlay(event: Event) {
    return this.host !== undefined && event.composedPath().includes(this.host);
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (
      event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      !event.metaKey &&
      event.key.toLowerCase() === 'k'
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        this.toggle();
      }
      return;
    }
    if (!this.fromOverlay(event)) {
      return;
    }

    // Keep typing from triggering page shortcuts (or rikaikun's own keys).
    event.stopPropagation();
    // Enter or Escape while an IME is composing only confirms or cancels the
    // composition.
    if (event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.returnFocusToPage();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  };

  private stopOverlayKeys = (event: KeyboardEvent) => {
    if (this.fromOverlay(event)) {
      event.stopPropagation();
    }
  };

  private onInput = () => {
    const query = this.input?.value.trim().slice(0, maxQueryLength) ?? '';
    const requestId = ++this.requestId;
    if (query === '') {
      this.results?.replaceChildren();
      return;
    }
    try {
      chrome.runtime.sendMessage(
        { type: 'searchWords', text: query },
        (response?: { results: string[] } | null) => {
          if (requestId !== this.requestId || !this.results) {
            return;
          }
          if (chrome.runtime.lastError || !response) {
            this.showMessage(unreachableMessage);
            return;
          }
          this.render(response.results);
        }
      );
    } catch {
      // Thrown when the extension was reloaded and this page still has the
      // old content script.
      this.showMessage(unreachableMessage);
    }
  };

  private showMessage(text: string) {
    const message = document.createElement('div');
    message.className = 'message';
    message.textContent = text;
    this.results?.replaceChildren(message);
  }

  private render(results: string[]) {
    if (!this.results) {
      return;
    }
    if (results.length === 0) {
      this.showMessage('No results');
      return;
    }
    this.results.replaceChildren(
      ...results.map((html) => {
        const result = document.createElement('div');
        result.className = 'result';
        // HTML comes from the extension's own bundled dictionary.
        result.innerHTML = html;
        return result;
      })
    );
  }
}

const searchOverlay = new RikaiSenpaiSearch();
// The content script runs in every frame; only the top frame hosts the overlay.
if (window === window.top) {
  searchOverlay.attach();
}

export { searchOverlay as TestOnlySearchOverlay };
