// Ester AI DevTools Integration

chrome.devtools.panels.create(
  'Ester AI',
  'icon48.png',
  'devtools-panel.html',
  function(panel) {
    console.log('Ester AI DevTools panel created');
  }
);
