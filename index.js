(() => {
    'use strict';

    const ROOT_ID = 'chat-top-dock';
    const SIDEBAR_ID = 'ctd-sidebar';
    const MANAGER_ID = 'ctd-manager';
    let searchResults = [];
    let activeResult = -1;
    let debounceTimer = null;

    const $ = (selector, root = document) => root.querySelector(selector);

    function getContext() {
        try { return window.SillyTavern?.getContext?.() || {}; }
        catch (error) { console.warn('[Chat Top Dock] Context unavailable', error); return {}; }
    }

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]);
    }

    function currentChat() {
        const chat = getContext().chat;
        return Array.isArray(chat) ? chat : [];
    }

    function messageText(message) {
        return String(message?.mes ?? message?.message ?? '');
    }

    function messageLabel(message, index) {
        const speaker = message?.name || (message?.is_user ? '我' : '角色');
        const plain = messageText(message).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return { speaker, preview: plain.slice(0, 110) || '（无正文内容）', index };
    }

    function ensurePanels() {
        if (!$('#' + SIDEBAR_ID)) {
            const panel = document.createElement('aside');
            panel.id = SIDEBAR_ID;
            panel.className = 'ctd-drawer ctd-drawer-left';
            panel.innerHTML = `
                <div class="ctd-panel-head">
                    <div><small>QUICK PANEL</small><strong>快捷侧边栏</strong></div>
                    <button class="ctd-collapse-btn" data-close="sidebar" aria-label="收起侧边栏">‹ 收起</button>
                </div>
                <div class="ctd-panel-body">
                    <div class="ctd-placeholder">
                        <span class="ctd-placeholder-icon">✦</span>
                        <strong>功能区域预留</strong>
                        <p>这里先搭好侧边栏框架，后续可以添加书签、楼层目录、快捷工具等功能。</p>
                    </div>
                    <div class="ctd-module-grid">
                        <button class="ctd-module" type="button" disabled><b>⌖</b><span>楼层目录</span><small>待添加</small></button>
                        <button class="ctd-module" type="button" disabled><b>☆</b><span>收藏书签</span><small>待添加</small></button>
                        <button class="ctd-module" type="button" disabled><b>⌘</b><span>快捷工具</span><small>待添加</small></button>
                        <button class="ctd-module" type="button" disabled><b>＋</b><span>更多模块</span><small>待添加</small></button>
                    </div>
                </div>`;
            document.body.appendChild(panel);
        }

        if (!$('#' + MANAGER_ID)) {
            const panel = document.createElement('aside');
            panel.id = MANAGER_ID;
            panel.className = 'ctd-drawer ctd-drawer-right';
            panel.innerHTML = `
                <div class="ctd-panel-head">
                    <div><small>CHAT LIBRARY</small><strong>聊天记录管理</strong></div>
                    <button class="ctd-icon-btn" data-close="manager" aria-label="关闭">×</button>
                </div>
                <div class="ctd-panel-body">
                    <div class="ctd-manager-summary">
                        <span>当前聊天消息</span><strong id="ctd-message-count">0</strong>
                    </div>
                    <div class="ctd-placeholder">
                        <span class="ctd-placeholder-icon">▤</span>
                        <strong>管理面板框架</strong>
                        <p>第一版先预留管理入口，不会擅自删除、改名或修改你的聊天文件。</p>
                    </div>
                    <div class="ctd-manager-actions">
                        <button type="button" data-manager-action="refresh">↻ 刷新当前聊天统计</button>
                        <button type="button" data-manager-action="top">↑ 回到聊天顶部</button>
                    </div>
                </div>`;
            document.body.appendChild(panel);
        }
    }

    function renderToolbar() {
        if ($('#' + ROOT_ID)) return;
        const bar = document.createElement('section');
        bar.id = ROOT_ID;
        bar.innerHTML = `
            <button class="ctd-tool-btn" data-action="sidebar" aria-label="打开侧边栏" title="快捷侧边栏">☰</button>
            <div class="ctd-search-wrap">
                <span class="ctd-search-icon">⌕</span>
                <input id="ctd-search" type="search" placeholder="搜索正文聊天记录…" autocomplete="off">
                <kbd>Enter</kbd>
                <button id="ctd-clear" class="ctd-clear-btn" aria-label="清空搜索">×</button>
            </div>
            <span id="ctd-search-count" class="ctd-search-count">搜索楼层</span>
            <span class="ctd-spacer"></span>
            <button class="ctd-tool-btn" data-action="manager" aria-label="聊天记录管理" title="聊天记录管理">▤</button>
            <div id="ctd-results" class="ctd-results" hidden></div>`;
        const chatContainer = document.querySelector('#chat');
        if (chatContainer) chatContainer.prepend(bar);
        else document.body.appendChild(bar);
    }

    function openPanel(which) {
        const id = which === 'sidebar' ? SIDEBAR_ID : MANAGER_ID;
        const other = which === 'sidebar' ? MANAGER_ID : SIDEBAR_ID;
        $('#' + other)?.classList.remove('is-open');
        $('#' + id)?.classList.toggle('is-open');
        if (which === 'manager') updateManagerCount();
    }

    function updateManagerCount() {
        const count = $('#ctd-message-count');
        if (count) count.textContent = String(currentChat().length);
    }

    function searchChat(query) {
        const q = query.trim().toLocaleLowerCase();
        if (!q) {
            searchResults = [];
            activeResult = -1;
            renderResults();
            return;
        }
        const chat = currentChat();
        searchResults = [];
        chat.forEach((message, index) => {
            const text = messageText(message);
            if (text.toLocaleLowerCase().includes(q)) {
                searchResults.push({ index, ...messageLabel(message, index) });
            }
        });
        activeResult = searchResults.length ? 0 : -1;
        renderResults();
    }

    function renderResults() {
        const box = $('#ctd-results');
        const count = $('#ctd-search-count');
        if (!box || !count) return;
        count.textContent = searchResults.length ? `${activeResult + 1}/${searchResults.length} 条` : ($('#ctd-search')?.value.trim() ? '没有结果' : '搜索楼层');
        if (!searchResults.length) {
            box.hidden = true;
            box.innerHTML = '';
            return;
        }
        box.hidden = false;
        box.innerHTML = searchResults.slice(0, 80).map((item, position) => `
            <button class="ctd-result ${position === activeResult ? 'is-active' : ''}" data-result-index="${position}">
                <span class="ctd-result-top"><b>${escapeHtml(item.speaker)}</b><small>第 ${item.index + 1} 楼</small></span>
                <span class="ctd-result-preview">${escapeHtml(item.preview)}</span>
            </button>`).join('');
    }

    function jumpToResult(position) {
        if (!searchResults.length) return;
        activeResult = (position + searchResults.length) % searchResults.length;
        const item = searchResults[activeResult];
        renderResults();

        // SillyTavern message elements normally expose their chat-array index as mesid.
        const target = document.querySelector(`#chat .mes[mesid="${item.index}"]`)
            || document.querySelector(`#chat .mes[data-mesid="${item.index}"]`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.classList.remove('ctd-jump-highlight');
            requestAnimationFrame(() => target.classList.add('ctd-jump-highlight'));
            setTimeout(() => target.classList.remove('ctd-jump-highlight'), 1800);
        } else {
            // The chat data may include messages that are not currently rendered in the DOM.
            window.toastr?.info?.(`找到第 ${item.index + 1} 楼，但该楼层当前尚未载入页面。请先向上滚动加载历史消息。`, 'Chat Top Dock');
        }
    }

    function refreshSearch() {
        const input = $('#ctd-search');
        if (input?.value.trim()) searchChat(input.value);
        updateManagerCount();
    }

    function bindEvents() {
        const bar = $('#' + ROOT_ID);
        bar.addEventListener('click', event => {
            const action = event.target.closest('[data-action]')?.dataset.action;
            if (action) openPanel(action);
            if (event.target.closest('#ctd-clear')) {
                $('#ctd-search').value = '';
                searchChat('');
                $('#ctd-search').focus();
            }
            const result = event.target.closest('[data-result-index]');
            if (result) jumpToResult(Number(result.dataset.resultIndex));
        });

        $('#ctd-search').addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => searchChat($('#ctd-search').value), 180);
        });
        $('#ctd-search').addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                jumpToResult(event.shiftKey ? activeResult - 1 : activeResult + 1);
            }
            if (event.key === 'Escape') {
                $('#ctd-search').value = '';
                searchChat('');
            }
        });

        document.addEventListener('click', event => {
            const close = event.target.closest('[data-close]')?.dataset.close;
            if (close) $('#' + (close === 'sidebar' ? SIDEBAR_ID : MANAGER_ID))?.classList.remove('is-open');
            const managerAction = event.target.closest('[data-manager-action]')?.dataset.managerAction;
            if (managerAction === 'refresh') updateManagerCount();
            if (managerAction === 'top') $('#chat')?.scrollTo({ top: 0, behavior: 'smooth' });
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') {
                $('#' + SIDEBAR_ID)?.classList.remove('is-open');
                $('#' + MANAGER_ID)?.classList.remove('is-open');
                if ($('#ctd-results')) $('#ctd-results').hidden = true;
            }
        });
    }

    function initialize() {
        ensurePanels();
        renderToolbar();
        bindEvents();

        const context = getContext();
        if (context.eventSource && context.event_types) {
            const refreshEvents = [
                context.event_types.CHAT_CHANGED,
                context.event_types.MESSAGE_RECEIVED,
                context.event_types.MESSAGE_SENT,
                context.event_types.MESSAGE_EDITED,
                context.event_types.MESSAGE_DELETED,
                context.event_types.MESSAGE_SWIPED,
            ].filter(Boolean);
            refreshEvents.forEach(type => context.eventSource.on(type, refreshSearch));
        }
        updateManagerCount();
        console.log('[Chat Top Dock] initialized');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize, { once: true });
    } else {
        initialize();
    }
})();