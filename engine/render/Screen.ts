import type { PaletteFile, PanelFile, PanelSkin } from '../core/types.ts';

/**
 * ERRATA 54's geometry. Play area on top, verb panel below.
 *
 * THE PLAY AREA IS AN EXACT 6x OF THE OLD ONE. 1920/320 = 6 and 864/144 = 6,
 * so every coordinate the content declared migrated by multiplication --
 * losslessly, because all 140 rects across 17 rooms were integers inside
 * 320x144. `tools/migrate-play-area-x6.mjs` is the record of what moved.
 *
 * THE PANEL IS NOT. 56 x 6 = 336 against errata 54's 216: the panel was
 * re-proportioned rather than scaled, which is how 1080 works at all -- it is
 * 5.4x of 200, and errata 54's own note that 1920x1080 "is not an integer
 * multiple of 320x200" is resolved by shrinking the panel, not by stretching
 * it. So panel geometry could not be migrated and is authored fresh in
 * content/ui/panel.json.
 */
export const NATIVE_WIDTH = 1920;
export const NATIVE_HEIGHT = 1080;
export const PLAY_HEIGHT = 864;
export const PANEL_Y = PLAY_HEIGHT;
export const PANEL_HEIGHT = NATIVE_HEIGHT - PLAY_HEIGHT;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Errata ruling 26's panel, resolved from content/ui/panel.json.
 *
 * Verbs left in three columns, inventory right as a scrollable list of item
 * names in text, sentence line full width above both. Nothing here is a
 * constant in this file any more: the same JSON is read by the Python that
 * renders the panel for review, so the picture Tyler looks at and the panel
 * the game draws cannot drift apart.
 *
 * The menu button lives in the verb grid's fourth row. SCUMM had twelve verbs
 * in three columns of four and we have nine, so the row that would have held
 * the last three carries the button instead -- which is also how the button
 * stopped overlapping LISTEN TO, where it had been sitting since it was put
 * in a corner to keep the keyboard optional.
 */
export class PanelLayout {
  // Not a constructor parameter property: the tests run under
  // node --experimental-strip-types, which refuses anything needing emit.
  private readonly file: PanelFile;

  constructor(file: PanelFile) {
    this.file = file;
  }

  get sentence(): { x: number; y: number } {
    return this.file.sentence;
  }

  verbButton(col: number, row: number): Rect {
    const { cols, rows, width, height } = this.file.verbs;
    return {
      x: cols[col] ?? (cols[0] as number),
      y: rows[row] ?? (rows[0] as number),
      width,
      height,
    };
  }

  get menuButton(): Rect {
    const { col, row } = this.file.menuButton;
    return this.verbButton(col, row);
  }

  /**
   * Doc 20 rule 2's always-reachable map, in the verb grid's fourth row.
   *
   * Nine verbs fill three rows of three and the fourth row had one cell used
   * by MENU and two spare, so this costs no geometry. It is a panel button
   * rather than a hotspot because "always reachable" is a claim about every
   * room, and a hotspot is a claim about one.
   */
  get mapButton(): Rect | null {
    if (!this.file.mapButton) return null;
    const { col, row } = this.file.mapButton;
    return this.verbButton(col, row);
  }

  /**
   * Errata 39's fullscreen toggle, beside MENU and MAP.
   *
   * In the PANEL and not only in the menu, because errata 39 says both "per
   * the mouse-only requirement": a control reachable only through another
   * control is one indirection away from mouse-complete, and the ruling names
   * the two places on purpose. This is the verb grid's last free cell.
   */
  get fullscreenButton(): Rect | null {
    const button = this.file.fullscreenButton;
    if (!button) return null;
    // Errata 282: ten verbs, MENU and MAP fill the grid, so the toggle has a rect of its own.
    if (button.rect) {
      const [x, y, width, height] = button.rect;
      return { x, y, width, height };
    }
    return this.verbButton(button.col ?? 0, button.row ?? 0);
  }

  /** The panel's picture (errata 407), or null: flat boxes. */
  get skin(): PanelSkin | null {
    return this.file.skin ?? null;
  }

  /** Room left round an icon on the skin, both sides together: the brass well stands this much inside its slot. */
  get iconInset(): number {
    return this.file.skin ? this.file.inventory.cell[1] - this.file.skin.well[3] : 0;
  }

  /** How long a sentence can be before it runs under the tray beside it. */
  get sentenceWidth(): number {
    return this.file.skin ? this.file.inventory.x - 12 - this.file.sentence.x : NATIVE_WIDTH - 2 * this.file.sentence.x;
  }

  /** The fullscreen button is four corners in the skin's picture, not a word. */
  get fullscreenIsIcon(): boolean {
    return Boolean(this.file.skin && this.file.fullscreenButton?.icon);
  }

  /** Icons visible at once. Errata 29: six to eight, and this is eight. */
  get visibleRows(): number {
    const { cols, rows } = this.file.inventory;
    return cols * rows;
  }

  /** Icons in one row of the grid: what one press of an arrow moves the list by. */
  get perRow(): number {
    return this.file.inventory.cols;
  }

  /** The nth visible icon cell, filling left to right then down. */
  inventoryRow(index: number): Rect {
    const { x, y, cell, cols } = this.file.inventory;
    const [width, height] = cell;
    return {
      x: x + (index % cols) * width,
      y: y + Math.floor(index / cols) * height,
      width,
      height,
    };
  }

  /** Up and down, stacked over the height of the list. */
  arrow(direction: 'up' | 'down'): Rect {
    const { y, cell, rows, arrows } = this.file.inventory;
    const own = arrows[direction];
    if (own) return { x: own[0], y: own[1], width: own[2], height: own[3] };
    const half = Math.floor((cell[1] * rows) / 2);
    return {
      x: arrows.x,
      y: direction === 'up' ? y : y + half,
      width: arrows.width,
      height: half,
    };
  }
}

/**
 * Interface colours are looked up by role name, never by index. The locked
 * palette owns the numbers; changing a chrome colour is a palette edit, not
 * a code edit.
 */
export type UiRole =
  | 'overlayBg'
  | 'panelBg'
  | 'buttonBg'
  | 'buttonBgActive'
  | 'outline'
  | 'inkDim'
  | 'ink'
  | 'inkBright';

/**
 * Owns the single 320x200 canvas everything is drawn into. Redrawing the
 * whole frame at this size is cheap, so the renderer stays stateless.
 */
export class Screen {
  private readonly swatches: string[];
  private ctx: CanvasRenderingContext2D;
  private readonly roles: Record<string, number>;

  constructor(ctx: CanvasRenderingContext2D, palette: PaletteFile) {
    if (!palette.locked) {
      throw new Error(`Palette ${palette.id} is not locked`);
    }
    this.ctx = ctx;
    this.swatches = palette.colours;
    this.roles = palette.roles;
  }

  /** Palette index for a named interface role. */
  role(name: UiRole): number {
    const index = this.roles[name];
    if (index === undefined) {
      throw new Error(`Palette has no role: ${name}`);
    }
    return index;
  }

  /** Convenience: the colour string for a named role. */
  roleColour(name: UiRole): string {
    return this.colour(this.role(name));
  }

  get context(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /**
   * Redirects everything Screen draws to another context, and returns the one
   * it was using.
   *
   * Doc 22 section 5 needs a figure drawn to a scratch canvas so its own
   * occlusion mask can be punched out of it before it reaches the screen.
   * Swapping the target here rather than threading a context through every
   * draw call keeps the drawing code identical whether it is going to the
   * screen or to a mask buffer -- and the figure has to be drawn exactly the
   * same way in both cases or the mask lines up with the wrong pixels.
   */
  borrow(context: CanvasRenderingContext2D): CanvasRenderingContext2D {
    const previous = this.ctx;
    this.ctx = context;
    return previous;
  }

  colour(index: number): string {
    return this.swatches[index % this.swatches.length] ?? (this.swatches[0] as string);
  }

  clear(index: number): void {
    this.fill(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT, index);
  }

  fill(x: number, y: number, width: number, height: number, index: number): void {
    this.ctx.fillStyle = this.colour(index);
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  outline(x: number, y: number, width: number, height: number, index: number): void {
    this.fill(x, y, width, 1, index);
    this.fill(x, y + height - 1, width, 1, index);
    this.fill(x, y, 1, height, index);
    this.fill(x + width - 1, y, 1, height, index);
  }
}

export function pointInRect(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}
