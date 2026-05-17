import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  collection,
  doc,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
  projectId: "my-teaching-tools-d8cda",
  appId: "1:918052744880:web:af078622cfc6de2af41575",
  storageBucket: "my-teaching-tools-d8cda.firebasestorage.app",
  apiKey: "AIzaSyCZaJ-ce3keaq7N8E7hXCWThG91XUZCo6k",
  authDomain: "my-teaching-tools-d8cda.firebaseapp.com",
  messagingSenderId: "918052744880"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const wordsRef = collection(db, "wordcloud_words");

const form = document.querySelector("#word-form");
const input = document.querySelector("#word-input");
const statusEl = document.querySelector("#status");
const cloudEl = document.querySelector("#word-cloud");
const wordCountEl = document.querySelector("#word-count");
const totalCountEl = document.querySelector("#total-count");
const refreshButton = document.querySelector("#refresh-button");

const clientId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

function normalizeWord(value) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 24);
}

function docIdFor(word) {
  return encodeURIComponent(word.toLowerCase())
    .replace(/\./g, "%2E")
    .replace(/%/g, "_")
    .slice(0, 120);
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
}

async function submitWord(word) {
  const normalized = normalizeWord(word);
  if (!normalized) {
    setStatus("請輸入至少一個字。", true);
    return;
  }

  const wordLower = normalized.toLowerCase();
  const wordDoc = doc(wordsRef, docIdFor(normalized));

  await runTransaction(db, async transaction => {
    const current = await transaction.get(wordDoc);
    if (current.exists()) {
      transaction.update(wordDoc, {
        count: increment(1),
        updatedAt: serverTimestamp(),
        clientId
      });
    } else {
      transaction.set(wordDoc, {
        word: normalized,
        wordLower,
        count: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        clientId
      });
    }
  });
}

function renderCloud(items) {
  cloudEl.textContent = "";

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "尚未收到關鍵字";
    cloudEl.appendChild(empty);
    wordCountEl.textContent = "0";
    totalCountEl.textContent = "0";
    return;
  }

  const maxCount = Math.max(...items.map(item => item.count));
  const totalCount = items.reduce((sum, item) => sum + item.count, 0);
  const fragment = document.createDocumentFragment();

  items.forEach(item => {
    const token = document.createElement("span");
    const weight = item.count / maxCount;
    const size = 18 + Math.round(weight * 46);
    token.className = "word-token";
    token.style.fontSize = `${size}px`;
    token.title = `${item.word}: ${item.count}`;
    token.textContent = item.word;
    fragment.appendChild(token);
  });

  cloudEl.appendChild(fragment);
  wordCountEl.textContent = `${items.length}`;
  totalCountEl.textContent = `${totalCount}`;
}

function subscribeCloud() {
  const wordsQuery = query(wordsRef, orderBy("count", "desc"), limit(80));
  return onSnapshot(
    wordsQuery,
    snapshot => {
      const items = snapshot.docs.map(item => item.data());
      renderCloud(items);
      setStatus("已連線，文字雲會即時更新。");
    },
    error => {
      console.error(error);
      setStatus(`Firebase 讀取失敗：${error.message}`, true);
    }
  );
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const word = input.value;
  input.disabled = true;
  try {
    await submitWord(word);
    input.value = "";
    input.focus();
    setStatus("已送出。");
  } catch (error) {
    console.error(error);
    setStatus(`送出失敗：${error.message}`, true);
  } finally {
    input.disabled = false;
  }
});

refreshButton.addEventListener("click", () => {
  setStatus("已要求重新整理；Firestore 快照會自動同步。");
});

subscribeCloud();
