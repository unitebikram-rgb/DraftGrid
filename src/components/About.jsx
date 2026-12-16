import React from "react";

export default function About() {
  return (
    <main className="workspace">
      <header className="workspace-heading">
        <p className="workspace-eyebrow">ABOUT DRAFTGRID</p>
        <h1>Text work, without the clutter.</h1>
        <p className="workspace-intro">
          DraftGrid is a lightweight browser workspace for making quick text
          edits and checking your writing.
        </p>
      </header>

      <section className="summary-card about-card">
        <h2>Tools for everyday writing</h2>
        <p>
          Transform text case, clean up spacing, find and replace text, review
          local spelling suggestions, and track words, characters, sentences,
          paragraphs, lines, and estimated reading time.
        </p>
      </section>

      <section className="summary-card about-card">
        <h2>Your text stays yours</h2>
        <p>
          Text is processed in your browser and is not uploaded to DraftGrid.
          Drafts are saved in local storage on this device. Spelling checks use
          the English dictionary included with the app, and file imports stay
          on your device. Clipboard actions use your browser's permissions.
        </p>
      </section>
    </main>
  );
}
