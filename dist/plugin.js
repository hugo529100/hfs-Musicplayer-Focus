'use strict'

// Musicplayer-Focus for HFS 3
// Keeps the top banner and header out of the way while Musicplayer is open,
// so the music file list gets the space and attention.

exports.description = "Applies focus mode whenever the Musicplayer interface is open: retracts selected top parts, hides entry comments and the portrait Tree-nav handle, and compacts long breadcrumb rows. Closing the player restores the page."
exports.version = 3.1
exports.apiRequired = 9.5
exports.depend = [{ "repo": "hugo529100/hfs-Musicplayer", "version": 11 }]
exports.repo = "hugo529100/hfs-Musicplayer-Focus"
exports.afterPlugin = "Musicplayer"
exports.frontend_js = "main.js"
exports.frontend_css = "style.css"

exports.changelog = [
    { version: 3.0, message: "Remove the empty header strip left behind when the List-cache #lc-stats line is hidden during focus mode." },
    { version: 2.9, message: "Hide the List-cache frozen listing stats line (#lc-stats) while focus mode is active." },
    { version: 2.7, message: "Reserve space for the folder-menu icon in the last breadcrumb so its text label and ellipsis never overlap the icon." },
    { version: 2.6, message: "Simplify the configuration: focus mode now follows the player interface directly, and the redundant keep-collapsed switch and playback-driven restore logic are removed. Remaining hide switches now say while player is open." },
    { version: 2.5, message: "Extend the hold-while-open behavior to every collapse: the banner, header, comments, folder stats, Tree-nav handle, and compacted breadcrumbs stay hidden while the player is open and return only when the player is closed." },
    { version: 2.4, message: "Add a switch, enabled by default, that keeps the top banner hidden while the player is open, even when playback is paused; the banner returns after the player closes." },
    { version: 2.3, message: "Compact breadcrumbs only during playback, match neighboring button heights, and allocate width by label length so the current folder shows more." },
    { version: 2.2, message: "Add a Single-line breadcrumbs switch, enabled by default, that fits folder breadcrumbs on one row with equal widths and ellipsis." },
    { version: 2.1, message: "Add a Hide folder stats switch, enabled by default, and hide the folder stats while music is playing." },
    { version: 2.0, message: "Add separate switches for hiding the banner and the header during playback. The header switch defaults to off." },
    { version: 1.9, message: "Remove the temporary top-of-page reveal and its remaining setting to keep the layout stable and fast." },
    { version: 1.8, message: "Retract the top immediately when playback starts; the temporary top reveal now only comes from a user scroll back to the top." },
    { version: 1.7, message: "Expose only the Top reveal time setting (now 2 seconds by default); all other focus behavior is fixed." },
    { version: 1.6, message: "Make the retract even faster and more rubber-band-like, so the file list snaps into its new position instead of visibly sliding." },
    { version: 1.5, message: "Speed up the retract animation with a slightly spring-like ease-out, and keep these targeted transitions active even when a theme's low-performance mode disables transitions globally." },
    { version: 1.4, message: "Stabilize the top reveal: stop scroll anchoring from bouncing the page at the top boundary and only react to real user scrolling, preventing jitter when VU-DB-Meter or Musicplayer resizes the layout." },
    { version: 1.3, message: "Hide the top Tree-nav handle in portrait orientation while music is playing." },
    { version: 1.2, message: "Hide entry comments in the file list while music is playing, including the comment line shown below the header." },
    { version: 1.1, message: "Restore the hidden parts immediately when playback pauses or the player closes, and add a temporary top-of-page reveal that retracts again after a configurable time." },
    { version: 1.0, message: "Initial release: retract the banner and header while Musicplayer is playing." },
]

exports.config = {
    hide_banner: {
        type: 'boolean',
        defaultValue: true,
        label: 'Hide banner while player is open',
        helperText: 'Retract the top banner image while the Musicplayer interface is open.',
        frontend: true,
    },
    hide_header: {
        type: 'boolean',
        defaultValue: false,
        label: 'Hide header while player is open',
        helperText: 'Retract the whole top header while the Musicplayer interface is open. A top-docked Musicplayer stays visible.',
        frontend: true,
    },
    hide_folder_stats: {
        type: 'boolean',
        defaultValue: true,
        label: 'Hide folder stats while player is open',
        helperText: 'Hide the folder statistics line, such as "16 files, 184 MB", while the Musicplayer interface is open.',
        frontend: true,
    },
    single_line_breadcrumbs: {
        type: 'boolean',
        defaultValue: true,
        label: 'Compact breadcrumbs while player is open',
        helperText: 'Keep breadcrumbs on one row while the Musicplayer interface is open. Short labels use less space so the current folder name can show more.',
        frontend: true,
    },
}
