# 🛡️ PackageGuard

> Scan npm packages for malicious code before installing them

[![npm version](https://img.shields.io/npm/v/packageguard-beta.svg)](https://www.npmjs.com/package/packageguard-beta)
[![npm downloads](https://img.shields.io/npm/dm/packageguard-beta.svg)](https://www.npmjs.com/package/packageguard-beta)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🚀 Features

- ✅ Scan packages before installation
- ✅ Detect malicious code patterns
- ✅ Block suspicious packages
- ✅ View scan history
- ✅ Works as a drop-in npm replacement

## 📦 Installation

```bash
npm install -g packageguard-beta
```

## 🎯 Quick Start

```bash
# Set up (creates npm alias)
pg setup

# Install packages with scanning
pg install axios
pg i lodash express

# Scan without installing
pg scan axios

# View scan history
pg status

# Configure settings
pg config
```

## 📖 Usage

### Install Packages
```bash
pg install <package-name>
pg i <package1> <package2>  # Multiple packages
```

### Scan Only (No Install)
```bash
pg scan <package-name>
```

### View Status
```bash
pg status  # Show recent scan results
```

### Configuration
```bash
pg config  # View/modify settings
```

## 🔧 Configuration

PackageGuard stores configuration in your home directory:
- API endpoint
- Block mode (strict/warn)
- Scan history

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

MIT © [Your Name]

## 🐛 Issues

Found a bug? [Report it here](https://github.com/yourusername/packageguard/issues)

## 📊 Stats

Want to see package security stats? Check out our [dashboard](https://yourwebsite.com/stats)