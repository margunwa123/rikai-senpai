# Rikaisenpai <!-- omit in toc -->

[![semantic-release: conventional](https://img.shields.io/badge/semantic--release-conventional-commits?logo=semantic-release)](https://github.com/semantic-release/semantic-release)
[![Code Style: Prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat)](https://github.com/prettier/prettier)
[![License GPL-3.0](https://img.shields.io/github/license/melink14/rikaikun?style=flat)](https://github.com/melink14/rikaikun/blob/main/LICENSE)
[![Standard Readme Compliant](https://img.shields.io/badge/standard--readme-OK-green.svg?style=flat)](https://github.com/RichardLitt/standard-readme)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-yellow.svg?style=flat)](https://conventionalcommits.org)
[![All Contributors](https://img.shields.io/github/all-contributors/melink14/rikaikun?color=orange)](#contributors)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.0-4baaaa.svg)](CODE_OF_CONDUCT.md)

Rikaisenpai is a fork of [Rikaikun](https://github.com/melink14/rikaikun) for Chrome. Select Japanese text to see its reading and English definitions. The dictionaries are bundled, so lookup works offline.

## Table of Contents <!-- omit in toc -->

- [Install](#install)
- [Usage](#usage)
  - [Settings](#settings)
  - [Keyboard Shortcuts](#keyboard-shortcuts)
- [Lookup behavior and limitations](#lookup-behavior-and-limitations)
- [Tests](#tests)
- [Background](#background)
- [Credits](#credits)
- [Contributing](#contributing)
  - [Contributors ✨](#contributors-)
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
3. Click **Copy** in the popup to copy entries while keeping the page text selected. Click outside, clear the selection, or press Escape to close the popup.

### Settings

Right-click the **理** toolbar icon and choose **Options** to open **Rikaisenpai Settings** in its own tab. You can enable or disable lookup, change popup placement and colors, show readings only, and configure shortcuts, copy formatting, kanji information, and optional speech.

### Keyboard Shortcuts

<!-- Generated with https://www.tablesgenerator.com/markdown_tables -->

| Key         | Explanation                |
| ----------- | -------------------------- |
| A           | Alternate popup location   |
| Z           | Zoom popup                 |
| Y           | Move popup location down   |
| C           | Copy to clipboard          |
| D           | Hide/show definitions      |
| Shift/Enter | Switch dictionaries        |
| J           | Scroll back definitions    |
| K           | Scroll forward definitions |
| Esc         | Close the popup            |

## Lookup behavior and limitations

- Lookup uses Rikaikun’s original prefix matching, deinflection, dictionaries, and definition formatting. It starts at the beginning of the selection after leading spaces, tabs, or newlines, and considers up to 13 UTF-16 code units within the selection. Select the Japanese word itself if it follows English or another word.
- Mouse drag and double-click lookups work on selectable text on ordinary web pages, in open shadow roots, and in standard text fields and text areas. Chrome’s restricted pages, password fields, and apps that draw text on a canvas (such as Google Docs) are unsupported. Keyboard-only and touch selection do not trigger lookup.
- Chrome decides the boundaries of a double-click selection. Drag to choose an exact word or inflected form when those boundaries aren’t what you want.

## Tests

Run `npm run checktypes` and `npm run build` for a build check. On macOS, set the path to Chrome before running the test suite:

```sh
export RIKAIKUN_PUPPETEER_EXEC_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
npm run test:update-baselines
npm test
```

The first test command prepares local screenshot baselines for your browser. The tests cover selection timing and input, popup interaction and dismissal, stale replies, and dictionary behavior.

## Background

[Erek Speed (`@melink14`)](https://github.com/melink14) started Rikaikun in 2010 as a Chrome port of [Rikaichan](https://www.polarcloud.com/getrcx/), which was based on RikaiXUL. Rikaisenpai replaces the hover trigger with selection while retaining the upstream lookup engine, data, and popup.

## Credits

- [Jon Zarate](https://www.polarcloud.com/) for their work on [Rikaichan](https://www.polarcloud.com/getrcx/)
- [Todd Rudick](http://www.rikai.com) for their work on the original [RikaiXUL](http://rikaixul.mozdev.org)
- This extension uses [JMdict/EDICT](http://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) and [KANJIDIC](http://www.edrdg.org/wiki/index.php/KANJIDIC_Project) dictionary files. These files are the property of the [Electronic Dictionary Research and Development Group](http://www.edrdg.org/), and are used in conformance with the Group's [licence](http://www.edrdg.org/edrdg/licence.html).

## Contributing

Contribute by submitting pull requests, filing bug reports, requesting features and more!

See the [contributing file](CONTRIBUTING.md) for the full details!

Small note: If editing the README, please conform to the [standard-readme](https://github.com/RichardLitt/standard-readme) specification.

### Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://qui.suis.je/"><img src="https://avatars2.githubusercontent.com/u/1272018?v=4?s=100" width="100px;" alt="Aaron Muir Hamilton"/><br /><sub><b>Aaron Muir Hamilton</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=xorgy" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://eiennohito.blogspot.com/"><img src="https://avatars1.githubusercontent.com/u/1021694?v=4?s=100" width="100px;" alt="Arseny Tolmachev"/><br /><sub><b>Arseny Tolmachev</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=eiennohito" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Baardman82"><img src="https://avatars.githubusercontent.com/u/82510978?v=4?s=100" width="100px;" alt="Baardman82"/><br /><sub><b>Baardman82</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/issues?q=author:Baardman82+label:bug" title="Bug Reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://www.bazz1.com/"><img src="https://avatars0.githubusercontent.com/u/2224787?v=4?s=100" width="100px;" alt="Bazz"/><br /><sub><b>Bazz</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=bazzinotti" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://birtles.wordpress.com/"><img src="https://avatars1.githubusercontent.com/u/1232595?v=4?s=100" width="100px;" alt="Brian Birtles"/><br /><sub><b>Brian Birtles</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=birtles" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://bruno-queiroz.vercel.app/"><img src="https://avatars.githubusercontent.com/u/122624016?v=4?s=100" width="100px;" alt="Bruno Queiroz"/><br /><sub><b>Bruno Queiroz</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=bruno-queiroz" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/bryanjenningz"><img src="https://avatars.githubusercontent.com/u/7637655?v=4?s=100" width="100px;" alt="Bryan Jennings"/><br /><sub><b>Bryan Jennings</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=bryanjenningz" title="Code">💻</a> <a href="https://github.com/melink14/rikaikun/issues?q=author:bryanjenningz+label:enhancement" title="Ideas & Planning">🤔</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/ChocoChopin"><img src="https://avatars1.githubusercontent.com/u/53260343?v=4?s=100" width="100px;" alt="ChocoChopin"/><br /><sub><b>ChocoChopin</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/issues?q=author:ChocoChopin+label:bug" title="Bug Reports">🐛</a> <a href="https://github.com/melink14/rikaikun/issues?q=author:ChocoChopin+label:enhancement" title="Ideas & Planning">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Dalyn-Boyd"><img src="https://avatars.githubusercontent.com/u/77029116?v=4?s=100" width="100px;" alt="Dalyn"/><br /><sub><b>Dalyn</b></sub></a><br /><a href="#a11y-Dalyn-Boyd" title="Accessibility">️️️️♿️</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://www.darrenlester.com/"><img src="https://avatars2.githubusercontent.com/u/19534488?v=4?s=100" width="100px;" alt="Darren Lester"/><br /><sub><b>Darren Lester</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=darren-lester" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://daviesodu.com/"><img src="https://avatars0.githubusercontent.com/u/11047321?v=4?s=100" width="100px;" alt="Davies Odu"/><br /><sub><b>Davies Odu</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=Davodu" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://erekspeed.com"><img src="https://avatars3.githubusercontent.com/u/1176550?v=4?s=100" width="100px;" alt="Erek Speed"/><br /><sub><b>Erek Speed</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=melink14" title="Code">💻</a> <a href="https://github.com/melink14/rikaikun/pulls?q=is%3Apr+reviewed-by%3Amelink14" title="Reviewed Pull Requests">👀</a> <a href="https://github.com/melink14/rikaikun/issues?q=author:melink14+label:bug" title="Bug Reports">🐛</a> <a href="#projectManagement-melink14" title="Project Management">📆</a> <a href="https://github.com/melink14/rikaikun/issues?q=author:melink14+label:enhancement" title="Ideas & Planning">🤔</a> <a href="https://github.com/melink14/rikaikun/commits?author=melink14" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.28%"><a href="http://games.greggman.com"><img src="https://avatars.githubusercontent.com/u/234804?v=4?s=100" width="100px;" alt="Greggman"/><br /><sub><b>Greggman</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/issues?q=author:greggman+label:bug" title="Bug Reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/JakeH"><img src="https://avatars1.githubusercontent.com/u/3156017?v=4?s=100" width="100px;" alt="Jake"/><br /><sub><b>Jake</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=JakeH" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Konstantin-Glukhov"><img src="https://avatars.githubusercontent.com/u/24302271?v=4?s=100" width="100px;" alt="Konstantin-Glukhov"/><br /><sub><b>Konstantin-Glukhov</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/issues?q=author:Konstantin-Glukhov+label:enhancement" title="Ideas & Planning">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/MayamaTakeshi"><img src="https://avatars3.githubusercontent.com/u/5127023?v=4?s=100" width="100px;" alt="MayamaTakeshi"/><br /><sub><b>MayamaTakeshi</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=MayamaTakeshi" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/maawisul"><img src="https://avatars.githubusercontent.com/u/83802443?v=4?s=100" width="100px;" alt="Muhammad Afham Awisul Islah"/><br /><sub><b>Muhammad Afham Awisul Islah</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=maawisul" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/SamDunlap"><img src="https://avatars.githubusercontent.com/u/59478617?v=4?s=100" width="100px;" alt="Samuel Dunlap"/><br /><sub><b>Samuel Dunlap</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=SamDunlap" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Stephie"><img src="https://avatars0.githubusercontent.com/u/325983?v=4?s=100" width="100px;" alt="Stephie"/><br /><sub><b>Stephie</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/pulls?q=is%3Apr+reviewed-by%3AStephie" title="Reviewed Pull Requests">👀</a> <a href="https://github.com/melink14/rikaikun/commits?author=Stephie" title="Code">💻</a> <a href="https://github.com/melink14/rikaikun/commits?author=Stephie" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/tobiowo"><img src="https://avatars3.githubusercontent.com/u/1762224?v=4?s=100" width="100px;" alt="Tobi Owoputi"/><br /><sub><b>Tobi Owoputi</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=tobiowo" title="Code">💻</a> <a href="https://github.com/melink14/rikaikun/issues?q=author:tobiowo+label:bug" title="Bug Reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/tora-pan"><img src="https://avatars.githubusercontent.com/u/81494248?v=4?s=100" width="100px;" alt="Travis Pandos"/><br /><sub><b>Travis Pandos</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=tora-pan" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/versusvoid"><img src="https://avatars0.githubusercontent.com/u/3686499?v=4?s=100" width="100px;" alt="Versus"/><br /><sub><b>Versus</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=versusvoid" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/vikohone"><img src="https://avatars2.githubusercontent.com/u/963718?v=4?s=100" width="100px;" alt="Ville Kohonen"/><br /><sub><b>Ville Kohonen</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=vikohone" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Vwing"><img src="https://avatars2.githubusercontent.com/u/9121881?v=4?s=100" width="100px;" alt="Vwing"/><br /><sub><b>Vwing</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=Vwing" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/YaSh8202"><img src="https://avatars.githubusercontent.com/u/91831606?v=4?s=100" width="100px;" alt="Yash Bajaj"/><br /><sub><b>Yash Bajaj</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=YaSh8202" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/deshaun93"><img src="https://avatars1.githubusercontent.com/u/11935435?v=4?s=100" width="100px;" alt="deshaun93"/><br /><sub><b>deshaun93</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/commits?author=deshaun93" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/ollkorrekt"><img src="https://avatars.githubusercontent.com/u/40447847?v=4?s=100" width="100px;" alt="ollkorrekt"/><br /><sub><b>ollkorrekt</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/issues?q=author:ollkorrekt+label:bug" title="Bug Reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/qkjosh"><img src="https://avatars.githubusercontent.com/u/14936049?v=4?s=100" width="100px;" alt="qkjosh"/><br /><sub><b>qkjosh</b></sub></a><br /><a href="https://github.com/melink14/rikaikun/issues?q=author:qkjosh+label:bug" title="Bug Reports">🐛</a> <a href="https://github.com/melink14/rikaikun/commits?author=qkjosh" title="Code">💻</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/sdcr"><img src="https://avatars3.githubusercontent.com/u/1684738?v=4?s=100" width="100px;" alt="sdcr"/><br /><sub><b>sdcr</b></sub></a><br /><a href="https://github.com/sdcr/heisig-kanjis" title="Data">🔣</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!

## License

[GPL-3.0 © 2020 Erek Speed](LICENSE)
