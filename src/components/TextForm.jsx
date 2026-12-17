import React, { useEffect, useRef, useState } from "react";
import nspell from "nspell";

const DRAFT_STORAGE_KEY = "draftgrid-draft";
const MAX_HISTORY_LENGTH = 100;

let spellCheckerPromise;

const loadSpellChecker = () => {
  if (!spellCheckerPromise) {
    spellCheckerPromise = Promise.all([
      fetch(`${import.meta.env.BASE_URL}dictionaries/en/index.aff`),
      fetch(`${import.meta.env.BASE_URL}dictionaries/en/index.dic`),
    ])
      .then((responses) => {
        if (responses.some((response) => !response.ok)) {
          throw new Error("Unable to load the local English dictionary.");
        }
        return Promise.all(responses.map((response) => response.text()));
      })
      .then(([aff, dic]) => {
        const spellChecker = nspell({ aff, dic });
        spellChecker.add("autocorrect");
        return spellChecker;
      })
      .catch((error) => {
        spellCheckerPromise = undefined;
        throw error;
      });
  }

  return spellCheckerPromise;
};

const correctText = (text, spellChecker) => {
  const corrections = [];
  let unresolvedCount = 0;
  text.replace(
    /[\p{L}]+(?:['’][\p{L}]+)*/gu,
    (word, offset) => {
      if (spellChecker.correct(word)) {
        return word;
      }

      const suggestions = spellChecker
        .suggest(word)
        .slice(0, 10)
        .map((suggestion) => {
          if (word === word.toUpperCase()) {
            return suggestion.toUpperCase();
          }
          if (word[0] === word[0].toUpperCase()) {
            return suggestion[0].toUpperCase() + suggestion.slice(1);
          }
          return suggestion;
        });
      if (suggestions.length === 0) {
        unresolvedCount += 1;
        return word;
      }

      corrections.push({
        word,
        start: offset,
        end: offset + word.length,
        suggestions,
        selectedSuggestion: null,
      });
      return word;
    },
  );

  return { corrections, correctionCount: corrections.length, unresolvedCount };
};

const applyCorrections = (text, corrections) => {
  let cursor = 0;
  const correctedText = corrections.reduce((result, correction) => {
    const unchangedText = text.slice(cursor, correction.start);
    cursor = correction.end;
    return (
      result +
      unchangedText +
      (correction.selectedSuggestion || correction.word)
    );
  }, "");

  return correctedText + text.slice(cursor);
};

const readDraft = () => localStorage.getItem(DRAFT_STORAGE_KEY) || "";

export default function TextForm(props) {
  const [text, setText] = useState(readDraft);
  const [isSpellChecking, setIsSpellChecking] = useState(false);
  const [correctionPreview, setCorrectionPreview] = useState(null);
  const [findText, setFindText] = useState("");
  const [replacementText, setReplacementText] = useState("");
  const editorRef = useRef(null);
  const textRef = useRef(text);
  const historyRef = useRef([text]);
  const historyIndexRef = useRef(0);
  const lastTypingAtRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, text);
    } catch (error) {
      props.showAlert("Unable to save your draft in this browser.", "danger");
    }
  }, [text, props.showAlert]);

  const commitText = (nextText, { groupTyping = false } = {}) => {
    if (textRef.current === nextText) {
      return;
    }

    const now = Date.now();
    const isContinuingTyping =
      groupTyping &&
      now - lastTypingAtRef.current < 750 &&
      historyIndexRef.current === historyRef.current.length - 1;

    if (isContinuingTyping) {
      const nextHistory = [...historyRef.current];
      nextHistory[historyIndexRef.current] = nextText;
      historyRef.current = nextHistory;
    } else {
      const nextHistory = historyRef.current.slice(
        0,
        historyIndexRef.current + 1,
      );
      nextHistory.push(nextText);
      if (nextHistory.length > MAX_HISTORY_LENGTH) {
        nextHistory.shift();
      }
      historyRef.current = nextHistory;
      historyIndexRef.current = nextHistory.length - 1;
    }
    lastTypingAtRef.current = groupTyping ? now : 0;
    textRef.current = nextText;
    setText(nextText);
    setCorrectionPreview(null);
  };

  const handleUndo = () => {
    if (historyIndexRef.current === 0) {
      return;
    }
    historyIndexRef.current -= 1;
    const previousText = historyRef.current[historyIndexRef.current];
    textRef.current = previousText;
    setText(previousText);
    setCorrectionPreview(null);
  };

  const handleRedo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1) {
      return;
    }
    historyIndexRef.current += 1;
    const nextText = historyRef.current[historyIndexRef.current];
    textRef.current = nextText;
    setText(nextText);
    setCorrectionPreview(null);
  };

  const handleEditorKeyDown = (event) => {
    if (!(event.ctrlKey || event.metaKey)) {
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "z" && event.shiftKey) {
      event.preventDefault();
      handleRedo();
    } else if (key === "z") {
      event.preventDefault();
      handleUndo();
    } else if (key === "y") {
      event.preventDefault();
      handleRedo();
    }
  };

  const handleUpClick = () => {
    commitText(text.toUpperCase());
    props.showAlert("Text converted to uppercase.", "success");
  };

  const handleLoClick = () => {
    commitText(text.toLowerCase());
    props.showAlert("Text converted to lowercase.", "success");
  };

  const handleCapitalizeClick = () => {
    commitText(
      text
        .toLowerCase()
        .replace(/\b\w/g, (character) => character.toUpperCase()),
    );
    props.showAlert("Words capitalized.", "success");
  };

  const handleSentenceCase = () => {
    commitText(
      text
        .toLowerCase()
        .replace(/(^\s*[\p{L}]|[.!?]\s*[\p{L}])/gu, (match) =>
          match.toUpperCase(),
        ),
    );
    props.showAlert("Sentence case applied.", "success");
  };

  const handleExtraSpaces = () => {
    const cleanedText = text
      .replace(/[^\S\r\n]+/g, " ")
      .replace(/ *\r?\n */g, "\n")
      .trim();
    commitText(cleanedText);
    props.showAlert("Extra spaces removed.", "success");
  };

  const showManualPasteInstructions = () => {
    editorRef.current?.focus();
    props.showAlert(
      "Tap the text box, then use your device's Paste option.",
      "info",
    );
  };

  const handlePasteClick = async () => {
    if (!navigator.clipboard?.readText) {
      showManualPasteInstructions();
      return;
    }

    try {
      const pastedText = await navigator.clipboard.readText();
      commitText(pastedText);
      props.showAlert("Text pasted from clipboard.", "success");
    } catch {
      showManualPasteInstructions();
    }
  };

  const handleCopyClick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      props.showAlert("Text copied to clipboard.", "success");
    } catch (error) {
      props.showAlert("Unable to copy text.", "danger");
    }
  };

  const handleClearClick = () => {
    commitText("");
    props.showAlert("Text cleared.", "success");
  };

  const handleSpellCheckClick = async () => {
    if (!text.trim()) {
      props.showAlert("Enter some text to autocorrect.", "info");
      return;
    }

    setCorrectionPreview(null);
    setIsSpellChecking(true);
    try {
      const spellChecker = await loadSpellChecker();
      const { corrections, correctionCount, unresolvedCount } = correctText(
        text,
        spellChecker,
      );
      setCorrectionPreview(
        correctionCount ? { originalText: text, corrections } : null,
      );
      props.showAlert(
        correctionCount
          ? `Found ${correctionCount} ${
              correctionCount === 1
                ? "possible correction"
                : "possible corrections"
            }${
              unresolvedCount
                ? `; no suggestions for ${unresolvedCount} ${
                    unresolvedCount === 1 ? "unrecognized word" : "unrecognized words"
                  }`
                : ""
            }. Review below.`
          : unresolvedCount
            ? `No suggestions for ${unresolvedCount} unrecognized ${
                unresolvedCount === 1 ? "word" : "words"
              }.`
            : "No spelling corrections found.",
        correctionCount ? "success" : "info",
      );
    } catch (error) {
      props.showAlert(
        error instanceof Error
          ? error.message
          : "Unable to check spelling locally.",
        "danger",
      );
    } finally {
      setIsSpellChecking(false);
    }
  };

  const handleApplyCorrection = () => {
    if (!correctionPreview) {
      return;
    }
    if (text !== correctionPreview.originalText) {
      setCorrectionPreview(null);
      props.showAlert("Text changed. Request a new suggestion.", "info");
      return;
    }

    commitText(
      applyCorrections(text, correctionPreview.corrections),
    );
    props.showAlert("Selected spelling suggestions applied.", "success");
  };

  const handleReplace = () => {
    const occurrences = text.split(findText).length - 1;
    if (!findText || occurrences === 0) {
      props.showAlert("No matching text was found.", "info");
      return;
    }

    commitText(text.split(findText).join(replacementText));
    props.showAlert(
      `Replaced ${occurrences} ${occurrences === 1 ? "match" : "matches"}.`,
      "success",
    );
  };

  const handleFileUpload = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    if (!/\.(txt|md|csv)$/i.test(file.name)) {
      props.showAlert("Choose a .txt, .md, or .csv file.", "danger");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        props.showAlert("Unable to read this text file.", "danger");
      } else {
        commitText(reader.result);
        props.showAlert(`${file.name} opened successfully.`, "success");
      }
      event.target.value = "";
    };
    reader.onerror = () => {
      props.showAlert("Unable to read this text file.", "danger");
      event.target.value = "";
    };
    reader.onabort = () => {
      props.showAlert("Reading the text file was cancelled.", "info");
      event.target.value = "";
    };
    reader.readAsText(file);
  };

  const handleDownload = (format) => {
    try {
      const isMarkdown = format === "md";
      const extension = isMarkdown ? "md" : "txt";
      const mimeType = isMarkdown ? "text/markdown" : "text/plain";
      const file = new Blob([text], {
        type: `${mimeType};charset=utf-8`,
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `draftgrid-text.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      props.showAlert(
        `Text downloaded as draftgrid-text.${extension}.`,
        "success",
      );
    } catch (error) {
      props.showAlert("Unable to download your text.", "danger");
    }
  };

  const wordCount = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
  const characterCount = [...text].length;
  const sentenceCount =
    text.trim() === ""
      ? 0
      : text.trim().split(/[.!?]+/).filter((sentence) => sentence.trim()).length;
  const paragraphCount =
    text.trim() === ""
      ? 0
      : text.split(/\r?\n\s*\r?\n/).filter((paragraph) => paragraph.trim())
          .length;
  const lineCount = text === "" ? 0 : text.split(/\r\n|\r|\n/).length;
  const readingSeconds = Math.ceil((wordCount * 60) / 125);
  const readingMinutes = Math.floor(readingSeconds / 60);
  const remainingReadingSeconds = readingSeconds % 60;
  const hasText = text.length > 0;

  return (
    <main className="workspace">
      <header className="workspace-heading">
        <p className="workspace-eyebrow">YOUR WRITING WORKSPACE</p>
        <h1>{props.heading}</h1>
        <p className="workspace-intro">
          Transform, refine, and check your text in one place.
        </p>
      </header>

      <section className="editor-card" aria-label="Text editor">
        <div className="textarea-heading">
          <label htmlFor="exampleFormControlTextarea1">Your text</label>
          <span>
            {characterCount.toLocaleString()}{" "}
            {characterCount === 1 ? "character" : "characters"}
          </span>
        </div>
        <textarea
          ref={editorRef}
          className="form-control"
          value={text}
          onChange={(event) =>
            commitText(event.target.value, { groupTyping: true })
          }
          onKeyDown={handleEditorKeyDown}
          id="exampleFormControlTextarea1"
          placeholder="Type or paste your text here..."
          rows={8}
          spellCheck="true"
        />
        <p className="draft-status" role="status">
          Your draft is saved automatically on this device.
        </p>

        <div className="editor-history" aria-label="Edit history">
          <button
            className="btn btn-outline-secondary utility-button"
            onClick={handleUndo}
            disabled={historyIndexRef.current === 0}
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
          >
            Undo
          </button>
          <button
            className="btn btn-outline-secondary utility-button"
            onClick={handleRedo}
            disabled={
              historyIndexRef.current >= historyRef.current.length - 1
            }
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Y)"
          >
            Redo
          </button>
        </div>
        <p className="editor-shortcuts">
          Shortcuts: Ctrl/Cmd+Z to undo, Ctrl/Cmd+Y or Shift+Ctrl/Cmd+Z to redo.
        </p>

        <div className="action-groups">
          <section className="action-group" aria-labelledby="transform-heading">
            <h2 id="transform-heading">Transform</h2>
            <div className="action-buttons">
              <button
                className="btn btn-primary"
                onClick={handleUpClick}
                disabled={!hasText}
              >
                Uppercase
              </button>
              <button
                className="btn btn-primary"
                onClick={handleLoClick}
                disabled={!hasText}
              >
                Lowercase
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCapitalizeClick}
                disabled={!hasText}
              >
                Capitalize Words
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSentenceCase}
                disabled={!hasText}
              >
                Sentence Case
              </button>
            </div>
          </section>
          <section className="action-group" aria-labelledby="writing-heading">
            <h2 id="writing-heading">Writing tools</h2>
            <div className="action-buttons">
              <button
                className="btn btn-primary"
                onClick={handleSpellCheckClick}
                disabled={!hasText || isSpellChecking}
              >
                {isSpellChecking ? "Checking Spelling..." : "Check Spelling"}
              </button>
              <button
                className="btn btn-outline-secondary utility-button"
                onClick={handleExtraSpaces}
                disabled={!hasText}
              >
                Remove Extra Spaces
              </button>
            </div>
          </section>
        </div>

        <details className="find-replace">
          <summary>Find &amp; replace</summary>
          <div className="find-replace-controls">
            <label>
              Find
              <input
                className="form-control"
                value={findText}
                onChange={(event) => setFindText(event.target.value)}
                placeholder="Text to find"
              />
            </label>
            <label>
              Replace with
              <input
                className="form-control"
                value={replacementText}
                onChange={(event) => setReplacementText(event.target.value)}
                placeholder="Replacement text"
              />
            </label>
            <button
              className="btn btn-primary"
              onClick={handleReplace}
              disabled={!hasText || !findText}
            >
              Replace all
            </button>
          </div>
        </details>

        <div className="utility-actions" aria-label="File and clipboard tools">
          <button
            className="btn btn-outline-secondary utility-button"
            onClick={handleCopyClick}
            disabled={!hasText}
          >
            Copy text
          </button>
          <button
            className="btn btn-outline-secondary utility-button"
            onClick={handlePasteClick}
          >
            Paste text
          </button>
          <label className="btn btn-outline-secondary utility-button file-upload">
            Open text file
            <input
              type="file"
              accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
              onChange={handleFileUpload}
              aria-label="Open text file"
            />
          </label>
          <button
            className="btn btn-outline-secondary utility-button"
            onClick={() => handleDownload("txt")}
            disabled={!hasText}
          >
            Download .txt
          </button>
          <button
            className="btn btn-outline-secondary utility-button"
            onClick={() => handleDownload("md")}
            disabled={!hasText}
          >
            Download .md
          </button>
          <button
            className="btn btn-outline-danger utility-button"
            onClick={handleClearClick}
            disabled={!hasText}
          >
            Clear text
          </button>
        </div>
      </section>

      {correctionPreview && (
        <section className="correction-card my-3" aria-live="polite">
          <h2>Review suggested corrections</h2>
          <p>
            Choose the right suggestion for each flagged word. Your draft will
            not change until you apply your selections.
          </p>
          <div className="spelling-suggestions">
            {correctionPreview.corrections.map((correction, index) => (
              <div
                className="spelling-suggestion"
                key={`${correction.start}-${correction.word}`}
              >
                <strong>{correction.word}</strong>
                <div
                  className="suggestion-options"
                  role="group"
                  aria-label={`Suggestions for ${correction.word}`}
                >
                  {correction.suggestions.map((suggestion) => (
                    <button
                      className="btn btn-outline-secondary suggestion-option"
                      key={suggestion}
                      type="button"
                      aria-pressed={
                        correction.selectedSuggestion === suggestion
                      }
                      onClick={() =>
                        setCorrectionPreview((preview) => ({
                          ...preview,
                          corrections: preview.corrections.map(
                            (item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, selectedSuggestion: suggestion }
                                : item,
                          ),
                        }))
                      }
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="correction-columns">
            <div>
              <h3>Original</h3>
              <p>{correctionPreview.originalText}</p>
            </div>
            <div>
              <h3>Suggested</h3>
              <p>
                {applyCorrections(
                  correctionPreview.originalText,
                  correctionPreview.corrections,
                )}
              </p>
            </div>
          </div>
          <button
            className="btn btn-primary me-2"
            onClick={handleApplyCorrection}
            disabled={
              !correctionPreview.corrections.some(
                (correction) => correction.selectedSuggestion,
              )
            }
          >
            Apply selected suggestions
          </button>
          <button
            className="btn btn-outline-secondary"
            onClick={() => setCorrectionPreview(null)}
          >
            Dismiss
          </button>
        </section>
      )}

      <section className="summary-card" aria-labelledby="summary-heading">
        <div className="summary-heading">
          <div>
            <p className="workspace-eyebrow">AT A GLANCE</p>
            <h2 id="summary-heading">Your text summary</h2>
          </div>
        </div>
        <div className="summary-metrics">
          <div className="metric-card">
            <span>Words</span>
            <strong>{wordCount.toLocaleString()}</strong>
          </div>
          <div className="metric-card">
            <span>Characters</span>
            <strong>{characterCount.toLocaleString()}</strong>
          </div>
          <div className="metric-card">
            <span>Sentences</span>
            <strong>{sentenceCount.toLocaleString()}</strong>
          </div>
          <div className="metric-card">
            <span>Paragraphs</span>
            <strong>{paragraphCount.toLocaleString()}</strong>
          </div>
          <div className="metric-card">
            <span>Lines</span>
            <strong>{lineCount.toLocaleString()}</strong>
          </div>
          <div className="metric-card">
            <span>Reading time</span>
            <strong>
              {readingMinutes} {readingMinutes === 1 ? "min" : "mins"}{" "}
              {remainingReadingSeconds}{" "}
              {remainingReadingSeconds === 1 ? "sec" : "secs"}
            </strong>
          </div>
        </div>
        <div className="text-preview">
          <h3>Preview</h3>
          <p className={text ? "preview-content" : "preview-content is-empty"}>
            {text || "Your text preview will appear here."}
          </p>
        </div>
      </section>
    </main>
  );
}
