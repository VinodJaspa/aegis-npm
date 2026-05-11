# PackageGuard

Scans npm packages for malicious code **before** they run on your machine.

```
  ⚡ PackageGuard  npm supply-chain scanner
  ──────────────────────────────────────────

  ✕ bun_environment@1.0.0  risk: 92/100  MALICIOUS

  ● Credential access + network exfiltration
    Reads process.env.GITHUB_TOKEN → sends via https.request

  ● Dangerous postinstall hook
    node setup_bun.js

  ✕ INSTALL BLOCKED
    To override: pg install bun_environment --force
```

---


# 1. Install dependencies
npm install

# 2. Link it globally so 'pg' command works anywhere
npm link

# 3. Run the setup command to intercept 'npm install'
pg setup


```

## Quickstart

```bash
# 1. Start the scanner API (Python backend)
cd scanner-api
uvicorn scanner:app --reload --port 8000

# 2. Install shell integration (intercepts `npm install`)
pg setup

# 3. Restart terminal, then every npm install is scanned:
npm install axios           # ✓ safe, installs normally
npm install bun_environment # ✕ blocked — malicious
```

---

## Commands

```bash
pg install axios            # scan then install
pg i axios lodash --save-dev
pg i @org/package@1.2.3

pg scan axios               # scan only, don't install
pg scan axios lodash        # scan multiple

pg status                   # show last 20 scans
pg status --last 50

pg setup                    # install shell alias
pg setup --shell zsh        # force specific shell

pg config                   # show all config
pg config apiUrl http://myserver:8000
pg config blockOnSuspicious true
pg config offlineFallthrough false
```

---

## How it works

```
npm install axios
     ↓  (intercepted by shell alias)
pg install axios
     ↓
POST /scan/package → scanner API
     ↓
tree-sitter static analysis
  + sandbox execution
  + GraphCodeBERT ML model
     ↓
verdict: safe | suspicious | malicious
     ↓
safe       → runs real npm install axios
suspicious → warns + prompts
malicious  → BLOCKED, process exits 1
```

---

## Config

Located at `~/.config/packageguard/config.json`

| Key | Default | Description |
|---|---|---|
| `apiUrl` | `http://localhost:8000` | Scanner API endpoint |
| `blockOnMalicious` | `true` | Block malicious packages |
| `blockOnSuspicious` | `false` | Block or just warn on suspicious |
| `offlineFallthrough` | `true` | Allow install if API is down |
| `timeout` | `60` | Seconds to wait for scan result |

---

## Exit codes

| Code | Meaning |
|---|---|
| 0 | All packages safe, install ran |
| 1 | Install cancelled (user prompt) |
| 2 | Malicious package blocked |

This lets you use PackageGuard in CI:
```yaml
- run: pg install --yes    # fail the build if anything is malicious
```
