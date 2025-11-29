// ═══════════════════════════════════════════════════════════════════════════
// ESTER AI v5.0 - ADVANCED CONTENT SCRIPT
// Ultra Executor with AI-Powered DOM Control
// ═══════════════════════════════════════════════════════════════════════════

// Content Script Initialized

// State Management
let activeObserver = null;
let permanentRules = null;
let actionHistory = [];
let pickerMode = 'single'; // 'single', 'multi', 'parent'
let selectedElements = [];
let retryQueue = [];

// ═══════════════════════════════════════════════════════════════════════════
// 1. INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

(async () => {
  // Get permanent rules on load
  try {
    const response = await chrome.runtime.sendMessage({ type: 'GET_RULES' });
    if (response?.rules) {
      permanentRules = response.rules;
      applyPermanentRules();
      startMutationObserver();
    }
  } catch (e) {
    // Background might not be ready
  }
})();

// ═══════════════════════════════════════════════════════════════════════════
// 2. MESSAGE HANDLER
// ═══════════════════════════════════════════════════════════════════════════

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (msg.type === 'PING') {
    respond({ status: 'alive' });
    return;
  }

  if (msg.type === 'EXECUTE_ACTIONS') {
    handleAiActions(msg.data);
    respond({ success: true });
  }

  if (msg.type === 'START_PICKER') {
    activatePicker();
    respond({ success: true });
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. ADVANCED EXECUTION ENGINE
// ═══════════════════════════════════════════════════════════════════════════

function handleAiActions(actions) {
  
  // Record action in history
  actionHistory.push({ actions, timestamp: Date.now() });
  if (actionHistory.length > 50) actionHistory = actionHistory.slice(-50);

  // Advanced DOM operations
  if (actions.remove_selectors) {
    advancedRemove(actions.remove_selectors, actions.deep_mode);
  }

  if (actions.inject_css) {
    injectCSS(actions.inject_css);
  }

  if (actions.rewrite_text) {
    Object.entries(actions.rewrite_text).forEach(([sel, text]) => {
      smartRewrite(sel, text);
    });
  }

  if (actions.highlight_selector) {
    highlightElements(actions.highlight_selector);
  }

  if (actions.scroll_to_selector) {
    const el = document.querySelector(actions.scroll_to_selector);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // NEW: Filter content by criteria
  if (actions.filter_content) {
    filterContent(actions.filter_content);
  }

  // NEW: Extract media URLs
  if (actions.extract_media) {
    extractMediaURLs();
  }

  // NEW: Macro actions
  if (actions.macro) {
    executeMacro(actions.macro);
  }

  // NEW: Data extraction
  if (actions.extract_data) {
    extractData(actions.extract_data);
  }

  // NEW: Find by text
  if (actions.find_by_text) {
    findByText(actions.find_by_text);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. ADVANCED DOM OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

function advancedRemove(selectors, deepMode = false) {
  if (!selectors || !selectors.length) return;
  
  selectors.forEach(selector => {
    const elements = smartQuery(selector);
    elements.forEach(el => {
      if (deepMode) {
        // Deep mode: remove parent container if element is deeply nested
        let target = el;
        let depth = 0;
        while (target.parentElement && depth < 5) {
          const parent = target.parentElement;
          // If parent only contains this element or has ad/sponsored indicators
          if (parent.children.length === 1 || 
              parent.className.match(/ad|sponsor|promo/i) ||
              parent.getAttribute('data-ad')) {
            target = parent;
            depth++;
          } else {
            break;
          }
        }
        target.remove();
      } else {
        el.remove();
      }
    });
  });
  
  // CSS hide as backup
  const selectorString = selectors.join(',');
  injectCSS(`${selectorString} { display: none !important; visibility: hidden !important; }`);
}

function smartQuery(selector) {
  // Try multiple selector strategies with auto-retry
  const strategies = [
    () => document.querySelectorAll(selector),
    () => document.querySelectorAll(`[class*="${selector}"]`),
    () => document.querySelectorAll(`[id*="${selector}"]`),
    () => findByTextContent(selector),
    () => findByAttribute(selector)
  ];
  
  for (const strategy of strategies) {
    try {
      const results = strategy();
      if (results && results.length > 0) {
        return Array.from(results);
      }
    } catch (e) {}
  }
  
  return [];
}

function findByTextContent(text) {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
    {
      acceptNode: (node) => {
        return node.textContent.includes(text) ? 
          NodeFilter.FILTER_ACCEPT : 
          NodeFilter.FILTER_SKIP;
      }
    }
  );
  
  const results = [];
  let node;
  while (node = walker.nextNode()) {
    results.push(node);
  }
  return results;
}

function findByAttribute(value) {
  return Array.from(document.querySelectorAll('*')).filter(el => {
    return Array.from(el.attributes).some(attr => 
      attr.value.includes(value)
    );
  });
}

function smartRewrite(selector, newText) {
  const elements = smartQuery(selector);
  elements.forEach(el => {
    // Preserve structure, only change text
    const textNodes = getTextNodes(el);
    if (textNodes.length > 0) {
      textNodes[0].nodeValue = newText;
    } else {
      el.textContent = newText;
    }
  });
}

function getTextNodes(el) {
  const walker = document.createTreeWalker(
    el,
    NodeFilter.SHOW_TEXT,
    null
  );
  const textNodes = [];
  let node;
  while (node = walker.nextNode()) {
    if (node.nodeValue.trim()) textNodes.push(node);
  }
  return textNodes;
}

function highlightElements(selector) {
  const elements = smartQuery(selector);
  elements.forEach(el => {
    el.style.outline = "4px solid #00ff00";
    el.style.transition = "outline 0.3s";
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    
    // Remove highlight after 3 seconds
    setTimeout(() => {
      el.style.outline = "";
    }, 3000);
  });
}

function injectCSS(css) {
  if (!css) return;
  const style = document.createElement('style');
  style.textContent = css;
  style.id = 'ester-ai-style-' + Math.random().toString(36).substr(2, 9);
  (document.head || document.documentElement).appendChild(style);
}

function applyPermanentRules() {
  if (!permanentRules) return;
  if (permanentRules.selectors?.length) advancedRemove(permanentRules.selectors);
  if (permanentRules.css) injectCSS(permanentRules.css);
  if (permanentRules.js) {
    try { new Function(permanentRules.js)(); } catch(e) {}
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. MUTATION OBSERVER (DYNAMIC SITES)
// ═══════════════════════════════════════════════════════════════════════════

function startMutationObserver() {
  if (activeObserver) activeObserver.disconnect();

  activeObserver = new MutationObserver((mutations) => {
    let shouldProcess = false;
    for (const m of mutations) {
      if (m.addedNodes.length) {
        shouldProcess = true; 
        break;
      }
    }

    if (shouldProcess && permanentRules?.selectors?.length) {
      // Debounce slightly
      requestAnimationFrame(() => {
        advancedRemove(permanentRules.selectors);
      });
    }
  });

  activeObserver.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. ADVANCED CONTENT FILTERING
// ═══════════════════════════════════════════════════════════════════════════

function filterContent(criteria) {
  
  if (criteria.price_range) {
    filterByPriceRange(criteria.price_range.min, criteria.price_range.max);
  }
  
  if (criteria.text_contains) {
    filterByText(criteria.text_contains, criteria.mode || 'hide');
  }
  
  if (criteria.remove_pattern) {
    removeByPattern(criteria.remove_pattern);
  }
}

function filterByPriceRange(min, max) {
  const priceRegex = /[\$€£¥₹]?\s?(\d+[,.]?\d*)/g;
  const allElements = Array.from(document.querySelectorAll('*'));
  
  allElements.forEach(el => {
    const text = el.textContent;
    const matches = text.match(priceRegex);
    
    if (matches) {
      matches.forEach(match => {
        const price = parseFloat(match.replace(/[^\d.]/g, ''));
        if (!isNaN(price)) {
          if (price < min || price > max) {
            // Find product container (go up DOM tree)
            let container = el;
            let depth = 0;
            while (container && depth < 10) {
              if (container.className.match(/product|item|card|result/i)) {
                container.style.display = 'none';
                break;
              }
              container = container.parentElement;
              depth++;
            }
          }
        }
      });
    }
  });
}

function filterByText(searchText, mode = 'hide') {
  const elements = findByTextContent(searchText);
  
  elements.forEach(el => {
    if (mode === 'hide') {
      el.style.display = 'none';
    } else if (mode === 'highlight') {
      el.style.background = 'yellow';
      el.style.fontWeight = 'bold';
    } else if (mode === 'show_only') {
      // Hide everything except matching elements
      el.style.display = 'block';
      el.style.position = 'relative';
      el.style.zIndex = '9999';
    }
  });
}

function removeByPattern(pattern) {
  const regex = new RegExp(pattern, 'i');
  const allElements = Array.from(document.querySelectorAll('*'));
  
  allElements.forEach(el => {
    if (regex.test(el.textContent) || 
        regex.test(el.className) || 
        regex.test(el.id)) {
      el.remove();
    }
  });
}

function findByText(searchText) {
  const results = findByTextContent(searchText);
  
  // Send results back to popup
  chrome.runtime.sendMessage({
    type: 'SEARCH_RESULTS',
    data: {
      query: searchText,
      count: results.length,
      elements: results.slice(0, 10).map(el => ({
        tag: el.tagName,
        text: el.textContent.substring(0, 100),
        selector: generateSelector(el)
      }))
    }
  }).catch(() => {});
  
  // Highlight results
  results.forEach((el, i) => {
    el.style.outline = '3px solid #ff6b6b';
    el.setAttribute('data-ester-search-result', i);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 7. MEDIA INTELLIGENCE
// ═══════════════════════════════════════════════════════════════════════════

function extractMediaURLs() {
  
  const mediaData = {
    videos: [],
    audios: [],
    sources: []
  };
  
  // Find all video and audio elements
  document.querySelectorAll('video, audio').forEach(media => {
    const data = {
      tag: media.tagName.toLowerCase(),
      src: media.src || media.currentSrc,
      type: media.type,
      duration: media.duration,
      sources: []
    };
    
    // Check for source elements
    media.querySelectorAll('source').forEach(source => {
      data.sources.push({
        src: source.src,
        type: source.type
      });
    });
    
    // Try to find m3u8 or blob URLs
    if (!data.src) {
      const blobUrl = findBlobURL(media);
      if (blobUrl) data.src = blobUrl;
    }
    
    if (media.tagName === 'VIDEO') {
      mediaData.videos.push(data);
    } else {
      mediaData.audios.push(data);
    }
  });
  
  // Search for media URLs in scripts
  document.querySelectorAll('script').forEach(script => {
    const content = script.textContent;
    
    // Look for common media URL patterns
    const urlPatterns = [
      /https?:\/\/[^\s"']+\.m3u8/g,
      /https?:\/\/[^\s"']+\.mp4/g,
      /https?:\/\/[^\s"']+\.mp3/g,
      /blob:[^\s"']+/g
    ];
    
    urlPatterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        mediaData.sources.push(...matches);
      }
    });
  });
  
  // Send results to popup
  chrome.runtime.sendMessage({
    type: 'MEDIA_EXTRACTED',
    data: mediaData
  }).catch(() => {});
  
}

function findBlobURL(element) {
  // Try to access internal properties (may not work due to security)
  try {
    if (element.mozSrcObject) return URL.createObjectURL(element.mozSrcObject);
    if (element.srcObject) return URL.createObjectURL(element.srcObject);
  } catch (e) {}
  
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════
// 8. MACRO SYSTEM
// ═══════════════════════════════════════════════════════════════════════════

function executeMacro(macroName) {
  
  const macros = {
    'clean_page': () => {
      advancedRemove(['aside', 'nav', 'header', 'footer', '[class*="sidebar"]', '[class*="ad"]']);
    },
    
    'focus_content': () => {
      const main = document.querySelector('main, article, [role="main"]');
      if (main) {
        document.body.innerHTML = '';
        document.body.appendChild(main);
        injectCSS('body { max-width: 800px; margin: 0 auto; padding: 20px; }');
      }
    },
    
    'remove_distractions': () => {
      advancedRemove([
        '[class*="popup"]', '[class*="modal"]', '[class*="overlay"]',
        '[class*="banner"]', '[class*="notification"]', '[class*="toast"]',
        '[class*="ad"]', '[class*="sponsor"]', '[class*="promo"]'
      ]);
    },
    
    'dark_mode': () => {
      injectCSS(`
        * {
          background-color: #1a1a1a !important;
          color: #e0e0e0 !important;
          border-color: #333 !important;
        }
        img, video { opacity: 0.9; }
      `);
    },
    
    'increase_font': () => {
      injectCSS(`
        * {
          font-size: 150% !important;
          line-height: 1.6 !important;
        }
      `);
    },
    
    'hide_sidebars': () => {
      advancedRemove(['aside', '[class*="sidebar"]', '[class*="side-bar"]', '[role="complementary"]']);
    },
    
    'show_only_images': () => {
      document.querySelectorAll('*:not(img):not(body):not(html)').forEach(el => {
        if (!el.querySelector('img')) {
          el.style.display = 'none';
        }
      });
    },
    
    'show_only_videos': () => {
      document.querySelectorAll('*:not(video):not(body):not(html)').forEach(el => {
        if (!el.querySelector('video')) {
          el.style.display = 'none';
        }
      });
    },
    
    'extract_article': () => {
      const article = document.querySelector('article, [role="article"], .article, #article');
      if (article) {
        document.body.innerHTML = '';
        document.body.appendChild(article.cloneNode(true));
        injectCSS('body { max-width: 700px; margin: 40px auto; font-size: 18px; line-height: 1.8; }');
      }
    }
  };
  
  if (macros[macroName]) {
    macros[macroName]();
  } else {
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 9. DATA EXTRACTION ENGINE
// ═══════════════════════════════════════════════════════════════════════════

function extractData(config) {
  
  const results = [];
  
  if (config.selector) {
    const elements = smartQuery(config.selector);
    elements.forEach(el => {
      const data = {};
      
      if (config.fields) {
        config.fields.forEach(field => {
          if (field === 'text') {
            data.text = el.textContent.trim();
          } else if (field === 'html') {
            data.html = el.innerHTML;
          } else if (field.startsWith('attr:')) {
            const attrName = field.split(':')[1];
            data[attrName] = el.getAttribute(attrName);
          } else if (field.startsWith('css:')) {
            const cssSelector = field.split(':')[1];
            const subEl = el.querySelector(cssSelector);
            if (subEl) data[field] = subEl.textContent.trim();
          }
        });
      } else {
        data.text = el.textContent.trim();
      }
      
      results.push(data);
    });
  }
  
  // Send extracted data back to popup
  chrome.runtime.sendMessage({
    type: 'DATA_EXTRACTED',
    data: {
      config,
      results,
      count: results.length
    }
  }).catch(() => {});
  
}

// ═══════════════════════════════════════════════════════════════════════════
// 10. ULTRA ELEMENT PICKER
// ═══════════════════════════════════════════════════════════════════════════

function activatePicker() {
  selectedElements = [];
  
  const overlay = document.createElement('div');
  overlay.id = 'ester-picker-overlay';
  document.body.appendChild(overlay);

  const highlighter = document.createElement('div');
  highlighter.id = 'ester-picker-highlighter';
  document.body.appendChild(highlighter);
  
  // Info tooltip
  const tooltip = document.createElement('div');
  tooltip.id = 'ester-picker-tooltip';
  tooltip.style.cssText = `
    position: absolute;
    background: rgba(0,0,0,0.9);
    color: white;
    padding: 8px 12px;
    border-radius: 6px;
    font-family: monospace;
    font-size: 11px;
    z-index: 2147483648;
    pointer-events: none;
    white-space: nowrap;
    line-height: 1.4;
  `;
  document.body.appendChild(tooltip);

  let currentElement = null;

  function onHover(e) {
    e.stopPropagation();
    const el = e.target;
    if (el.id?.startsWith('ester-picker-')) return;
    
    currentElement = el;

    const rect = el.getBoundingClientRect();
    highlighter.style.top = rect.top + window.scrollY + 'px';
    highlighter.style.left = rect.left + window.scrollX + 'px';
    highlighter.style.width = rect.width + 'px';
    highlighter.style.height = rect.height + 'px';
    
    // Update tooltip with element info
    const info = getElementInfo(el);
    tooltip.innerHTML = `
      <div><strong>${info.tag}</strong></div>
      ${info.id ? `<div>ID: ${info.id}</div>` : ''}
      ${info.classes ? `<div>Class: ${info.classes}</div>` : ''}
      <div>Size: ${Math.round(rect.width)}×${Math.round(rect.height)}</div>
      <div>Path: ${info.path}</div>
    `;
    
    tooltip.style.top = (rect.top + window.scrollY - tooltip.offsetHeight - 5) + 'px';
    tooltip.style.left = (rect.left + window.scrollX) + 'px';
  }

  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    
    let targetElement = currentElement;
    
    // SHIFT = pick parent
    if (e.shiftKey && targetElement.parentElement) {
      targetElement = targetElement.parentElement;
      highlightTemporary(targetElement);
    }
    
    // CTRL = multi-select
    if (e.ctrlKey || e.metaKey) {
      selectedElements.push(targetElement);
      highlightTemporary(targetElement);
      return; // Don't cleanup, continue picking
    }
    
    // Regular click or final multi-select
    const selector = generateAdvancedSelector(targetElement);
    const path = getDOMPath(targetElement);
    const rect = targetElement.getBoundingClientRect();
    
    chrome.runtime.sendMessage({
      type: 'ELEMENT_SELECTED',
      selector: selector,
      path: path,
      html: targetElement.outerHTML.substring(0, 200),
      innerText: targetElement.innerText?.substring(0, 100),
      boundingBox: {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height
      },
      multiSelect: selectedElements.length > 0,
      selectedCount: selectedElements.length
    });

    cleanup();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') cleanup();
  }

  function cleanup() {
    document.removeEventListener('mouseover', onHover, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    if (overlay.parentNode) overlay.remove();
    if (highlighter.parentNode) highlighter.remove();
    if (tooltip.parentNode) tooltip.remove();
    selectedElements = [];
  }

  document.addEventListener('mouseover', onHover, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown, true);
}

function getElementInfo(el) {
  return {
    tag: el.tagName.toLowerCase(),
    id: el.id || null,
    classes: el.className && typeof el.className === 'string' ? 
      el.className.split(' ').filter(c => c && !c.startsWith('ester-')).join('.') : null,
    path: getDOMPath(el).substring(0, 50)
  };
}

function getDOMPath(el) {
  const path = [];
  while (el && el.nodeType === Node.ELEMENT_NODE) {
    let selector = el.nodeName.toLowerCase();
    if (el.id) {
      selector += '#' + el.id;
      path.unshift(selector);
      break;
    } else {
      let sibling = el;
      let nth = 1;
      while (sibling.previousElementSibling) {
        sibling = sibling.previousElementSibling;
        if (sibling.nodeName.toLowerCase() === selector) nth++;
      }
      if (nth > 1) selector += `:nth-of-type(${nth})`;
    }
    path.unshift(selector);
    el = el.parentElement;
  }
  return path.join(' > ');
}

function generateAdvancedSelector(el) {
  // Generate multiple fallback selectors
  const selectors = [];
  
  // 1. ID (highest priority)
  if (el.id) {
    selectors.push('#' + el.id);
  }
  
  // 2. Unique class combination
  if (el.className && typeof el.className === 'string') {
    const classes = el.className.trim().split(/\s+/).filter(c => c && !c.startsWith('ester-'));
    if (classes.length > 0) {
      selectors.push('.' + classes.join('.'));
    }
  }
  
  // 3. Data attributes
  Array.from(el.attributes).forEach(attr => {
    if (attr.name.startsWith('data-')) {
      selectors.push(`[${attr.name}="${attr.value}"]`);
    }
  });
  
  // 4. Tag + nth-child
  const parent = el.parentElement;
  if (parent) {
    const index = Array.from(parent.children).indexOf(el) + 1;
    selectors.push(`${el.tagName.toLowerCase()}:nth-child(${index})`);
  }
  
  // 5. Full path as last resort
  selectors.push(getDOMPath(el));
  
  return selectors[0]; // Return best selector
}

function generateSelector(el) {
  return generateAdvancedSelector(el);
}

function highlightTemporary(el) {
  const originalOutline = el.style.outline;
  el.style.outline = '3px solid #ff6b6b';
  el.style.transition = 'outline 0.3s';
  
  setTimeout(() => {
    el.style.outline = originalOutline;
  }, 3000);
}
