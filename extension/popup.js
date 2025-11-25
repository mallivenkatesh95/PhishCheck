const API_BASE = "http://127.0.0.1:8000"; // Your FastAPI backend

const checkBtn = document.getElementById("check-btn");
const currentUrlSpan = document.getElementById("current-url");
const resultDiv = document.getElementById("result");
const labelH3 = document.getElementById("label");
const lockIcon = document.getElementById("lock-icon");
const probBar = document.getElementById("probability-bar");
const probText = document.getElementById("probability-text");
const featuresPre = document.getElementById("features");
const externalDiv = document.getElementById("external-checks");
const externalPre = document.getElementById("external-results");
const errorDiv = document.getElementById("error");

function setLoading(state) {
    checkBtn.disabled = state;
    checkBtn.textContent = state ? "Checking..." : "Check site";
}

async function getActiveTabUrl() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        return tab?.url || null;
    } catch {
        return null;
    }
}

async function callApi(url) {
    try {
        const body = { url, safebrowse_key: "YOUR_GOOGLE_API_KEY" };
        const resp = await fetch(`${API_BASE}/predict`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        if (!resp.ok) {
            const error = await resp.json().catch(() => ({}));
            throw new Error(error.detail || resp.statusText || "API Error");
        }

        return resp.json();
    } catch (err) {
        throw new Error(err.message || "Network error");
    }
}

function animateProbability(prob) {
    const percent = Math.min(Math.max(prob * 100, 0), 100);
    let width = 0;
    const step = percent / 50;

    lockIcon.style.color = "var(--text)";
    lockIcon.classList.remove("shake");
    probBar.style.width = "0%";

    const interval = setInterval(() => {
        width += step;
        if (width >= percent) {
            width = percent;
            clearInterval(interval);
        }
        probBar.style.width = width + "%";

        if (width >= 70) {
            probBar.style.backgroundColor = "var(--danger)";
            labelH3.style.color = "var(--danger)";
            lockIcon.style.color = "var(--danger)";
            lockIcon.classList.add("shake");
        } else if (width >= 40) {
            probBar.style.backgroundColor = "var(--warning)";
            labelH3.style.color = "var(--warning)";
            lockIcon.style.color = "var(--warning)";
        } else {
            probBar.style.backgroundColor = "var(--safe)";
            labelH3.style.color = "var(--safe)";
            lockIcon.style.color = "var(--safe)";
        }
    }, 20);
}

function setProbability(prob) {
    animateProbability(prob);
    const percent = Math.min(Math.max(prob * 100, 0), 100);
    probText.textContent = `Probability (phishing): ${percent.toFixed(2)}%`;

    if (percent < 20 && typeof confetti === "function") {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
}

function displayResults(data) {
    labelH3.textContent = data.label?.toUpperCase() || "UNKNOWN";
    featuresPre.textContent = JSON.stringify(data.features_used || {}, null, 2);

    if (data.safebrowsing) {
        externalPre.textContent = JSON.stringify({ safebrowsing: data.safebrowsing }, null, 2);
        externalDiv.classList.remove("hidden");
    } else {
        externalDiv.classList.add("hidden");
    }

    resultDiv.classList.remove("hidden");
}

async function runCheck() {
    errorDiv.classList.add("hidden");
    resultDiv.classList.add("hidden");
    externalDiv.classList.add("hidden");
    setLoading(true);

    const url = await getActiveTabUrl();
    currentUrlSpan.textContent = url || "unknown";

    if (!url) {
        errorDiv.textContent = "Could not get active tab URL.";
        errorDiv.classList.remove("hidden");
        setLoading(false);
        return;
    }

    try {
        const data = await callApi(url);
        setProbability(Number(data.probability_phishing || 0));
        displayResults(data);
    } catch (err) {
        errorDiv.textContent = "Error: " + (err.message || "Unknown error");
        errorDiv.classList.remove("hidden");
    } finally {
        setLoading(false);
    }
}

checkBtn.addEventListener("click", runCheck);

(async () => {
    const url = await getActiveTabUrl();
    currentUrlSpan.textContent = url || "unknown";
})();
