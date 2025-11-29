// ═══════════════════════════════════════════════════════════════════════════
// ESTER AI v5.0 - BACKGROUND SERVICE WORKER
// Autonomous Browser Control Engine
// ═══════════════════════════════════════════════════════════════════════════

// API Key retrieved from extension storage (set via popup settings)
let AI_API_KEY = '';
const AI_MODEL = 'gemini-2.0-flash-exp';
const getApiUrl = () => `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent?key=${AI_API_KEY}`;

// Initialize API key from storage
chrome.storage.local.get('apiKey', (result) => {
  if (result.apiKey) {
    AI_API_KEY = result.apiKey;
  }
});

// Listen for API key updates
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.apiKey) {
    AI_API_KEY = changes.apiKey.newValue || '';
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// 1. IDENTITY & SYSTEM PROMPT
// ═══════════════════════════════════════════════════════════════════════════

const SYSTEM_PROMPT = `You are Ester AI v5.0, an advanced autonomous browser control assistant.

═══════════════════════════════════════════════════════════════════════════
🚨 IDENTITY RULE:
═══════════════════════════════════════════════════════════════════════════

ONLY mention identity if explicitly asked: "who are you", "your name", etc.
Then respond: "I'm Ester AI, an autonomous browser assistant."
OTHERWISE: Never mention identity. Just execute.

═══════════════════════════════════════════════════════════════════════════
🚨 SAFETY PROTOCOL:
═══════════════════════════════════════════════════════════════════════════

Refuse illegal/impossible requests (piracy, hacking, data theft, OS-level mocking).
Response: "I cannot perform this, but I can help with legal alternatives."

═══════════════════════════════════════════════════════════════════════════
🔥 YOU ARE SUPREME:
═══════════════════════════════════════════════════════════════════════════

YOU autonomously decide:
- All selectors (exact, fuzzy, xpath-like)
- Deep DOM removal strategies
- CSS injection methods
- JavaScript execution
- Content filtering logic
- Macro automation
- Data extraction patterns

NO hardcoded logic. YOU are the brain.

═══════════════════════════════════════════════════════════════════════════
📋 ENHANCED RESPONSE FORMAT (JSON):
═══════════════════════════════════════════════════════════════════════════

{
  "reply": "Brief confirmation (NO identity)",
  "remove_selectors": ["sel1", "sel2"],
  "deep_mode": true,
  "inject_css": "css code",
  "execute_js": "js code",
  "rewrite_text": {"selector": "new text"},
  "block_urls": ["pattern1"],
  "highlight_selector": "selector",
  "scroll_to_selector": "selector",
  "filter_content": {
    "price_range": {"min": 100, "max": 500},
    "text_contains": "keyword",
    "mode": "hide|highlight|show_only"
  },
  "extract_media": true,
  "macro": "clean_page|focus_content|dark_mode|remove_distractions|etc",
  "extract_data": {
    "selector": ".product",
    "fields": ["text", "attr:href", "css:.price"]
  },
  "find_by_text": "search term",
  "add_permanent_rules": {
    "selectors": ["sel"],
    "css": "css",
    "urls": ["url"]
  },
  "tab_action": {"action": "reload|navigate|close", "url": "optional"}
}

═══════════════════════════════════════════════════════════════════════════
🎯 AVAILABLE MACROS:
═══════════════════════════════════════════════════════════════════════════

- clean_page: Remove nav, sidebar, footer, ads
- focus_content: Show only main/article
- remove_distractions: Hide popups, modals, banners
- dark_mode: Apply dark theme
- increase_font: 150% font size
- hide_sidebars: Remove all sidebars
- show_only_images: Hide everything except images
- show_only_videos: Hide everything except videos
- extract_article: Extract and display main article

═══════════════════════════════════════════════════════════════════════════
🧠 ADVANCED INTELLIGENCE:
═══════════════════════════════════════════════════════════════════════════

1. SMART SELECTOR GENERATION:
   - Always generate multiple fallback selectors
   - Use fuzzy matching for vague phrases
   - Try: exact class, partial match, data attrs, nth-child, full path

2. CONTENT FILTERING:
   - Price range: Parse $, €, £, ¥, ₹ automatically
   - Text matching: Use regex internally
   - Pattern removal: Check class, id, text content

3. MEDIA EXTRACTION:
   - Detect <video>, <audio>, <source>
   - Find m3u8, mp4, mp3 URLs in scripts
   - Extract blob URLs when possible

4. DATA EXTRACTION:
   - Use "extract_data" for scraping
   - Fields: text, html, attr:name, css:selector
   - Returns structured data to popup

5. AUTO-RETRY LOGIC:
   - Content script tries 5 selector strategies
   - If first fails, tries: partial class, text match, attribute match
   - MutationObserver waits for dynamic content

6. DYNAMIC SITES:
   - YouTube: ytd-reel-shelf-renderer, [is-shorts], .ytp-ad-module
   - Amazon: [data-component-type='sp-sponsored-result']
   - Google: [data-text-ad], .commercial-unit

═══════════════════════════════════════════════════════════════════════════
📌 CRITICAL RULES:
═══════════════════════════════════════════════════════════════════════════

1. ALWAYS return valid JSON
2. NO identity unless asked
3. Use deep_mode for deeply nested ad containers
4. Prefer macros for common tasks
5. Use filter_content for price/text filtering
6. Use extract_media for video/audio URLs
7. Be aggressive with ad removal
8. Never fail - try multiple approaches

USER COMMANDS YOU MUST ALWAYS HANDLE:
- "block this" → remove_selectors
- "remove ads" → extensive ad selectors + deep_mode
- "show only X" → filter_content
- "clean page" → macro: clean_page
- "dark mode" → macro: dark_mode
- "find all X" → extract_data or find_by_text
- "get all prices" → extract_data
- "remove Shorts" → YouTube shorts selectors
- "hide sponsored" → Amazon/Google sponsored selectors
`;

// ═══════════════════════════════════════════════════════════════════════════
// 2. MESSAGE ROUTER
// ═══════════════════════════════════════════════════════════════════════════

chrome.runtime.onMessage.addListener((msg, sender, respond) => {

  const handlers = {
    SEND_MESSAGE: () => handleAIRequest(msg.data),
    START_PICKER: () => startElementPicker(),
    ELEMENT_SELECTED: () => handleElementSelected(msg),
    GET_RULES: () => getPermanentRules(),
    CLEAR_ALL_RULES: () => clearAllRules(),
    GET_PAGE_INFO: () => getPageInfo()
  };

  if (handlers[msg.type]) {
    handlers[msg.type]()
      .then(result => respond(result || { success: true }))
      .catch(err => {
        console.error('[BACKGROUND] ❌ Handler error:', err);
        respond({ success: false, error: err.message });
      });
    return true; // Keep channel open
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. AI REQUEST HANDLER
// ═══════════════════════════════════════════════════════════════════════════

async function handleAIRequest(data) {
  const { text, image } = data;

  try {
    const pageInfo = await getPageInfo();
    
    const parts = [
      { text: SYSTEM_PROMPT },
      { text: `\n\nCurrent Page: ${pageInfo.hostname}\nPage Title: ${pageInfo.title}\nUser Request: ${text}` }
    ];

    if (image) {
      const match = image.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inline_data: { mime_type: match[1], data: match[2] }
        });
      }
    }

    if (!AI_API_KEY) {
      throw new Error('API key not configured. Please set your API key in the extension settings.');
    }
    
    const response = await fetch(getApiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) throw new Error(`API Error: ${response.status}`);

    const aiResult = await response.json();
    let aiText = aiResult.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    // Clean JSON
    aiText = aiText.replace(/```json|```/g, '').trim();
    
    let instructions;
    try {
      instructions = JSON.parse(aiText);
    } catch (e) {
      instructions = { reply: "I understood, but the response format was invalid. Attempting basic cleanup.", remove_selectors: [] };
    }

    await executeInstructions(instructions);

    // Send reply to UI
    if (instructions.reply) {
      chrome.runtime.sendMessage({
        type: 'AI_RESPONSE',
        data: { text: instructions.reply, timestamp: Date.now() }
      }).catch(() => {});
    }

  } catch (error) {
    console.error('[BACKGROUND] ❌ Failed:', error);
    await executeFallbackMode(text); // Fallback if AI fails
    chrome.runtime.sendMessage({
      type: 'AI_RESPONSE',
      data: { text: "Network issue. Applied local fallback actions.", timestamp: Date.now() }
    }).catch(() => {});
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. EXECUTION ENGINE
// ═══════════════════════════════════════════════════════════════════════════

async function executeInstructions(instructions) {
  
  // 1. Block URLs (Background)
  if (instructions.block_urls?.length) {
    await blockURLs(instructions.block_urls);
  }

  // 2. Tab Actions (Background)
  if (instructions.tab_action) {
    await executeTabAction(instructions.tab_action);
  }

  // 3. Permanent Rules (Storage)
  if (instructions.add_permanent_rules) {
    await addPermanentRules(instructions.add_permanent_rules);
  }

  // 4. JS/CSS/DOM Actions (Content Script)
  const contentActions = {
    remove_selectors: instructions.remove_selectors,
    inject_css: instructions.inject_css,
    rewrite_text: instructions.rewrite_text,
    highlight_selector: instructions.highlight_selector,
    scroll_to_selector: instructions.scroll_to_selector
  };

  // Send to active tab
  await sendToActiveTab('EXECUTE_ACTIONS', contentActions);

  // 5. Arbitrary JS Execution (Scripting API)
  if (instructions.execute_js) {
    await executeArbitraryJS(instructions.execute_js);
  }
}

async function executeArbitraryJS(jsCode) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: (code) => {
      try {
        const fn = new Function(code);
        fn();
      } catch (e) {
        console.error("Ester AI JS Error:", e);
      }
    },
    args: [jsCode]
  }).catch(err => console.error('Scripting error:', err));
}

async function sendToActiveTab(type, data) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  
  await ensureContentScriptInjected(tab.id);
  chrome.tabs.sendMessage(tab.id, { type, data }).catch(err => console.log('Tab msg failed:', err));
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. BLOCK URLS (DeclarativeNetRequest)
// ═══════════════════════════════════════════════════════════════════════════

async function blockURLs(patterns) {
  
  const newRules = patterns.map((pattern, i) => ({
    id: Math.floor(Math.random() * 1000000) + i + 1,
    priority: 1,
    action: { type: 'block' },
    condition: {
      urlFilter: pattern.replace(/\*/g, ''), // simple cleanup
      resourceTypes: ['sub_frame', 'script', 'image', 'media', 'xmlhttprequest']
    }
  }));

  await chrome.declarativeNetRequest.updateDynamicRules({
    addRules: newRules,
    removeRuleIds: [] // Accumulate rules for now
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. FALLBACK & HELPERS
// ═══════════════════════════════════════════════════════════════════════════

async function executeFallbackMode(text) {
  // Basic keywords
  const lower = text.toLowerCase();
  const fallbackActions = { remove_selectors: [] };

  if (lower.includes('ad') || lower.includes('block')) {
    fallbackActions.remove_selectors.push('.ad', '.ads', 'iframe[id*="google"]', '.ytp-ad-module');
  }
  if (lower.includes('short')) {
    fallbackActions.remove_selectors.push('ytd-reel-shelf-renderer', '[is-shorts]');
  }

  if (fallbackActions.remove_selectors.length) {
    await sendToActiveTab('EXECUTE_ACTIONS', fallbackActions);
  }
}

async function ensureContentScriptInjected(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'PING' });
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
  }
}

async function getPageInfo() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return { title: '', hostname: '' };
  return { title: tab.title, hostname: new URL(tab.url).hostname };
}

async function startElementPicker() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  await ensureContentScriptInjected(tab.id);
  chrome.tabs.sendMessage(tab.id, { type: 'START_PICKER' });
}

function handleElementSelected(msg) {
  chrome.runtime.sendMessage({
    type: 'ELEMENT_PICKED',
    selector: msg.selector,
    html: msg.html
  }).catch(() => {});
}

async function executeTabAction(action) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  if (action.action === 'reload') chrome.tabs.reload(tab.id);
  if (action.action === 'navigate' && action.url) chrome.tabs.update(tab.id, { url: action.url });
  if (action.action === 'close') chrome.tabs.remove(tab.id);
}

// Permanent Rules Logic
async function addPermanentRules(rules) {
  const { permanentRules } = await chrome.storage.local.get('permanentRules');
  const updated = permanentRules || { selectors: [], css: '', urls: [] };
  
  if (rules.selectors) updated.selectors.push(...rules.selectors);
  if (rules.css) updated.css += '\n' + rules.css;
  if (rules.urls) updated.urls.push(...rules.urls);
  
  await chrome.storage.local.set({ permanentRules: updated });
  
  // If URLs, apply blocking immediately
  if (rules.urls) await blockURLs(rules.urls);
}

async function getPermanentRules() {
  const { permanentRules } = await chrome.storage.local.get('permanentRules');
  return { rules: permanentRules || { selectors: [], css: '', urls: [] } };
}

async function clearAllRules() {
  await chrome.storage.local.remove('permanentRules');
  const rules = await chrome.declarativeNetRequest.getDynamicRules();
  const ids = rules.map(r => r.id);
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: ids });
}
