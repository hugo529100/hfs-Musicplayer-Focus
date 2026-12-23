'use strict';

// Musicplayer-Focus frontend.
// This plugin only observes the Musicplayer interface and the HFS page layout.
// It never changes Musicplayer's playback state or replaces its controls.

(() => {
    if (window.__musicplayerFocusLoaded) return;
    window.__musicplayerFocusLoaded = true;

    const HFS = window.HFS || {};

    const FOCUS_CLASS = 'mpf-focus';
    const HIDE_BANNER_CLASS = 'mpf-hide-banner';
    const HIDE_HEADER_CLASS = 'mpf-hide-header';
    const HIDE_COMMENTS_CLASS = 'mpf-hide-comments';
    const HIDE_TREE_HANDLE_CLASS = 'mpf-hide-tree-handle';
    const HIDE_FOLDER_STATS_CLASS = 'mpf-hide-folder-stats';
    const PLAYER_IN_HEADER_CLASS = 'mpf-player-in-header';
    const BREADCRUMB_CLASS = 'mpf-single-line-breadcrumbs';

    const HEIGHT_VAR_CLEANUP_MS = 520;
    const POLL_MS = 750;
    const BREADCRUMB_ICON_GAP_PX = 4;

    const DEFAULT_CONFIG = {
        hide_banner: true,
        hide_header: false,
        hide_folder_stats: true,
        single_line_breadcrumbs: true,
    };

    function readPluginConfig() {
        if (typeof HFS.getPluginConfig !== 'function') return {};
        try {
            const current = HFS.getPluginConfig();
            if (current && Object.keys(current).length) return current;
        } catch (e) {}
        try {
            return HFS.getPluginConfig('Musicplayer-Focus') || {};
        } catch (e) {
            return {};
        }
    }

    function normalizeConfig(raw) {
        const value = raw && typeof raw === 'object' ? raw : {};
        return {
            hide_banner: value.hide_banner !== false,
            hide_header: value.hide_header === true,
            hide_folder_stats: value.hide_folder_stats !== false,
            single_line_breadcrumbs: value.single_line_breadcrumbs !== false,
        };
    }

    const lastFullHeight = {
        banner: 0,
        header: 0,
    };

    let config = normalizeConfig(readPluginConfig());
    let focusActive = false;
    let cleanupTimer = 0;
    let refreshScheduled = false;
    let breadcrumbFitScheduled = false;
    let observedPlayer = null;
    let playerObserver = null;

    function getBanner() {
        return document.getElementById('banner');
    }

    function getHeader() {
        return document.querySelector('.list-wrapper > header');
    }

    function getPlayer() {
        return document.getElementById('mmp-audio');
    }

    function isPlayerOpen() {
        const player = getPlayer();
        if (!player || !player.isConnected) return false;
        const style = window.getComputedStyle(player);
        return style.display !== 'none' && style.visibility !== 'hidden';
    }

    function getTextBreadcrumbs(header) {
        return Array.from(header.querySelectorAll(
            ':scope > a.breadcrumb:not(#breadcrumb-parent):not(#breadcrumb-home)'
        ));
    }

    function isRenderedElement(element) {
        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        return element.getClientRects().length > 0;
    }

    function outerWidth(element) {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return rect.width
            + (parseFloat(style.marginLeft) || 0)
            + (parseFloat(style.marginRight) || 0);
    }

    function clearBreadcrumbLayout(header) {
        if (!header) return;
        for (const crumb of getTextBreadcrumbs(header)) {
            crumb.style.removeProperty('width');
            crumb.style.removeProperty('--mpf-crumb-icon-reserve');
        }
    }

    function reserveBreadcrumbIconSpace(crumb) {
        const icon = crumb.querySelector(':scope > .icon');
        if (!icon) {
            crumb.style.removeProperty('--mpf-crumb-icon-reserve');
            return;
        }

        const iconStyle = window.getComputedStyle(icon);
        const iconWidth = icon.getBoundingClientRect().width;
        const rightOffset = parseFloat(iconStyle.right) || 0;
        if (!(iconWidth > 0)) {
            crumb.style.removeProperty('--mpf-crumb-icon-reserve');
            return;
        }

        const reserve = Math.ceil(iconWidth + rightOffset + BREADCRUMB_ICON_GAP_PX);
        crumb.style.setProperty('--mpf-crumb-icon-reserve', `${reserve}px`);
    }

    function fitBreadcrumbs() {
        if (!document.body) return;

        if (!document.body.classList.contains(BREADCRUMB_CLASS)) {
            clearBreadcrumbLayout(getHeader());
            return;
        }

        const header = getHeader();
        if (!header) return;

        const allCrumbs = getTextBreadcrumbs(header);
        if (!allCrumbs.length) return;

        // Measure natural widths first. This happens before the next paint,
        // so the temporary reset is not visible to the user.
        for (const crumb of allCrumbs) {
            crumb.style.removeProperty('width');
            reserveBreadcrumbIconSpace(crumb);
        }

        const crumbs = allCrumbs.filter(isRenderedElement);
        if (!crumbs.length) return;

        const headerStyle = window.getComputedStyle(header);
        const contentWidth = header.clientWidth
            - (parseFloat(headerStyle.paddingLeft) || 0)
            - (parseFloat(headerStyle.paddingRight) || 0);
        if (!(contentWidth > 0)) return;

        // Count the other items that share the breadcrumb row. This includes
        // the icon buttons, inline custom-code output, and the floated folder
        // stats when it is visible.
        let fixedWidth = 0;
        for (const child of header.children) {
            if (allCrumbs.includes(child)) continue;
            if (!isRenderedElement(child)) continue;

            const style = window.getComputedStyle(child);
            if (style.position === 'absolute' || style.position === 'fixed') continue;
            if (child.id === 'folder-stats' && !child.innerText.trim()) continue;

            const inlineLevel = style.display.startsWith('inline');
            const floated = style.float !== 'none';
            if (!inlineLevel && !floated) continue;

            fixedWidth += outerWidth(child);
        }

        const marginTotal = crumbs.reduce((sum, crumb) => {
            const style = window.getComputedStyle(crumb);
            return sum
                + (parseFloat(style.marginLeft) || 0)
                + (parseFloat(style.marginRight) || 0);
        }, 0);
        const naturalWidths = crumbs.map(crumb => crumb.getBoundingClientRect().width);
        const naturalForCrumbs = naturalWidths.reduce((sum, width) => sum + width, 0);
        const naturalTotal = fixedWidth + marginTotal + naturalForCrumbs;

        if (naturalTotal <= contentWidth + 0.5) return;

        const availableForButtons = Math.max(0, contentWidth - fixedWidth - marginTotal);
        if (!(naturalForCrumbs > 0)) return;

        // Distribute by label width instead of giving every button the same
        // width: short labels stay compact and longer (usually the current)
        // folder names get more room to display.
        crumbs.forEach((crumb, index) => {
            const targetWidth = availableForButtons * (naturalWidths[index] / naturalForCrumbs);
            setCrumbOuterWidth(crumb, targetWidth);
        });
    }

    function setCrumbOuterWidth(crumb, targetWidth) {
        const style = window.getComputedStyle(crumb);
        let cssWidth = targetWidth;
        if (style.boxSizing !== 'border-box') {
            cssWidth -= (parseFloat(style.paddingLeft) || 0)
                + (parseFloat(style.paddingRight) || 0)
                + (parseFloat(style.borderLeftWidth) || 0)
                + (parseFloat(style.borderRightWidth) || 0);
        }
        crumb.style.width = `${Math.max(0, Math.floor(cssWidth * 100) / 100)}px`;
    }

    function scheduleBreadcrumbFit() {
        if (!document.body || !document.body.classList.contains(BREADCRUMB_CLASS)) return;
        if (breadcrumbFitScheduled) return;
        breadcrumbFitScheduled = true;
        const run = () => {
            breadcrumbFitScheduled = false;
            fitBreadcrumbs();
        };
        if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(run);
        } else {
            setTimeout(run, 16);
        }
    }

    function isHeaderMutation(mutation) {
        const header = getHeader();
        if (!header) return false;

        const target = mutation.target && mutation.target.nodeType === 1
            ? mutation.target
            : mutation.target && mutation.target.parentElement;
        if (target && header.contains(target)) {
            if (target === header) return mutation.type === 'childList';
            return !!(target.closest('a.breadcrumb, #folder-stats, .refresh-container'));
        }

        for (const node of mutation.addedNodes) {
            if (!(node instanceof Element)) continue;
            if (node === header || node.contains(header)) return true;
            if (node.matches('a.breadcrumb, #folder-stats, .refresh-container')) return true;
            if (node.querySelector('a.breadcrumb, #folder-stats, .refresh-container')) return true;
        }
        return false;
    }

    function measureFullHeight(element) {
        if (!element) return 0;
        const rectHeight = element.getBoundingClientRect ? element.getBoundingClientRect().height : 0;
        const scrollHeight = element.scrollHeight || 0;
        return Math.max(rectHeight, scrollHeight);
    }

    function updateStoredHeights() {
        const banner = getBanner();
        if (banner) {
            const height = measureFullHeight(banner);
            if (height > 0) lastFullHeight.banner = height;
        }

        const header = getHeader();
        if (header) {
            const height = measureFullHeight(header);
            if (height > 0) lastFullHeight.header = height;
        }
    }

    function primeHeightVars() {
        const banner = getBanner();
        if (banner) {
            const height = Math.max(measureFullHeight(banner), lastFullHeight.banner);
            if (height > 0) {
                banner.style.setProperty('--mpf-banner-height', `${Math.ceil(height)}px`);
            }
        }

        const header = getHeader();
        if (header) {
            const height = Math.max(measureFullHeight(header), lastFullHeight.header);
            if (height > 0) {
                header.style.setProperty('--mpf-header-height', `${Math.ceil(height)}px`);
            }
        }
    }

    function scheduleHeightVarCleanup() {
        clearTimeout(cleanupTimer);
        cleanupTimer = setTimeout(() => {
            cleanupTimer = 0;
            if (focusActive) return;

            const banner = getBanner();
            if (banner) banner.style.removeProperty('--mpf-banner-height');

            const header = getHeader();
            if (header) header.style.removeProperty('--mpf-header-height');
        }, HEIGHT_VAR_CLEANUP_MS);
    }

    function applyFocusClasses() {
        if (!document.body) return;
        document.body.classList.toggle(FOCUS_CLASS, focusActive);
        document.body.classList.toggle(HIDE_BANNER_CLASS, focusActive && config.hide_banner);
        document.body.classList.toggle(HIDE_COMMENTS_CLASS, focusActive);
        document.body.classList.toggle(HIDE_TREE_HANDLE_CLASS, focusActive);
        document.body.classList.toggle(HIDE_FOLDER_STATS_CLASS, focusActive && config.hide_folder_stats);
        document.body.classList.toggle(HIDE_HEADER_CLASS, focusActive && config.hide_header);
        const compactBreadcrumbs = focusActive && config.single_line_breadcrumbs;
        document.body.classList.toggle(BREADCRUMB_CLASS, compactBreadcrumbs);
        if (!compactBreadcrumbs) {
            clearBreadcrumbLayout(getHeader());
        }
        scheduleBreadcrumbFit();
    }

    function syncEmbeddedPlayerClass() {
        if (!document.body) return;
        const header = getHeader();
        const player = getPlayer();
        const embedded = !!(focusActive && header && player && header.contains(player));
        document.body.classList.toggle(PLAYER_IN_HEADER_CLASS, embedded);
    }

    function setFocus(active) {
        if (active) {
            clearTimeout(cleanupTimer);
            cleanupTimer = 0;

            if (!focusActive) {
                updateStoredHeights();
                primeHeightVars();
                focusActive = true;
                applyFocusClasses();
            }
            syncEmbeddedPlayerClass();
            return;
        }

        if (!focusActive) {
            syncEmbeddedPlayerClass();
            return;
        }

        // Put the measured heights back before restoring the classes so the
        // header and banner can animate open smoothly.
        primeHeightVars();
        focusActive = false;
        applyFocusClasses();
        syncEmbeddedPlayerClass();
        scheduleHeightVarCleanup();
    }

    function refresh() {
        if (!document.body) return;

        observePlayer();
        syncEmbeddedPlayerClass();

        const playerOpen = isPlayerOpen();
        if (playerOpen) {
            if (!focusActive) setFocus(true);
            return;
        }

        if (focusActive) setFocus(false);
    }

    function observePlayer() {
        const player = getPlayer();
        if (player === observedPlayer) return;

        if (playerObserver) {
            playerObserver.disconnect();
            playerObserver = null;
        }

        observedPlayer = player || null;
        if (!player || typeof window.MutationObserver !== 'function') return;

        playerObserver = new MutationObserver(scheduleRefresh);
        playerObserver.observe(player, {
            attributes: true,
            attributeFilter: ['style', 'class'],
        });
    }

    function scheduleRefresh() {
        if (refreshScheduled) return;
        refreshScheduled = true;
        const run = () => {
            refreshScheduled = false;
            refresh();
        };
        if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(run);
        } else {
            setTimeout(run, 16);
        }
    }

    function installListeners() {
        window.addEventListener('hfs:musicplayer-state', scheduleRefresh);
        window.addEventListener('resize', () => {
            if (!focusActive) updateStoredHeights();
            scheduleBreadcrumbFit();
        }, { passive: true });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(scheduleBreadcrumbFit, () => {});
        }

        // A close-button click hides the player without a separate visibility
        // event, so refresh the focus state right away.
        document.addEventListener('click', event => {
            const target = event.target;
            if (!(target instanceof Element)) return;
            if (!target.closest('#mmp-audio .mmp-close')) return;
            setTimeout(scheduleRefresh, 0);
        }, true);

        if (typeof HFS.onEvent === 'function') {
            try {
                HFS.onEvent('configChanged', newConfig => {
                    if (!newConfig || typeof newConfig !== 'object') return;
                    if (!('hide_banner' in newConfig)
                        && !('hide_header' in newConfig)
                        && !('hide_folder_stats' in newConfig)
                        && !('single_line_breadcrumbs' in newConfig)) {
                        return;
                    }
                    config = normalizeConfig(Object.assign({}, config, newConfig));
                    if (focusActive) primeHeightVars();
                    applyFocusClasses();
                    syncEmbeddedPlayerClass();
                });
            } catch (e) {}
            try {
                HFS.onEvent('afterList', scheduleBreadcrumbFit);
                HFS.onEvent('afterBreadcrumbs', scheduleBreadcrumbFit);
            } catch (e) {}
        }

        if (typeof window.MutationObserver === 'function') {
            const bodyObserver = new MutationObserver(mutations => {
                if (mutations.some(mutation => mutation.type === 'childList')) scheduleRefresh();
                if (mutations.some(isHeaderMutation)) scheduleBreadcrumbFit();
            });
            bodyObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
        }

        setInterval(refresh, POLL_MS);

        refresh();
        [60, 240, 600, 1200].forEach(delay => setTimeout(refresh, delay));
    }

    function start() {
        if (!document.body) {
            setTimeout(start, 50);
            return;
        }
        installListeners();
        window.__musicplayerFocusReady = true;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    } else {
        start();
    }
})();
