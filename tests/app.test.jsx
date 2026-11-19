import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../src/App.jsx'
import CrashNotice from '../src/components/CrashNotice.jsx'
import ErrorBoundary from '../src/components/ErrorBoundary.jsx'
import { I18nContext } from '../src/i18n/context.js'
import { createI18n } from '../src/i18n/index.js'
import { saveDraft } from '../src/editor/storage.js'
import { DEFAULT_SETTINGS } from '../src/editor/settings.js'
import { rgba } from '../src/skin/color.js'
import { createSampleSkin } from '../src/skin/pixels.js'
import { findUntranslated, pngHeader } from './helpers.js'

function setup(localeId = 'en') {
  const user = userEvent.setup({ applyAccept: false })
  return {
    user,
    ...render(
      <I18nContext value={createI18n(localeId)}>
        <App />
      </I18nContext>,
    ),
  }
}

const grid = () => screen.getByRole('grid')
const cells = () => within(grid()).getAllByRole('gridcell')
const cell = (row, col) =>
  cells().find((item) => item.dataset.row === String(row - 1) && item.dataset.col === String(col - 1))
const status = () => screen.getByRole('status')
const radio = (name) => screen.getByRole('radio', { name })
const button = (name) => screen.getByRole('button', { name })

// Tab moves into the grid on the one cell with tabIndex 0, like a keyboard user would.
function focusGrid() {
  const start = cells().find((item) => item.tabIndex === 0)
  act(() => start.focus())
  return start
}

describe('Skin editor', () => {
  it('shows the side being edited as a named grid with one Tab stop', () => {
    setup()
    expect(status()).toHaveTextContent('Each change you make is described here.')
    expect(grid()).toHaveAccessibleName('Head, front, base layer')
    expect(grid()).toHaveAccessibleDescription(
      /^Pencil, black\. 8 by 8 pixels\. Seen from the front, so column 1 is on the character's right/,
    )
    expect(cells()).toHaveLength(64)
    expect(cells().filter((item) => item.tabIndex === 0)).toHaveLength(1)
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(cell(5, 3)).toHaveAccessibleName('blue, row 5, column 3')
    expect(screen.getByRole('link', { name: 'Skip to the pixels' })).toHaveAttribute('href', '#pixels-heading')
  })

  it('names every paint color by how it looks', () => {
    setup()
    const colors = within(screen.getByRole('group', { name: 'Paint color' })).getAllByRole('radio')
    expect(colors.map((item) => item.labels[0].textContent)).toEqual([
      'black',
      'dark gray',
      'gray',
      'white',
      'red',
      'orange',
      'yellow',
      'green',
      'blue',
      'dark blue',
      'purple',
      'pink',
      'tan',
      'brown',
      'dark brown',
    ])
    expect(radio('black')).toBeChecked()
  })

  it('moves with arrow keys, Home, End, Page Up and Page Down, and says when it reaches an edge', async () => {
    const { user } = setup()
    focusGrid()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toHaveAccessibleName('dark brown, row 1, column 2')
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(document.activeElement).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(status()).toHaveTextContent('Left edge.')
    await user.keyboard('{End}')
    expect(document.activeElement).toHaveAccessibleName('dark brown, row 1, column 8')
    await user.keyboard('{Control>}{End}{/Control}')
    expect(document.activeElement).toHaveAccessibleName('tan, row 8, column 8')
    await user.keyboard('{Home}')
    expect(document.activeElement).toHaveAccessibleName('tan, row 8, column 1')
    await user.keyboard('{PageUp}')
    expect(document.activeElement).toHaveAccessibleName('dark brown, row 1, column 1')
    await user.keyboard('{ArrowRight}{ArrowRight}{PageDown}')
    expect(document.activeElement).toHaveAccessibleName('tan, row 8, column 3')
    await user.keyboard('{Control>}{Home}{/Control}')
    expect(document.activeElement).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(cells().filter((item) => item.tabIndex === 0)).toEqual([document.activeElement])
  })

  it('goes to where the color changes with Ctrl or Command and an arrow key', async () => {
    const { user } = setup()
    focusGrid()
    // Row 1 is all hair, so one key crosses it instead of seven.
    await user.keyboard('{Control>}{ArrowRight}{/Control}')
    expect(document.activeElement).toHaveAccessibleName('dark brown, row 1, column 8')
    await user.keyboard('{Control>}{ArrowRight}{/Control}')
    expect(status()).toHaveTextContent('Right edge.')
    await user.keyboard('{Home}{Control>}{ArrowDown}{/Control}')
    expect(document.activeElement).toHaveAccessibleName('tan, row 3, column 1')
    await user.keyboard('{ArrowDown}{ArrowDown}')
    const stops = []
    for (let i = 0; i < 6; i += 1) {
      await user.keyboard('{Control>}{ArrowRight}{/Control}')
      stops.push(document.activeElement.getAttribute('aria-label'))
    }
    expect(stops).toEqual([
      'white, row 5, column 2',
      'blue, row 5, column 3',
      'tan, row 5, column 4',
      'blue, row 5, column 6',
      'white, row 5, column 7',
      'tan, row 5, column 8',
    ])
    await user.keyboard('{Meta>}{ArrowLeft}{/Meta}')
    expect(document.activeElement).toHaveAccessibleName('white, row 5, column 7')
  })

  it('puts the paint colors one Tab after the grid, and back with Shift+Tab', async () => {
    const { user } = setup()
    const start = focusGrid()
    await user.tab()
    expect(document.activeElement).toBe(radio('black'))
    await user.keyboard('{ArrowRight}')
    expect(radio('dark gray')).toBeChecked()
    await user.tab({ shift: true })
    expect(document.activeElement).toBe(start)
    await user.keyboard(' ')
    expect(status()).toHaveTextContent('Painted dark gray.')
  })

  it('paints with Space or Enter, and says what happened', async () => {
    const { user } = setup()
    await user.click(radio('green'))
    focusGrid()
    await user.keyboard(' ')
    expect(cell(1, 1)).toHaveAccessibleName('green, row 1, column 1')
    expect(status()).toHaveTextContent('Painted green.')
    await user.keyboard('{Enter}')
    expect(status()).toHaveTextContent('Already green.')
  })

  it('paints each pixel it moves to while Shift is held', async () => {
    const { user } = setup()
    await user.click(radio('red'))
    focusGrid()
    await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(cell(2, 1)).toHaveAccessibleName('red, row 2, column 1')
    expect(cell(3, 1)).toHaveAccessibleName('red, row 3, column 1')
    expect(document.activeElement).toBe(cell(3, 1))
    // The new color is in the cell names, so the status doesn't repeat it.
    expect(status()).toHaveTextContent('Each change you make is described here.')
  })

  it('reads rows and columns, picks up colors, and fills', async () => {
    const { user } = setup()
    focusGrid()
    await user.keyboard('r')
    expect(status()).toHaveTextContent('Row 1, left to right: 8 dark brown.')
    await user.keyboard('c')
    expect(status()).toHaveTextContent('Column 1, top to bottom: 2 dark brown, 6 tan.')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}r')
    expect(status()).toHaveTextContent('Row 5, left to right: tan, white, blue, 2 tan, blue, white, tan.')
    await user.keyboard('{ArrowRight}{ArrowRight}i')
    expect(status()).toHaveTextContent("Picked up blue. It's the paint color now.")
    expect(radio('blue')).toBeChecked()
    await user.click(radio('dark brown'))
    focusGrid()
    await user.keyboard('{ArrowLeft}{ArrowLeft}f')
    expect(status()).toHaveTextContent('Filled 42 pixels with dark brown.')
    expect(cell(8, 8)).toHaveAccessibleName('dark brown, row 8, column 8')
    expect(cell(5, 3)).toHaveAccessibleName('blue, row 5, column 3')
  })

  it('says the area of one color a pixel is in with A, and lists every area in words', async () => {
    const { user } = setup()
    focusGrid()
    await user.keyboard('a')
    expect(status()).toHaveTextContent('dark brown: 16 pixels filling rows 1 to 2, columns 1 to 8.')
    await user.keyboard('{ArrowDown}{ArrowDown}a')
    expect(status()).toHaveTextContent('tan: 42 pixels within rows 3 to 8, columns 1 to 8.')
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}a')
    expect(status()).toHaveTextContent('white: 1 pixel at row 5, column 2.')
    const words = screen.getByRole('region', { name: 'This side in words' })
    const areas = within(words).getByRole('heading', { name: 'Areas of one color' }).nextElementSibling
    expect(
      within(areas)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'dark brown: 16 pixels filling rows 1 to 2, columns 1 to 8.',
      'tan: 42 pixels within rows 3 to 8, columns 1 to 8.',
      'white: 1 pixel at row 5, column 2.',
      'blue: 1 pixel at row 5, column 3.',
      'blue: 1 pixel at row 5, column 6.',
      'white: 1 pixel at row 5, column 7.',
      'red: 2 pixels filling row 7, columns 4 to 5.',
    ])
    expect(within(words).getByRole('heading', { name: 'Rows' })).toBeInTheDocument()
  })

  it('erases only on the outer layer, and explains why', async () => {
    const { user } = setup()
    focusGrid()
    await user.keyboard('{Delete}')
    expect(status()).toHaveTextContent("The base layer can't be see-through in Java Edition.")
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    await user.click(radio('Outer layer (hat)'))
    expect(grid()).toHaveAccessibleName('Head, front, outer layer (hat)')
    expect(cell(1, 1)).toHaveAccessibleName('transparent, row 1, column 1')
    await user.click(radio('red'))
    focusGrid()
    await user.keyboard(' ')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    await user.keyboard('{Backspace}')
    expect(cell(1, 1)).toHaveAccessibleName('transparent, row 1, column 1')
    expect(status()).toHaveTextContent('Erased.')
  })

  it('undoes and redoes with the keyboard and the buttons', async () => {
    const { user } = setup()
    await user.click(radio('red'))
    focusGrid()
    await user.keyboard(' ')
    await user.keyboard('{Control>}z{/Control}')
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(status()).toHaveTextContent('Undid painting.')
    await user.keyboard('{Control>}y{/Control}')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    expect(status()).toHaveTextContent('Redid painting.')
    await user.click(button(/^Undo/))
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(button(/^Undo/)).toHaveAttribute('aria-disabled', 'true')
    await user.click(button(/^Undo/))
    expect(status()).toHaveTextContent('Nothing to undo.')
  })

  it('paints a clicked pixel on release, and a screen reader click without pointer events paints too', async () => {
    const { user } = setup()
    await user.click(radio('red'))
    await user.click(cell(1, 2))
    expect(cell(1, 2)).toHaveAccessibleName('red, row 1, column 2')
    expect(status()).toHaveTextContent('Painted red.')
    await user.click(button(/^Undo/))
    expect(cell(1, 2)).toHaveAccessibleName('dark brown, row 1, column 2')
    fireEvent.click(cell(1, 3))
    expect(cell(1, 3)).toHaveAccessibleName('red, row 1, column 3')
  })

  it("doesn't paint on the press alone, and sliding off before letting go cancels", async () => {
    const { user } = setup()
    await user.click(radio('red'))
    fireEvent.pointerDown(cell(1, 4), { button: 0, buttons: 1 })
    expect(cell(1, 4)).toHaveAccessibleName('dark brown, row 1, column 4')
    // Pointer capture sends the release to the grid; here it lands on no pixel.
    fireEvent.pointerUp(grid(), { button: 0 })
    expect(cell(1, 4)).toHaveAccessibleName('dark brown, row 1, column 4')
    expect(button(/^Undo/)).toHaveAttribute('aria-disabled', 'true')
  })

  it('paints a drag from its first pixel, and undoes the whole stroke as one step', async () => {
    const { user } = setup()
    await user.click(radio('red'))
    await user.pointer([{ keys: '[MouseLeft>]', target: cell(3, 1) }, { target: cell(3, 4) }, { keys: '[/MouseLeft]' }])
    for (const col of [1, 2, 3, 4]) expect(cell(3, col)).toHaveAccessibleName(`red, row 3, column ${col}`)
    await user.click(button(/^Undo/))
    for (const col of [1, 2, 3, 4]) expect(cell(3, col)).toHaveAccessibleName(`tan, row 3, column ${col}`)
    expect(button(/^Undo/)).toHaveAttribute('aria-disabled', 'true')
  })

  it('says why a drag paints nothing on the base layer with a see-through color', async () => {
    // A see-through paint color comes from picking a pixel of an opened skin.
    const glass = rgba(255, 0, 0, 128)
    const palette = [{ id: 'glass', name: 'Glass', color: glass }]
    saveDraft({
      pixels: createSampleSkin(),
      palette,
      model: 'classic',
      currentColor: glass,
      settings: DEFAULT_SETTINGS,
    })
    const { user } = setup()
    await user.pointer([{ keys: '[MouseLeft>]', target: cell(3, 1) }, { target: cell(3, 2) }, { keys: '[/MouseLeft]' }])
    expect(status()).toHaveTextContent('Choose a solid paint color')
    expect(cell(3, 1)).toHaveAccessibleName('tan, row 3, column 1')
  })

  it('offers four tools named by the Tools heading, with Undo and Redo beside them, each showing its key', () => {
    setup()
    const tools = within(screen.getByRole('region', { name: 'Tools' }))
    expect(tools.getByRole('group')).toHaveAccessibleName('Tools')
    // The key is part of each name, so screen readers say it too. F and I fill and pick at once instead.
    expect(tools.getAllByRole('radio').map((item) => item.labels[0].textContent)).toEqual([
      'Pencil P',
      'Fill',
      'Eraser E',
      'Pick color',
    ])
    expect(tools.getByRole('radio', { name: 'Pencil P' })).toBeChecked()
    expect(tools.getByRole('radio', { name: 'Eraser E' })).toBeInTheDocument()
    expect(tools.getByRole('button', { name: 'Undo Ctrl+Z' })).toBeInTheDocument()
    expect(tools.getByRole('button', { name: 'Redo Ctrl+Y' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Tools' }).querySelectorAll('kbd')).toHaveLength(4)
  })

  it('chooses the Pencil or Eraser with P or E in the pixels, says which, and keeps focus on the pixel', async () => {
    const { user } = setup()
    await user.click(radio('Outer layer (hat)'))
    await user.click(radio('red'))
    focusGrid()
    // Paints two pixels, then goes back to the first.
    await user.keyboard(' {Shift>}{ArrowRight}{/Shift}{ArrowLeft}')
    expect(cell(1, 2)).toHaveAccessibleName('red, row 1, column 2')
    await user.keyboard('e')
    expect(radio(/^Eraser/)).toBeChecked()
    expect(status()).toHaveTextContent('Eraser.')
    expect(document.querySelector('.callout')).toHaveTextContent('Eraser.')
    expect(document.querySelector('.tool-now')).toHaveTextContent(/^Eraser$/)
    expect(cell(1, 1)).toHaveFocus()
    // Shift+arrow now erases as it moves, and Space erases.
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(cell(1, 2)).toHaveAccessibleName('transparent, row 1, column 2')
    await user.keyboard('{ArrowLeft} ')
    expect(cell(1, 1)).toHaveAccessibleName('transparent, row 1, column 1')
    await user.keyboard('p')
    expect(radio(/^Pencil/)).toBeChecked()
    expect(status()).toHaveTextContent('Pencil, red.')
    await user.keyboard(' ')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
  })

  it('undoes and redoes with Ctrl+Z and Ctrl+Y anywhere on the page, but leaves them to a text field', async () => {
    const { user } = setup()
    await user.click(radio('red'))
    focusGrid()
    await user.keyboard(' {ArrowRight} ')
    // In the pixels, one press undoes one step, not two.
    await user.keyboard('{Control>}z{/Control}')
    expect(cell(1, 2)).toHaveAccessibleName('dark brown, row 1, column 2')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    // From the paint colors, with Ctrl or a Mac's Command.
    act(() => radio('red').focus())
    await user.keyboard('{Control>}z{/Control}')
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(status()).toHaveTextContent('Undid painting.')
    await user.keyboard('{Control>}y{/Control}')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    expect(status()).toHaveTextContent('Redid painting.')
    await user.keyboard('{Meta>}z{/Meta}')
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    await user.keyboard('{Meta>}{Shift>}z{/Shift}{/Meta}')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    // Command+Y is left to the browser, since Chrome on a Mac opens its history with it.
    expect(fireEvent.keyDown(radio('red'), { key: 'y', code: 'KeyY', metaKey: true })).toBe(true)
    expect(cell(1, 2)).toHaveAccessibleName('dark brown, row 1, column 2')
    // AltGr is Ctrl+Alt on many keyboards, and AltGr+Z types a letter, like "ż" on a Polish one.
    expect(fireEvent.keyDown(radio('red'), { key: '\u017c', code: 'KeyZ', ctrlKey: true, altKey: true })).toBe(true)
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    // In a text field, Ctrl+Z undoes the typing instead.
    await user.type(screen.getByRole('textbox', { name: 'Name (optional)' }), 'Cape')
    await user.keyboard('{Control>}z{/Control}')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
  })

  it('shows the tool under the pixels with the color it uses, and starts the grid description with it', async () => {
    const { user } = setup()
    const toolNow = () => document.querySelector('.tool-now')
    const chip = () => toolNow().querySelector('.chip')
    expect(toolNow()).toHaveTextContent(/^Pencil, black$/)
    expect(chip()).toHaveStyle({ '--pixel': '#000000' })
    await user.click(radio('red'))
    await user.click(radio('Fill'))
    expect(toolNow()).toHaveTextContent(/^Fill, red$/)
    expect(grid()).toHaveAccessibleDescription(/^Fill, red\. 8 by 8 pixels\./)
    // The Eraser and Pick color don't use the paint color, so it isn't shown with them.
    await user.click(radio(/^Eraser/))
    expect(toolNow()).toHaveTextContent(/^Eraser$/)
    expect(chip()).toBeNull()
    await user.click(radio('Pick color'))
    expect(toolNow()).toHaveTextContent(/^Pick color$/)
    expect(grid()).toHaveAccessibleDescription(/^Pick color\. 8 by 8 pixels\./)
    expect(screen.getByText(/^Chosen:/)).toHaveTextContent('Chosen: red #c0392b')
  })

  it('fills from a clicked pixel or with Space when Fill is the tool, and a drag or Shift+arrow only moves', async () => {
    const { user } = setup()
    await user.click(radio('Fill'))
    await user.click(radio('red'))
    await user.click(cell(8, 8))
    expect(status()).toHaveTextContent('Filled 42 pixels with red.')
    expect(cell(3, 1)).toHaveAccessibleName('red, row 3, column 1')
    expect(cell(5, 3)).toHaveAccessibleName('blue, row 5, column 3')
    await user.click(radio('green'))
    focusGrid()
    await user.keyboard(' ')
    // The mouth was red already, so the red area is 44 pixels now.
    expect(status()).toHaveTextContent('Filled 44 pixels with green.')
    await user.click(radio('yellow'))
    focusGrid()
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}')
    expect(cell(7, 8)).toHaveFocus()
    expect(cell(7, 8)).toHaveAccessibleName('green, row 7, column 8')
    expect(cell(7, 4)).toHaveAccessibleName('green, row 7, column 4')
    await user.pointer([{ keys: '[MouseLeft>]', target: cell(1, 1) }, { target: cell(1, 4) }, { keys: '[/MouseLeft]' }])
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(cell(1, 4)).toHaveAccessibleName('dark brown, row 1, column 4')
  })

  it('erases with the Eraser by drag, click, Space or Shift+arrow, on the outer layer only', async () => {
    const { user } = setup()
    await user.click(radio(/^Eraser/))
    await user.click(cell(1, 1))
    expect(status()).toHaveTextContent("The base layer can't be see-through in Java Edition.")
    await user.click(radio('Outer layer (hat)'))
    await user.click(radio(/^Pencil/))
    await user.click(radio('red'))
    await user.pointer([{ keys: '[MouseLeft>]', target: cell(2, 1) }, { target: cell(2, 6) }, { keys: '[/MouseLeft]' }])
    await user.click(radio(/^Eraser/))
    await user.pointer([{ keys: '[MouseLeft>]', target: cell(2, 1) }, { target: cell(2, 3) }, { keys: '[/MouseLeft]' }])
    for (const col of [1, 2, 3]) expect(cell(2, col)).toHaveAccessibleName(`transparent, row 2, column ${col}`)
    expect(cell(2, 4)).toHaveAccessibleName('red, row 2, column 4')
    await user.click(button(/^Undo/))
    for (const col of [1, 2, 3]) expect(cell(2, col)).toHaveAccessibleName(`red, row 2, column ${col}`)
    expect(status()).toHaveTextContent('Undid erasing.')
    await user.click(cell(2, 4))
    expect(cell(2, 4)).toHaveAccessibleName('transparent, row 2, column 4')
    expect(status()).toHaveTextContent('Erased.')
    focusGrid()
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(cell(2, 5)).toHaveAccessibleName('transparent, row 2, column 5')
    await user.keyboard('{ArrowRight} ')
    expect(cell(2, 6)).toHaveAccessibleName('transparent, row 2, column 6')
    await user.keyboard(' ')
    expect(status()).toHaveTextContent('Already transparent.')
  })

  it('picks up a color with Pick color, then goes back to the tool from before, as Microsoft Paint does', async () => {
    const { user } = setup()
    await user.click(radio('Fill'))
    await user.click(radio('Pick color'))
    await user.click(cell(5, 3))
    expect(status()).toHaveTextContent("Picked up blue. It's the paint color now. Back to Fill.")
    expect(radio('blue')).toBeChecked()
    expect(radio('Fill')).toBeChecked()
    await user.click(radio(/^Pencil/))
    await user.click(radio('Pick color'))
    focusGrid()
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight} ')
    expect(status()).toHaveTextContent("Picked up red. It's the paint color now. Back to the Pencil.")
    expect(radio(/^Pencil/)).toBeChecked()
    // A transparent pixel has no color, so the tool stays ready for another try.
    await user.click(radio('Outer layer (hat)'))
    await user.click(radio('Pick color'))
    await user.click(cell(1, 1))
    expect(status()).toHaveTextContent("This pixel is transparent, so there's no color to pick up.")
    expect(radio('Pick color')).toBeChecked()
  })

  it('switches body parts, sides and arm width', async () => {
    const { user } = setup()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Body part' }), 'body')
    expect(grid()).toHaveAccessibleName('Body, front, base layer')
    expect(cells()).toHaveLength(96)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Body part' }), 'rightArm')
    await user.click(radio('Slim, 3 pixels'))
    expect(cells()).toHaveLength(36)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Side' }), 'right')
    expect(grid()).toHaveAccessibleName('Right arm, right side, base layer')
    expect(grid()).toHaveAccessibleDescription(/Column 1 is at the back and column 4 is at the front\./)
    expect(cells()).toHaveLength(48)
  })

  it('adds, checks and renames colors', async () => {
    const { user } = setup()
    const hex = screen.getByRole('textbox', { name: 'Hex code' })
    await user.clear(hex)
    await user.type(hex, '#12345')
    await user.click(button('Add color'))
    expect(hex).toHaveAttribute('aria-invalid', 'true')
    expect(hex).toHaveFocus()
    expect(hex).toHaveAccessibleDescription(/Enter a hex code with 6 digits/)

    await user.clear(hex)
    await user.type(hex, '#3a7bd5')
    expect(hex).toHaveAccessibleDescription('This color reads as "blue".')
    await user.click(button('Add color'))
    expect(radio('blue 2')).toBeChecked()
    expect(status()).toHaveTextContent("Added blue 2. It's the paint color now.")
    await user.click(button('Add color'))
    expect(status()).toHaveTextContent("That color is already in the palette as blue 2. It's the paint color now.")

    const rename = screen.getByRole('textbox', { name: 'New name for blue 2' })
    await user.type(rename, 'Dark Brown')
    await user.click(button('Rename'))
    expect(screen.getByRole('alert')).toHaveTextContent('A color is already named Dark Brown. Choose another name.')
    await user.clear(rename)
    await user.type(rename, 'Cape blue')
    await user.click(button('Rename'))
    expect(radio('Cape blue')).toBeChecked()
    expect(status()).toHaveTextContent('Renamed blue 2 to Cape blue.')
  })

  it('can leave out positions and add hex codes', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('checkbox', { name: 'Say the row and column with each pixel' }))
    expect(cell(1, 1)).toHaveAccessibleName('dark brown')
    await user.click(screen.getByRole('checkbox', { name: 'Say hex codes after color names' }))
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, #4a3220')
  })

  it('stops and starts saying the row and column with N, without leaving the pixel', async () => {
    const { user } = setup()
    focusGrid()
    await user.keyboard('n')
    expect(cell(1, 1)).toHaveAccessibleName('dark brown')
    expect(cell(1, 1)).toHaveFocus()
    expect(status()).toHaveTextContent('Pixels no longer say their row and column. N turns it back on.')
    expect(screen.getByRole('checkbox', { name: 'Say the row and column with each pixel' })).not.toBeChecked()
    await user.keyboard('n')
    expect(cell(1, 1)).toHaveAccessibleName('dark brown, row 1, column 1')
    expect(status()).toHaveTextContent('Pixels say their row and column again.')
  })

  it('shows the position and the last message next to the pixel with focus, until a move or Escape', async () => {
    const { user } = setup()
    const callout = () => document.querySelector('.callout')
    focusGrid()
    // Screen readers already hear this from the pixel and the status.
    expect(callout()).toHaveAttribute('aria-hidden', 'true')
    expect(callout()).toHaveTextContent('Row 1, column 1: dark brown (#4a3220)')
    await user.keyboard('{Delete}')
    expect(callout()).toHaveTextContent("The base layer can't be see-through in Java Edition.")
    await user.keyboard('{Escape}')
    expect(callout()).toBeNull()
    await user.keyboard('{ArrowRight}')
    expect(callout()).toHaveTextContent('Row 1, column 2: dark brown (#4a3220)')
    await user.keyboard(' ')
    expect(callout()).toHaveTextContent('Painted black.')
    await user.keyboard('r')
    expect(callout()).toHaveTextContent('Painted black.')
    // Other controls can change the pixel, so a message doesn't outlast leaving the grid.
    await user.tab()
    await user.tab({ shift: true })
    expect(callout()).toHaveTextContent('Row 1, column 2: black (#000000)')
    await user.click(
      screen.getByRole('checkbox', {
        name: 'When the row, column and messages below the grid are off screen, show them next to the pixel with focus',
      }),
    )
    focusGrid()
    expect(callout()).toBeNull()
  })

  it('shows the message next to the pixel only while the status below the grid is out of sight', async () => {
    // The 3D preview watches the page with an observer too. Only the one for the status is driven here.
    let seen
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback, { threshold }) {
          if (threshold) seen = (ratio) => act(() => callback([{ intersectionRatio: ratio }]))
        }
        observe() {}
        disconnect() {}
      },
    )
    const { user } = setup()
    const callout = () => document.querySelector('.callout')
    focusGrid()
    seen(1)
    expect(callout()).toBeNull()
    // A key Escape would otherwise take is left alone while there's nothing to hide.
    expect(fireEvent.keyDown(cell(1, 1), { key: 'Escape' })).toBe(true)
    seen(0.4)
    expect(callout()).toHaveTextContent('Row 1, column 1: dark brown (#4a3220)')
    seen(0.995)
    expect(callout()).toBeNull()
    await user.keyboard('{Delete}')
    seen(0)
    expect(callout()).toHaveTextContent("The base layer can't be see-through in Java Edition.")
  })

  it('shows why Shift+arrow painted nothing next to the pixel it moved to', async () => {
    const glass = rgba(255, 0, 0, 128)
    saveDraft({
      pixels: createSampleSkin(),
      palette: [{ id: 'glass', name: 'Glass', color: glass }],
      model: 'classic',
      currentColor: glass,
      settings: DEFAULT_SETTINGS,
    })
    const { user } = setup()
    focusGrid()
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(cell(1, 2)).toHaveFocus()
    expect(document.querySelector('.callout')).toHaveTextContent('Choose a solid paint color')
  })

  it('names the pixel under the mouse below the grid, since clicking it would paint it', async () => {
    const { user } = setup()
    const readout = document.querySelector('.cursor-readout')
    expect(readout).toHaveTextContent('Row 1, column 1: dark brown (#4a3220)')
    await user.hover(cell(5, 3))
    expect(readout).toHaveTextContent('Pointing at row 5, column 3: blue (#3b5fcd)')
    await user.unhover(grid())
    expect(readout).toHaveTextContent('Row 1, column 1: dark brown (#4a3220)')
  })

  it('fills, mirrors and copies whole sides', async () => {
    const { user } = setup()
    await user.click(radio('red'))
    focusGrid()
    await user.keyboard(' ')
    await user.click(button('Mirror the left half onto the right'))
    expect(cell(1, 8)).toHaveAccessibleName('red, row 1, column 8')
    expect(status()).toHaveTextContent('Copied the left half onto the right half, flipped.')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Copy this side to' }), 'head-back-base')
    await user.click(button('Copy'))
    expect(status()).toHaveTextContent('Copied this side to Head, back, base layer.')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Side' }), 'back')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    expect(cell(5, 2)).toHaveAccessibleName('white, row 5, column 2')

    await user.click(radio('tan'))
    await user.click(button('Fill this side with tan'))
    expect(status()).toHaveTextContent('Filled the whole side with tan. 22 pixels changed.')
  })

  it('replaces one color with the paint color on the whole skin, as one undo step', async () => {
    const { user } = setup()
    const replace = screen.getByRole('combobox', { name: 'Color to replace on the whole skin' })
    expect(
      within(replace)
        .getAllByRole('option')
        .map((item) => item.textContent),
    ).toEqual([
      'green: 480 pixels',
      'tan: 474 pixels',
      'dark blue: 384 pixels',
      'dark brown: 192 pixels',
      'dark gray: 96 pixels',
      'white: 2 pixels',
      'blue: 2 pixels',
      'red: 2 pixels',
    ])
    await user.click(radio('red'))
    await user.click(button('Replace green with red'))
    expect(status()).toHaveTextContent('Replaced green with red on the whole skin. 480 pixels changed.')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Body part' }), 'leftArm')
    expect(cell(1, 1)).toHaveAccessibleName('red, row 1, column 1')
    expect(within(replace).getAllByRole('option')[0]).toHaveTextContent('red: 482 pixels')
    expect(button('Replace tan with red')).toBeInTheDocument()

    await user.click(button(/^Undo/))
    expect(status()).toHaveTextContent('Undid replacing 480 pixels.')
    expect(cell(1, 1)).toHaveAccessibleName('green, row 1, column 1')
    await user.selectOptions(replace, 'red: 2 pixels')
    await user.click(button('Replace red with red'))
    expect(status()).toHaveTextContent(
      'Nothing changed: red is already the paint color. Choose a different paint color first.',
    )
  })

  it('describes the preview and the side in words', async () => {
    const { user } = setup()
    const front = screen.getByRole('img', { name: 'Front view of the skin' })
    expect(front.closest('figure')).toHaveTextContent(
      'Head: mostly tan, with dark brown, white, and blue. Body: mostly green. Arms: mostly tan, with green. Legs: mostly dark blue, with dark gray.',
    )
    // The caption is tied to the picture by the figure, so it isn't also a description.
    expect(front).not.toHaveAttribute('aria-describedby')
    await user.click(radio('Right side'))
    expect(screen.getByRole('img', { name: 'Right side view of the skin' }).closest('figure')).toHaveTextContent(
      'Head: mostly tan, with dark brown. Right arm: mostly tan, with green. Right leg: mostly dark blue, with dark gray.',
    )
    const words = screen.getByRole('region', { name: 'This side in words' })
    expect(within(words).getByText('8 by 8 pixels: 42 tan, 16 dark brown, 2 white, 2 blue, 2 red.')).toBeInTheDocument()
    expect(within(words).getByText('Row 5: tan, white, blue, 2 tan, blue, white, tan')).toBeInTheDocument()
  })

  it('offers a 3D model, and shows flat pictures with a reason when WebGL is missing', () => {
    // jsdom has no WebGL, like a browser with it turned off.
    setup()
    expect(radio('3D model')).toBeDisabled()
    expect(radio('Flat pictures')).toBeChecked()
    expect(screen.getByText(/The 3D model needs WebGL/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Front view of the skin' })).toBeInTheDocument()
  })

  it('turns the preview to the side being edited, unless that is turned off', async () => {
    const { user } = setup()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Side' }), 'back')
    expect(radio('Back')).toBeChecked()
    expect(screen.getByRole('img', { name: 'Back view of the skin' })).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Turn to the side you\u2019re editing' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Side' }), 'right')
    expect(radio('Back')).toBeChecked()
  })

  it('makes starting over undoable, and keeps the work and settings after a reload', async () => {
    const first = setup()
    await first.user.click(radio('red'))
    focusGrid()
    await first.user.keyboard(' ')
    await first.user.click(screen.getByRole('checkbox', { name: 'Say the row and column with each pixel' }))
    await first.user.selectOptions(screen.getByRole('combobox', { name: 'Pixel size on screen' }), '48')
    await first.user.click(button('Start over with the sample skin'))
    expect(cell(1, 1)).toHaveAccessibleName('dark brown')
    await first.user.click(button(/^Undo/))
    expect(status()).toHaveTextContent('Undid starting over.')
    first.unmount()

    render(<App />)
    expect(cell(1, 1)).toHaveAccessibleName('red')
    expect(radio('red')).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Say the row and column with each pixel' })).not.toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Pixel size on screen' })).toHaveValue('48')
  })

  it('explains why a file can\u2019t be opened, on the Open button at the top of the page', async () => {
    const { user, container } = setup()
    const open = within(screen.getByRole('banner')).getByRole('button', { name: 'Open a skin' })
    // The button opens the browser's file picker by clicking the hidden file input.
    const input = container.querySelector('input[type="file"]')
    const picked = vi.fn()
    input.addEventListener('click', picked)
    await user.click(open)
    expect(picked).toHaveBeenCalledOnce()
    await user.upload(input, new File(['not a skin'], 'skin.jpg', { type: 'image/jpeg' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PNG file. Minecraft skins are PNG images.')
    // The size comes from the file's header, so a wrong-sized image is refused before it's decoded.
    await user.upload(input, new File([pngHeader(128, 128)], 'big.png', { type: 'image/png' }))
    expect(
      await screen.findByText('This image is 128 by 128 pixels. A skin must be 64 by 64 pixels.'),
    ).toBeInTheDocument()
    expect(open).toHaveAccessibleDescription('This image is 128 by 128 pixels. A skin must be 64 by 64 pixels.')
    expect(button('Download skin.png')).not.toHaveAccessibleDescription()
  })

  it('describes Download, not Open, with a problem making the PNG', async () => {
    const { user } = setup()
    // The test page has no canvas to draw the PNG on.
    await user.click(button('Download skin.png'))
    expect(await screen.findByRole('alert')).toHaveTextContent("The PNG couldn't be created.")
    expect(button('Download skin.png')).toHaveAccessibleDescription("The PNG couldn't be created.")
    expect(button('Open a skin')).not.toHaveAccessibleDescription()
  })

  it('goes by the last file chosen, even when an earlier one finishes later', async () => {
    const { container } = setup()
    const input = container.querySelector('input[type="file"]')
    // Reading the PNG's header waits for the file, so it finishes after the JPEG is turned away.
    fireEvent.change(input, { target: { files: [new File([pngHeader(128, 128)], 'slow.png', { type: 'image/png' })] } })
    fireEvent.change(input, { target: { files: [new File(['not a skin'], 'fast.jpg', { type: 'image/jpeg' })] } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a PNG file.')
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)))
    expect(screen.getByRole('alert')).toHaveTextContent('Choose a PNG file.')
  })

  it('says "1 pixel is" for one pixel and "pixels are" for more', async () => {
    const { user } = setup()
    await user.click(radio('Outer layer (hat)'))
    await user.click(radio('red'))
    focusGrid()
    await user.keyboard(' ')
    await user.click(button('Clear this side'))
    expect(status()).toHaveTextContent('Cleared this side. 1 pixel is transparent now.')
  })

  it('runs letter shortcuts by key position on keyboards for other scripts, like Russian', () => {
    setup()
    const start = focusGrid()
    // On a Russian layout, the R key types "к" and the Z key types "я".
    fireEvent.keyDown(start, { key: '\u043a', code: 'KeyR' })
    expect(status()).toHaveTextContent('Row 1, left to right: 8 dark brown.')
    fireEvent.keyDown(start, { key: '\u044f', code: 'KeyZ', ctrlKey: true })
    expect(status()).toHaveTextContent('Nothing to undo.')
  })

  it('refuses a color name longer than 40 characters, and says so', async () => {
    const { user } = setup()
    const name = screen.getByRole('textbox', { name: 'Name (optional)' })
    await user.type(name, 'x'.repeat(41))
    await user.click(button('Add color'))
    expect(screen.getByRole('alert')).toHaveTextContent('Use 40 characters or fewer.')
    expect(name).toHaveFocus()
    expect(name).toHaveAttribute('aria-invalid', 'true')
  })

  it('takes every word on the page from the messages, so all of it can be translated', () => {
    setup('en-XA')
    expect(findUntranslated()).toEqual([])
    expect(cells()).toHaveLength(64)
  })

  it('keeps the grid left to right in a right-to-left language', () => {
    setup('ar-XB')
    expect(grid()).toHaveAttribute('dir', 'ltr')
  })

  it('shows a way out instead of a blank page if the editor stops with an error', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    function Broken() {
      throw new Error('A test error')
    }
    render(
      <ErrorBoundary fallback={<CrashNotice />}>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong and the editor stopped.')
    expect(screen.getByRole('heading', { name: 'Skin editor prototype' })).toHaveFocus()
    expect(button('Reload the editor')).toBeInTheDocument()
    expect(button('Clear the saved work and reload')).toBeInTheDocument()
    quiet.mockRestore()
  })

  it('says it is not an official Minecraft product', () => {
    setup()
    expect(
      screen.getByText('Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.'),
    ).toBeInTheDocument()
  })

  it('keeps the skip link first in the banner, captions the shortcuts table, and names links by where they go', () => {
    setup()
    const banner = within(screen.getByRole('banner'))
    expect(banner.getByRole('link', { name: 'Skip to the pixels' })).toBeInTheDocument()
    // Open and Download are at the top, after the skip link, so the skip link is still the first Tab stop.
    expect([...screen.getByRole('banner').querySelectorAll('a, button')].map((item) => item.textContent)).toEqual([
      'Skip to the pixels',
      'Open a skin',
      'Download skin.png',
    ])
    expect(
      within(screen.getByRole('region', { name: 'File' })).getByText(
        '\u201cOpen a skin\u201d and \u201cDownload skin.png\u201d are at the top of the page.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Keys for the pixel grid' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Code and research on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/Anna-Ohrt/accessible-skin-editor',
    )
    expect(screen.getByRole('link', { name: 'Minecraft Help\u2019s steps for changing your skin' })).toHaveAttribute(
      'href',
      'https://help.minecraft.net/hc/articles/4408894664461',
    )
  })

  it('shows key names as keys without changing their words, and keeps the logo out of what screen readers say', () => {
    const { container } = setup()
    expect(grid()).toHaveAccessibleDescription(
      /Arrow keys move, and Ctrl with an arrow goes to where the color changes\. Space uses the tool, and Shift with an arrow paints or erases as you move\. P or E chooses the Pencil or Eraser\. F fills, I picks up a color and Delete erases, with any tool\. Ctrl\+Z undoes\. R or C reads a row or column/,
    )
    const keys = within(screen.getByRole('table', { name: 'Keys for the pixel grid' }))
    expect(keys.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Arrow keys',
      'Ctrl+arrow key',
      'Home, End',
      'Ctrl+Home, Ctrl+End',
      'Page Up, Page Down',
      'Space or Enter',
      'Shift+arrow key',
      'P',
      'E',
      'F',
      'I',
      'Delete or Backspace',
      'R',
      'C',
      'A',
      'N',
      'Escape',
      'Ctrl+Z',
      'Ctrl+Y or Ctrl+Shift+Z',
    ])
    expect(container.querySelectorAll('.hint kbd')).toHaveLength(16)
    expect(container.querySelector('.logo')).toHaveAttribute('aria-hidden', 'true')
  })
})
