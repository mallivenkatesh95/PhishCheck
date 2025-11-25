import re
import tldextract
import ipaddress
import urllib.parse
import requests
import pandas as pd

SUSPICIOUS_WORDS = [
    'login', 'signin', 'bank', 'update', 'secure', 'account',
    'verify', 'confirm', 'ebayisapi', 'paypal', 'wp-admin',
    'webscr', 'admin', 'free', 'bonus', 'click', 'earn', 'win'
]

def is_ip_in_host(hostname: str) -> int:
    try:
        ipaddress.ip_address(hostname)
        return 1
    except Exception:
        return 0

def count_digits(s: str) -> int:
    return sum(ch.isdigit() for ch in s)

def has_random_string(url: str, threshold: float = 0.7) -> int:
    parts = re.split(r'[/=&]', url)
    for part in parts:
        if len(part) >= 8:
            letters = sum(c.isalpha() for c in part)
            if letters / (len(part) + 1e-6) < threshold:
                return 1
    return 0

def extract_url_features(url: str) -> pd.DataFrame:
    parsed = urllib.parse.urlparse(url)
    scheme, netloc, path, query, fragment = parsed.scheme, parsed.netloc, parsed.path or "", parsed.query or "", parsed.fragment or ""
    hostname = netloc.split(':')[0] if netloc else ''
    ext = tldextract.extract(url)
    domain, suffix, subdomain = ext.domain or '', ext.suffix or '', ext.subdomain or ''

    features = {
        "NumDots": url.count('.'),
        "SubdomainLevel": subdomain.count('.') + (1 if subdomain else 0),
        "PathLevel": path.count('/'),
        "UrlLength": len(url),
        "NumDash": url.count('-'),
        "NumDashInHostname": hostname.count('-'),
        "AtSymbol": int('@' in url),
        "TildeSymbol": int('~' in url),
        "NumUnderscore": url.count('_'),
        "NumPercent": url.count('%'),
        "NumQueryComponents": query.count('=') + 1 if query else 0,
        "NumAmpersand": url.count('&'),
        "NumHash": url.count('#'),
        "NumNumericChars": count_digits(url),
        "NoHttps": int(scheme.lower() != 'https'),
        "RandomString": has_random_string(url),
        "IpAddress": is_ip_in_host(hostname),
        "DomainInSubdomains": int(domain in subdomain),
        "DomainInPaths": int(domain in path),
        "HttpsInHostname": int('https' in hostname.lower()),
        "HostnameLength": len(hostname),
        "PathLength": len(path),
        "QueryLength": len(query),
        "DoubleSlashInPath": int('//' in url.replace('://', '')),
        "NumSensitiveWords": sum(1 for w in SUSPICIOUS_WORDS if w in url.lower()),
        "FragmentLength": len(fragment),
        "StartsWithHTTPS": int(scheme.lower() == "https"),
    }

    return pd.DataFrame([features])

def check_google_safebrowsing(url: str, api_key: str) -> dict:
    """Check URL with Google Safe Browsing API."""
    if not api_key:
        return {"available": False}
    
    api_url = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    body = {
        "client": {"clientId": "phish-check", "clientVersion": "1.0"},
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}]
        }
    }

    try:
        r = requests.post(api_url, json=body, timeout=5)
        data = r.json()
        return {"available": True, "threat": "matches" in data, "raw": data if "matches" in data else {}}
    except Exception as e:
        return {"available": False, "error": str(e)}
