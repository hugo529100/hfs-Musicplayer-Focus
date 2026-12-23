# Musicplayer-Focus

A focus-mode companion for the HFS 3 **Musicplayer** plugin.

While Musicplayer is open, Musicplayer-Focus can slide the top banner and the header button bar out of view and collapse their space. Banner and header retraction have separate switches; the header switch is off by default. The folder statistics line (`#folder-stats`, for example "16 files, 184 MB") is hidden by default. Entry comments in the file list, such as the comment line shown below the header, are always hidden while focus mode is active. The List-cache frozen-listing status line (`#lc-stats`) is hidden while focus mode is active as well. On portrait screens, the small top Tree-nav handle is hidden too. The music file list moves up and gets the room.

Focus mode stays active as long as the Musicplayer interface remains open, whether music is playing, paused, or stopped. Closing the player restores the page. A top-docked Musicplayer stays visible inside the header.

Breadcrumb buttons are left alone in normal browsing. While focus mode is active, if the breadcrumb row would wrap because the viewport is too narrow, folder-name buttons are compacted to stay on one row. Short labels use less width, so longer labels, especially the current folder, get more room to display. Labels stay on one line with an ellipsis, and the buttons match the height of the neighboring refresh, parent, and home buttons. When focus mode ends, the normal HFS breadcrumb layout returns.

The first two focus-mode screenshots below show the optional banner and header retraction on.

![Musicplayer-Focus in use](screenshots/focus-mode.png)

Portrait focus mode with the banner, header, entry comment, and top Tree-nav handle hidden:

![Musicplayer-Focus on a portrait screen](screenshots/portrait-focus.png)

Breadcrumbs during playback on a narrow screen: buttons match the neighboring icon buttons' height, the short label stays compact, the long current folder name gets more room with an ellipsis, and the folder-menu icon keeps its own reserved space:

![Breadcrumbs during playback on a narrow screen](screenshots/breadcrumbs-mobile.png)

## Features

- Retracts the top immediately when focus mode starts, with no extra button to press.
- Banner and header retraction are separate switches: the banner is hidden by default, while the header switch defaults to off.
- Focus mode follows the player interface: it stays active while the player is open, including pauses and stopped playback, and ends when the player closes.
- Optional banner retraction frees its full vertical space for the file list.
- Hides the folder statistics line while focus mode is active, with a separate switch that defaults to on.
- During focus mode, keeps wrapping breadcrumb buttons on one line, with short labels using less width and longer/current labels keeping more display space.
- Hides entry comments in the file list while focused, including comments that appear directly below the header.
- Hides the List-cache frozen-listing status line (`#lc-stats`) while focused.
- Hides the top Tree-nav handle on portrait screens while focused. An opened Tree-nav panel is left untouched.
- Optional whole-header retraction frees its space for the file list.
- Keeps a top-docked Musicplayer and its controls visible.
- Quick, rubber-band sliding and fading transitions, with a very fast retract and a reduced-motion fallback.
- No backend endpoints, no network requests, and no changes to Musicplayer's queue or playback state.
- Works with HFS's SPA navigation and with Musicplayer loaded on demand.

## Install

### From GitHub

1. In HFS Admin, open **Plugins** and install the repository `hugo529100/hfs-Musicplayer-Focus`.
2. Enable **Musicplayer-Focus**.
3. Make sure **Musicplayer** is enabled.

### Manually

1. Copy the `Musicplayer-Focus` folder into the HFS `plugins` directory.
2. Open Admin, **Plugins**, and enable **Musicplayer-Focus**.
3. Refresh the HFS page so the new frontend loads.

The folder name must stay `Musicplayer-Focus` (without an `hfs-` prefix).

## Settings

Open Admin, **Plugins**, then **Musicplayer-Focus**.

| Setting | Default | What it does |
| --- | --- | --- |
| Hide banner while player is open | On | Retracts the top banner image while the Musicplayer interface is open. |
| Hide header while player is open | Off | Retracts the whole top header while the Musicplayer interface is open. A top-docked Musicplayer stays visible. |
| Hide folder stats while player is open | On | Hides the folder statistics line, such as "16 files, 184 MB", while the Musicplayer interface is open. |
| Compact breadcrumbs while player is open | On | Keeps wrapping breadcrumb buttons on one row while the Musicplayer interface is open. Short labels use less space so the current folder name can show more. |

Focus mode is defined by the player interface: it stays active while the player is open and ends when it closes, regardless of playback state. The switches above only choose which parts are collapsed; entry comments, the List-cache frozen-listing status line, and the portrait Tree-nav handle are always hidden while focus mode is active. Musicplayer is always kept visible when it is docked in the header. The top-of-page reveal feature is removed.

The breadcrumb setting acts only while focus mode is active. It does not change breadcrumb layout in normal browsing.

## Behaviour details

- **Musicplayer is bottom-docked:** the whole banner and header can retract. The list uses the freed space immediately.
- **Animation feel:** the restore runs for about 260 ms and the retract for about 140 ms, with a rubber-band ease-out. These targeted transitions stay active when a theme disables general transitions for performance, such as Orange-theme's low-performance mode; other theme effects are left alone. `prefers-reduced-motion` still reduces the transitions to an instant change.
- **Focus mode lifetime:** focus mode is active while the player interface remains open, whether playback is running, paused, or stopped. It ends when the player is closed; no playback state or timer ends it.
- **Breadcrumbs:** only while focus mode is active, and only when the breadcrumb row would wrap, folder-name buttons are compacted onto one row. Width is distributed according to each label's natural width: short labels take less space, while longer labels and the current folder keep more. All labels stay on one line with an ellipsis, and the folder-menu icon stays visible. Space is reserved for that icon so the text label and ellipsis cannot overlap it. The buttons match the height of the neighboring refresh, parent, and home buttons. When the row already fits, no widths are changed. The layout is recalculated on navigation, resizing, and focus changes. When focus mode ends, no breadcrumb widths or classes remain, so normal HFS breadcrumb wrapping and height are untouched.
- **Folder stats:** the folder statistics line shown in the header is hidden while focused when its switch is on. It returns when focus mode ends. If the whole header is hidden, the stats are hidden together with it.
- **Entry comments:** comments shown under file and folder entries are hidden while focused. They come back together with the header when focus mode ends.
- **List-cache status line:** when List-cache adds its frozen-listing status sticker (`#lc-stats`), it is hidden while focus mode is active and returns when focus mode ends. The extra header bottom padding reserved for that sticker is removed while it is hidden, so no empty strip is left behind. When a transfer panel (`.sm-panel`) is present, List-cache's own header layout is preserved.
- **Portrait Tree-nav handle:** the closed Tree-nav handle at the top of the page is hidden while focused. An opened Tree-nav panel remains open and usable; after closing the panel, its handle stays hidden until focus ends.
- **Musicplayer is top-docked:** when header hiding is enabled, the menu bar, breadcrumbs and other header content retract, while the player slot and its volume/VU controls stay visible. With header hiding off, the full header stays in place.
- **Playback pauses or stops:** nothing is restored while the player interface stays open; focus mode remains active through pauses, track ends, and automatic track changes.
- **Closing Musicplayer:** closing the player restores the normal page layout, including the banner, header, comments, folder stats, breadcrumb layout, and Tree-nav handle.
- **Other players:** MusicBroadcast and plain `<audio>` elements are ignored. Only the Musicplayer interface (`#mmp-audio`) is observed.

## Compatibility

- HFS API 9.5 or newer.
- Tested with HFS 3.5.0-beta3 and Musicplayer 10.1.
- No dependency on the banner plugin, but it retracts `#banner` when the banner switch is on and that element exists.
- Works with both `menu_at_top` layouts recognized by Musicplayer.

## Files

```
Musicplayer-Focus/
  plugin.js
  public/
    main.js
    style.css
  README.md
  LICENSE
  screenshots/
    focus-mode.png
    portrait-focus.png
    breadcrumbs-mobile.png
```

## Repository

`hugo529100/hfs-Musicplayer-Focus`

## License

MIT. See [LICENSE](LICENSE).
