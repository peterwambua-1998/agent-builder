/**
 * Koden Web Widget Embed Script
 * This script creates an embedded chat widget on client websites
 * Include in your website: <script src="https://your-domain/agents/{agentId}/embed.js" async></script>
 */

(function () {
  'use strict';

  // Configuration
  const scriptTag = document.currentScript;
  const agentId = scriptTag?.dataset.agentId || '';
  const projectId = scriptTag?.dataset.projectId || '';
  const position = scriptTag?.dataset.position || 'bottom-right';
  const color = decodeURIComponent(scriptTag?.dataset.color || '%233b82f6');
  const title = decodeURIComponent(scriptTag?.dataset.title || 'Chat%20with%20us');
  const customIcon = decodeURIComponent(scriptTag?.dataset.icon || '');
  const widgetSize = scriptTag?.dataset.size || 'medium';

  // API configuration - derive from script source
  let API_BASE;
  try {
    const src = scriptTag?.src;
    if (src) {
      const url = new URL(src);
      // Remove '/embed.js' and keep the rest as base
      API_BASE = `${url.origin}/agent`;
    } else {
      API_BASE = 'http://localhost:3027/agent'; // Fallback
    }
  } catch (e) {
    API_BASE = 'http://localhost:3027/agent';
  }

  // Launcher Icon Logic
  let launcherIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  if (customIcon && customIcon !== 'undefined' && customIcon !== 'null') {
    // If it's a relative path (from our upload system), prepend base URL
    // uploads usually start with /uploads or similar. 
    // Our config sheet sends the full URL for uploads if it's absolute, or path if relative.
    // Let's assume we need to handle relative paths by prepending the origin of API_BASE.
    let iconSrc = customIcon;
    if (customIcon.startsWith('/') && !customIcon.startsWith('//')) {
      // Remove /agents from API_BASE to get root for uploads if needed, 
      // but uploads are typically static assets served from root.
      // API_BASE is http://host:port/agents. We want http://host:port
      const rootUrl = API_BASE.replace(/\/agents$/, '');
      iconSrc = `${rootUrl}${customIcon}`;
    }

    launcherIcon = `<img src="${iconSrc}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;" />`;
  }

  const closeIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

  const WIDGET_ID = `koden-widget-${agentId}`;
  const SESSION_STORAGE_KEY = `koden_session_${agentId}`;
  const POSITION_CLASS = `koden-position-${position}`;

  // Icons (SVGs)
  const ICONS = {
    music: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    link: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    bot: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg>', // Simplified bot icon
    gmail: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    slack: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="3" height="8" x="13" y="2" rx="1.5"/><path d="M19 8.5V10h1.5A1.5 1.5 0 1 0 19 8.5"/><rect width="3" height="8" x="8" y="14" rx="1.5"/><path d="M5 15.5V14H3.5A1.5 1.5 0 1 0 5 15.5"/><rect width="8" height="3" x="14" y="13" rx="1.5"/><path d="M15.5 19H14v1.5a1.5 1.5 0 1 0 1.5-1.5"/><rect width="8" height="3" x="2" y="8" rx="1.5"/><path d="M8.5 5H10V3.5A1.5 1.5 0 1 0 8.5 5"/></svg>',
    telegram: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    discord: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><path d="M7.5 7.2A4.8 4.8 0 0 1 12 5.8a5.2 5.2 0 0 1 4.5 1.4c0 0 1.3-.6 1.3-.6 1.6 2.4 2.4 5.3 2.2 8.3 0 0-2.3 2-2.3 2-1-.7-1.8-1.5-1.8-1.5-.7.8-1.6 1.4-2.5 1.7-.9.3-1.9.4-2.8.2-1-.2-1.9-.7-2.7-1.4 0 0-.9.9-1.9 1.6 0 0-2.4-2.1-2.4-2.1-.2-2.9.6-5.8 2.1-8.2 0 0 1.3.6 1.3.6Z"/></svg>',
    sheet: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><line x1="3" x2="21" y1="9" y2="9"/><line x1="3" x2="21" y1="15" y2="15"/><line x1="9" x2="9" y1="9" y2="21"/><line x1="15" x2="15" y1="9" y2="21"/></svg>',
    check: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    cart: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
    restart: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>'
  };

  const LAUNCHER_ID = `koden-launcher-${agentId}`;

  // State management
  let sessionId = null;
  let isMinimized = false;
  let isOpen = false; // Widget starts closed

  /**
   * Create launcher DOM (the floating button)
   */
  function createLauncherDOM() {
    // Check if already exists
    if (document.getElementById(LAUNCHER_ID)) {
      return;
    }

    const launcher = document.createElement('button');
    launcher.id = LAUNCHER_ID;
    launcher.className = `koden-launcher-btn ${POSITION_CLASS}`;
    launcher.style.backgroundColor = color;
    launcher.innerHTML = `
      <div class="koden-launcher-icon open-icon">${launcherIcon}</div>
      <div class="koden-launcher-icon close-icon hidden">${closeIcon}</div>
    `;
    launcher.addEventListener('click', toggleWidget);
    document.body.appendChild(launcher);
  }
  let isLoading = false;
  let messagesContainer = null;
  let inputField = null;
  let sessionData = null;
  // Current input mode
  let currentInputMode = { type: 'text', config: null };

  /**
   * Initialize the widget
   */
  function initialize() {
    // Restore session if exists
    const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        if (parsed.sessionId && parsed.expiresAt > new Date().getTime()) {
          sessionId = parsed.sessionId;
          sessionData = parsed;
        }
      } catch (e) {
        console.warn('Failed to restore session:', e);
      }
    }

    // Add styles
    injectStyles();

    // Create widget elements
    createWidgetDOM();
    createLauncherDOM();
    attachEventListeners();

    // Create session if needed
    if (!sessionId) {
      createNewSession();
    } else {
      loadSessionMessages();
    }
  }

  /**
   * Inject CSS styles
   */
  function injectStyles() {
    const styleId = 'koden-widget-styles';
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .koden-widget-container {
        position: fixed;
        width: 380px;
        height: 500px;
        border-radius: 12px;
        box-shadow: 0 5px 40px rgba(0, 0, 0, 0.16);
        background: white;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
        z-index: 999999;
        display: flex;
        flex-direction: column;
        font-size: 14px;
        color: #333;
        overflow: hidden;
        transition: all 0.3s ease;
      }

      .koden-widget-container.minimized {
        height: auto;
        width: auto;
      }

      /* Position utilities */
      .koden-position-bottom-right {
        bottom: 20px;
        right: 20px;
      }

      .koden-position-bottom-left {
        bottom: 20px;
        left: 20px;
      }

      .koden-position-top-right {
        top: 20px;
        right: 20px;
      }

      .koden-position-top-left {
        top: 20px;
        left: 20px;
      }

      /* Header */
      .koden-header {
        background-color: ${color};
        color: white;
        padding: 16px;
        border-radius: 12px 12px 0 0;
        font-weight: 600;
        display: flex;
        justify-content: space-between;
        align-items: center;
        min-height: 50px;
        flex-wrap: wrap;
      }

      .koden-header-title {
        flex: 1;
        word-break: break-word;
      }

      .koden-header-buttons {
        display: flex;
        gap: 8px;
        margin-left: 8px;
      }

      .koden-btn-icon {
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        font-size: 18px;
        padding: 4px 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        transition: background-color 0.2s;
      }

      .koden-btn-icon:hover {
        background-color: rgba(255, 255, 255, 0.2);
      }

      /* Messages container */
      .koden-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        background-color: #f9f9f9;
      }

      .koden-messages::-webkit-scrollbar {
        width: 6px;
      }

      .koden-messages::-webkit-scrollbar-track {
        background: transparent;
      }

      .koden-messages::-webkit-scrollbar-thumb {
        background: #ddd;
        border-radius: 3px;
      }

      .koden-messages::-webkit-scrollbar-thumb:hover {
        background: #ccc;
      }

      /* Message bubble */
      .koden-message {
        display: flex;
        gap: 8px;
        animation: slideIn 0.3s ease;
      }

      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .koden-message.user {
        justify-content: flex-end;
      }

      .koden-message.user .koden-message-content {
        background-color: ${color};
        color: white;
      }

      .koden-message-wrapper {
        max-width: 80%;
        display: flex;
        flex-direction: column;
      }

      .koden-message-content {
        padding: 10px 14px;
        border-radius: 8px;
        word-wrap: break-word;
        line-height: 1.4;
      }

      .koden-message-time {
        font-size: 12px;
        color: #999;
        align-self: flex-end;
        margin-top: 4px;
      }

      /* Loading indicator */
      .koden-typing-indicator {
        display: flex;
        gap: 4px;
        padding: 10px 14px;
        background-color: white;
        border-radius: 8px;
        border: 1px solid #e0e0e0;
      }

      .koden-typing-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: #999;
        animation: typing 1.4s infinite;
      }

      .koden-typing-dot:nth-child(2) {
        animation-delay: 0.2s;
      }

      .koden-typing-dot:nth-child(3) {
        animation-delay: 0.4s;
      }

      @keyframes typing {
        0%, 60%, 100% {
          opacity: 0.5;
          transform: translateY(0);
        }
        30% {
          opacity: 1;
          transform: translateY(-10px);
        }
      }

      /* Input section */
      .koden-input-section {
        padding: 12px;
        background-color: white;
        border-top: 1px solid #e0e0e0;
        display: flex;
        gap: 8px;
        border-radius: 0 0 12px 12px;
        display: none; /* Hidden by default */
      }

      .koden-input-field {
        flex: 1;
        padding: 10px 12px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 14px;
        font-family: inherit;
        resize: none;
        max-height: 80px;
        line-height: 1.4;
      }

      .koden-input-field:focus {
        outline: none;
        border-color: ${color};
        box-shadow: 0 0 0 2px ${color}20;
      }

      .koden-input-field::placeholder {
        color: #999;
      }

      .koden-send-btn {
        padding: 10px 16px;
        background-color: ${color};
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        transition: background-color 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 44px;
        height: 40px;
      }

      .koden-send-btn:hover:not(:disabled) {
        background-color: color-mix(in srgb, ${color} 90%, black);
      }

      .koden-send-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      /* Buttons container */
      .koden-buttons-container {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 8px 0;
      }

      .koden-button {
        padding: 10px 16px;
        background-color: ${color};
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        transition: background-color 0.2s;
      }

      .koden-button:hover {
        background-color: color-mix(in srgb, ${color} 90%, black);
      }

      /* Form styles */
      .koden-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin: 8px 0;
      }

      .koden-form-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .koden-form-field label {
        font-weight: 500;
        font-size: 13px;
      }

      .koden-form-field input {
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 13px;
        font-family: inherit;
      }

      .koden-form-field input:focus {
        outline: none;
        border-color: ${color};
        box-shadow: 0 0 0 2px ${color}20;
      }

      .koden-form-submit {
        padding: 10px 16px;
        background-color: ${color};
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        transition: background-color 0.2s;
      }

      .koden-form-submit:hover {
        background-color: color-mix(in srgb, ${color} 90%, black);
      }

      /* Input container */
      .koden-input-container {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 8px 0;
      }

      .koden-input-container label {
        font-weight: 500;
        font-size: 13px;
      }

      .koden-input-field-custom {
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 6px;
        font-size: 13px;
        font-family: inherit;
      }

      .koden-input-field-custom:focus {
        outline: none;
        border-color: ${color};
        box-shadow: 0 0 0 2px ${color}20;
      }

      .koden-input-submit {
        padding: 10px 16px;
        background-color: ${color};
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        transition: background-color 0.2s;
      }

      .koden-input-submit:hover {
        background-color: color-mix(in srgb, ${color} 90%, black);
      }

      /* Empty state */
      .koden-empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        gap: 12px;
        color: #999;
        text-align: center;
      }

      .koden-empty-state-icon {
        font-size: 32px;
      }

      /* Error message */
      .koden-error-message {
        background-color: #fee;
        color: #c00;
        padding: 12px;
        border-radius: 6px;
        font-size: 13px;
        margin: 8px 0;
      }

      /* Minimized state */
      .koden-widget-container.minimized .koden-messages,
      .koden-widget-container.minimized .koden-input-section {
        display: none !important;
      }

      .koden-widget-container.minimized .koden-header {
        border-radius: 12px;
        margin: 0;
      }

      /* Responsive */
      @media (max-width: 480px) {
        .koden-widget-container {
          width: calc(100vw - 20px);
          height: calc(100vh - 40px);
          max-width: 100%;
          max-height: 100%;
          border-radius: 8px;
        }

        .koden-message-content {
          max-width: 85%;
        }
      }
    `;
    document.head.appendChild(style);

    // Add dynamic styles for launcher and visibility
    const extraStyle = document.createElement('style');
    extraStyle.textContent = `
      /* Launcher Button */
      .koden-launcher-btn {
        position: fixed;
        width: 60px;
        height: 60px;
        border-radius: 50%;
        background-color: ${color};
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        cursor: pointer;
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        transition: transform 0.2s, background-color 0.2s;
        border: none;
        outline: none;
      }
      .koden-launcher-btn:hover {
        transform: scale(1.05);
        background-color: color-mix(in srgb, ${color} 90%, black);
      }
      .koden-launcher-btn:active {
        transform: scale(0.95);
      }
      .koden-launcher-icon {
        width: 28px;
        height: 28px;
        transition: opacity 0.2s, transform 0.2s;
        position: absolute;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .koden-launcher-icon.hidden {
        opacity: 0;
        transform: rotate(90deg) scale(0);
      }
      
      /* Updated Container Visibility */
      .koden-widget-container {
        opacity: 0;
        pointer-events: none;
        transform: translateY(20px);
      }
      .koden-widget-container.open {
        opacity: 1;
        pointer-events: all;
        transform: translateY(0);
      }
      
      /* Adjusted positions to sit above launcher */
      .koden-widget-container.koden-position-bottom-right { bottom: 90px; right: 20px; }
      .koden-widget-container.koden-position-bottom-left { bottom: 90px; left: 20px; }
      .koden-widget-container.koden-position-top-right { top: 90px; right: 20px; }
      .koden-widget-container.koden-position-top-left { top: 90px; left: 20px; }
    `;
    document.head.appendChild(extraStyle);
  }

  /**
   * Create widget DOM structure
   */
  function createWidgetDOM() {
    // Check if already exists
    if (document.getElementById(WIDGET_ID)) {
      return;
    }

    // Create container
    const container = document.createElement('div');
    container.id = WIDGET_ID;
    container.className = `koden-widget-container ${POSITION_CLASS}`;

    // Create header
    const header = document.createElement('div');
    header.className = 'koden-header';
    header.innerHTML = `
      <div class="koden-header-title">${escapeHtml(title)}</div>
      <div class="koden-header-buttons">
        <button class="koden-btn-icon koden-btn-restart" title="Restart Conversation">${ICONS.restart}</button>
        <button class="koden-btn-icon koden-btn-minimize" title="Minimize">−</button>
        <button class="koden-btn-icon koden-btn-close" title="Close">✕</button>
      </div>
    `;

    // Create messages container
    messagesContainer = document.createElement('div');
    messagesContainer.className = 'koden-messages';
    messagesContainer.innerHTML = '<div class="koden-empty-state"><div class="koden-empty-state-icon">💬</div><div>Start a conversation</div></div>';

    // Create input section
    const inputSection = document.createElement('div');
    inputSection.className = 'koden-input-section';

    inputField = document.createElement('textarea');
    inputField.className = 'koden-input-field';
    inputField.placeholder = 'Type a message...';
    inputField.rows = 1;

    const sendBtn = document.createElement('button');
    sendBtn.className = 'koden-send-btn';
    sendBtn.innerHTML = '→';
    sendBtn.title = 'Send message';

    inputSection.appendChild(inputField);
    inputSection.appendChild(sendBtn);

    // Assemble widget
    container.appendChild(header);
    container.appendChild(messagesContainer);
    container.appendChild(inputSection);

    // Add to page
    document.body.appendChild(container);

    // Store button references for event handling
    container.querySelector('.koden-btn-minimize').addEventListener('click', toggleMinimize);
    container.querySelector('.koden-btn-close').addEventListener('click', toggleWidget);
    container.querySelector('.koden-btn-restart').addEventListener('click', restartSession);
    sendBtn.addEventListener('click', () => sendMessage());

    // Auto-resize textarea
    inputField.addEventListener('input', autoResizeTextarea);
    inputField.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  /**
   * Toggle Widget Visibility
   */
  function toggleWidget() {
    isOpen = !isOpen;
    const container = document.getElementById(WIDGET_ID);
    const launcher = document.getElementById(LAUNCHER_ID);

    if (container) {
      if (isOpen) {
        container.classList.add('open');
      } else {
        container.classList.remove('open');
      }
    }

    if (launcher) {
      const openIcon = launcher.querySelector('.open-icon');
      const closeIcon = launcher.querySelector('.close-icon');
      if (openIcon && closeIcon) {
        if (isOpen) {
          openIcon.classList.add('hidden');
          closeIcon.classList.remove('hidden');
        } else {
          openIcon.classList.remove('hidden');
          closeIcon.classList.add('hidden');
        }
      }
    }
  }

  /**
   * Restart Session
   */
  function restartSession() {
    if (confirm('Start a new conversation? Current chat history will be cleared.')) {
      // Close current session if exists
      if (sessionId) {
        closeSession();
      }

      // Clear local storage
      localStorage.removeItem(SESSION_STORAGE_KEY);
      sessionId = null;
      sessionData = null;

      // Clear UI
      if (messagesContainer) {
        messagesContainer.innerHTML = '';
      }

      // Start new
      createNewSession();
    }
  }

  /**
   * Auto-resize textarea based on content
   */
  function autoResizeTextarea() {
    inputField.style.height = 'auto';
    inputField.style.height = Math.min(inputField.scrollHeight, 80) + 'px';
  }

  /**
   * Attach event listeners
   */
  function attachEventListeners() {
    // Handle page visibility
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        // Refresh session when page becomes visible
        if (sessionId) {
          loadSessionMessages();
        }
      }
    });
  }

  /**
   * Create new session
   */
  async function createNewSession() {
    try {
      const response = await fetch(`${API_BASE}/${agentId}/web-session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projectId }) // Fixed: Empty object must be stringified
      });

      if (!response.ok) {
        throw new Error(`Failed to create session: ${response.statusText}`);
      }

      const data = await response.json();
      sessionId = data.sessionId;

      // Save session to localStorage
      sessionData = {
        sessionId: data.sessionId,
        agentId: data.agentId,
        domain: data.domain,
        createdAt: data.createdAt,
        expiresAt: new Date(data.expiresAt).getTime(),
      };

      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));

      // Clear empty state
      messagesContainer.innerHTML = '';

      logDebug('Session created:', sessionId);

      // Trigger workflow start immediately
      sendMessage('');

    } catch (error) {
      console.error('Failed to create session:', error);
      showError('Failed to connect. Please refresh the page.');
    }
  }

  /**
   * Load existing session messages
   */
  async function loadSessionMessages() {
    if (!sessionId) return;

    try {
      const response = await fetch(`${API_BASE}/${agentId}/web-session/${sessionId}/messages`);

      if (!response.ok) {
        if (response.status === 404) {
          // Session expired, create new one
          sessionId = null;
          localStorage.removeItem(SESSION_STORAGE_KEY);
          createNewSession();
          return;
        }
        throw new Error(`Failed to load messages: ${response.statusText}`);
      }

      const data = await response.json();
      const messages = data.messages || [];



      // Clear and rebuild messages
      messagesContainer.innerHTML = '';

      if (messages.length === 0) {
        // If no messages, trigger start
        sendMessage('');
        return;
      }

      messages.forEach((msg) => {
        console.log('msg', msg);

        if (msg.content.startsWith('{')) {
          let msgParsed = JSON.parse(msg.content);
          if (msgParsed.title) {
            appendMessage(JSON.parse(msg.content).title, msg.role, msg.timestamp)
          }
        } else {
          appendMessage(msg.content, msg.role, msg.timestamp);
        }
      });

      // Scroll to bottom
      scrollToBottom();
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  }

  /**
   * Show Input Section
   */
  function showInputSection(placeholder = 'Type a message...') {
    const inputSection = document.querySelector('.koden-input-section');
    if (inputSection) {
      inputSection.style.display = 'flex';
      if (inputField) {
        inputField.placeholder = placeholder;
        inputField.focus();
      }
      scrollToBottom();
    }
  }

  /**
   * Hide Input Section
   */
  function hideInputSection() {
    const inputSection = document.querySelector('.koden-input-section');
    if (inputSection) {
      inputSection.style.display = 'none';
    }
  }

  function hideFormSection() {
    const inputSection = document.querySelector('.koden-form');
    if (inputSection) {
      inputSection.style.display = 'none';
    }
  }

  function hideButtonSection() {
    const inputSection = document.querySelector('.koden-buttons-container');
    if (inputSection) {
      inputSection.style.display = 'none';
    }
  }

  /**
   * Send message
   */
  async function sendMessage(customMessage = null) {
    const message = customMessage !== null ? customMessage : inputField.value.trim();

    // Allow empty string for start trigger (customMessage === ''), but block empty user input
    if (!message && customMessage !== '') return;

    if (!sessionId) {
      showError('Session not initialized');
      return;
    }

    // Disable input during send
    isLoading = true;
    inputField.disabled = true;
    const sendBtn = document.querySelector('.koden-send-btn');
    if (sendBtn) sendBtn.disabled = true;

    try {
      // Do NOT add user message to UI immediately to avoid showing submitted values
      if (message && customMessage == null && !message.includes('btn-')) {
        appendMessage(message, 'user', new Date().toISOString());
        inputField.value = '';
        inputField.style.height = 'auto';
        scrollToBottom();
      }


      // Clear input field immediately
      if (message) {
        inputField.value = '';
        inputField.style.height = 'auto';
      }

      // Hide input while processing
      if (customMessage === null) {
        hideInputSection();
      }

      // Show typing indicator
      showTypingIndicator();

      // Send to backend (now executes workflow)
      const response = await fetch(`${API_BASE}/${agentId}/web-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': window.location.origin,
        },
        body: JSON.stringify({
          sessionId: sessionId,
          message: message,
          agentId: agentId,
          projectId: projectId
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.statusText}`);
      }

      const result = await response.json();

      // Remove typing indicator
      removeTypingIndicator();

      // Display all bot messages from workflow
      if (result.messages && Array.isArray(result.messages)) {
        result.messages.forEach((msg) => {
          if (msg.role === 'bot') {
            // Handle different component types
            switch (msg.type) {
              case 'text':
                appendMessage(msg.content, 'bot', new Date().toISOString());
                break;

              case 'buttons':
                displayButtons(msg.content);
                break;

              case 'form':
                displayForm(msg.content);
                break;

              case 'textInput':
              case 'emailInput':
              case 'phoneInput':
              case 'dateInput':
              case 'datetimeInput':
              case 'dateRangeInput':
                displayInputField(msg.type, msg.content);
                break;

              case 'image':
                displayImage(msg.content);
                break;

              case 'video':
                displayVideo(msg.content);
                break;

              case 'ai':
                displayAIResponse(msg.content);
                break;

              case 'system':
                appendMessage(msg.content, 'bot', new Date().toISOString());
                break;

              default:
                appendMessage(JSON.stringify(msg.content), 'bot', new Date().toISOString());
            }
          }
        });
      }

      // Update session variables
      if (result.variables) {
        sessionData = {
          ...sessionData,
          expiresAt: new Date().getTime() + 30 * 60 * 1000,
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
      }

      // If workflow is waiting for input, show input bar
      if (result.isWaiting && result.waitingFor === 'input') {
        showInputSection(result.waitingData?.placeholder || 'Type your answer...');
      } else {
        hideInputSection();
      }

      logDebug('Message processed successfully');
    } catch (error) {
      console.error('Failed to send message:', error);
      removeTypingIndicator();
      showError('Failed to send message. Please try again.');
      // Show input again on error to allow retry if it was visible
      showInputSection();
    } finally {
      isLoading = false;
      inputField.disabled = false;
      if (sendBtn) sendBtn.disabled = false;
      inputField.focus();
    }
  }

  /**
   * Display buttons
   */
  function displayButtons(content) {
    const messageEl = document.createElement('div');
    messageEl.className = 'koden-message bot';
    console.log('content');

    const buttonsHTML = content.buttons
      .map(
        (btn) => `
        <button class="koden-button" data-id=${escapeHtml(btn.id)} data-value="${escapeHtml(btn.text || btn.label)}">
          ${escapeHtml(btn.text || btn.label)}
        </button>
      `,
      )
      .join('');

    messageEl.innerHTML = `<div class="koden-buttons-container">${buttonsHTML}</div>`;

    messagesContainer.appendChild(messageEl);

    // Add click handlers to buttons
    messageEl.querySelectorAll('.koden-button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const buttonValue = btn.getAttribute('data-value');
        const buttonId = btn.getAttribute('data-id');
        // Do NOT append user message for button click
        appendMessage(buttonValue, 'user', new Date().toISOString());
        // Trigger next node in workflow
        sendMessage(buttonId);

        hideButtonSection();
      });
    });

    scrollToBottom();
  }

  /**
   * Display form
   */
  function displayForm(content) {
    const messageEl = document.createElement('div');
    messageEl.className = 'koden-message bot';

    let formHTML = `<form class="koden-form" data-form-id="${content.id || 'form'}">`;

    if (content.fields && Array.isArray(content.fields)) {
      content.fields.forEach((field) => {
        formHTML += `
          <div class="koden-form-field">
            <label for="${field.id}">${escapeHtml(field.label || field.name)}</label>
            <input 
              type="${field.type || 'text'}" 
              id="${field.id}" 
              name="${field.id}" 
              placeholder="${escapeHtml(field.placeholder || '')}"
              ${field.required ? 'required' : ''}
            />
          </div>
        `;
      });
    }

    formHTML += `<button type="submit" class="koden-form-submit">Submit</button></form>`;

    messageEl.innerHTML = formHTML;
    messagesContainer.appendChild(messageEl);

    // Handle form submission
    const form = messageEl.querySelector('.koden-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const data = Object.fromEntries(formData);
      data.type = 'form',

        console.log(formData);

      // Send form data as JSON string
      sendMessage(JSON.stringify(data));
      hideFormSection();
    });

    scrollToBottom();
  }

  /**
   * Display input field - now just displays prompt and relies on bottom bar
   */
  function displayInputField(type, content) {
    // Just display the prompt/title as a bot message
    appendMessage(content.title || 'Please enter value:', 'bot', new Date().toISOString());
    // The sendMessage logic handles showing the bottom input bar
  }

  /**
   * Display image
   */
  function displayImage(content) {
    const messageEl = document.createElement('div');
    messageEl.className = 'koden-message bot';

    messageEl.innerHTML = `
      <img src="${escapeHtml(content.src || content.url)}" 
           alt="${escapeHtml(content.alt || 'Image')}"
           style="max-width: 100%; border-radius: 8px;"
      />
    `;

    if (content.caption) {
      const caption = document.createElement('div');
      caption.style.fontSize = '12px';
      caption.style.color = '#666';
      caption.style.marginTop = '4px';
      caption.textContent = content.caption;
      messageEl.appendChild(caption);
    }

    messagesContainer.appendChild(messageEl);
    scrollToBottom();
  }

  /**
   * Display video
   */
  function displayVideo(content) {
    const messageEl = document.createElement('div');
    messageEl.className = 'koden-message bot';

    messageEl.innerHTML = `
      <video controls style="max-width: 100%; border-radius: 8px;">
        <source src="${escapeHtml(content.src || content.url)}" type="video/mp4">
        Your browser does not support the video tag.
      </video>
    `;

    messagesContainer.appendChild(messageEl);
    scrollToBottom();
  }

  /**
   * Display AI response
   */
  function displayAIResponse(content) {
    if (content.response) {
      appendMessage(content.response, 'bot', new Date().toISOString());
    }

    if (content.images && Array.isArray(content.images)) {
      content.images.forEach((img) => {
        displayImage(typeof img === 'string' ? { src: img } : img);
      });
    }
  }

  /**
   * Append message to chat
   */
  function appendMessage(content, role, timestamp) {
    const messageEl = document.createElement('div');
    messageEl.className = `koden-message ${role}`;

    const timeDate = new Date(timestamp);
    const timeString = timeDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    messageEl.innerHTML = `
      <div class="koden-message-wrapper">
        <div class="koden-message-content">${escapeHtml(content)}</div>
        <div class="koden-message-time">${timeString}</div>
      </div>
    `;

    messagesContainer.appendChild(messageEl);
    scrollToBottom();
  }

  /**
   * Show typing indicator
   */
  function showTypingIndicator() {
    const typingEl = document.createElement('div');
    typingEl.className = 'koden-message bot';
    typingEl.id = 'koden-typing-indicator';
    typingEl.innerHTML = `
      <div class="koden-typing-indicator">
        <div class="koden-typing-dot"></div>
        <div class="koden-typing-dot"></div>
        <div class="koden-typing-dot"></div>
      </div>
    `;

    messagesContainer.appendChild(typingEl);
    scrollToBottom();
  }

  /**
   * Remove typing indicator
   */
  function removeTypingIndicator() {
    const typingEl = document.getElementById('koden-typing-indicator');
    if (typingEl) {
      typingEl.remove();
    }
  }

  /**
   * Show error message
   */
  function showError(message) {
    const errorEl = document.createElement('div');
    errorEl.className = 'koden-error-message';
    errorEl.textContent = message;

    messagesContainer.appendChild(errorEl);

    // Auto-remove after 5 seconds
    setTimeout(() => errorEl.remove(), 5000);
  }

  /**
   * Scroll messages to bottom
   */
  function scrollToBottom() {
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }

  /**
   * Toggle minimize state
   */
  function toggleMinimize() {
    const container = document.getElementById(WIDGET_ID);
    if (!container) return;

    isMinimized = !isMinimized;
    container.classList.toggle('minimized', isMinimized);
  }

  /**
   * Close widget
   */
  function closeWidget() {
    const container = document.getElementById(WIDGET_ID);
    if (container) {
      container.style.opacity = '0';
      container.style.pointerEvents = 'none';
      setTimeout(() => container.remove(), 300);
    }

    // Close session
    if (sessionId) {
      closeSession();
    }
  }

  /**
   * Close session on backend
   */
  async function closeSession() {
    if (!sessionId) return;

    try {
      await fetch(`${API_BASE}/${agentId}/web-session/${sessionId}/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Origin': window.location.origin,
        },
        body: JSON.stringify({ status: 'completed' }),
      });

      localStorage.removeItem(SESSION_STORAGE_KEY);
      logDebug('Session closed');
    } catch (error) {
      console.error('Failed to close session:', error);
    }
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Debug logging
   */
  function logDebug(message, data) {
    if (window.__KODEN_DEBUG__) {
      console.log(`[Koden Widget] ${message}`, data || '');
    }
  }

  /**
   * Public API for widget control
   */
  window.KodenWidget = {
    sessionId: () => sessionId,
    isMinimized: () => isMinimized,
    sendMessage: (msg) => {
      if (inputField) {
        inputField.value = msg;
        sendMessage();
      }
    },
    close: closeWidget,
    toggleMinimize: toggleMinimize,
  };

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();
