# Third-party notices

Vellum is licensed under the GNU General Public License v3.0 or later. It includes the open-source software below, all of it in this folder. Each part keeps its own license; all of them can be used in a GPL-3.0 project.

| Component | Version | License | Source |
| --- | --- | --- | --- |
| kokoro-js | 1.2.1 | Apache-2.0 | https://github.com/hexgrad/kokoro |
| Transformers.js (@huggingface/transformers) | 3.8.1 | Apache-2.0 | https://github.com/huggingface/transformers.js |
| phonemizer | 1.2.1 | Apache-2.0 | https://github.com/xenova/phonemizer |
| eSpeak NG (compiled into phonemizer) | | GPL-3.0-or-later | https://github.com/espeak-ng/espeak-ng |
| ONNX Runtime Web (onnxruntime-web) | 1.22.0-dev.20250409 | MIT | https://github.com/microsoft/onnxruntime |

`kokoro.bundle.js` holds the first four, bundled from their npm packages. It is the same file as in the [Wren extension](https://github.com/mahmad100/wren), where it was built. The build script isn't published yet; the source code of each part is at the links above. `ort/` is copied unchanged from the onnxruntime-web package.

Used, but not included:

- **Kokoro-82M**, the model for the live AI voices (Apache-2.0, https://huggingface.co/hexgrad/Kokoro-82M). It is downloaded from Hugging Face the first time a live voice is used.
- **Qwen3-TTS 1.7B VoiceDesign** (Apache-2.0, https://huggingface.co/Qwen), which made the recordings in `voices/`.

The font in `assets/` has its own license, `assets/rye-OFL.txt`. For the pictures, see Credits in the README.

## kokoro-js

Copyright hexgrad. Licensed under the Apache License, Version 2.0 ([Apache-2.0.txt](Apache-2.0.txt)).

## Transformers.js

Copyright Hugging Face. Licensed under the Apache License, Version 2.0 ([Apache-2.0.txt](Apache-2.0.txt)).

## phonemizer

Copyright Xenova. Licensed under the Apache License, Version 2.0 ([Apache-2.0.txt](Apache-2.0.txt)).

## eSpeak NG

Copyright Jonathan Duddington, Reece H. Dunn, and the eSpeak NG contributors. Licensed under the GNU General Public License v3.0 or later ([GPL-3.0.txt](GPL-3.0.txt)). It is included in phonemizer as a WebAssembly build; its source code is at https://github.com/espeak-ng/espeak-ng.

## ONNX Runtime Web

```
MIT License

Copyright (c) Microsoft Corporation. All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
