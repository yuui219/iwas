(() => {
    'use strict';

    const ROOT_ID = 'iwas-top-dock';
    const SIDEBAR_ID = 'iwas-sidebar';
    const MANAGER_ID = 'iwas-manager';
    let searchResults = [];
    let activeResult = -1;
    let debounceTimer = null;
    let initialized = false;

    const $ = (selector, root = document) => root.querySelector(selector);

    function getContext() {
        try { return window.SillyTavern?.getContext?.() || {}; }
        catch (error) { console.warn('[iwas] Context unavailable', error); return {}; }
    }

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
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
        return { speaker, preview: plain.slice(0, 120) || '（无正文内容）', index };
    }

    function ensurePanels() {
        if (!$('#iwas-backdrop')) {
            const backdrop = document.createElement('div');
            backdrop.id = 'iwas-backdrop';
            backdrop.setAttribute('aria-hidden', 'true');
            document.body.appendChild(backdrop);
        }
        if (!$('#' + SIDEBAR_ID)) {
            const panel = document.createElement('aside');
            panel.id = SIDEBAR_ID;
            panel.className = 'ctd-drawer ctd-drawer-left';
            panel.innerHTML = `
                <div class="ctd-panel-head">
                    <div><small>QUICK PANEL</small><strong>快捷侧边栏</strong></div>
                    <button type="button" class="ctd-collapse-btn" data-close="sidebar">‹ 收起</button>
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
                    <button type="button" class="ctd-icon-btn" data-close="manager" aria-label="关闭">×</button>
                </div>
                <div class="ctd-panel-body">
                    <div class="ctd-manager-summary">
                        <span>当前聊天消息</span><strong id="ctd-message-count">0</strong>
                    </div>
                    <div class="ctd-placeholder">
                        <span class="ctd-placeholder-icon">▤</span>
                        <strong>管理面板框架</strong>
                        <p>这里先预留管理入口，不会擅自删除、改名或修改你的聊天文件。</p>
                    </div>
                    <div class="ctd-manager-actions">
                        <button type="button" data-manager-action="refresh">↻ 刷新当前聊天统计</button>
                        <button type="button" data-manager-action="top">↑ 回到聊天顶部</button>
                    </div>
                </div>`;
            document.body.appendChild(panel);
        }
    }

    function findMountPoint() {
        const chat = $('#chat');
        if (!chat) return document.body;
        // Put the dock immediately before the message list, not inside it.
        // This keeps the toolbar out of the first message and makes sticky positioning reliable.
        return chat.parentElement || document.body;
    }

    function renderToolbar() {
        if ($('#' + ROOT_ID)) return;
        const bar = document.createElement('section');
        bar.id = ROOT_ID;
        bar.innerHTML = `
            <button type="button" class="ctd-tool-btn" data-action="sidebar" aria-label="打开快捷侧边栏" title="快捷侧边栏">☰</button>
            <label class="ctd-search-wrap">
                <span class="ctd-search-icon" aria-hidden="true">⌕</span>
                <input id="ctd-search" type="search" placeholder="搜索正文聊天记录…" autocomplete="off" enterkeyhint="search">
            </label>
            <button type="button" class="ctd-tool-btn" data-action="manager" aria-label="打开聊天记录管理" title="聊天记录管理">▤</button>
            <div id="ctd-results" class="ctd-results" hidden></div>`;
        const mount = findMountPoint();
        const chat = $('#chat');
        if (chat && chat.parentElement === mount) mount.insertBefore(bar, chat);
        else mount.prepend(bar);
    }

    function setPanel(which, open) {
        const id = which === 'sidebar' ? SIDEBAR_ID : MANAGER_ID;
        const other = which === 'sidebar' ? MANAGER_ID : SIDEBAR_ID;
        $('#' + other)?.classList.remove('is-open');
        const panel = $('#' + id);
        if (!panel) return;
        panel.classList.toggle('is-open', open);
        const backdrop = $('#iwas-backdrop');
        const anyOpen = !!$('#' + SIDEBAR_ID + '.is-open') || !!$('#' + MANAGER_ID + '.is-open');
        backdrop?.classList.toggle('is-visible', anyOpen);
        document.body.classList.toggle('iwas-panel-open', anyOpen);
        if (which === 'manager' && open) updateManagerCount();
    }

    function updateManagerCount() {
        const count = $('#ctd-message-count');
        if (count) count.textContent = String(currentChat().length);
    }

    function searchChat(query) {
        const q = String(query || '').trim().toLocaleLowerCase();
        if (!q) {
            searchResults = [];
            activeResult = -1;
            renderResults();
            return;
        }
        searchResults = [];
        currentChat().forEach((message, index) => {
            if (messageText(message).toLocaleLowerCase().includes(q)) {
                searchResults.push({ index, ...messageLabel(message, index) });
            }
        });
        activeResult = searchResults.length ? 0 : -1;
        renderResults();
    }

    function renderResults() {
        const box = $('#ctd-results');
        if (!box) return;
        const input = $('#ctd-search');
        if (!searchResults.length) {
            box.hidden = true;
            box.innerHTML = '';
            if (input?.value.trim()) {
                box.innerHTML = '<div class="ctd-no-results">没有找到匹配的聊天内容</div>';
                box.hidden = false;
            }
            return;
        }
        box.hidden = false;
        box.innerHTML = searchResults.slice(0, 100).map((item, position) => `
            <button type="button" class="ctd-result ${position === activeResult ? 'is-active' : ''}" data-result-index="${position}">
                <span class="ctd-result-top"><b>${escapeHtml(item.speaker)}</b><small>第 ${item.index + 1} 楼</small></span>
                <span class="ctd-result-preview">${escapeHtml(item.preview)}</span>
            </button>`).join('');
    }

    function jumpToResult(position) {
        if (!searchResults.length) return;
        activeResult = (position + searchResults.length) % searchResults.length;
        const item = searchResults[activeResult];
        renderResults();

        const target = document.querySelector(`#chat .mes[mesid="${item.index}"]`)
            || document.querySelector(`#chat .mes[data-mesid="${item.index}"]`)
            || document.querySelector(`#chat .mes[data-message-id="${item.index}"]`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.classList.remove('ctd-jump-highlight');
            requestAnimationFrame(() => target.classList.add('ctd-jump-highlight'));
            window.setTimeout(() => target.classList.remove('ctd-jump-highlight'), 1800);
        } else {
            const ctx = getContext();
            // The result is still shown so the user can see the matching floor.
            window.toastr?.info?.(`匹配内容位于第 ${item.index + 1} 楼，但该楼层当前没有显示在页面中。`, 'iwas');
        }
    }

    function bindEvents() {
        // Delegate from document so clicks keep working if SillyTavern rebuilds parts of the page.
        document.addEventListener('click', event => {
            if (event.target?.id === 'iwas-backdrop') {
                setPanel('sidebar', false);
                setPanel('manager', false);
                return;
            }
            const actionButton = event.target.closest('#' + ROOT_ID + ' [data-action]');
            if (actionButton) {
                event.preventDefault();
                setPanel(actionButton.dataset.action, !$('#' + (actionButton.dataset.action === 'sidebar' ? SIDEBAR_ID : MANAGER_ID))?.classList.contains('is-open'));
                return;
            }

            const result = event.target.closest('#ctd-results [data-result-index]');
            if (result) {
                event.preventDefault();
                jumpToResult(Number(result.dataset.resultIndex));
                return;
            }

            const closeButton = event.target.closest('[data-close]');
            if (closeButton) {
                event.preventDefault();
                setPanel(closeButton.dataset.close, false);
                return;
            }

            const managerAction = event.target.closest('[data-manager-action]')?.dataset.managerAction;
            if (managerAction === 'refresh') updateManagerCount();
            if (managerAction === 'top') {
                const chat = $('#chat');
                if (chat) chat.scrollTo({ top: 0, behavior: 'smooth' });
                else window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });

        document.addEventListener('input', event => {
            if (event.target?.id !== 'ctd-search') return;
            clearTimeout(debounceTimer);
            debounceTimer = window.setTimeout(() => searchChat(event.target.value), 100);
        });

        document.addEventListener('keydown', event => {
            if (event.target?.id === 'ctd-search' && event.key === 'Enter') {
                event.preventDefault();
                if (searchResults.length) jumpToResult(event.shiftKey ? activeResult - 1 : activeResult + 1);
            }
            if (event.key === 'Escape') {
                setPanel('sidebar', false);
                setPanel('manager', false);
                if ($('#ctd-results')) $('#ctd-results').hidden = true;
            }
        });
    }

    function initialize() {
        if (initialized) return;
        initialized = true;
        ensurePanels();
        renderToolbar();
        bindEvents();

        const context = getContext();
        if (context.eventSource && context.event_types) {
            const names = ['CHAT_CHANGED', 'MESSAGE_RECEIVED', 'MESSAGE_SENT', 'MESSAGE_EDITED', 'MESSAGE_DELETED', 'MESSAGE_SWIPED'];
            names.map(name => context.event_types[name]).filter(Boolean)
                .forEach(type => context.eventSource.on(type, () => {
                    updateManagerCount();
                    const input = $('#ctd-search');
                    if (input?.value.trim()) searchChat(input.value);
                }));
        }
        updateManagerCount();
        console.log('[iwas] initialized');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize, { once: true });
    } else {
        initialize();
    }
})();
