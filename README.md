# Ester AI - Autonomous Browser Control Agent

A powerful Chrome extension that provides AI-powered autonomous control over web pages. Use natural language commands to manipulate DOM elements, block content, inject styles, and automate browser tasks.

<!-- Screenshot placeholder: Add a screenshot of the extension popup here -->
<!-- ![Ester AI Screenshot](screenshots/popup.png) -->

## Features

- **Natural Language Commands** - Control web pages using plain English
- **DOM Manipulation** - Remove elements, inject CSS, rewrite text
- **Content Filtering** - Filter by price range, text content, patterns
- **Media Extraction** - Find and extract video/audio URLs from pages
- **Element Picker** - Visual tool to select page elements
- **Macro System** - Quick actions like clean page, dark mode, focus conte
- **Permanent Rules** - Rules persist across sessions and page reloads
- **Network Blocking** - Block URLs at the network level
- **MutationObserver** - Automatically enforce rules on dynamic content
- **DevTools Panel** - Integrated browser DevTools panel

## Tech Stack

- **Platform**: Chrome Extension (Manifest V3)
- **AI Backend**: Google Gemini 2.0 Flash
- **Storage**: Chrome Storage API
- **Network**: Declarative Net Request API
- **Languages**: JavaScript, HTML, CSS

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the extension folder

## Setup

### API Key Configuration

1. Get a free API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click the extension icon to open the popup
3. Go to **Tools** tab → **Settings**
4. Enter your Gemini API key and click **Save Key**

## Usage

### Chat Commands

Open the extension popup and type natural language commands:

```
"Remove all ads from this page"
"Hide the sidebar"
"Make everything dark mode"
"Show only products under $50"
"Block all images from ads.example.com"
"Extract all video URLs"
```

### Quick Macros

Use the **Actions** tab for one-click operations:

- **Clean Page** - Remove navigation, sidebars, footers
- **Focus Content** - Show only main article content
- **Remove Distractions** - Hide popups, modals, banners
- **Dark Mode** - Apply dark theme to any page
- **Increase Font** - Enlarge text by 150%
- **Extract Article** - Extract and display main article

### Element Picker

1. Click the 🎯 picker button
2. Hover over any element on the page
3. Click to select (Shift+click for parent, Ctrl+click for multi-select)
4. The selector is automatically added to your chat input

### Tools Tab

- **CSS Injection** - Add custom styles to pages
- **JavaScript Execution** - Run custom scripts
- **Price Filter** - Hide products outside a price range
- **Text Filter** - Hide elements containing specific text

## Project Structure

```
ester-ai/
├── manifest.json        # Extension configuration
├── background.js        # Service worker & AI communication
├── content.js           # DOM manipulation & observers
├── content.css          # Element picker styles
├── popup.html           # Extension popup interface
├── popup.js             # Popup logic & UI handling
├── popup.css            # Modern UI styling
├── devtools.html        # DevTools entry point
├── devtools.js          # DevTools panel setup
├── devtools-panel.html  # DevTools panel UI
├── icon16.png           # Extension icon (16x16)
├── icon48.png           # Extension icon (48x48)
├── icon128.png          # Extension icon (128x128)
├── .gitignore           # Git ignore rules
└── README.md            # This file
```

## Browser Compatibility

- Chrome 88+
- Edge 88+ (Chromium-based)
- Opera 74+
- Brave (latest)

## Security & Privacy

- **Local Storage** - All rules and settings stored locally
- **No Tracking** - No analytics or telemetry
- **API Key Security** - Your API key is stored locally in Chrome storage
- **Isolated Execution** - Content scripts run in isolated contexts
- **Network Protection** - URL blocking happens at the network level

## Environment Variables

This extension uses Chrome Storage API for configuration. Set your API key through the extension's Settings UI.

| Setting | Description |
|---------|-------------|
| `apiKey` | Your Google Gemini API key |

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) for details.

---

**Note**: This extension requires a Google Gemini API key to function. Get one free at [Google AI Studio](https://aistudio.google.com/app/apikey).
