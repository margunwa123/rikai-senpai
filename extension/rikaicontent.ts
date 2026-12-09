/*

  Rikaikun
  Copyright (C) 2010 Erek Speed
  http://code.google.com/p/rikaikun/

  ---

  Originally based on Rikaichan 1.07
  by Jonathan Zarate
  http://www.polarcloud.com/

  ---

  Originally based on RikaiXUL 0.4 by Todd Rudick
  http://www.rikai.com/
  http://rikaixul.mozdev.org/

  ---

  This program is free software; you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation; either version 2 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program; if not, write to the Free Software
  Foundation, Inc., 51 Franklin St, Fifth Floor, Boston, MA  02110-1301  USA

  ---

  Please do not change or remove any of the copyrights or links to web pages
  when modifying any of the files. - Jon

*/

import { Config } from './configuration';
import { DictEntryData } from './data';

type TextField = HTMLTextAreaElement | HTMLInputElement;
type SelectionSource = TextField | ShadowRoot | undefined;
type ChromeShadowRoot = ShadowRoot & Pick<Document, 'getSelection'>;

type PageSelection = {
  source: SelectionSource;
  text: string;
  startNode: Node;
  endNode: Node;
  start: number;
  end: number;
  bounds: Range | TextField;
};

const japaneseText =
  /[\p{Script_Extensions=Han}\p{Script_Extensions=Hiragana}\p{Script_Extensions=Katakana}]/u;
// The upstream hover reader also sent at most 13 UTF-16 code units.
const maxLookupLength = 13;

function readSelection(source: SelectionSource): PageSelection | null {
  if (
    source instanceof HTMLInputElement ||
    source instanceof HTMLTextAreaElement
  ) {
    const { selectionStart: start, selectionEnd: end } = source;
    if (start === null || end === null || start === end) {
      return null;
    }
    return {
      source,
      text: source.value.slice(start, end),
      startNode: source,
      endNode: source,
      start,
      end,
      bounds: source,
    };
  }

  // Chrome exposes the range inside an open shadow root via its own selection.
  const selection = source
    ? (source as ChromeShadowRoot).getSelection()
    : window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) {
    return null;
  }
  const range = selection.getRangeAt(0);
  return {
    source,
    text: selection.toString(),
    startNode: range.startContainer,
    endNode: range.endContainer,
    start: range.startOffset,
    end: range.endOffset,
    bounds: range.cloneRange(),
  };
}

function sameSelection(a: PageSelection | null, b: PageSelection | null) {
  return (
    a === b ||
    (a !== null &&
      b !== null &&
      a.startNode === b.startNode &&
      a.endNode === b.endNode &&
      a.start === b.start &&
      a.end === b.end &&
      a.text === b.text)
  );
}

class RcxContent {
  private config?: Config;
  private gesture?: { source: SelectionSource; before: PageSelection | null };
  private selection: PageSelection | null = null;
  private revision = 0;
  private entry?: DictEntryData;
  private popupHost?: HTMLDivElement;
  private popup?: HTMLDivElement;
  private anchor?: Range | TextField;
  private altView = 0;
  private zoom = 0;
  private offsetY = 0;

  enableTab(config: Config) {
    if (!this.config) {
      window.addEventListener('mousedown', this.onMouseDown, true);
      window.addEventListener('mouseup', this.onMouseUp, true);
      window.addEventListener('keydown', this.onKeyDown, true);
      window.addEventListener('blur', this.onFrameBlur);
      window.addEventListener('resize', this.onViewportChange);
      window.addEventListener('scroll', this.onViewportChange, true);
      document.addEventListener(
        'selectionchange',
        this.onSelectionChange,
        true
      );
      document.addEventListener('select', this.onSelectionChange, true);
    }
    if (this.config?.popupLocation !== config.popupLocation) {
      this.altView = config.popupLocation;
    }
    this.config = { ...config };
    if (this.popup && this.anchor) {
      this.popup.dataset.theme = config.popupcolor;
      this.positionPopup();
    }
  }

  disableTab() {
    window.removeEventListener('mousedown', this.onMouseDown, true);
    window.removeEventListener('mouseup', this.onMouseUp, true);
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('blur', this.onFrameBlur);
    window.removeEventListener('resize', this.onViewportChange);
    window.removeEventListener('scroll', this.onViewportChange, true);
    document.removeEventListener(
      'selectionchange',
      this.onSelectionChange,
      true
    );
    document.removeEventListener('select', this.onSelectionChange, true);
    this.dismiss();
    this.config = undefined;
    this.gesture = undefined;
    this.zoom = 0;
    this.popupHost?.remove();
    this.popupHost = undefined;
    this.popup = undefined;
  }

  private insidePopup(event: Event) {
    return this.popupHost && event.composedPath().includes(this.popupHost);
  }

  private onMouseDown = (event: MouseEvent) => {
    this.gesture = undefined;
    if (this.insidePopup(event)) {
      // Starting a native selection inside the popup would replace the page's
      // selection. The Copy button copies definitions without moving it.
      if (event.button === 0) {
        event.preventDefault();
      }
      return;
    }

    this.dismiss();
    if (event.button !== 0) {
      return;
    }
    const target = event.composedPath()[0];
    if (
      target instanceof HTMLInputElement &&
      !['text', 'search'].includes(target.type)
    ) {
      return;
    }
    const root = target instanceof Node ? target.getRootNode() : undefined;
    const source =
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLInputElement
        ? target
        : root instanceof ShadowRoot
          ? root
          : undefined;
    this.gesture = { source, before: readSelection(source) };
  };

  private onMouseUp = (event: MouseEvent) => {
    if (event.button !== 0) {
      return;
    }
    const gesture = this.gesture;
    this.gesture = undefined;
    if (!gesture) {
      return;
    }

    const selection = readSelection(gesture.source);
    if (!selection) {
      return;
    }
    if (sameSelection(selection, gesture.before)) {
      // A double-click can deliberately reselect an already highlighted word.
      const target = event.composedPath()[0];
      if (
        event.detail !== 2 ||
        !(target instanceof Node) ||
        !target.contains(selection.startNode)
      ) {
        return;
      }
    }
    const text = this.lookupText(selection);
    if (!japaneseText.test(text)) {
      return;
    }

    this.selection = selection;
    this.search(event.shiftKey ? '1' : '2', true);
  };

  private lookupText(selection: PageSelection) {
    return selection.text.replace(/^[ \t\n]+/, '').slice(0, maxLookupLength);
  }

  private onSelectionChange = () => {
    if (
      this.selection &&
      !sameSelection(this.selection, readSelection(this.selection.source))
    ) {
      this.dismiss();
    }
  };

  private onFrameBlur = () => {
    this.gesture = undefined;
    this.dismiss();
  };

  private onViewportChange = () => {
    if (this.anchor && this.popup?.style.display === '') {
      this.positionPopup();
    }
  };

  private dismiss() {
    this.revision++;
    this.selection = null;
    this.entry = undefined;
    this.anchor = undefined;
    this.offsetY = 0;
    if (this.popup) {
      this.popup.style.display = 'none';
      this.popup.replaceChildren();
    }
  }

  private isCurrent(revision: number) {
    return (
      this.config &&
      revision === this.revision &&
      this.selection &&
      sameSelection(this.selection, readSelection(this.selection.source))
    );
  }

  private search(dictOption: string, readAloud = false) {
    if (!this.selection) {
      return;
    }
    const text = this.lookupText(this.selection);
    const revision = ++this.revision;
    chrome.runtime.sendMessage(
      { type: 'xsearch', text, dictOption },
      (entry?: DictEntryData | null) => {
        if (chrome.runtime.lastError || !this.isCurrent(revision)) {
          return;
        }
        if (entry) {
          this.renderEntry(entry, readAloud ? text : undefined);
        } else {
          this.dismiss();
        }
      }
    );
  }

  private renderEntry(entry: DictEntryData, pronunciationText?: string) {
    const revision = ++this.revision;
    chrome.runtime.sendMessage({ type: 'makehtml', entry }, (html?: string) => {
      if (chrome.runtime.lastError || !html || !this.isCurrent(revision)) {
        return;
      }
      this.entry = entry;
      this.showPopup(html, this.selection!.bounds);
      if (pronunciationText && this.config?.ttsEnabled) {
        void chrome.runtime.sendMessage({
          type: 'playTTS',
          text: pronunciationText.slice(0, entry.matchLen || 1),
        });
      }
    });
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (
      event.key === 'Escape' &&
      (this.selection || this.popup?.style.display === '')
    ) {
      this.dismiss();
      event.preventDefault();
      return;
    }
    const entry = this.entry;
    const config = this.config;
    if (
      !entry ||
      !config ||
      this.popup?.style.display !== '' ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      (config.disablekeys && event.key !== 'Shift') ||
      (this.insidePopup(event) && ['Enter', ' '].includes(event.key))
    ) {
      return;
    }

    switch (event.key) {
      case 'Shift':
      case 'Enter':
        if (!event.repeat) {
          this.search('3');
        }
        break;
      case 'j':
      case 'k': {
        const lastPage = entry.data.length - config.maxDictEntries;
        if (lastPage > 0) {
          const change = event.key === 'k' ? 1 : -1;
          const index =
            ((entry.index ?? 0) + change + lastPage + 1) % (lastPage + 1);
          this.renderEntry({ ...entry, index });
        }
        break;
      }
      case 'a':
        this.altView = (this.altView + 1) % 3;
        this.positionPopup();
        break;
      case 'z':
        this.zoom = (this.zoom + 1) % 4;
        this.positionPopup();
        break;
      case 'y':
        this.altView = 0;
        this.offsetY += 20;
        this.positionPopup();
        break;
      case 'c':
        this.copyEntry();
        break;
      case 'd': {
        const revision = this.revision;
        chrome.runtime.sendMessage({ type: 'switchOnlyReading' }, () => {
          if (!chrome.runtime.lastError && this.isCurrent(revision)) {
            this.renderEntry(entry);
          }
        });
        break;
      }
      default:
        return;
    }
    event.preventDefault();
  };

  private copyEntry() {
    if (!this.entry) {
      return;
    }
    const button = this.popup?.querySelector('button');
    chrome.runtime.sendMessage(
      { type: 'copyToClip', entry: [this.entry] },
      (copied?: boolean) => {
        const failed = chrome.runtime.lastError || !copied;
        if (button?.isConnected) {
          button.textContent = failed ? 'Copy failed' : 'Copied';
        }
      }
    );
  }

  showPopup(text: string, anchor?: Range | TextField) {
    if (!this.config || (!anchor && this.selection)) {
      return;
    }
    if (!this.popup) {
      const host = document.createElement('div');
      host.id = 'rikaichan-window';
      host.lang = 'ja';
      host.style.setProperty('all', 'revert', 'important');
      host.style.setProperty('position', 'fixed', 'important');
      host.style.setProperty('inset', '0', 'important');
      host.style.setProperty('pointer-events', 'none', 'important');
      host.style.setProperty('z-index', '99992', 'important');
      const shadow = host.attachShadow({ mode: 'open' });
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = chrome.runtime.getURL('css/popup.css');
      css.addEventListener('load', () => {
        if (this.popupHost === host && this.popup?.style.display === '') {
          this.positionPopup();
        }
      });
      this.popup = document.createElement('div');
      this.popup.id = 'rikaikun-shadow';
      this.popup.style.pointerEvents = 'auto';
      shadow.append(css, this.popup);
      this.popupHost = host;
      document.documentElement.append(host);
    }

    this.anchor = anchor;
    this.popup.dataset.theme = this.config.popupcolor;
    this.popup.style.display = '';
    this.popup.innerHTML = text;
    if (anchor) {
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.lang = 'en';
      copy.textContent = 'Copy';
      copy.addEventListener('click', () => this.copyEntry());
      this.popup.append(copy);
    }
    this.positionPopup();
  }

  private positionPopup() {
    const popup = this.popup;
    if (!popup) {
      return;
    }
    const anchor = this.anchor?.getBoundingClientRect();
    const gap = 6;
    const scale = 1 + this.zoom / 2;
    popup.style.position = 'absolute';
    popup.style.transformOrigin = 'top left';
    popup.style.transform = this.zoom ? `scale(${scale})` : '';
    popup.style.maxWidth = `${Math.max(100, Math.min(600, (window.innerWidth - 2 * gap) / scale - 10))}px`;
    popup.style.left = '0';
    popup.style.top = '0';
    const width = popup.offsetWidth * scale;
    const height = popup.offsetHeight * scale;
    let left = gap;
    let top = gap;
    if (anchor && this.altView === 2) {
      left = window.innerWidth - width - gap;
      top = window.innerHeight - height - gap;
    } else if (anchor && this.altView === 0) {
      left = Math.min(anchor.left, window.innerWidth - width - gap);
      const below = anchor.bottom + gap + this.offsetY;
      const above = anchor.top - height - gap + this.offsetY;
      top = below + height <= window.innerHeight || above < 0 ? below : above;
    }
    popup.style.left = `${Math.max(gap, left)}px`;
    popup.style.top = `${Math.max(gap, top)}px`;
  }
}

const rcxContent = new RcxContent();

chrome.runtime.onMessage.addListener((request) => {
  switch (request.type) {
    case 'enable':
      rcxContent.enableTab(request.config);
      break;
    case 'disable':
      rcxContent.disableTab();
      break;
    case 'showPopup':
      rcxContent.showPopup(request.text);
      break;
    default:
  }
});

// If the extension is already enabled, register the listeners on this page.
void chrome.runtime.sendMessage({ type: 'enable?' });

export { RcxContent as TestOnlyRcxContent };
