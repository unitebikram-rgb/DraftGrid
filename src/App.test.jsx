import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import App from './App';

beforeEach(() => {
  window.history.replaceState({}, '', import.meta.env.BASE_URL);
  window.localStorage.removeItem('draftgrid-draft');
});

test('capitalizes words in the text', () => {
  render(<App />);
  const textarea = screen.getByLabelText('Your text');
  fireEvent.change(textarea, { target: { value: 'hello WORLD' } });
  fireEvent.click(screen.getByRole('button', { name: 'Capitalize Words' }));
  expect(textarea).toHaveValue('Hello World');
  expect(screen.getByRole('alert')).toHaveTextContent('Words capitalized.');
});

test('converts case and clears the editor', () => {
  render(<App />);
  const textarea = screen.getByLabelText('Your text');
  fireEvent.change(textarea, { target: { value: 'Draft Grid' } });

  fireEvent.click(screen.getByRole('button', { name: 'Uppercase' }));
  expect(textarea).toHaveValue('DRAFT GRID');
  fireEvent.click(screen.getByRole('button', { name: 'Lowercase' }));
  expect(textarea).toHaveValue('draft grid');
  fireEvent.click(screen.getByRole('button', { name: 'Clear text' }));
  expect(textarea).toHaveValue('');
  expect(screen.getByRole('button', { name: 'Uppercase' })).toBeDisabled();
});

test('shows reading time in minutes and seconds', () => {
  render(<App />);
  const textarea = screen.getByLabelText('Your text');

  fireEvent.change(textarea, { target: { value: 'word' } });
  expect(screen.getByText('0 mins 1 sec')).toBeInTheDocument();

  fireEvent.change(textarea, {
    target: { value: Array(126).fill('word').join(' ') },
  });
  expect(screen.getByText('1 min 1 sec')).toBeInTheDocument();
});

test('shows an alert when the theme changes', () => {
  window.localStorage.removeItem('theme');
  render(<App />);
  const mobileThemeToggle = document.querySelector('.mobile-theme-toggle');
  const desktopThemeToggle = document.querySelector('.desktop-theme-toggle');
  expect(mobileThemeToggle.closest('dialog')).toBeNull();
  expect(desktopThemeToggle.closest('.desktop-nav-items')).not.toBeNull();
  expect(document.querySelector('.navbar-toggler')).toBeInTheDocument();

  fireEvent.click(mobileThemeToggle);
  expect(document.querySelector('.app')).toHaveClass('dark-mode');
  expect(desktopThemeToggle).toHaveAttribute(
    'aria-label',
    'Switch to light mode',
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Dark mode enabled.');
});

test('closes the mobile drawer after navigating and on Escape', () => {
  render(<App />);
  const menuButton = document.querySelector('.navbar-toggler');
  fireEvent.click(menuButton);

  const drawer = screen.getByRole('dialog', { name: 'Menu' });
  expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  expect(drawer.parentElement).toHaveClass('is-open');
  fireEvent.click(within(drawer).getByRole('link', { name: 'About' }));
  expect(
    screen.getByRole('heading', { name: 'Text work, without the clutter.' }),
  ).toBeInTheDocument();
  expect(drawer.parentElement).not.toHaveClass('is-open');
  expect(menuButton).toHaveAttribute('aria-expanded', 'false');

  fireEvent.click(menuButton);
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(drawer.parentElement).not.toHaveClass('is-open');
});

test('uses the bundled dictionary and lets users select spelling suggestions', async () => {
  const [aff, dic] = await Promise.all([
    readFile(resolve('public/dictionaries/en/index.aff'), 'utf8'),
    readFile(resolve('public/dictionaries/en/index.dic'), 'utf8'),
  ]);
  const originalFetch = global.fetch;
  global.fetch = vi.fn((url) =>
    Promise.resolve({
      ok: true,
      text: () =>
        Promise.resolve(url.endsWith('.aff') ? aff : dic),
    }),
  );

  try {
    render(<App />);
    const textarea = screen.getByLabelText('Your text');
    fireEvent.change(textarea, {
      target: { value: 'Ths is a sentnce with autocorect.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check Spelling' }));

    const thisSuggestion = await screen.findByRole('button', { name: 'This' });
    expect(textarea).toHaveValue('Ths is a sentnce with autocorect.');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Found 3 possible corrections. Review below.',
    );
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch.mock.calls[0][0]).toMatch(
      /\/dictionaries\/en\/index\.aff$/,
    );
    expect(global.fetch.mock.calls[1][0]).toMatch(
      /\/dictionaries\/en\/index\.dic$/,
    );

    fireEvent.click(thisSuggestion);
    fireEvent.click(screen.getByRole('button', { name: 'sentence' }));
    fireEvent.click(screen.getByRole('button', { name: 'autocorrect' }));
    expect(
      screen.getByText('This is a sentence with autocorrect.'),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Apply selected suggestions' }),
    );
    expect(textarea).toHaveValue('This is a sentence with autocorrect.');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Selected spelling suggestions applied.',
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test('converts to sentence case and removes extra spacing', () => {
  render(<App />);
  const textarea = screen.getByLabelText('Your text');
  fireEvent.change(textarea, {
    target: { value: 'hELLO  WORLD. NEXT SENTENCE!\n\nTHIRD LINE.' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sentence Case' }));
  expect(textarea).toHaveValue('Hello  world. Next sentence!\n\nThird line.');

  fireEvent.click(screen.getByRole('button', { name: 'Remove Extra Spaces' }));
  expect(textarea).toHaveValue('Hello world. Next sentence!\n\nThird line.');
});

test('replaces all matches and supports undo and redo', () => {
  render(<App />);
  const textarea = screen.getByLabelText('Your text');
  fireEvent.change(textarea, { target: { value: 'draft draft' } });
  fireEvent.change(screen.getByLabelText('Find'), {
    target: { value: 'draft' },
  });
  fireEvent.change(screen.getByLabelText('Replace with'), {
    target: { value: 'text' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Replace all' }));
  expect(textarea).toHaveValue('text text');

  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(textarea).toHaveValue('draft draft');
  fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
  expect(textarea).toHaveValue('text text');

  fireEvent.keyDown(textarea, { key: 'z', ctrlKey: true });
  expect(textarea).toHaveValue('draft draft');
  fireEvent.keyDown(textarea, { key: 'y', ctrlKey: true });
  expect(textarea).toHaveValue('text text');
});

test('restores a saved draft and reports detailed text counts', () => {
  window.localStorage.setItem(
    'draftgrid-draft',
    'First sentence. Second one!\nLine two.\n\nLast paragraph?',
  );
  render(<App />);

  expect(screen.getByLabelText('Your text')).toHaveValue(
    'First sentence. Second one!\nLine two.\n\nLast paragraph?',
  );
  expect(screen.getByText('Words').nextSibling).toHaveTextContent('8');
  expect(screen.getByText('Sentences').nextSibling).toHaveTextContent('4');
  expect(screen.getByText('Paragraphs').nextSibling).toHaveTextContent('2');
  expect(screen.getByText('Lines').nextSibling).toHaveTextContent('4');
});

test('opens a local text file and saves its contents as a draft', async () => {
  render(<App />);
  const file = new File(['Loaded from file'], 'notes.txt', {
    type: 'text/plain',
  });
  fireEvent.change(screen.getByLabelText('Open text file'), {
    target: { files: [file] },
  });

  expect(await screen.findByDisplayValue('Loaded from file')).toBeInTheDocument();
  expect(window.localStorage.getItem('draftgrid-draft')).toBe('Loaded from file');
});

test('copies and pastes text using the browser clipboard', async () => {
  const clipboardDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  );
  const clipboard = {
    readText: vi.fn().mockResolvedValue('Pasted draft'),
    writeText: vi.fn().mockResolvedValue(undefined),
  };
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: clipboard,
  });

  try {
    render(<App />);
    const textarea = screen.getByLabelText('Your text');
    fireEvent.change(textarea, { target: { value: 'Copied draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy text' }));
    expect(clipboard.writeText).toHaveBeenCalledWith('Copied draft');

    fireEvent.click(screen.getByRole('button', { name: 'Paste text' }));
    expect(await screen.findByDisplayValue('Pasted draft')).toBeInTheDocument();
    expect(clipboard.readText).toHaveBeenCalledOnce();
  } finally {
    if (clipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
    } else {
      delete navigator.clipboard;
    }
  }
});

test('focuses the editor and explains native paste when clipboard access is denied', async () => {
  const clipboardDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  );
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      readText: vi.fn().mockRejectedValue(new Error('Clipboard access denied')),
    },
  });

  try {
    render(<App />);
    const textarea = screen.getByLabelText('Your text');
    fireEvent.click(screen.getByRole('button', { name: 'Paste text' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Tap the text box, then use your device's Paste option.",
    );
    expect(textarea).toHaveFocus();
  } finally {
    if (clipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
    } else {
      delete navigator.clipboard;
    }
  }
});

test('explains native paste when the clipboard API is unavailable', async () => {
  const clipboardDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    'clipboard',
  );
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {},
  });

  try {
    render(<App />);
    const textarea = screen.getByLabelText('Your text');
    fireEvent.click(screen.getByRole('button', { name: 'Paste text' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Tap the text box, then use your device's Paste option.",
    );
    expect(textarea).toHaveFocus();
  } finally {
    if (clipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
    } else {
      delete navigator.clipboard;
    }
  }
});

test('downloads text as plain text and Markdown with matching filenames', () => {
  const createObjectURL = vi.fn(() => 'blob:draftgrid-test');
  const revokeObjectURL = vi.fn();
  const createDescriptor = Object.getOwnPropertyDescriptor(
    window.URL,
    'createObjectURL',
  );
  const revokeDescriptor = Object.getOwnPropertyDescriptor(
    window.URL,
    'revokeObjectURL',
  );
  Object.defineProperty(window.URL, 'createObjectURL', {
    configurable: true,
    value: createObjectURL,
  });
  Object.defineProperty(window.URL, 'revokeObjectURL', {
    configurable: true,
    value: revokeObjectURL,
  });
  const anchorClick = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => {});

  try {
    render(<App />);
    fireEvent.change(screen.getByLabelText('Your text'), {
      target: { value: '# DraftGrid' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Download .txt' }));
    fireEvent.click(screen.getByRole('button', { name: 'Download .md' }));

    expect(createObjectURL).toHaveBeenCalledTimes(2);
    expect(createObjectURL.mock.calls[0][0].type).toBe(
      'text/plain;charset=utf-8',
    );
    expect(createObjectURL.mock.calls[1][0].type).toBe(
      'text/markdown;charset=utf-8',
    );
    expect(
      anchorClick.mock.instances.map((anchor) => anchor.download),
    ).toEqual(['draftgrid-text.txt', 'draftgrid-text.md']);
  } finally {
    anchorClick.mockRestore();
    if (createDescriptor) {
      Object.defineProperty(window.URL, 'createObjectURL', createDescriptor);
    } else {
      delete window.URL.createObjectURL;
    }
    if (revokeDescriptor) {
      Object.defineProperty(window.URL, 'revokeObjectURL', revokeDescriptor);
    } else {
      delete window.URL.revokeObjectURL;
    }
  }
});

test('disables text actions when the editor is empty', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: 'Uppercase' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Copy text' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Clear text' })).toBeDisabled();
});

test('shows product and privacy information on the About route', () => {
  render(<App />);
  fireEvent.click(
    within(document.querySelector('.desktop-nav-items')).getByRole('link', {
      name: 'About',
    }),
  );
  expect(
    screen.getByRole('heading', { name: 'Text work, without the clutter.' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/Text is processed in your browser/),
  ).toBeInTheDocument();
});
