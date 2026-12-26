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

/** Exposes abstraction over dictionary files allowing searches and lookups. */

import {
  KANA,
  KANA_TO_HIRAGANA_NORMALIZATION_MAP,
  PUNCTUATION,
  SKIPPABLE,
} from './character_info';
import { Config } from './configuration';

interface Deinflection {
  word: string;
  type: number;
  reason: string;
}
type DictData = {
  entry: string;
  reason?: string;
};

type DictEntryData = {
  data: DictData[];
  hasMore: boolean;
  index: number;
  matchLen: number;
};

interface DeinflectionRule {
  /** The conjugated ending which we are deinflecting from. */
  from: string;
  /** The original form we are deinflecting to. */
  to: string;
  /** An int mask representing the types of words this rule applies to. */
  typeMask: number;
  /** An index into the difReason array that describes this inflection. */
  reasonIndex: number;
}

/**
 * Deinflection rules grouped by their from length. This allows trying all rules
 * of a given length before trying shorter lengths.
 */
interface DeinflectionRuleGroup {
  fromLength: number;
  rules: DeinflectionRule[];
}

// Be careful of using directly due to object keys.
const defaultDictEntryData: DictEntryData = {
  data: [],
  hasMore: false,
  index: 0,
  matchLen: 0,
};

class RcxDict {
  private static instance: RcxDict;

  wordDict = '';
  wordIndex = '';
  difReasons: string[] = [];
  difRules: DeinflectionRuleGroup[] = [];
  config: Config;

  private constructor(config: Config) {
    this.config = config;
  }

  public static async create(config: Config) {
    if (!RcxDict.instance) {
      RcxDict.instance = new RcxDict(config);
      await RcxDict.instance.init();
    }
    return RcxDict.instance;
  }

  private static createDefaultDictEntry(): DictEntryData {
    // Use JSON parse round trip for deep copy of default data.
    return JSON.parse(JSON.stringify(defaultDictEntryData)) as DictEntryData;
  }

  async init() {
    const started = +new Date();

    await Promise.all([this.loadDictionaries(), this.loadDeinflectionData()]);

    const ended = +new Date();
    console.log('rcxDict main then in ' + (ended - started));
  }

  private async fileReadAsync(url: string): Promise<string> {
    const response = await fetch(url);
    if (response.ok) {
      return response.text();
    }
    console.error(`Failed to load ${url} due to status ${response.statusText}`);
    return '';
  }

  private async fileReadAsyncAsArray(url: string): Promise<string[]> {
    const file = await this.fileReadAsync(url);
    return file.split('\n').filter((line) => {
      return line && line.length > 0;
    });
  }

  //  Note: These are mostly flat text files; loaded as one continuous string to
  //  reduce memory use
  private async loadDictionaries(): Promise<void> {
    [this.wordDict, this.wordIndex] = await Promise.all([
      this.fileReadAsync(chrome.runtime.getURL('data/dict.dat')),
      this.fileReadAsync(chrome.runtime.getURL('data/dict.idx')),
    ]);
  }

  private async loadDeinflectionData() {
    const buffer = await this.fileReadAsyncAsArray(
      chrome.runtime.getURL('data/deinflect.dat')
    );
    let currentLength = -1;
    let group: DeinflectionRuleGroup = {
      fromLength: currentLength,
      rules: [],
    };
    // i = 1: skip header
    for (let i = 1; i < buffer.length; ++i) {
      const ruleOrReason = buffer[i].split('\t');
      if (ruleOrReason.length === 1) {
        this.difReasons.push(ruleOrReason[0]);
      } else if (ruleOrReason.length === 4) {
        const deinflectionRule: DeinflectionRule = {
          from: ruleOrReason[0],
          to: ruleOrReason[1],
          typeMask: parseInt(ruleOrReason[2]),
          reasonIndex: parseInt(ruleOrReason[3]),
        };
        if (currentLength !== deinflectionRule.from.length) {
          currentLength = deinflectionRule.from.length;
          group = { fromLength: currentLength, rules: [] };
          this.difRules.push(group);
        }
        group.rules.push(deinflectionRule);
      }
    }
  }

  private find(data: string, text: string): string | null {
    const textLength = text.length;
    let beginning = 0;
    let end = data.length - 1;
    while (beginning < end) {
      const middle = (beginning + end) / 2;
      const i = data.lastIndexOf('\n', middle) + 1;
      const mis = data.substr(i, textLength);
      if (text < mis) {
        end = i - 1;
      } else if (text > mis) {
        beginning = data.indexOf('\n', middle + 1) + 1;
      } else {
        return data.substring(i, data.indexOf('\n', middle + 1));
      }
    }
    return null;
  }

  // Make this private later.
  deinflect(word: string): Deinflection[] {
    const possibleDeinflections: Deinflection[] = [
      { word, type: 0xff, reason: '' },
    ];
    const have: Record<string, number> = {};
    have[word] = 0;

    let i;
    let j;
    let k;
    let o;

    i = 0;
    do {
      word = possibleDeinflections[i].word;
      const wordLen = word.length;
      const type = possibleDeinflections[i].type;

      for (j = 0; j < this.difRules.length; ++j) {
        const g = this.difRules[j];
        if (g.fromLength <= wordLen) {
          const end = word.substr(-g.fromLength);
          for (k = 0; k < g.rules.length; ++k) {
            const rule = g.rules[k];
            if (type & rule.typeMask && end === rule.from) {
              const newWord =
                word.substr(0, word.length - rule.from.length) + rule.to;
              if (newWord.length <= 0) {
                continue;
              }
              o = { word: word, type: 0xff, reason: '' } as Deinflection;
              if (have[newWord] !== undefined) {
                o = possibleDeinflections[have[newWord]];
                o.type |= rule.typeMask >> 8;

                continue;
              }
              have[newWord] = possibleDeinflections.length;
              if (possibleDeinflections[i].reason.length) {
                o.reason =
                  this.difReasons[rule.reasonIndex] +
                  ' &lt; ' +
                  possibleDeinflections[i].reason;
              } else {
                o.reason = this.difReasons[rule.reasonIndex];
              }
              o.type = rule.typeMask >> 8;
              o.word = newWord;
              possibleDeinflections.push(o);
            }
          }
        }
      }
    } while (++i < possibleDeinflections.length);

    return possibleDeinflections;
  }

  /**
   * Returns the given `inputText` with katakana and half width characters
   * converted to full-width hiragana and certain characters omitted ensuring
   * maximal compatibility with the dictionary.
   *
   * ヴ is not converted (for historical reasons). Because some characters are
   * skipped and some double byte characters are converted to single byte
   * characters, the `trueLengths` array is returned to map the true length of
   * the input text to the converted text. This is required so that highlighting
   * the text on the page works correctly.
   */
  private normalizeInputForLookup(inputText: string): {
    normalizedInput: string;
    trueLengths: number[];
  } {
    let result = '';
    const trueLengths: number[] = [];

    for (let i = 0; i < inputText.length; i++) {
      const currentChar = inputText.charAt(i);
      const currentCharCode = currentChar.charCodeAt(0);
      let isSemiVoiced = false;
      let isVoiced = false;
      const isHalfWidthKatakana =
        currentCharCode >= KANA.HW_KATAKANA_START &&
        currentCharCode <= KANA.HW_KATAKANA_END;

      let key = currentChar;
      if (Object.values(SKIPPABLE).includes(currentCharCode)) {
        continue;
      } else if (isHalfWidthKatakana) {
        const nextChar = inputText.charAt(i + 1);
        const nextCharCode = nextChar.charCodeAt(0);
        isSemiVoiced = nextCharCode === PUNCTUATION.SEMI_VOICED_MARK;
        isVoiced = nextCharCode === PUNCTUATION.VOICED_MARK;
        if (isSemiVoiced || isVoiced) {
          // In half-width katakana, voiced and semi-voiced characters are
          // represented as two characters. By combining them into one, we can
          // convert the double character into a single hiragana.
          key += nextChar;
          i++;
        }
      }

      const hiragana = KANA_TO_HIRAGANA_NORMALIZATION_MAP[key];
      result += hiragana !== undefined ? hiragana : currentChar;

      trueLengths[result.length] = i + 1;
    }
    return { normalizedInput: result, trueLengths };
  }

  public wordSearch(word: string, max?: number): DictEntryData | null {
    const entry = RcxDict.createDefaultDictEntry();
    const normalizationResult = this.normalizeInputForLookup(word);
    word = normalizationResult.normalizedInput;

    const dict = this.wordDict;
    const index = this.wordIndex;
    let maxTrim = this.config.maxDictEntries;
    const cache: { [key: string]: number[] } = {};
    const have = [];
    let count = 0;
    let maxLen = 0;

    if (max) {
      maxTrim = max;
    }

    entry.data = [];

    while (word.length > 0) {
      const showInf = count !== 0;
      const possibleDeinflections = this.deinflect(word);

      for (let i = 0; i < possibleDeinflections.length; i++) {
        const currentDeinflection = possibleDeinflections[i];

        let ix = cache[currentDeinflection.word];
        if (!ix) {
          const result = this.find(index, currentDeinflection.word + ',');
          if (!result) {
            cache[currentDeinflection.word] = [];
            continue;
          }
          // The first value in result is the word itself so skip it
          // and parse the remaining values at integers.
          ix = result
            .split(',')
            .slice(1)
            .map((offset) => parseInt(offset));
          cache[currentDeinflection.word] = ix;
        }

        for (let j = 0; j < ix.length; ++j) {
          const ofs = ix[j];
          if (have[ofs]) {
            continue;
          }

          const dentry = dict.substring(ofs, dict.indexOf('\n', ofs));
          let ok = true;
          if (i > 0) {
            // > 0 a de-inflected word

            // ex:
            // /(io) (v5r) to finish/to close/
            // /(v5r) to finish/to close/(P)/
            // /(aux-v,v1) to begin to/(P)/
            // /(adj-na,exp,int) thank you/many thanks/
            // /(adj-i) shrill/

            let w;
            const x = dentry.split(/[,()]/);
            const y = currentDeinflection.type;
            let z = x.length - 1;
            if (z > 10) {
              z = 10;
            }
            for (; z >= 0; --z) {
              w = x[z];
              if (y & 1 && w === 'v1') {
                break;
              }
              if (y & 4 && w === 'adj-i') {
                break;
              }
              if (y & 2 && w.substr(0, 2) === 'v5') {
                break;
              }
              if (y & 16 && w.substr(0, 3) === 'vs-') {
                break;
              }
              if (y & 8 && w === 'vk') {
                break;
              }
              if (y & 32 && w === 'cop') {
                break;
              }
            }
            ok = z !== -1;
          }
          if (ok) {
            if (count >= maxTrim) {
              entry.hasMore = true;
            }

            have[ofs] = 1;
            ++count;
            if (maxLen === 0) {
              maxLen = normalizationResult.trueLengths[word.length];
            }

            let reason: string | undefined;
            if (possibleDeinflections[i].reason) {
              if (showInf) {
                reason =
                  '&lt; ' + possibleDeinflections[i].reason + ' &lt; ' + word;
              } else {
                reason = '&lt; ' + possibleDeinflections[i].reason;
              }
            }

            entry.data.push({ entry: dentry, reason });
          }
        } // for j < ix.length
        if (count >= maxTrim) {
          break;
        }
      } // for i < trys.length
      if (count >= maxTrim) {
        break;
      }
      word = word.substr(0, word.length - 1);
    } // while word.length > 0

    if (entry.data.length === 0) {
      return null;
    }
    entry.matchLen = maxLen;
    return entry;
  }

  // TODO: Entry should be extracted as separate type.
  public makeHtml(entry: DictEntryData | null) {
    let e;
    let s;
    let t;
    let i;

    if (entry === null) {
      return '';
    }

    const b = [];

    s = t = '';

    let pK = '';
    let k = undefined;

    if (!entry.index) {
      entry.index = 0;
    }

    if (entry.index !== 0) {
      b.push('<span class="small-info">... (\'j\' for more)</span><br/>');
    }

    for (
      i = entry.index;
      i < Math.min(this.config.maxDictEntries + entry.index, entry.data.length);
      ++i
    ) {
      e = entry.data[i].entry.match(/^(.+?)\s+(?:\[(.*?)\])?\s*\/(.+)\//);
      if (!e) {
        continue;
      }

      /*
        e[1] = kanji/kana
        e[2] = kana
        e[3] = definition
      */

      if (s !== e[3]) {
        b.push(t);
        pK = k = '';
      } else {
        k = t.length ? '<br/>' : '';
      }

      if (e[2]) {
        if (pK === e[1]) {
          k = '\u3001 <span class="w-kana">' + e[2] + '</span>';
        } else {
          k +=
            '<span class="w-kanji">' +
            e[1] +
            '</span> &#32; <span class="w-kana">' +
            e[2] +
            '</span>';
        }
        pK = e[1];
      } else {
        k += '<span class="w-kana">' + e[1] + '</span>';
        pK = '';
      }
      b.push(k);

      if (entry.data[i].reason) {
        b.push(' <span class="w-conj">(' + entry.data[i].reason + ')</span>');
      }

      s = e[3];
      t = s.replace(/\//g, '; ');

      if (!this.config.onlyreading) {
        t = '<br/><span class="w-def">' + t + '</span><br/>';
      } else {
        t = '<br/>';
      }
    }
    b.push(t);
    if (
      entry.hasMore &&
      entry.index < entry.data.length - this.config.maxDictEntries
    ) {
      b.push('<span class="small-info">... (\'k\' for more)</span><br/>');
    }

    return b.join('');
  }
}

export { RcxDict };
export type { DictEntryData };
