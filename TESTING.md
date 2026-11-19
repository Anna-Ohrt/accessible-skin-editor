# Accessibility testing

What has been tested, what that can't tell you, and what to do next. Status on November 11, 2026.

**In short:** the automated and code checks are done and pass. Testing with real screen readers has only had a first try, with NVDA, and testing with blind and low vision players hasn't started. That's the most important next step.

## What has been done

### 1. A review against the standards

The code was reviewed against WCAG 2.2 levels A and AA, the [WAI-ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/), and the research in [RESEARCH.md](RESEARCH.md). It led to 12 changes, each listed with its source under "Review of the prototype" in RESEARCH.md.

### 2. 137 component tests

These run with Vitest and Testing Library on every change. They find things the way assistive technology does, by role and accessible name, and check:

- The grid's name and description, one Tab stop, and each pixel's name, like "dark brown, row 1, column 1".
- Every key: arrows, Ctrl+arrow and Command+arrow, Home, End, Page Up, Page Down, Ctrl+Home, Ctrl+End, Space, Enter, Shift+arrow, P, E, F, I, R, C, A, N, Escape, Delete and Backspace, and Ctrl+Z and Ctrl+Y. Letter shortcuts also work on a Russian keyboard layout, by key position.
- Ctrl+arrow stops at each color change along row 5 of the face, and crosses row 1, which is all hair, in one press. A says the area of one color the pixel is in, and "This side in words" lists all 7 areas of the sample face in reading order. Both go by the colors' spoken names, and the two eyes, which don't touch, are separate areas.
- The message next to the focused pixel is hidden from screen readers and shows the row, column and color, or what the last key did, like why Delete can't erase on the base layer. Shift+arrow's reason for not painting shows at the pixel it moved to. The message stays after R, goes after a move or after leaving the grid, Escape hides it, and the setting turns it off. It shows only while the status message below the grid isn't fully in the window. A stand-in for the browser's `IntersectionObserver` reports the status fully in sight, which hides it and leaves Escape alone, then 40% in sight, which shows it, then 99.5% in sight, which hides it again. Without that API it shows, which the other tests rely on.
- Pointing at a pixel names it below the grid, like "Pointing at row 5, column 3: blue (#3b5fcd)", and the readout goes back to the focused pixel when the pointer leaves.
- N leaves the row and column out of the pixel names and puts them back, and focus stays on the pixel.
- The status message after each action, like "Painted green." and "Nothing to undo.", with the right plural: "1 pixel is", "2 pixels are". Shift+arrow painting and drags show their result in the pixels' names rather than repeating it, but still say why when they can't paint.
- Every editing command on its own: what it changes, its undo label and its message, and when it refuses or changes nothing.
- Replace: the colors on the skin, most first, with their pixel counts and without transparent; hex codes added only when two shades share a name; one undo step for the whole skin; and a see-through color refused where the color is on the base layer.
- The skip link is inside the header's banner landmark, the shortcuts table is named by its caption, and links are named by where they go.
- Key names shown as keys keep their words in the grid's description and in all 19 rows of the shortcuts table. The mark beside the title is hidden from screen readers.
- Error messages: they're announced, the field is marked invalid, and focus moves to it. That includes a color name over 40 characters.
- A screen reader's click, which has no pointer events, still paints.
- Mouse painting happens on release, sliding off cancels it, and a drag undoes in one step.
- The four tools, Pencil, Fill, Eraser and Pick color, are a group named "Tools" by its heading, with Undo and Redo beside them. The Pencil and Eraser show P and E, and Undo and Redo show Ctrl+Z and Ctrl+Y, as part of their names. With Fill, a click or Space fills, and a drag or Shift+arrow only moves. The Eraser erases by drag, click, Space or Shift+arrow, only on the outer layer, and a drag undoes in one step. Pick color picks up a color and goes back to the tool from before, saying which, and stays chosen on a transparent pixel.
- In the pixels, P and E choose the Pencil and Eraser, say "Pencil, red." or "Eraser.", show it under the pixels, and keep focus on the pixel. Shift+arrow and Space then use that tool.
- Ctrl+Z and Ctrl+Y undo and redo from the paint colors as well as the pixels, and one press in the pixels undoes one step. Command+Z and Command+Shift+Z work too, Command+Y is left to the browser, and AltGr+Z, which types "ż" on a Polish keyboard, does nothing. In a text field, Ctrl+Z is left to the typing.
- The tool shows under the pixels: "Pencil, black" or "Fill, red" with a square of the paint color, and "Eraser" or "Pick color" with no square, since they don't use it. The grid's description starts with it, like "Fill, red. 8 by 8 pixels.", and the line under the paint colors says "Chosen: red #c0392b".
- The banner holds the skip link, then "Open a skin" and "Download skin.png". The Open button clicks the hidden file input, which opens the browser's file picker. A problem opening a file describes the Open button, and a problem making the PNG describes Download. The File panel says where they went.
- On the 3D model, a press that moves less than 4 pixels is a click, a longer one is a drag that never ends in a click, and a missed or cancelled release ends quietly.
- The base layer rules, color names, preview text, saved settings, and the disclaimer.
- The 3D model's math: where the camera stands for each view, turning the short way round, no animation with reduced motion, and the ray from the camera through the pointer. Without WebGL the page shows flat pictures and says why, and the preview turns to the side being edited.
- The 3D character: where each box sits, how the skin wraps each side, triangles facing outward, and which side and pixel a ray lands on. That includes through a transparent hat, on tops and bottoms, on the inside of the hat through a gap, and on every pixel the head shows.
- Languages: every message is valid in English and in both made-up languages; in the accented one (en-XA), no text on the page skips the messages; the grid stays left to right in the right-to-left one (ar-XB); and `?lang=` ignores anything that isn't a language the editor has.
- Files: a PNG's size is read from its header, and a wrong size, a fake PNG or a file over 1 MB is refused before decoding. When two files are opened quickly, the last one counts.
- Saving: work saved by the previous version moves over, a damaged palette keeps the pixels, and saving waits for a pause in changes.
- If the editor stops with an error, it shows a message with a way to reload, and moves focus to it.

**Limit:** these run in jsdom, which works out names and roles from the page code. It's not a browser and not a screen reader, and it has no WebGL.

### 3. 40 browser checks

These run with Playwright in Chromium-based browsers: Microsoft Edge on Windows, Chromium on Linux in GitHub Actions on every change, and against the [live site](https://anna-ohrt.github.io/accessible-skin-editor/).

| Check | Result | Standard |
| --- | --- | --- |
| axe-core 4.14 scan in the light theme, the dark theme, and with error messages and other options showing | No violations, and nothing left for a person to review | Automated WCAG 2.2 A and AA rules, axe's level AAA rules such as 7:1 text contrast, plus best practices |
| Windows contrast theme (emulated), in a 1280 by 400 window so the message next to the pixel shows | Pixels keep their colors, the focus ring uses the system highlight, disabled buttons use the system's gray, and the message next to the pixel and the main button use system colors. axe finds no violations and leaves nothing for a person to review | |
| 320 CSS pixels wide, like 400% zoom, with the default font, a wide one and text twice as big, at every pixel size from 24 to 64 | No sideways scrolling, and nothing sticks out of its panel. Open and Download go under the name | 1.4.10 Reflow |
| 175% and 200% zoom of a 1920 by 1080 screen (1097 by 542 and 960 by 475 CSS pixels), 200% of a MacBook Air (720 by 395), and a short, wide window (1280 by 420) | No sideways scrolling, and nothing sticks out of its panel. Scrolling down half a window at a time, no panel, header or footer covers another. No box hides part of what's in it behind its own scrollbar. Tabbing through the whole page, every stop shows in full, with nothing over it | 1.4.10, 2.4.11 Focus Not Obscured |
| The 3D model beside the pixels, and the side picker | The model is right of the pixels at 1440 by 790, and at 175% and 200% zoom of a 1920 by 1080 screen. In the first two, both are fully in view when the page opens; at 200%, both fit in the window together. At all three, Open and Download are beside the name. At 200% zoom of a MacBook Air, the side picker's two menus share a row, and each choice is as tall as a menu, so its label fits on one line | |
| Larger line, letter, word and paragraph spacing | No text cut off | 1.4.12 Text Spacing |
| A 24 pixel default font size in the browser | The page follows it | |
| Zoom with two fingers over the pixels | Allowed: the grid uses `touch-action: pinch-zoom` | |
| Tab through the whole page | Every stop shows a focus ring. The skip link is the first stop, then Open and Download. The grid is one stop, the paint colors are the next stop, and the Side menu is 3 stops before the grid | 2.4.3, 2.4.7 |
| Tab from outside the page until focus leaves it, then Shift+Tab back, as the page loads and with an error showing after a click on the 3D model | The same stops in opposite orders, and focus leaves the page at both ends, so nothing traps it | 2.1.2 No Keyboard Trap |
| Size of every control, at the smallest pixel size | All at least 24 by 24 CSS pixels | 2.5.8 |
| The browser's accessibility tree and the keyboard | A grid named "Head, front, base layer" with named cells. Space paints, R reads the row, Ctrl+arrow goes to where the color changes, A says the area, and the status message says what happened | 4.1.2, 4.1.3 |
| The message next to the focused pixel, at 100%, 200% and 400% zoom of a 1280 by 720 window, at the four corners of the 8 by 12 body front | It shows exactly when the status message below the grid isn't fully on screen. When it shows, with the row, column and color, it's fully on screen and never over the focused pixel. At 100% and 200% it's beside the grid, over no pixels. It shows why Delete did nothing, Escape hides it, and axe finds no violations while it shows. In a 1100 by 400 window, a message that long wraps beside the grid, inside the panel. A message that long can run past the bottom at 400%, as in section 9 | [W3C low vision needs](https://www.w3.org/TR/low-vision-needs/) 3.6.2, 1.4.13 |
| When the message next to the focused pixel shows | In a 1280 by 900 window, the status is in view and the message is hidden. In 1280 by 400, the status is out of view and the message shows the row and column. A click on a pixel doesn't show it, since it's for keyboard focus, and the next arrow key does. Back at 1280 by 900 it's hidden, and Escape isn't taken | 1.4.13 |
| A real mouse | Pointing names the pixel below the grid. A click paints on release. Sliding off cancels, and a fast drag paints every pixel and undoes in one step | 1.4.1, 2.5.2, 2.5.7 |
| Ctrl+Z and Ctrl+Y outside the grid | From the paint colors, they undo and redo. In the grid, one press undoes one step. In a text field, Ctrl+Z takes back the typing, and the skin stays as it is | |
| The 3D model, turned by the View and Angle choices and by dragging | Its name says which way it faces, it stays where a drag leaves it, it doesn't animate when reduced motion is on, it shows new paint at once, and it turns to the side being edited | 1.1.1, 2.5.7, 2.3.3 |
| Pointing at and clicking the 3D model | The page names the side and pixel under the pointer. A click opens that side with focus on that pixel, showing its focus ring and its row, column and color under the grid, and changes nothing: Undo stays unavailable, and with Pick color the paint color stays. From there, Space paints and Tab goes to the paint colors. On a 390 by 844 page, the click scrolls up to the pixel | |
| The 3D model's colors | The side facing the camera shows the sample's exact eye and mouth colors, and the see-through outer layer adds nothing to the picture, even seen at a slant | |
| License text | The site ships the license of every open source package in it | |
| The accented made-up language (en-XA), about 40% longer | No text skips the messages, including the 3D model's controls. axe finds no violations, and the page reflows at 320 CSS pixels | 1.4.10 |
| The right-to-left made-up language (ar-XB) | The page lays out right to left, the grid stays left to right and the right arrow key still moves right. The message next to the focused pixel sits beside the grid on its left, inside the panel, in a 1280 by 400 window. axe finds no violations, and the page reflows at 320 CSS pixels | 1.4.10 |
| The Content Security Policy | Every directive is as intended, the editor and its 3D code run under it with no violations or errors, and an injected script or HTML is refused | |
| The one-file copy, opened from a file | It runs under its own policy, which allows its script by hash, with no errors | |
| Download, then open the downloaded file with the Open button's file picker | Every pixel comes back the same | |
| The graphics reset (a lost WebGL context) | The preview switches to flat pictures and says why, and choosing 3D model works again | |
| The 3D code fails to load | Flat pictures show with a note, and painting still works | |
| The page is hidden, like switching tabs | The last change is saved at once | |
| Loading the 3D model | The 3D box is the same size before and after the model loads, and nothing on the page moves: the layout shift is 0. The pixels work while the 3D code is held back | |
| A phone-sized screen, 390 by 844 CSS pixels | The 3D code isn't requested until the preview comes near the screen | |

### 4. Making sure the tests catch bugs

Bugs were planted on purpose, one at a time, to see if the tests notice. Earlier, 3 were planted; in the review, 6 more, one for each new behavior; for the 3D model, 6 more; in the engineering pass, 15 more, one for each protection; and for the move to Babylon.js, 8 more. The tests caught all of them but one: a policy that also allowed inline scripts passed, because Trusted Types blocked the injected script before that rule was reached. The policy test now checks every directive exactly, and catches it.

After the code-quality pass, the 35 from the review on were planted again in the rewritten code. Two of them were the same bug, so 34 remain, and 11 more cover the new structure: the editing commands, telling clicks from drags, the grid's cursor, and saving when the editor closes. The tests caught all 45, and both of the 2 planted later for the P key. Two tests were changed first, because they couldn't have caught two of the new bugs: the drag test turned the model exactly 90 degrees, which can't show whether it snaps to the nearest view, so it now turns 80, and a new test drags with a see-through color on the base layer.

For Replace and the checker fixes, 12 more were planted, such as a replace that changes only one side, transparent offered as a color, the skip link outside the header, and each of the three darker colors put back. The tests caught all 12.

For the large text, zoom and keyboard pass, 20 more were planted, one per new behavior. Among them: Ctrl+arrow moving one pixel, areas that never reach the last column, the message next to the pixel covering it at 400% zoom, landing on the grid in right-to-left pages or showing after a mouse click, Escape not hiding it, and the 3D code loading at once on a phone. Three earlier ones were rewritten to fit the changed code. The tests caught all 23. One first showed as missed only because its filter had a "+" in it, which Vitest reads as a pattern, so no test ran; with the filter fixed, its test caught it.

For the redesign, 8 more were planted: gray text on the backdrop behind the pixels under 7:1, the main button's text under 7:1 in each theme, the message next to the pixel and the main button keeping their own colors in a contrast theme, key names dropping out of the help and out of the shortcuts table, and screen readers finding the logo. The earlier bug for gray text was moved to the new gray. The tests caught all 9.

When all 87 were planted again in the redesigned code, the tests missed 2 older ones, because the new layout hid them from their tests. Paint colors too wide for a narrow screen with text twice as big now stuck out of their panel without making the page scroll sideways. A 3D box with no set height now grew below the bottom of the test's window, where movement doesn't count as a layout shift. The reflow checks now also fail when anything sticks out of its panel. The layout shift check now holds back the 3D code, compares the box before and after it loads, and uses a window tall enough to show the panels below it. The stricter reflow check also found a problem the live site already had, in section 9. A 9th bug was planted for its fix, and the tests caught all 3.

For zoom up to 200%, in section 10, 5 more were planted: the side picker staying in view with two columns, or in a window too short for it, and no longer staying in view with three columns; its menus stacked again above the pixels; and its choices squeezed into narrow columns again. The tests caught all 5.

Then all 93 were planted again, one at a time, in the final code, and the tests caught every one. Other programs kept the machine busy, and for 2 of them a test ran out of time. One of those also failed three checks on what they test. The other was planted again on its own and failed just the short, wide window's check, because the picker's column hid part of what's in it.

For the tools and the 3D model beside the pixels, in section 11, 15 more were planted: Space, a click, a drag with Fill or Shift+arrow ignoring the tool; a drag with the Eraser painting; an eraser stroke that starts on a see-through pixel erasing nothing; Pick color staying the tool after picking, or forgetting the tool from before; the tools losing their group name; the help no longer being the grid's description; a click on the model always painting, or painting the side being edited instead of the one clicked; three columns only from 76rem again; the model after its choices again; and the introduction back in the header. The 3 planted for the side picker staying in view were dropped, since it no longer does. Three others were moved to where their code went, and 2 now run the renamed check. The tests caught all 15 new ones and the 5 changed ones.

Then all 105 were planted again, one at a time, in the final code, and the tests caught 104, with no test running out of time. The one missed was the message next to the pixel running out of its panel. At 1280 by 720, the middle column is now wider, so the short messages the check used fit beside the grid with or without the bug. The check now also shows a long message in a 1100 by 720 window, where there's less room beside the grid. With the bug planted, the message ran 141 CSS pixels past the panel, and the check caught it.

For keyboard traps, the 3D model's clicks, the tool under the pixels, and Open and Download, in section 12, 18 more were planted: a click on the model painting again, not putting focus on the pixel, or putting it there before the side opens; the tool under the pixels always saying Pencil, missing from the grid's description, or running into the size there; the paint color showing beside the Eraser; "Painting with" back under the paint colors; Open and Download back in the File panel; the Open button not opening the file picker; a problem opening a file describing Download, or a problem making the PNG describing Open; nothing in the File panel saying where they went; the two buttons beside the name on a narrow screen, or under it on a wide one; and Tab or Shift+Tab not leaving the grid, or the Open button keeping focus. The bug for a click on the model always painting was dropped, since a click never paints now. The one for a click painting the side being edited was moved to the new click, which still has to open the side clicked. One more was moved to the grid's new description, and 4 now run the renamed check.

Then 121 were planted again, one at a time, in the final code; the moved bug for the side clicked was planted later, on its own. The tests caught 120 of the 122. For the other 2, a test runner couldn't start on the busy machine, which proves nothing either way. Planted again on their own, both were caught, as was the one whose test had run out of time. So the tests caught all 122.

For the keys for the tools, Undo and Redo, in section 13, 15 more were planted: P and E choosing nothing in the pixels, or each other's tool; a key that chooses a tool without changing it, or without saying so; Ctrl+Z working only in the grid; the page undoing again what the grid undid; Ctrl+Z in a text field undoing the skin instead of the typing; Command+Y redoing, which takes Chrome's history key on a Mac; Command+Shift+Z undoing instead of redoing; AltGr+Z undoing instead of typing a letter; Undo and Redo, or the tools, not showing their keys; screen readers not hearing the tools' keys; and the help under the pixels, or the shortcuts table, leaving out P and E. Three older ones changed with them: the one for shortcuts that only read the typed character moved to the new file for keys, and the 2 for the key that leaves out the position now press N. The tests caught all 15 new ones and the 3 changed ones.

Then all 137 were planted again, one at a time, in the final code. Other programs kept the machine so busy that 16 runs proved nothing at first. For 11, the test runner couldn't start within its 60 seconds. For 3, building the site and starting its server took longer than the 2 minutes Playwright allows, so their checks never ran, though the script that plants the bugs had counted them as caught. For 2, the checks ran out of time loading the page or tabbing through it, before reaching what the bug breaks. The script now counts a server that doesn't start as proving nothing, tries a test runner that can't start up to 3 times, and builds the site before each browser check, with one server left running. Planted again, all 16 failed a check on what their bug breaks, one only once its 3 browser checks ran one at a time. One more check ran out of time too, but only after failing on what its bug breaks. So the tests caught all 137.

For when the message next to the pixel shows, in section 14, 7 more were planted: showing even with the status below the grid in sight; showing only then; counting a status only partly in sight as in sight; Escape held back when no message shows; no message where the browser has no `IntersectionObserver`; showing at every window height; and never showing. Two older ones changed with them: the setting that does nothing, and showing after a click, which now runs the new browser check. The tests caught all 7 new ones and both changed ones.

Then all 144 were planted again, one at a time, in the final code, and the tests caught every one. This time no test ran out of time and no test runner or server failed to start.

### 5. Checks by hand in a browser

- Text and control contrast in the light and dark themes, worked out from the colors the page puts together: every pair passes. After the redesign, the lowest is 3.83 to 1 (control borders on a panel, light theme), above the 3 to 1 minimum. All text is at least 7 to 1, WCAG's AAA level; the lowest is 7.34 to 1 (links on the page background, light theme).
- The focus ring shows on white and on dark pixels.
- Screenshots of the light theme, dark theme, emulated contrast theme and 320 pixel width were looked at. After the redesign, so were a phone, 200% zoom, right to left, the message next to the pixel, and the panels below the grid.
- Saving and reopening a PNG: 4,095 of 4,096 pixels came back exactly; the one half-transparent pixel was off by 1.
- Opening a 64 by 32 skin gives a clear message.

### 6. A first try with a screen reader

On November 3, 2026, moving through the pixels with NVDA 2026.3 read the column number twice. NVDA's source code shows why. With its default settings, NVDA says the row or column number itself whenever it changes, right after the cell's name ([speech.py](https://github.com/nvaccess/nvda/blob/release-2026.3/source/speech/speech.py#L2105-L2123), [configSpec.py](https://github.com/nvaccess/nvda/blob/release-2026.3/source/config/configSpec.py#L271)). The pixel names already end with the row and column, so moving right reads "dark brown, row 1, column 2, column 2", and moving down repeats the row the same way.

JAWS is the opposite. An open report on Freedom Scientific's tracker, last confirmed with JAWS 2022, says JAWS reads only the cell's contents while arrowing through a grid ([issue 587](https://github.com/FreedomScientific/standards-support/issues/587)). So the pixel names keep the row and column by default, and a key pressed in the pixels leaves them out or puts them back: P at first, and N since November 11, 2026, when P began choosing the Pencil (section 13).

### 7. Eight accessibility checkers

On November 9, 2026, the live site went through eight checkers, each with its own rules. Lighthouse, axe, Alfa, HTML_CodeSniffer, the W3C checker and WAVE reported no WCAG A or AA failures. IBM Equal Access and AudioEye reported some findings under WCAG level A criteria; each one is below, with what changed or why nothing did.

| Checker | What it found | What changed |
| --- | --- | --- |
| Lighthouse 13.6, run in Edge because PageSpeed Insights was returning errors | Accessibility score 100 on mobile and desktop | |
| axe-core 4.14 with every rule, including experimental and AAA ones | In the light theme, gray text (6.86 to 1), links (5.35 to 1) and error messages (6.53 to 1) were under AAA's 7 to 1 contrast | Darker colors, all at least 7.18 to 1. The browser checks now include axe's AAA rules |
| Siteimprove Alfa | The same AAA contrast. Pixels are 32 CSS pixels by default, under AAA's 44 | Contrast fixed. Pixel size kept: 32 fits a phone, and 48 is in Settings |
| IBM Equal Access | The skip link was outside any landmark | The skip link moved into the header |
| HTML_CodeSniffer, WCAG 2 AA | The shortcuts table had no caption | It has the caption "Keys for the pixel grid" |
| W3C HTML checker, on the page as rendered | No errors, so no nested interactive elements or misused ARIA | |
| WAVE | The main site loads blank in WAVE, because WAVE serves its own copy of the page and the site's Content Security Policy blocks its scripts. On the one-file copy: 0 errors, 0 contrast errors, and 1 alert, for the `<noscript>` message | |
| AudioEye | The footer link was named by its address, "github.com/Anna-Ohrt/accessible-skin-editor", and the shortcuts table had no caption | The link says "Code and research on GitHub" |

Some findings were false positives, so nothing changed for them:

- **AudioEye's nested interactive element.** Its own fix script made it. AudioEye added `role="button"` to a box whose only child is a button, which on this page is the box around "Fill this side with black", and then flagged the button inside. The editor has no `role="button"` anywhere. If AudioEye's script ever ran on the site, that fix would create the problem for real.
- **AudioEye's other reports:** a missing caption for the pixel grid, which is an ARIA grid named by `aria-label`, not a table; a missing skip link, though there is one; a download warning for the license file, which opens in the browser; and an unclear name for "Download skin.png".
- **IBM's unnamed forms.** IBM lists the forms under WCAG 1.3.1, because their names aren't unique, as if they were landmarks. But the HTML accessibility mappings say "If a form has no accessible name, do not expose the element as a landmark" ([HTML-AAM](https://www.w3.org/TR/html-aam-1.0/#el-form)). It also calls `http-equiv` deprecated, but the page uses it for the Content Security Policy, which HTML allows.
- **HTML_CodeSniffer's other warnings** ask a person to check: menus without a value in the HTML (React sets it from script), menus that could use groups, and footer links that could be a list.

IBM, Alfa and HTML_CodeSniffer also list items only a person can judge, like whether focus is visible. The browser checks and the checks by hand cover those.

After the changes, the five checkers that run inside the page (axe, Alfa, IBM, HTML_CodeSniffer and the W3C checker) were run again on the new build. The findings above were gone, and no new kind of finding appeared. The warnings about menus, focus and unnamed forms now also count the new Replace menu, button and form.

Once the changes were live, Lighthouse scored 100 again on mobile and desktop, WAVE found 0 errors and 0 contrast errors on the one-file copy, and AudioEye no longer reported the caption or the footer link. Its three other reports, explained above, remain.

### 8. Large text, zoom and speed

On November 9 and 10, 2026, the editor was measured with zoom and large text, and timed.

**Zoom.** A 1280 by 900 window at 200% and 400% zoom shows 640 by 450 and 320 by 225 CSS pixels. At both, with pixel sizes 32 and 48 and normal or double text, focus moved to the four corners of the body's front (8 by 12) and painted there: 32 positions in all.

- Before: whenever the focused pixel was in the top rows, the readout and the status message below the grid were off screen. Windows Magnifier can follow the "Mouse pointer, keyboard focus, text cursor, Narrator cursor" ([Microsoft Support](https://support.microsoft.com/en-us/accessibility/windows/magnifier/appendix-b-magnifier-settings-troubleshooting)), and a status message is none of those. The W3C's draft of low vision needs asks that "Feedback is in close proximity to the user's visual focus" ([3.6.2](https://www.w3.org/TR/low-vision-needs/)). So the row, column and latest message now also show next to the focused pixel.
- After: the status was fully on screen at 8 of the 32 positions, and the message next to the pixel at all 32, never over the pixel. Section 14 changes when the message shows.
- With double text at 320 CSS pixels wide, the paint colors made the page scroll sideways, because each was at least 8.5rem wide. They can shrink now, and the reflow check includes double text and the new 64 pixel size.

**Speed.** Main-thread time per action in Edge, from Chrome DevTools Protocol metrics, alternating the live site before this pass with the new build. Other programs kept this machine's processor 67 to 99% busy, so the numbers vary between runs:

| Action | Before | After |
| --- | --- | --- |
| Arrow key | 15 to 20 ms | 16 to 19 ms |
| Space, painting | 9 to 18 ms | 13 to 15 ms |
| Shift+arrow, painting while moving | 16 to 26 ms, middle value 24 | 26 to 32 ms, middle value 28 |
| R, reading a row | 8 to 14 ms | 9 to 19 ms |
| Ctrl+arrow | | 16 to 21 ms |
| A, reading an area | | 9 to 12 ms |
| Pointing at the next pixel | | 7 to 9 ms |
| Changing the side, which also turns the 3D model | 82 to 136 ms | 107 to 119 ms |

Shift+arrow painting changes pixels and moves focus at once, so it does the most. Split into parts over 3 runs each, about 1.5 ms of its increase is style and layout, for the message next to the pixel and the list of areas, and about 1 ms is script.

**Slowest key press.** The browser's Event Timing API times each key press from the press to the next frame, "rounded to the nearest 8ms" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceEventTiming)). The same keys were pressed, plus the new ones on the new build: 36 presses before and 43 after. Over 3 alternating runs, with the processor 86% busy from other programs when they started and 70% when they ended, the slowest press took 48 to 56 ms before and 48 to 64 ms after. web.dev says "An INP below or at 200 milliseconds means a page has good responsiveness" ([web.dev](https://web.dev/articles/inp)).

**Loading on a phone.** Lighthouse's mobile test, run 3 times each, middle values. Local builds, before and after the 3D code waited for the preview to come near: score 73 to 78, and Total Blocking Time 1,805 to 1,001 ms. The live site before and after this pass: score 73 to 80, and Total Blocking Time 1,775 to 894 ms.

### 9. The redesign

On November 10, 2026, the page got a look of its own, described under Design in the [README](README.md#design). These checks show what changed for people using assistive technology, and what didn't:

- **The same words for screen readers.** In Edge's accessibility tree, the grid's description, the help text and the names of the 17 rows of the shortcuts table read word for word as on the live site before. Styling the key names as `inline-block` boxes made Edge add spaces inside the names, like "Ctrl + Y", so they're styled inline instead. A test checks the key names, and that the face beside the title is hidden from screen readers.
- **Contrast themes.** In the emulated Windows contrast theme, axe first reported the message next to the pixel, at 1.13 to 1: it compared the message's own light text with the theme's white background. It also left the Download button for a person to review. In contrast themes both now use system colors, and that check fails on anything left for review, too. Over 3 runs, axe found nothing.
- **400% zoom.** In a 1280 by 720 window at 400% zoom, which shows 320 by 180 CSS pixels, with the focused pixel in the top left corner, the message about a refused Delete runs 14 CSS pixels past the bottom of the window. The live site did the same before the redesign. The new padding first made it 46, so on narrow screens the backdrop and the message have less padding, which brought it back to 14. There, axe leaves the message's contrast for a person to review, as it did before, because it "partially overlaps other elements": the pixels around the focused one. Its colors are 15.12 to 1.
- **Reflow.** At 320 CSS pixels wide with text twice as big, the color picker next to the hex code field stuck out of its panel, squeezed to 12 pixels wide on the live site. The page didn't scroll sideways, so the reflow check passed. Now the hex code field narrows instead, and the reflow checks fail when anything sticks out of its panel.
- **Five checkers again.** axe with every rule, Alfa, IBM Equal Access, HTML_CodeSniffer and the W3C HTML checker ran on the live site before the redesign and on the new build, in the light theme, the dark theme, and with error messages showing. The W3C checker found one error in the new build: spaces in the address of the new tab icon, which are now encoded. After that, all five reported the same findings for both. The only differences from November 9 come from the large text and zoom pass: axe's experimental hidden-content rule says it couldn't check the message next to the pixel, which is hidden until a pixel has focus, and IBM counts one more checkbox.
- **Alfa and the message next to the pixel.** Since that message was added, Alfa applies none of the page's styles, because of the style sheet's two `@position-try` rules. So it reported every paragraph's line height as `normal`, where the browser computes 1.5. With those two rules taken out for the check, Alfa reports what it did on November 9: the pixels, at 32 CSS pixels, are under AAA's 44.
- **Loading.** Lighthouse's mobile test, 3 runs each on local builds, alternating the old and new versions. With the redesign as first made, the middle Total Blocking Time went from 1,003 to 1,288 ms, and the extra time was style and layout. With the processor slowed 4 times, taking out `text-wrap: balance` for headings and `text-wrap: pretty` for paragraphs saved the most, so they're gone. In a second set of runs, the middle Total Blocking Time was 900 ms before and 971 ms after, and the scores were 79 and 78.
- **Once live**, the 32 browser checks passed against the site, and Lighthouse scored 100 for accessibility on mobile and desktop.

### 10. Zoom up to 200%

Also on November 10, 2026, after the redesign went live, a screenshot at 175% zoom showed the side picker, "Choose what to edit", over the choices in the Preview panel. The redesign had made the picker stay in view as the page scrolls, from 48rem wide. With three columns, nothing is below it. With two columns, the panels of the third column go below the first two, and the picker slid over them. In a window shorter than the picker, it also got its own scrollbar.

To find every case, a script opened the page in Edge on 7 screens at 6 zoom levels from 100% to 200%, 42 combinations. The screens were 1920 by 1080, the same at 125% Windows scaling, 1366 by 768, 2560 by 1440, a MacBook Air (1440 by 900), a 1280 by 720 window, and the window in the screenshot. Zoom shows fewer CSS pixels in the same window, so a window 1920 by 950 pixels inside shows 1097 by 542 at 175%; the script used windows of those sizes. In each, it scrolled down half a window at a time, looking for panels, the header or the footer covering each other. It looked for boxes hiding part of what's in them behind their own scrollbar, and for sideways scrolling. Then it pressed Tab through all 41 stops, checking the middle and four corners of each one for anything over it.

- **Before**, on the live site, 16 of the 42 had problems: all the ones with two columns, from 110% zoom of the 1280 by 720 window to 200% of a 1920 by 1080 screen. In every one, the side picker covered the Preview panel as the page scrolled, and 17 to 21 of the 41 Tab stops were at least partly under it when they had focus. In the screenshot's window at 175%, which shows 1142 by 553 CSS pixels, it covered Preview, Texture, Add or rename colors, File, Settings and Keyboard shortcuts. In 13 of the 16, the picker had its own scrollbar too, showing as little as 338 of its 545 pixels. In a short, wide window of 1280 by 420, with three columns, it showed 388.
- **The fix.** The side picker stays in view only with three columns, in a window at least 40rem tall (640 CSS pixels at the browser's usual font size), where all of it fits. Otherwise it scrolls with the page.
- **After**, none of the 42 had problems, and neither did 28 more: 175% and 200% zoom on the same screens in both made-up test languages.

Above the pixels, with one column, the picker also takes less room now. At 200% zoom of a MacBook Air, 720 by 395 CSS pixels, its two menus were stacked, and "Outer layer (hat)" and "Classic, 4 pixels" took two lines each. Now the menus share a row when they fit, and each set of choices has columns at least 16rem wide, room for the longest in English, "Outer layer (right pant leg)", at 15rem. The picker went from 469 to 353 pixels tall, and the pixels start 741 pixels down the page instead of 857.

The browser checks in section 3 now cover 4 of these sizes and the side picker, and section 4 has the 5 bugs planted for them. With the old rule put back, the checks at 175% and 200% zoom fail because the side picker covers the panels below it, and the check in the short, wide window fails because the picker's column hides part of what's in it.

Once live, the 37 browser checks passed against the site, and Lighthouse scored 100 for accessibility on mobile and desktop.

### 11. Tools, and the 3D model beside the pixels

Also on November 10, 2026, the editor was changed to work more like other skin editors. [BlockSkinLab's comparison](https://www.blockskinlab.com/blog/best-free-minecraft-skin-editors/) checked each editor for "basic tools such as pencil, fill, eraser, color picker, undo, and redo", and says MinecraftSkin.app "shows the 64×64 texture beside a live 3D player".

- **Layout.** Three columns start at 960 CSS pixels wide (60rem) instead of 1216 (76rem), and the 3D model comes first in the Preview panel instead of after its choices. The introduction moved to the footer, and the help under the grid moved below the paint colors. It's still the grid's description.
- **Tools.** Pencil, Fill, Eraser and Pick color are radio buttons named by the "Tools" heading, with Undo and Redo beside them. They set what a click, a drag and Space do, on the pixels and on the 3D model. Drags and Shift+arrow paint or erase only with the Pencil and the Eraser. Pick color goes back to the tool from before, as Microsoft Paint's Eyedropper "will automatically switch over to the previously selected tool" ([guide](https://lkwdpl.org/classes/MSPaint/tools/eyedropper.html)). F, I and Delete still fill, pick up and erase with any tool.
- **The side picker scrolls with the page.** With Tools above it, the left column is 719 to 807 CSS pixels tall. To stay in view in shorter windows, it would need a scrollbar of its own, which section 10's checks don't allow.

Measured with the same script on the live site before and on the new build, in CSS pixels from the top of the page:

| Window | Pixels, before | 3D model, before | Pixels, after | 3D model, after |
| --- | --- | --- | --- | --- |
| 1440 by 790 | 372 to 637 | 742 to 1117 | 232 to 497 | 186 to 539 |
| 175% zoom of a 1920 by 1080 screen, 1097 by 542 | 372 to 637 | 2853 to 3228 | 253 to 518 | 186 to 445 |
| 200% zoom of that screen, 960 by 475 | 414 to 679 | 2947 to 3322 | 253 to 518 | 186 to 443 |

- In the first two windows, and at 1920 by 950, the pixels and the model are now both fully in view when the page opens. At 960 by 475, they fit in the window together after scrolling 43 pixels. At 1440 by 790, the paint colors start at 647 instead of 787.
- With fewer columns, the model is still below the pixels, but higher up the page: at 800 by 600, at 2713 instead of 3221, and on a 390 by 844 phone, at 3517 instead of 3916. There, the pixels start at 253 instead of 456, and at 1022 instead of 1032.
- At 200% zoom of a MacBook Air, 720 by 395, Tools adds a panel above the side picker, so the pixels start at 759 instead of 741. Undo and Redo sit beside the tools at that width, which saved 52 pixels.

Section 10's script found nothing covering anything else in any of the 42 combinations, or at 175% and 200% in both made-up languages. There are now 42 Tab stops, one more for Tools.

The browser checks in section 3 now check the model beside the pixels at 3 window sizes, and a click on the model with the Pencil and with Pick color. Section 2 has 4 new tests for the tools, and section 4 the 15 bugs planted for them, and one check that had to get stricter.

Once live, the 37 browser checks passed against the site, and Lighthouse scored 100 for accessibility on mobile and desktop.

### 12. Keyboard traps, the 3D model's pixels, and Open and Download

On November 11, 2026, the page was checked for keyboard traps, and each way of editing for whether it has a source and works for blind and sighted players.

**Keyboard traps.** A script in Edge pressed Tab from outside the page until focus left it, then Shift+Tab back, and compared the two orders. It ran on the live site, and again on the new build with the changes below, with the same results.

- In 9 states, both ways reached the same 42 stops and focus left the page at both ends: at 1440 by 790, 960 by 475 (200% zoom of a 1920 by 1080 screen) and 320 by 640, with flat pictures (40 stops, without the Angle and Outline choices), with error messages showing, after a click on the 3D model, and in both made-up languages.
- No element had a positive `tabindex` or `role="application"`, and no part hidden from screen readers held anything focusable.
- In the grid it pressed 33 keys, including every shortcut, Escape twice, Ctrl+Z and Ctrl+Y, and arrows with Alt or Ctrl+Shift. In the tools, the paint colors, the Body part menu, the Hex code field and the View choices it pressed their own keys. Tab and Shift+Tab still left each one. After pressing each button with Enter, 12 on the live site and 13 on the new build, where Open is a button, focus was still on a control.
- Screen readers have their own way out. NVDA "will automatically switch to focus mode if you tab to or click on a particular control that requires it", and Escape "switches back to browse mode if focus mode was previously switched to automatically" ([NVDA user guide](https://download.nvaccess.org/documentation/userGuide.html)). For JAWS, "for edit fields, combo boxes, spin controls, list controls, tab controls, menu bars, tree views, and grid cells, JAWS enters Forms Mode automatically", and "pressing ESC or NUMPAD PLUS will cause JAWS to exit Forms Mode" ([Freedom Scientific](https://support.freedomscientific.com/support/technicalsupport/bulletin/1665)). Nobody has checked this with a real screen reader yet.

The browser checks in section 3 now walk the page both ways like this on every change.

**The 3D model's pixels.** A script moved the pointer over the model one CSS pixel at a time and read the "Pointing at" line, to measure one skin pixel on screen. In the grid, a pixel is 32 CSS pixels by default.

| Window | Model | One skin pixel on the model |
| --- | --- | --- |
| 1920 by 950 | 300 by 375 | 10 by 10 |
| 1440 by 790 | 283 by 353 | 9 by 10 on the head, 9 by 9 on the body |
| 175% zoom of a 1920 by 1080 screen, 1097 by 542 | 207 by 259 | 7 by 7 |
| 200% zoom of that screen, 960 by 475 | 206 by 258 | 7 by 7 |
| A 390 by 844 phone | 300 by 375 | 10 by 10 |

- WCAG 2.5.8 asks for targets of at least 24 by 24 CSS pixels, but counts "targets that allow for values to be selected spatially based on position within the target" as one target, so the model passes. The rule is there to help "ensure targets can be easily activated without accidentally activating an adjacent target" ([Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)). On the model, the next pixel was 7 to 10 CSS pixels away. A press that moves less than 4 CSS pixels also counts as a click, so a short drag meant to turn the model painted a pixel.
- MinecraftSkin.app, whose layout this follows, tells people to "check it in 3D" and "drag it to see the back and sides" ([MinecraftSkin.app](https://minecraftskin.app/editor/)). BlockSkinLab's comparison says to "choose a direct-3D or advanced editor if you want to paint primarily on the assembled model", and its own 3D editor lets you "rotate from empty space, zoom, pan" ([BlockSkinLab](https://www.blockskinlab.com/blog/best-free-minecraft-skin-editors/)).
- **The change:** a click on the model no longer edits. It opens that side with focus on that pixel in the grid, which shows its focus ring and the message next to it. Pointing still names the spot, and the hint under the model says "Click a spot to edit it in the pixels."

**Showing the tool.** The Nielsen Norman Group says "mode slips happen because the system doesn't clearly indicate its status to the user", and recommends "at least two visual indicators (such as the combination of highlighting on mode-selector controls combined with a cursor change)" ([NN/g](https://www.nngroup.com/articles/modes/)). The tool showed only in Tools. On a 390 by 844 phone, Undo, at the bottom of Tools, is 682 CSS pixels above the top of the pixels, so Tools is off screen while you paint.

- **The change:** the tool also shows under the pixels, "Pencil, black" or "Fill, black" with a square of the paint color, or "Eraser" or "Pick color", and the grid's description starts with it, so screen readers hear it on reaching the pixels. The line under the paint colors said "Painting with black" even with the Eraser or Pick color, and now says "Chosen: black".

**Open and Download.** BlockSkinLab's comparison asked of each editor, "Was there a clear path to save or download a skin PNG?" Download was near the bottom of the page. Measured in CSS pixels from the top of the page, on the live site before and the new build after:

| Window | Download, before | Download, after | Pixels start, before and after |
| --- | --- | --- | --- |
| 1920 by 950 | 2,395, 2.5 windows down | 30 | 232 and 232 |
| 1440 by 790 | 2,602, 3.3 windows down | 30 | 232 and 232 |
| 960 by 475 | 2,594, 5.5 windows down | 41 | 253 and 274 |
| 390 by 844 | 5,726, 6.8 windows down | 134 | 1,022 and 1,078 |

- **The change:** "Open a skin" and "Download skin.png" are at the right end of the banner, the two Tab stops after the skip link, and go under the name below 48rem. At 1097 by 542, 175% zoom of a 1920 by 1080 screen, nothing below them moved. At 320 by 640 they don't fit side by side, so they take two rows, and the pixels start at 1,298 instead of 1,190. A note under File says where they went.

**After.** Section 10's zoom script found nothing covering anything else in any of the 42 combinations, or at 175% and 200% in both made-up languages. The trap script found the same 42 stops both ways in all 9 states, and after a click on the model, focus is on the pixel and Tab goes on to the paint colors.

Section 2 has 2 new tests, section 3 a new check for keyboard traps and changed checks for the model, the banner and Download, and section 4 the 18 bugs planted for them.

Once live, the 38 browser checks passed against the site. Other programs kept the machine busy, so 5 of them ran out of their 30 second limit at first, and passed with a 4 minute limit. Lighthouse scored 100 for accessibility on mobile and desktop.

### 13. Keys for the tools, Undo and Redo

On November 11, 2026, the question was whether each tool, Undo and Redo should have a key, since getting from the pixels to Undo seemed to take many presses of Tab.

**Before.** A script in Edge tabbed from the top of the live site to the pixels, then pressed Shift+Tab and named each stop. The stops were the same at 1440 by 790 and on a 390 by 844 phone:

| Shift+Tab presses from the pixels | Stop |
| --- | --- |
| 1 to 4 | Arm width, Layer, Side, Body part |
| 5 | Redo |
| 6 | Undo |
| 7 | Tools, on the Pencil |

So choosing the Eraser and coming back to the same pixel took 16 key presses: 7 Shift+Tab, 2 arrows and 7 Tab. Getting to Undo, pressing it and coming back took 13. In the pixels, Ctrl+Z undid, Ctrl+Y or Ctrl+Shift+Z redid, and F, I and Delete filled, picked up a color and erased with any tool, but no key chose a tool, which Shift+arrow and Space use. Ctrl+Z worked only in the pixels. It was in the shortcuts table at the end of the page, and the help under the pixels left out Ctrl+Z and Delete.

**Other editors.**

- MinecraftSkin.app, one of the editors whose layout the prototype follows, lists "keyboard shortcuts for every tool" ([MinecraftSkin.app](https://minecraftskin.app/editor/)). Its page shows them in tooltips, "Pencil (P)", "Eraser (E)", "Fill one face (F)", "Pick a colour (I)", "Undo (Ctrl+Z)" and "Redo (Ctrl+Y)". Its script handles them anywhere on the page except while an input has focus, and Ctrl+Shift+Z redoes too.
- Piskel, a free pixel art editor, lists "Pen tool" on P, "Paint bucket tool" on B, "Eraser pen tool" on E and "Color picker" on O, with Undo on Ctrl+Z and Redo on Ctrl+Y or Ctrl+Shift+Z ([Piskel's source](https://github.com/piskelapp/piskel/blob/master/src/js/service/keyboard/Shortcuts.js)).

**Guidance.** The W3C's ARIA Authoring Practices Guide says keyboard shortcuts "can dramatically enhance usability of frequently used features", and that "the primary means of making functions and their shortcuts discoverable is by making the target elements focusable and revealing key assignments on the element itself". If people "have to read documentation to learn which keys are required", only "the small subset of them who have the knowledge that such documentation exists" can use them. It also warns that with too many shortcuts, "the excess shortcuts create cognitive load that make the most useful ones more difficult to remember". A key that does its job without moving focus "can be particularly important for screen reader users because it provides confirmation of the action performed and makes performing multiple commands more efficient". Its table pairs Control+Z with Command+Z on a Mac, and Control+Y with Command+Shift+Z ([APG](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_shortcuts)). Chrome on a Mac uses Command+Y to "Open the History page in a new tab" ([Chrome Help](https://support.google.com/chrome/answer/157179)). WCAG 2.1.4 allows single-letter keys that work only while part of the page has focus, so the letters stay in the pixels.

**The changes.**

- In the pixels, P chooses the Pencil and E the Eraser. Each says which, like "Pencil, black." or "Eraser.", shows it under the pixels, and keeps focus on the pixel. F, I and Delete still fill, pick up a color and erase at once, so Fill and Pick color have no key that chooses them. The key that leaves out the row and column moved from P to N, since P now chooses the Pencil, as in both editors above.
- Ctrl+Z and Ctrl+Y, and Ctrl+Shift+Z, undo and redo anywhere on the page, except in a text field, which keeps them for its typing. The grid still handles them itself, so its message appears with the grid's other messages, and the page skips what the grid handled. On a Mac, Command works as Ctrl, except Command+Y, which is left to the browser, and Command+Shift+Z redoes. AltGr, which is Ctrl+Alt on many keyboards, doesn't undo, since AltGr+Z types a letter on some, like "ż" on a Polish keyboard.
- The Pencil and Eraser show P and E at the end of their chips, and Undo and Redo show Ctrl+Z and Ctrl+Y after their names, in the same style as the keys in the help. Each key is part of its control's name, so screen readers say it: Edge's accessibility tree has "Pencil P", "Eraser E", "Undo Ctrl+Z" and "Redo Ctrl+Y". They're in the names rather than only in `aria-keyshortcuts`, for which [a11ysupport.io](https://a11ysupport.io/tech/aria/aria-keyshortcuts_attribute) has no screen reader results. The help under the pixels now names P, E, Delete and Ctrl+Z, and the shortcuts table has rows for P and E.

**After.** Measured in Edge on the live site before and the new build after, in CSS pixels from the top of the page:

| Window | Pixels start, before and after | Undo and Redo |
| --- | --- | --- |
| 1920 by 950 | 232 and 232 | One row, as before |
| 1440 by 790 | 232 and 232 | One row, as before |
| 175% zoom of a 1920 by 1080 screen, 1097 by 542 | 253 and 253 | One row, as before |
| 200% zoom of that screen, 960 by 475 | 274 and 274 | One row, as before, with 3 CSS pixels to spare |
| 800 by 600 | 274 and 274 | One row, as before |
| 200% zoom of a MacBook Air, 720 by 395 | 815 and 867 | Under the tools, instead of beside them |
| A 390 by 844 phone | 1,078 and 1,078 | One row, as before |
| 320 by 640 | 1,298 and 1,298 | One row, as before |

- With their keys, Undo and Redo were first 129 and 126 CSS pixels wide, too wide to share a row in the narrowest left column, which has 242. With 10 pixels of padding on each side instead of 16, they take 239 together. At 200% zoom of a MacBook Air, they used to sit beside the tools; with their keys, the six controls would need 735 CSS pixels in one row, and there are 654, so the buttons take a row of their own. With Verdana, the wide font the reflow checks use, Undo and Redo take two rows in the narrowest column, nothing sticks out of its chip, and the page doesn't scroll sideways.
- Going through every width from 700 to 770 CSS pixels, and 17 narrower ones down to 320, the live site had Undo and Redo beside the tools only in one column from 716 to 767 CSS pixels wide. That's the only place the pixels now start lower, by 52 CSS pixels. In Segoe UI, Undo and Redo share one row at every width checked.
- The zoom script from section 10 found no problems on any of its 7 screens at 6 zoom levels, or at 175% and 200% in both made-up languages: nothing covers anything else as the page scrolls, no box hides part of what's in it behind its own scrollbar, nothing scrolls sideways, and all 42 Tab stops show in full when they have focus.
- In the dark theme and an emulated Windows contrast theme, the keys take their control's colors, so they dim with Undo and Redo when there's nothing to undo or redo.

Section 2 has 2 new tests and 3 changed ones, and other tests now find Undo, the Pencil and the Eraser by the start of their names. Section 3 has a new check for undo and redo outside the grid, and section 4 the 15 bugs planted for them.

Once live, the 39 browser checks passed against the site, run with a 4 minute limit for each because other programs kept the machine busy. Lighthouse scored 100 for accessibility on mobile and desktop.

### 14. The message next to the pixel, only when it's needed

On November 18, 2026, the question was whether the message that follows the focused pixel is worth showing when the same words are below the grid. It shows the row, column and color, or the last message, beside the pixel with keyboard focus. It's hidden from screen readers, and is a copy of the readout right under the pixels and of the status message below it. Section 8 added it for people using zoom or a magnifier.

**Measured**, on the live site before the change, after a key move in the grid:

| Window | Message next to the pixel | Readout under the grid | Status message |
| --- | --- | --- | --- |
| 1440 by 790 | 233 to 277 | 509 to 533 | 549 to 593 |
| 720 by 395 (200% zoom of a MacBook Air) | 182 to 226 | 458 to 482 | 498 to 542 |
| 320 by 225 | 132 to 192 | 372 to 395 | 431 to 496 |

Each pair is the top and bottom, in CSS pixels from the top of the window. At 1440 by 790 the readout and status message were on screen, and the message repeated the readout 276 CSS pixels higher. At the other two they were below the bottom of the window, so the message next to the pixel was the only copy in view. Windows Magnifier can follow "Mouse pointer, keyboard focus, text cursor, Narrator cursor", and the W3C's draft of low vision needs asks that "Feedback is in close proximity to the user's visual focus", as section 8 says.

**The change.** Three choices were weighed: keep it always, remove it, or show it only when the status message below the grid isn't fully in the window. The third keeps it where the measurements show it's the only copy in view, and drops the repeat where both are on screen.

- [`src/editor/useFullyOnScreen.js`](src/editor/useFullyOnScreen.js) watches the status message with an `IntersectionObserver` and says it's in view when at least 99% of it is. The 99% allows for a fractional position that reads as 0.999. In a browser without the API, the message shows, as before.
- Escape only acts while the message shows, so with nothing to hide it reaches whatever else listens for it.
- The setting stays, so it can still be turned off. Its label now reads "When the row, column and messages below the grid are off screen, show them next to the pixel with focus", and settings saved before still work.

**After**, on the new build, with the same key move: at 1440 by 790 the message is hidden. At 720 by 395 and 320 by 225 it shows, 182 and 132 CSS pixels from the top. Once live, the same key move on the live site measured the same, the 40 browser checks passed against it, and Lighthouse scored 100 for accessibility on mobile and desktop.

Section 2 has a new test with a stand-in for the observer, section 3 a new check, and a changed one that now expects the message exactly when the status isn't fully on screen. The contrast theme and right-to-left checks use a 1280 by 400 window so the message shows, and the check for a click on the 3D model looks at the readout under the grid. Section 4 has the 7 bugs planted for it.

Still untested: nobody has used the new rule with a screen magnifier.

## What these checks can't tell you

Playwright's own documentation says: "Automated accessibility tests can detect some common accessibility problems such as missing or invalid properties. But many accessibility problems can only be discovered through manual testing." ([Playwright](https://playwright.dev/docs/accessibility-testing))

Apart from that first try with NVDA, nothing above used a real screen reader. The tests show what the page tells assistive technology, not what NVDA or VoiceOver actually says, or whether editing a skin this way is pleasant or even possible for a blind player.

## What to do next, in order

### 1. Try it yourself with a screen reader

Start with NVDA, "a free and open source screen reader for the Microsoft Windows operating system" ([NVDA user guide](https://download.nvaccess.org/documentation/userGuide.html)). In WebAIM's 2024 survey of 1,539 screen reader users, the most common main desktop screen readers were JAWS (40.5%), NVDA (37.7%) and VoiceOver (9.7%) ([WebAIM](https://webaim.org/projects/screenreadersurvey10/)). That survey wasn't a controlled sample.

1. Install NVDA, and turn on its Speech Viewer, one of its extra tools, to see as text what it says.
2. Open the [live site](https://anna-ohrt.github.io/accessible-skin-editor/) in Firefox or Chrome, and don't look at the screen.
3. Do the tasks below with the keyboard only. NVDA+Space switches between browse mode and focus mode.

Then repeat with:

- **Narrator** in Edge. It's built into Windows; Windows logo key + Ctrl + Enter starts and stops it ([Narrator keyboard commands](https://support.microsoft.com/en-us/windows/appendix-b-narrator-keyboard-commands-and-touch-gestures-8bdab3f4-b3e9-4554-7f28-8b15bd37410a)).
- **VoiceOver** in Safari on a Mac. Command-F5 turns it on, and its commands start with Control and Option together, or Caps Lock ([VoiceOver guide](https://support.apple.com/guide/voiceover/turn-voiceover-on-or-off-vo2682/mac)).
- **JAWS** in Chrome, if you can get it ([Freedom Scientific](https://www.freedomscientific.com/products/software/jaws/)).
- **VoiceOver on iPhone and TalkBack on Android**, which 70.6% and 34.7% of WebAIM's respondents commonly use on mobile ([TalkBack help](https://support.google.com/accessibility/android/answer/6007100)).

### Tasks to try

Use the same tasks with every screen reader, and later with players:

1. Find out what the face looks like, row by row.
2. Change both eyes from blue to green.
3. Make the front of the shirt red.
4. Make a mistake and undo it.
5. Give the character a red hat: paint the top of the head on the outer layer.
6. Check what the back of the character looks like, using the Preview.
7. Change the shirt from green to purple everywhere at once.
8. Download the skin, and find out how to wear it in Minecraft.

For each task, write down whether it got done, how long it took, and anything the screen reader said that was confusing, missing or said twice.

Listen for the open questions in RESEARCH.md:

- When you reach the pixels, does the screen reader switch to focus mode by itself? If it doesn't, arrows and letters go to the screen reader instead of the editor.
- After Space, do you hear "Painted ..." once, or twice?
- Do you hear the row and column twice? NVDA does, until you press N in the pixels. Do you find N without help?
- Do Ctrl+Z and Ctrl+Y undo and redo from the paint colors and the menus, as they do in the pixels? Does the screen reader pass them to the page in browse mode too?
- Do you hear the keys in the names of the Pencil, the Eraser, Undo and Redo, like "Undo Ctrl+Z", and do they help?
- Do the color names help you picture the colors?
- Do A and Ctrl+arrow help you find shapes, like the eyes, faster than reading row by row?
- After choosing another side, how quickly can you get back to the pixels?
- Do the 3D model's name, like "3D model of the skin, seen from the back", and its description tell you what a sighted player would see?
- When you reach the pixels, does hearing the tool first, like "Pencil, black.", help? Or is what you hear there, the tool, then the size and the key help, too long to hear every time?

### 2. Other ways people use a computer

- **Keyboard only** in Firefox and Safari too. The automated checks only ran in Chromium-based browsers.
- **Real Windows contrast themes**, not the emulation ([Change color contrast in Windows](https://support.microsoft.com/en-us/windows/change-color-contrast-in-windows-fedc744c-90ac-69df-aed5-c8a90125e696)).
- **Zoom** to 200% and 400% with Ctrl and +, and **screen magnifiers** such as Windows Magnifier, ZoomText and macOS Zoom. Check that the message next to the focused pixel, the 3D model's outline and the "Pointing at" text are easy to follow while zoomed in, and ask sighted keyboard users whether the message gets in their way.
- **Reduced motion:** turn it on in the operating system's settings, and check that the 3D model jumps to a new view instead of turning.
- **Speech recognition**, such as Windows Voice Access or Dragon. Buttons have visible names you can say; how a voice user reaches one pixel is an open question. The Pencil, the Eraser, Undo and Redo have their keys at the end of their names, like "Undo Ctrl+Z", so check that saying "click Undo" still works.
- **A phone or tablet:** painting with a finger, turning the 3D model with one finger, zooming with two, and the mobile screen readers above.
- **More contrast:** turn on a high contrast setting that asks pages for more contrast (`prefers-contrast: more`), and check that hints, borders and grid lines get stronger.
- **Another language:** once there's a real translation, test it with a screen reader set to that language. The W3C's Understanding page for WCAG 3.1.1 notes that screen readers use the page's language to "load the correct pronunciation rules".

### 3. A guided check

[Accessibility Insights for Web](https://accessibilityinsights.io/docs/web/overview/), an open source Chrome and Edge extension from Microsoft, has FastPass, Quick Assess and Assessment. Run them on the live site and fix what they find.

The live site's Content Security Policy lets testing tools add CSS, like the text spacing bookmarklet does, but a bookmarklet that loads a script from another site may be blocked. If one doesn't work, run the editor with `npm run dev`, which has no policy.

### 4. Sessions with blind and low vision players

This is the most important step, because only players can say whether this way of editing works for them.

- Find players who use screen readers every day, ideally Minecraft players. [Fable](https://makeitfable.com/) connects teams with "a vetted community of people with disabilities", and [AbleGamers](https://ablegamers.org/player-panels/) runs a Player Panel Program.
- Give them the tasks above, ask them to think aloud, and only help if they're stuck.
- Ask whether Replace, which changes every pixel of one color at once, helps, and what other bigger tools they'd want, like ready-made parts.
- Ask sighted and low vision players to find and fix a spot by clicking the 3D model, then by using the menus, and which felt easier. Ask players who know other skin editors whether they expected a click on the model to paint, as it does in editors made for painting on the model.
- Ask players who know other skin editors whether they found P and E, and whether they expected F and I to choose Fill and Pick color, as they do in MinecraftSkin.app, instead of filling and picking up a color at once.
- Ask low vision players, at the zoom or magnification they use, whether the message next to the focused pixel helps, whether it should show only when the status below the grid is out of sight, as it does now, or always, and whether the 64 pixel size is big enough.

### 5. Keep the automated checks running

They run on every change and the site only publishes when they pass. A cheap next step is adding Firefox and WebKit, Safari's engine, to the browser checks. A few checks use Chromium-only features and would need to skip there.
