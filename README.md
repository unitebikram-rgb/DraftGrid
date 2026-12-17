# DraftGrid

DraftGrid is a browser-based writing workspace for quick text transformations, local spelling suggestions, and text summaries. It includes sentence case, whitespace cleanup, find and replace, undo/redo, and import/export for text files.

## Development

Install dependencies and start the local Vite server:

```sh
npm install
npm start
```

## Checks and production build

```sh
npm test
npm run build
npm run preview
```

The production build is written to `dist/`. Configure your web host to serve `index.html` for client-side routes such as `/about`.

## Privacy

Text transformations and spelling checks run in the browser. Spelling suggestions use the English dictionary shipped with the app; text is not sent to an online correction service. Drafts are automatically saved to local storage on the current device. Uploaded files are read locally and downloads are generated in the browser. Clipboard actions are subject to browser permissions.
