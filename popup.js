// ═══════════════════════════════════════════════════════════════════════════
// ESTER AI v5.0 - ADVANCED POPUP SCRIPT
// Tabbed Interface with Full Feature Set
// ═══════════════════════════════════════════════════════════════════════════


// State
let chatHistory = [];
let actionHistory = [];
let selectedImage = null;
let isProcessing = false;
let currentTab = 'chat';

// DOM Elements
let messageInput, sendBtn, chatHistoryDiv, pickerBtn, clearRulesBtn, typingIndicator;
let historyList, cssInput, jsInput, minPrice, maxPrice, hideText;

// ═══════════════════════════════════════════════════════════════════════════
// 1. INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  
  // Get DOM elements
  messageInput = document.getElementById('messageInput');
  sendBtn = document.getElementById('sendBtn');
  chatHistoryDiv = document.getElementById('chatHistory');
  pickerBtn = document.getElementById('pickerBtn');
  clearRulesBtn = document.getElementById('clearRulesBtn');
  typingIndicator = document.getElementById('typing');
  
  // Tools tab elements
  historyList = document.getElementById('historyList');
  cssInput = document.getElementById('cssInput');
  jsInput = document.getElementById('jsInput');
  minPrice = document.getElementById('minPrice');
  maxPrice = document.getElementById('maxPrice');
  hideText = document.getElementById('hideText');

  // Verify critical elements
  if (!messageInput || !sendBtn || !chatHistoryDiv) {
    console.error('[POPUP v5.0] ❌ Critical DOM elements missing!');
    return;
  }


  // Load data from storage
  loadChatHistory();
  loadActionHistory();

  // Setup tab navigation
  setupTabs();

  // Setup event listeners
  setupEventListeners();

});

// ═══════════════════════════════════════════════════════════════════════════
// 2. TAB MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

function setupTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      
      // Update active states
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`tab-${tabName}`).classList.add('active');
      
      currentTab = tabName;
      
      // Update content when switching tabs
      if (tabName === 'history') {
        renderActionHistory();
      }
    });
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════════════════

function setupEventListeners() {
  // Chat
  sendBtn.addEventListener('click', handleSendMessage);
  messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  // Header actions
  if (pickerBtn) pickerBtn.addEventListener('click', handlePickElement);
  if (clearRulesBtn) clearRulesBtn.addEventListener('click', handleClearRules);

  // Macro buttons
  document.querySelectorAll('.macro-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const macro = btn.getAttribute('data-macro');
      executeMacro(macro);
    });
  });

  // Action buttons
  const extractMediaBtn = document.getElementById('extractMediaBtn');
  const findByTextBtn = document.getElementById('findByTextBtn');
  const reloadPageBtn = document.getElementById('reloadPageBtn');
  const scrollTopBtn = document.getElementById('scrollTopBtn');

  if (extractMediaBtn) extractMediaBtn.addEventListener('click', extractMedia);
  if (findByTextBtn) findByTextBtn.addEventListener('click', findByText);
  if (reloadPageBtn) reloadPageBtn.addEventListener('click', reloadPage);
  if (scrollTopBtn) scrollTopBtn.addEventListener('click', scrollToTop);

  // Tools tab buttons
  const injectCssBtn = document.getElementById('injectCssBtn');
  const executeJsBtn = document.getElementById('executeJsBtn');
  const filterPriceBtn = document.getElementById('filterPriceBtn');
  const hideTextBtn = document.getElementById('hideTextBtn');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  if (injectCssBtn) injectCssBtn.addEventListener('click', injectCustomCSS);
  if (executeJsBtn) executeJsBtn.addEventListener('click', executeCustomJS);
  if (filterPriceBtn) filterPriceBtn.addEventListener('click', filterByPrice);
  if (hideTextBtn) hideTextBtn.addEventListener('click', hideByText);
  if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', clearHistory);

  // API Key management
  const apiKeyInput = document.getElementById('apiKeyInput');
  const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
  
  if (saveApiKeyBtn && apiKeyInput) {
    // Load existing API key
    chrome.storage.local.get('apiKey', (result) => {
      if (result.apiKey) {
        apiKeyInput.value = result.apiKey;
      }
    });
    
    saveApiKeyBtn.addEventListener('click', async () => {
      const apiKey = apiKeyInput.value.trim();
      if (apiKey) {
        await chrome.storage.local.set({ apiKey });
        addMessage('ai', '✅ API key saved successfully!');
      } else {
        addMessage('ai', '⚠️ Please enter a valid API key.');
      }
    });
  }

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    
    if (msg.type === 'AI_RESPONSE') {
      handleAIResponse(msg.data);
    }
    
    if (msg.type === 'ELEMENT_PICKED') {
      handleElementPicked(msg);
    }

    if (msg.type === 'MEDIA_EXTRACTED') {
      handleMediaExtracted(msg.data);
    }

    if (msg.type === 'DATA_EXTRACTED') {
      handleDataExtracted(msg.data);
    }

    if (msg.type === 'SEARCH_RESULTS') {
      handleSearchResults(msg.data);
    }
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. CHAT FUNCTIONALITY
// ═══════════════════════════════════════════════════════════════════════════

async function handleSendMessage() {
  const text = messageInput.value.trim();
  
  if (!text || isProcessing) return;


  addMessage('user', text);
  messageInput.value = '';
  
  showTyping(true);
  isProcessing = true;
  sendBtn.disabled = true;

  try {
    await chrome.runtime.sendMessage({
      type: 'SEND_MESSAGE',
      data: { text, image: selectedImage }
    });

    addActionToHistory(`Chat: ${text}`);
    selectedImage = null;

  } catch (error) {
    console.error('[POPUP v5.0] ❌ Failed to send message:', error);
    addMessage('ai', 'Error: Could not connect to background service.');
    showTyping(false);
    isProcessing = false;
    sendBtn.disabled = false;
  }
}

function handleAIResponse(data) {
  
  showTyping(false);
  isProcessing = false;
  sendBtn.disabled = false;

  if (data.text) {
    addMessage('ai', data.text);
  }
}

function addMessage(role, text) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  messageDiv.textContent = text;
  
  chatHistoryDiv.appendChild(messageDiv);
  chatHistoryDiv.scrollTop = chatHistoryDiv.scrollHeight;

  chatHistory.push({ role, text, timestamp: Date.now() });
  saveChatHistory();
}

function showTyping(show) {
  if (typingIndicator) {
    typingIndicator.classList.toggle('hidden', !show);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. ELEMENT PICKER
// ═══════════════════════════════════════════════════════════════════════════

async function handlePickElement() {
  
  try {
    await chrome.runtime.sendMessage({ type: 'START_PICKER' });
    addMessage('ai', '🎯 Picker activated. Click any element on the page.');
    addActionToHistory('Element picker activated');
  } catch (error) {
    console.error('[POPUP v5.0] ❌ Failed to start picker:', error);
    addMessage('ai', 'Error: Could not start element picker.');
  }
}

function handleElementPicked(data) {
  
  const message = `Selected: ${data.selector}\n${data.path ? `Path: ${data.path}` : ''}`;
  addMessage('ai', message);
  
  if (messageInput) {
    messageInput.value = `Remove: ${data.selector}`;
    messageInput.focus();
  }
  
  addActionToHistory(`Picked element: ${data.selector}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. MACRO ACTIONS
// ═══════════════════════════════════════════════════════════════════════════

async function executeMacro(macroName) {
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: { macro: macroName }
    });
    
    addMessage('ai', `✅ Macro "${macroName}" executed`);
    addActionToHistory(`Macro: ${macroName}`);
  } catch (error) {
    console.error('[POPUP v5.0] ❌ Macro failed:', error);
    addMessage('ai', `Error executing macro: ${macroName}`);
  }
}

async function extractMedia() {
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: { extract_media: true }
    });
    
    addMessage('ai', '🎬 Extracting media URLs...');
    addActionToHistory('Extract media URLs');
  } catch (error) {
    addMessage('ai', 'Error: Could not extract media.');
  }
}

function handleMediaExtracted(data) {
  
  let message = `Found ${data.videos.length} videos, ${data.audios.length} audios`;
  if (data.sources.length > 0) {
    message += `\n\nURLs:\n${data.sources.slice(0, 5).join('\n')}`;
  }
  
  addMessage('ai', message);
}

async function findByText() {
  const searchText = prompt('Enter text to search for:');
  if (!searchText) return;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: { find_by_text: searchText }
    });
    
    addActionToHistory(`Find by text: ${searchText}`);
  } catch (error) {
    addMessage('ai', 'Error: Could not search.');
  }
}

function handleSearchResults(data) {
  addMessage('ai', `🔍 Found ${data.count} matches for "${data.query}"`);
}

function handleDataExtracted(data) {
  addMessage('ai', `📊 Extracted ${data.count} items`);
}

async function reloadPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.reload(tab.id);
  addMessage('ai', '🔄 Page reloaded');
}

async function scrollToTop() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, {
    type: 'EXECUTE_ACTIONS',
    data: { execute_js: 'window.scrollTo({top: 0, behavior: "smooth"})' }
  });
  addMessage('ai', '⬆️ Scrolled to top');
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. TOOLS TAB ACTIONS
// ═══════════════════════════════════════════════════════════════════════════

async function injectCustomCSS() {
  const css = cssInput.value.trim();
  if (!css) return;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: { inject_css: css }
    });
    
    addMessage('ai', '✅ CSS injected');
    addActionToHistory('Injected custom CSS');
    cssInput.value = '';
  } catch (error) {
    addMessage('ai', 'Error: Could not inject CSS.');
  }
}

async function executeCustomJS() {
  const js = jsInput.value.trim();
  if (!js) return;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: { execute_js: js }
    });
    
    addMessage('ai', '✅ JavaScript executed');
    addActionToHistory('Executed custom JS');
    jsInput.value = '';
  } catch (error) {
    addMessage('ai', 'Error: Could not execute JS.');
  }
}

async function filterByPrice() {
  const min = parseInt(minPrice.value) || 0;
  const max = parseInt(maxPrice.value) || 999999;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: {
        filter_content: {
          price_range: { min, max }
        }
      }
    });
    
    addMessage('ai', `✅ Filtered products: $${min}-$${max}`);
    addActionToHistory(`Price filter: ${min}-${max}`);
  } catch (error) {
    addMessage('ai', 'Error: Could not filter.');
  }
}

async function hideByText() {
  const text = hideText.value.trim();
  if (!text) return;
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      type: 'EXECUTE_ACTIONS',
      data: {
        filter_content: {
          text_contains: text,
          mode: 'hide'
        }
      }
    });
    
    addMessage('ai', `✅ Hidden elements containing: "${text}"`);
    addActionToHistory(`Hide by text: ${text}`);
    hideText.value = '';
  } catch (error) {
    addMessage('ai', 'Error: Could not hide.');
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 8. CLEAR RULES
// ═══════════════════════════════════════════════════════════════════════════

async function handleClearRules() {
  if (!confirm('Clear all permanent rules and URL blocks?')) return;

  try {
    await chrome.runtime.sendMessage({ type: 'CLEAR_ALL_RULES' });
    addMessage('ai', '🧹 All rules cleared. Reload pages to see changes.');
    addActionToHistory('Cleared all rules');
  } catch (error) {
    addMessage('ai', 'Error: Could not clear rules.');
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 9. HISTORY MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

function addActionToHistory(action) {
  actionHistory.push({
    action,
    timestamp: Date.now()
  });
  
  if (actionHistory.length > 50) {
    actionHistory = actionHistory.slice(-50);
  }
  
  saveActionHistory();
}

function renderActionHistory() {
  if (!historyList) return;
  
  historyList.innerHTML = '';
  
  if (actionHistory.length === 0) {
    historyList.innerHTML = '<p class="empty-state">No actions yet</p>';
    return;
  }
  
  actionHistory.slice().reverse().forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    
    const time = new Date(item.timestamp).toLocaleTimeString();
    div.innerHTML = `
      <div class="history-item-time">${time}</div>
      <div class="history-item-action">${item.action}</div>
    `;
    
    historyList.appendChild(div);
  });
}

function clearHistory() {
  if (!confirm('Clear action history?')) return;
  
  actionHistory = [];
  saveActionHistory();
  renderActionHistory();
  addMessage('ai', '✅ History cleared');
}

// ═══════════════════════════════════════════════════════════════════════════
// 10. STORAGE
// ═══════════════════════════════════════════════════════════════════════════

async function loadChatHistory() {
  try {
    const result = await chrome.storage.local.get('chatHistory');
    if (result.chatHistory && Array.isArray(result.chatHistory)) {
      chatHistory = result.chatHistory;
      
      const recentMessages = chatHistory.slice(-50);
      recentMessages.forEach(msg => {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${msg.role}`;
        messageDiv.textContent = msg.text;
        chatHistoryDiv.appendChild(messageDiv);
      });
      
      chatHistoryDiv.scrollTop = chatHistoryDiv.scrollHeight;
    }
  } catch (error) {
    console.error('[POPUP v5.0] Failed to load chat history:', error);
  }
}

async function saveChatHistory() {
  try {
    if (chatHistory.length > 100) {
      chatHistory = chatHistory.slice(-100);
    }
    await chrome.storage.local.set({ chatHistory });
  } catch (error) {
    console.error('[POPUP v5.0] Failed to save chat history:', error);
  }
}

async function loadActionHistory() {
  try {
    const result = await chrome.storage.local.get('actionHistory');
    if (result.actionHistory && Array.isArray(result.actionHistory)) {
      actionHistory = result.actionHistory;
    }
  } catch (error) {
    console.error('[POPUP v5.0] Failed to load action history:', error);
  }
}

async function saveActionHistory() {
  try {
    await chrome.storage.local.set({ actionHistory });
  } catch (error) {
    console.error('[POPUP v5.0] Failed to save action history:', error);
  }
}
