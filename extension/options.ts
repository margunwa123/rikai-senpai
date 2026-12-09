import 'lit-toast/lit-toast.js';

import { css, html, LitElement, TemplateResult } from 'lit';
import { until } from 'lit/directives/until.js';

import { Config, configPromise } from './configuration';

type OptionEvent = {
  target: HTMLInputElement;
  __update: Partial<Config>;
};

class OptionsForm extends LitElement {
  private content: Promise<TemplateResult> = this.fetchAndRender();

  override render() {
    return html`${until(this.content)}<lit-toast></lit-toast>`;
  }

  private updateKanjiInfo(
    previousKanjiInfo: Config['kanjiInfo'],
    event: OptionEvent
  ) {
    event.__update = { kanjiInfo: previousKanjiInfo };
    event.__update.kanjiInfo!.find(
      (info) => info.code === event.target.value
    )!.shouldDisplay = event.target.checked;
  }

  private async fetchAndRender() {
    const options = await configPromise;
    const { enabled } = await chrome.storage.local.get({ enabled: false });

    return html`
      <main id="rikaikun-options">
        <h1>Rikaisenpai Settings</h1>
        <p>Drag over or double-click Japanese text to look it up offline.</p>
        <label>
          <input
            id="lookup-enabled"
            type="checkbox"
            .checked=${enabled}
            @change=${this.toggleLookup}
          />
          Enable selection lookup
        </label>
        <form
          id="optform"
          name="optform"
          @change=${(event: OptionEvent) => {
            if (event.__update) {
              chrome.storage.sync.set(event.__update, () => {
                this.showToast(
                  chrome.runtime.lastError ? 'Could not save setting' : 'Saved'
                );
              });
            }
          }}
        >
          <div id="options">
            <section id="gencon">
              <h2>Lookup &amp; popup</h2>
              <p>
                Popup color:
                <select
                  class="inputfield"
                  @change=${(event: OptionEvent) =>
                    (event.__update = { popupcolor: event.target.value })}
                >
                  <option
                    value="blue"
                    ?selected=${options.popupcolor === 'blue'}
                  >
                    Blue
                  </option>
                  <option
                    value="lightblue"
                    ?selected=${options.popupcolor === 'lightblue'}
                  >
                    Light Blue
                  </option>
                  <option
                    value="black"
                    ?selected=${options.popupcolor === 'black'}
                  >
                    Black
                  </option>
                  <option
                    value="yellow"
                    ?selected=${options.popupcolor === 'yellow'}
                  >
                    Yellow
                  </option>
                </select>
                <br />
                Default popup location:
                <select
                  class="inputfield"
                  .selectedIndex=${options.popupLocation}
                  @change=${(event: OptionEvent) =>
                    (event.__update = {
                      popupLocation: parseInt(event.target.value),
                    })}
                >
                  <option value="0">Near the selected text</option>
                  <option value="1">Top Left</option>
                  <option value="2">Bottom Right</option>
                </select>
                <br />
                <input
                  type="checkbox"
                  ?checked=${options.outlineOkurigana}
                  @change=${(event: OptionEvent) =>
                    (event.__update = {
                      outlineOkurigana: event.target.checked,
                    })}
                />
                Highlight okurigana
                <br />
                <input
                  type="checkbox"
                  ?checked=${options.onlyreading}
                  @change=${(event: OptionEvent) =>
                    (event.__update = { onlyreading: event.target.checked })}
                />
                Hide definitions and show only reading
                <br />
                <input
                  type="checkbox"
                  ?checked=${options.minihelp}
                  @change=${(event: OptionEvent) =>
                    (event.__update = { minihelp: event.target.checked })}
                />
                Show mini help
              </p>
            </section>
            <details id="keycon">
              <summary>Keyboard shortcuts</summary>
              <strong>Keys when popup is visible</strong><br /><br />
              <table>
                <tr>
                  <td>A</td>
                  <td>Alternate popup location</td>
                </tr>
                <tr>
                  <td>Y</td>
                  <td>Move popup location down</td>
                </tr>
                <tr>
                  <td>Z</td>
                  <td>Zoom popup</td>
                </tr>
                <tr>
                  <td>C</td>
                  <td>Copy to clipboard</td>
                </tr>
                <tr>
                  <td>D</td>
                  <td>Hide/show definitions</td>
                </tr>
                <tr>
                  <td>Shift/Enter&nbsp;&nbsp;</td>
                  <td>Switch dictionaries</td>
                </tr>
                <tr>
                  <td>J</td>
                  <td>Scroll back definitions</td>
                </tr>
                <tr>
                  <td>K</td>
                  <td>Scroll forward definitions</td>
                </tr>
                <tr>
                  <td>Esc</td>
                  <td>Close the popup</td>
                </tr>
              </table>
              <br />
              <input
                type="checkbox"
                ?checked=${options.disablekeys}
                @change=${(event: OptionEvent) =>
                  (event.__update = { disablekeys: event.target.checked })}
              />
              Disable optional shortcuts
            </details>
            <details id="kanjicon">
              <summary>Kanji dictionary</summary>
              <p>
                <strong>Displayed information:</strong><br /><br />
                <input
                  type="checkbox"
                  ?checked=${options.kanjicomponents}
                  @change=${(event: OptionEvent) =>
                    (event.__update = {
                      kanjicomponents: event.target.checked,
                    })}
                />
                Kanji Components
                <br />
                ${options.kanjiInfo.map((component) => {
                  return html`
                    <input
                      type="checkbox"
                      value=${component.code}
                      ?checked=${component.shouldDisplay}
                      @change=${(event: OptionEvent) =>
                        this.updateKanjiInfo(options.kanjiInfo, event)}
                    />
                    ${component.name}
                    <br />
                  `;
                })}
              </p>
            </details>
            <details id="clipcon">
              <summary>Copy format</summary>
              <table>
                <tr>
                  <td>Line ending:</td>
                  <td>
                    <select
                      @change=${(event: OptionEvent) =>
                        (event.__update = { lineEnding: event.target.value })}
                    >
                      <option value="n" ?selected=${options.lineEnding === 'n'}>
                        Unix (\\n)
                      </option>
                      <option
                        value="rn"
                        ?selected=${options.lineEnding === 'rn'}
                      >
                        Windows (\\r\\n)
                      </option>
                      <option value="r" ?selected=${options.lineEnding === 'r'}>
                        Mac (\\r)
                      </option>
                    </select>
                  </td>
                </tr>
                <tr>
                  <td>Field separator:</td>
                  <td>
                    <select
                      @change=${(event: OptionEvent) =>
                        (event.__update = {
                          copySeparator: event.target.value,
                        })}
                    >
                      <option
                        value="tab"
                        ?selected=${options.copySeparator === 'tab'}
                      >
                        Tab
                      </option>
                      <option
                        value="comma"
                        ?selected=${options.copySeparator === 'comma'}
                      >
                        Comma
                      </option>
                      <option
                        value="space"
                        ?selected=${options.copySeparator === 'space'}
                      >
                        Space
                      </option>
                    </select>
                  </td>
                </tr>
                <tr>
                  <td>Maximum entries:</td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      value=${options.maxClipCopyEntries}
                      @change=${(event: OptionEvent) =>
                        (event.__update = {
                          maxClipCopyEntries: event.target.valueAsNumber,
                        })}
                    />
                  </td>
                </tr>
              </table>
            </details>
            <details id="tts">
              <summary>Text-to-speech</summary>
              <input
                type="checkbox"
                ?checked=${options.ttsEnabled}
                @change=${(event: OptionEvent) =>
                  (event.__update = { ttsEnabled: event.target.checked })}
              />
              Enabled
            </details>
          </div>
        </form>
      </main>
    `;
  }

  static override styles = css`
    #rikaikun-options {
      font:
        1rem/1.6 system-ui,
        sans-serif;
      margin: 2rem auto;
      max-width: 42rem;
      padding: 0 1rem;
    }

    h1 {
      margin-bottom: 0;
    }

    h2 {
      font-size: 1.2rem;
    }

    table {
      border-spacing: 5px;
    }

    #gencon,
    details {
      border-top: 1px solid #aaa;
      margin-top: 1rem;
      padding-top: 0.5rem;
    }

    summary {
      cursor: pointer;
      font-weight: 600;
    }

    select,
    input {
      font: inherit;
    }
  `;

  override connectedCallback() {
    super.connectedCallback();
    chrome.storage.onChanged.addListener(this.updateLookupCheckbox);
  }

  override disconnectedCallback() {
    chrome.storage.onChanged.removeListener(this.updateLookupCheckbox);
    super.disconnectedCallback();
  }

  private updateLookupCheckbox = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string
  ) => {
    const checkbox =
      this.shadowRoot?.querySelector<HTMLInputElement>('#lookup-enabled');
    if (area === 'local' && changes.enabled && checkbox) {
      checkbox.checked = changes.enabled.newValue === true;
    }
  };

  private toggleLookup = (event: Event) => {
    const checkbox = event.target as HTMLInputElement;
    const enabled = checkbox.checked;
    checkbox.disabled = true;
    chrome.runtime.sendMessage(
      { type: 'setEnabled', enabled },
      (saved?: boolean) => {
        checkbox.disabled = false;
        if (chrome.runtime.lastError || saved !== enabled) {
          checkbox.checked = !enabled;
          this.showToast('Could not change lookup setting');
          return;
        }
        this.showToast();
      }
    );
  };

  private showToast(message = 'Saved') {
    void this.shadowRoot!.querySelector('lit-toast')!.show(message, 2500);
  }
}

customElements.define('options-form', OptionsForm);

// TODO(https://github.com/Victor-Bernabe/lit-toast/issues/2):
// Remove this if the component supports types directly.
interface LitToast extends Element {
  show(text: string, duration: number): Promise<void>;
}
declare global {
  interface HTMLElementTagNameMap {
    'lit-toast': LitToast;
  }
}
