const API_URL = "/predict"; // Relative path since we'll serve from the same backend

const urlInput = document.getElementById('url-input');
const checkBtn = document.getElementById('check-btn');
const errorMessage = document.getElementById('error-message');
const resultContainer = document.getElementById('result-container');
const resultLabel = document.getElementById('result-label');
const statusIcon = document.getElementById('status-icon');
const probValue = document.getElementById('prob-value');
const progressBar = document.getElementById('progress-bar');
const featuresList = document.getElementById('features-list');
const safeBrowsingSection = document.getElementById('safebrowsing-section');
const safeBrowsingResult = document.getElementById('safebrowsing-result');

checkBtn.addEventListener('click', handleCheck);
urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleCheck();
});

async function handleCheck() {
    const url = urlInput.value.trim();
    if (!url) {
        showError("Please enter a URL");
        return;
    }

    // Basic URL validation
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        showError("URL must start with http:// or https://");
        return;
    }

    resetUI();
    setLoading(true);

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url: url })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `Server error: ${response.status}`);
        }

        const data = await response.json();
        displayResult(data);

    } catch (error) {
        showError(error.message);
    } finally {
        setLoading(false);
    }
}

function resetUI() {
    errorMessage.classList.add('hidden');
    resultContainer.classList.add('hidden');
    safeBrowsingSection.classList.add('hidden');
    featuresList.innerHTML = '';
    progressBar.style.width = '0%';
}

function setLoading(isLoading) {
    checkBtn.disabled = isLoading;
    checkBtn.textContent = isLoading ? "Checking..." : "Check URL";
    urlInput.disabled = isLoading;
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
}

function displayResult(data) {
    resultContainer.classList.remove('hidden');
    
    const isPhishing = data.label === 'phishing';
    const probability = data.probability_phishing;
    const percent = Math.round(probability * 100);

    // Update Label and Colors
    resultLabel.textContent = isPhishing ? "PHISHING DETECTED" : "Likely Safe";
    resultLabel.style.color = isPhishing ? "var(--danger)" : "var(--safe)";
    
    statusIcon.style.backgroundColor = isPhishing ? "var(--danger)" : "var(--safe)";
    statusIcon.style.boxShadow = `0 0 10px ${isPhishing ? "var(--danger)" : "var(--safe)"}`;

    // Update Probability
    probValue.textContent = `${percent}%`;
    
    // Animate Progress Bar
    setTimeout(() => {
        progressBar.style.width = `${percent}%`;
        progressBar.style.backgroundColor = isPhishing ? "var(--danger)" : "var(--safe)";
    }, 100);

    // Display Features
    if (data.features_used) {
        // Select some interesting features to display
        const interestingFeatures = [
            'UrlLength', 'NumDots', 'NumDash', 'NumSensitiveWords', 
            'IpAddress', 'NoHttps', 'RandomString'
        ];
        
        interestingFeatures.forEach(key => {
            if (key in data.features_used) {
                const div = document.createElement('div');
                div.className = 'feature-item';
                div.innerHTML = `
                    <span class="feature-name">${formatFeatureName(key)}</span>
                    <span class="feature-value">${data.features_used[key]}</span>
                `;
                featuresList.appendChild(div);
            }
        });
    }

    // Safe Browsing
    if (data.safebrowsing && data.safebrowsing.available) {
        safeBrowsingSection.classList.remove('hidden');
        if (data.safebrowsing.threat) {
            safeBrowsingResult.textContent = "Google Safe Browsing detected a threat!";
            safeBrowsingResult.style.color = "var(--danger)";
        } else {
            safeBrowsingResult.textContent = "No threats found by Google Safe Browsing.";
            safeBrowsingResult.style.color = "var(--safe)";
        }
    }
}

function formatFeatureName(name) {
    // Add spaces before capital letters
    return name.replace(/([A-Z])/g, ' $1').trim();
}
