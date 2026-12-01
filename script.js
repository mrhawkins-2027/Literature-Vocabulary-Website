// ------------------------------------------------------------
// Year 12 Literature Vocabulary Builder
// Reads words.csv (columns: Word, Word class, Definition, Synonyms).
// To update the site, just replace words.csv with your latest version.
// ------------------------------------------------------------

const CSV_FILE = "words.csv";

// Which AI chatbot the "sentence" buttons open. The question is pre-filled.
// Change this function if you'd rather use a different chatbot.
function buildChatbotUrl(prompt) {
  return "https://claude.ai/new?q=" + encodeURIComponent(prompt);
}

let words = [];
let bag = [];        // shuffled indexes, so words don't repeat until all have been seen
let current = null;
let defShown = false;
let synShown = false;

const $ = (id) => document.getElementById(id);

// ---------- CSV parsing (handles quotes, commas and line breaks inside cells) ----------
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); // strip BOM from Excel exports
  const rows = [];
  let row = [], cell = "", inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

function rowsToWords(rows) {
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = {
    word: header.indexOf("word"),
    cls: header.indexOf("word class"),
    def: header.indexOf("definition"),
    syn: header.indexOf("synonyms"),
  };
  if (idx.word < 0 || idx.cls < 0 || idx.def < 0 || idx.syn < 0) {
    throw new Error("The CSV needs these column headings: Word, Word class, Definition, Synonyms.");
  }
  return rows.slice(1)
    .map((r) => ({
      word: (r[idx.word] || "").trim(),
      wordClass: (r[idx.cls] || "").trim(),
      definition: (r[idx.def] || "").trim(),
      synonyms: (r[idx.syn] || "").trim(),
    }))
    .filter((w) => w.word);
}

// ---------- Random word (shuffle bag) ----------
function refillBag() {
  bag = words.map((_, i) => i);
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
}

function pickWord() {
  if (bag.length === 0) refillBag();
  current = words[bag.pop()];
  defShown = false;
  synShown = false;

  $("word").textContent = current.word;
  $("word-class").textContent = current.wordClass;
  $("definition").textContent = current.definition;
  $("synonyms").textContent = current.synonyms;

  $("word-area").classList.remove("hidden");
  $("definition-box").classList.add("hidden");
  $("synonyms-box").classList.add("hidden");
  $("ai-section").classList.add("hidden");
  $("definition-btn").disabled = false;
  $("synonyms-btn").disabled = false;
  $("random-btn").textContent = "Give me another word";
}

function maybeShowAI() {
  if (defShown && synShown) $("ai-section").classList.remove("hidden");
}

// ---------- AI prompt buttons ----------
function openSentencePrompt(title, author) {
  const prompt =
    `Use the word "${current.word}" (${current.wordClass}) in a sentence about ` +
    `'${title}' by ${author}. The sentence should clearly relate to the text's ` +
    `characters, themes or events and use the word correctly. ` +
    `For reference, the word means: ${current.definition}`;
  window.open(buildChatbotUrl(prompt), "_blank", "noopener,noreferrer");
}

// ---------- Setup ----------
async function init() {
  try {
    // Cache-buster so students always get your latest CSV
    const res = await fetch(`${CSV_FILE}?v=${Date.now()}`);
    if (!res.ok) throw new Error(`Couldn't load ${CSV_FILE} (status ${res.status}).`);
    words = rowsToWords(parseCSV(await res.text()));
    if (words.length === 0) throw new Error("The word list is empty.");

    $("status").textContent = `${words.length} words loaded.`;
    $("random-btn").disabled = false;
  } catch (err) {
    $("status").textContent = err.message +
      " (If you opened index.html directly from your computer, use a local server or upload the site to a host.)";
    $("status").classList.add("error");
  }
}

$("random-btn").addEventListener("click", pickWord);
$("definition-btn").addEventListener("click", () => {
  $("definition-box").classList.remove("hidden");
  $("definition-btn").disabled = true;
  defShown = true; maybeShowAI();
});
$("synonyms-btn").addEventListener("click", () => {
  $("synonyms-box").classList.remove("hidden");
  $("synonyms-btn").disabled = true;
  synShown = true; maybeShowAI();
});
document.querySelectorAll(".btn.ai").forEach((btn) =>
  btn.addEventListener("click", () => openSentencePrompt(btn.dataset.title, btn.dataset.author))
);

init();
