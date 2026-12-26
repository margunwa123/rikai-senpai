# Rikaisenpai <!-- omit in toc -->

[![Code Style: Prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat)](https://github.com/prettier/prettier)
[![License GPL-3.0](https://img.shields.io/github/license/melink14/rikaikun?style=flat)](https://github.com/melink14/rikaikun/blob/main/LICENSE)
[![Standard Readme Compliant](https://img.shields.io/badge/standard--readme-OK-green.svg?style=flat)](https://github.com/RichardLitt/standard-readme)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-yellow.svg?style=flat)](https://conventionalcommits.org)

Rikaisenpai is a fork of [Rikaikun](https://github.com/melink14/rikaikun) for Chrome. Select Japanese text to see its reading and English definitions. The dictionaries are bundled, so lookup works offline.

## Table of Contents <!-- omit in toc -->

- [Install](#install)
- [Usage](#usage)
  - [RikaiSenpai Search](#rikaisenpai-search)
  - [Keyboard Shortcuts](#keyboard-shortcuts)
- [Lookup behavior and limitations](#lookup-behavior-and-limitations)
- [Tests](#tests)
- [Background](#background)
- [Credits](#credits)
- [Contributing](#contributing)
- [License](#license)

## Install

1. From this checkout, with Node.js 22 or newer, run:

   ```sh
   CI=true npm ci
   npm run build
   ```

2. In Chrome 109 or newer, open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select this checkout’s `dist/` directory.
4. Reload any pages you had open before installing the extension.

## Usage

1. Click the **理** toolbar icon to enable Rikaisenpai.
2. Drag across Japanese text and release the mouse, or double-click a Japanese word. Try `日本語` or `食べました`.
3. Click outside, clear the selection, or press Escape to close the popup.

### RikaiSenpai Search

Press **Ctrl+K** on any page to open a search panel on the right side of the window. Type Japanese (kanji, hiragana or katakana) and matching dictionary entries appear as you type. Press **Enter** to give focus back to the page while keeping the panel open, then **Ctrl+K** again (or **Esc**) to close it. It works whether or not selection lookup is enabled.

### Keyboard Shortcuts

<!-- Generated with https://www.tablesgenerator.com/markdown_tables -->

| Key | Explanation                |
| --- | -------------------------- |
| A   | Alternate popup location   |
| Z   | Zoom popup                 |
| Y   | Move popup location down   |
| D   | Hide/show definitions      |
| J   | Scroll back definitions    |
| K   | Scroll forward definitions |
| Esc | Close the popup            |

## Lookup behavior and limitations

- Lookup uses Rikaikun’s original prefix matching, deinflection, dictionaries, and definition formatting. It starts at the beginning of the selection after leading spaces, tabs, or newlines, and considers up to 13 UTF-16 code units within the selection. Select the Japanese word itself if it follows English or another word.
- Mouse drag and double-click lookups work on selectable text on ordinary web pages, in open shadow roots, and in standard text fields and text areas. Chrome’s restricted pages, password fields, and apps that draw text on a canvas (such as Google Docs) are unsupported. Keyboard-only and touch selection do not trigger lookup.
- Chrome decides the boundaries of a double-click selection. Drag to choose an exact word or inflected form when those boundaries aren’t what you want.

## Tests

Run `npm run checktypes` and `npm run build` for a build check. On macOS, set the path to Chrome before running the test suite:

```sh
export RIKAIKUN_PUPPETEER_EXEC_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
npm test
```

The tests cover selection timing and input, popup interaction and dismissal, stale replies, the search panel, and dictionary behavior.

## Background

[Erek Speed (`@melink14`)](https://github.com/melink14) started Rikaikun in 2010 as a Chrome port of [Rikaichan](https://www.polarcloud.com/getrcx/), which was based on RikaiXUL. Rikaisenpai replaces the hover trigger with selection while retaining the upstream lookup engine, data, and popup.

## Credits

- [Jon Zarate](https://www.polarcloud.com/) for their work on [Rikaichan](https://www.polarcloud.com/getrcx/)
- [Todd Rudick](http://www.rikai.com) for their work on the original [RikaiXUL](http://rikaixul.mozdev.org)
- This extension uses [JMdict/EDICT](http://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) dictionary files. These files are the property of the [Electronic Dictionary Research and Development Group](http://www.edrdg.org/), and are used in conformance with the Group's [licence](http://www.edrdg.org/edrdg/licence.html).

## Contributing

Contribute by submitting pull requests, filing bug reports, requesting features and more!

See the [contributing file](CONTRIBUTING.md) for the full details!

Small note: If editing the README, please conform to the [standard-readme](https://github.com/RichardLitt/standard-readme) specification.

## License

[GPL-3.0 © 2020 Erek Speed](LICENSE)
