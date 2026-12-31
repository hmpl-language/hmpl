---
title: VS Code Extension
description: Official HMPL language support for Visual Studio Code
keywords: >-
  hmpl vscode extension, hmpl-language.hmpl-vscode, syntax highlighting,
  hmpl files, developer tooling
---

## Current extension

The current official extension is **HMPL**, published by `hmpl-language`. It provides language support for `.hmpl` files in Visual Studio Code.

[Install HMPL from the Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=hmpl-language.hmpl-vscode) · [View the source on GitHub](https://github.com/hmpl-language/vs-code-hmpl)

Marketplace extension ID: `hmpl-language.hmpl-vscode`.

## Features

- HTML syntax highlighting for `.hmpl` files
- Bracket matching and auto-closing for HTML-like tags
- Compatibility with VS Code themes that support HTML
- Custom file icons for `.hmpl` files

## Installation

1. Open the Extensions view in Visual Studio Code (`Ctrl+Shift+X` or `Cmd+Shift+X` on macOS).
2. Search for `hmpl-language.hmpl-vscode`, or install it directly from the Marketplace link above.
3. Open a file with the `.hmpl` extension to enable HMPL syntax highlighting.

## Usage

Create or open a `.hmpl` file and write HMPL templates with HTML syntax highlighting:

```hmpl
<template>
  <div>
    {{#request src="/api/getHTML"}}{{/request}}
  </div>
</template>
```

## Customization

To configure `.hmpl` files, add language-specific settings to `settings.json`:

```json
"[hmpl]": {
  "editor.tabSize": 2,
  "editor.autoClosingBrackets": "always"
}
```

## Previous extension

The former Marketplace extension [`hmpljs.hmpl`](https://marketplace.visualstudio.com/items?itemName=hmpljs.hmpl) is the legacy version and is no longer the current recommended extension. Use **HMPL** with ID `hmpl-language.hmpl-vscode` for new installations and updates.
