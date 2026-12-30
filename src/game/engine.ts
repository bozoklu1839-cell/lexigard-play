import {
  BOARD_SIZE,
  RELIC_MAP,
  RELICS,
  SHAPE_LIBRARY,
  TILE_COLORS,
  TILE_PALETTE,
} from './constants';
import {
  BoardGrid,
  BossModifierId,
  CellData,
  ClearedCellVisual,
  MoveBreakdown,
  Piece,
  PlacementPreview,
  RelicId,
  RelicTriggerEvent,
  ShapeMatrix,
  SpecialType,
  TileColor,
} from './types';

// Deterministic Mulberry32 PRNG for Daily Challenge seeding
export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

let uidCounter = 1;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.floor(Math.random() * 10000)}`;
}

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) =>
    row.map((cell) => (cell ? { ...cell, justPlaced: false, justUpgraded: false } : null))
  );
}

export function rotateMatrixCW(matrix: ShapeMatrix): ShapeMatrix {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated: ShapeMatrix = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

export function countMatrixCells(matrix: ShapeMatrix): number {
  let count = 0;
  for (const row of matrix) {
    for (const v of row) {
      if (v) count += 1;
    }
  }
  return count;
}

export function canPlaceMatrix(
  board: BoardGrid,
  matrix: ShapeMatrix,
  anchorR: number,
  anchorC: number
): boolean {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[0].length; c++) {
      if (!matrix[r][c]) continue;
      const br = anchorR + r;
      const bc = anchorC + c;
      if (br < 0 || br >= BOARD_SIZE || bc < 0 || bc >= BOARD_SIZE) return false;
      if (board[br][bc] !== null) return false;
    }
  }
  return true;
}

export function canPlacePieceAnywhere(
  board: BoardGrid,
  piece: Piece,
  allowRotate: boolean
): boolean {
  let mat = piece.matrix;
  const attempts = allowRotate && !piece.lockedRotation ? 4 : 1;
  for (let rot = 0; rot < attempts; rot++) {
    for (let r = 0; r <= BOARD_SIZE - mat.length; r++) {
      for (let c = 0; c <= BOARD_SIZE - mat[0].length; c++) {
        if (canPlaceMatrix(board, mat, r, c)) return true;
      }
    }
    mat = rotateMatrixCW(mat);
  }
  return false;
}

export function hasAnyValidMove(
  board: BoardGrid,
  tray: (Piece | null)[],
  holdPiece: Piece | null,
  rotateCharges: number
): boolean {
  const canRotate = rotateCharges > 0;
  for (const p of tray) {
    if (p && canPlacePieceAnywhere(board, p, canRotate)) return true;
  }
  if (holdPiece && canPlacePieceAnywhere(board, holdPiece, canRotate)) return true;
  return false;
}

export function generateBoardForStage(
  iceCount: number,
  starterSpecials: SpecialType[],
  rng: () => number
): BoardGrid {
  const board = createEmptyBoard();
  const occupied = new Set<string>();

  // Place starter ice blocks mostly in the middle 6x6 so edges stay approachable
  let placedIce = 0;
  let guard = 0;
  while (placedIce < iceCount && guard < 200) {
    guard++;
    const r = 1 + Math.floor(rng() * (BOARD_SIZE - 2));
    const c = 1 + Math.floor(rng() * (BOARD_SIZE - 2));
    const key = `${r},${c}`;
    if (occupied.has(key)) continue;
    occupied.add(key);
    const color = TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)];
    board[r][c] = {
      id: nextUid('ice'),
      color,
      ice: 1,
    };
    placedIce++;
  }

  // Place helpful starter specials to encourage immediate explosive strategy
  for (const special of starterSpecials) {
    let spGuard = 0;
    while (spGuard < 100) {
      spGuard++;
      const r = 1 + Math.floor(rng() * (BOARD_SIZE - 2));
      const c = 1 + Math.floor(rng() * (BOARD_SIZE - 2));
      const key = `${r},${c}`;
      if (occupied.has(key)) continue;
      occupied.add(key);
      const color = TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)];
      board[r][c] = {
        id: nextUid('sp'),
        color,
        special,
      };
      break;
    }
  }

  return board;
}

export function generateDailyStarterBoard(rng: () => number): BoardGrid {
  const board = createEmptyBoard();
  // Curated symmetrical pattern with 4 frosted gems + 1 center bomb + 2 lasers
  const coords: [number, number, boolean, SpecialType | undefined][] = [
    [2, 2, true, undefined],
    [2, 5, true, undefined],
    [5, 2, true, undefined],
    [5, 5, true, undefined],
    [3, 3, false, 'bomb'],
    [4, 4, false, 'laser_h'],
  ];
  for (const [r, c, isIce, sp] of coords) {
    const color = TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)];
    board[r][c] = {
      id: nextUid('daily'),
      color,
      ice: isIce ? 1 : 0,
      special: sp,
    };
  }
  return board;
}

export function generatePieceTray(
  board: BoardGrid,
  rng: () => number,
  bossModifier: BossModifierId = 'NONE'
): Piece[] {
  const pickShape = (preferFit: boolean): Piece => {
    const pool = SHAPE_LIBRARY.map((s) => ({
      ...s,
      effWeight: bossModifier === 'HEAVY_WEIGHT' && s.heavy ? s.weight * 2.4 : s.weight,
    }));

    const pickWeighted = () => {
      const total = pool.reduce((sum, s) => sum + s.effWeight, 0);
      let roll = rng() * total;
      for (const s of pool) {
        roll -= s.effWeight;
        if (roll <= 0) return s;
      }
      return pool[0];
    };

    for (let attempt = 0; attempt < 16; attempt++) {
      const def = pickWeighted();
      let matrix = def.matrix.map((row) => [...row]);
      const rots = Math.floor(rng() * 4);
      for (let i = 0; i < rots; i++) {
        matrix = rotateMatrixCW(matrix);
      }
      const color = TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)];
      const piece: Piece = {
        id: nextUid('pc'),
        shapeKey: def.key,
        matrix,
        color,
      };
      if (!preferFit || canPlacePieceAnywhere(board, piece, false)) {
        return piece;
      }
    }

    // Fallback: small placeable piece so early/mid turns feel fair & tactical
    const fallbackDef = SHAPE_LIBRARY[Math.floor(rng() * 4)];
    return {
      id: nextUid('pc'),
      shapeKey: fallbackDef.key,
      matrix: fallbackDef.matrix.map((row) => [...row]),
      color: TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)],
    };
  };

  // Guarantee at least slot 0 prefers fitting on the current board
  const pieces = [pickShape(true), pickShape(false), pickShape(false)];
  if (bossModifier === 'LOCKED_SLOT_ONE') {
    pieces[0].lockedRotation = true;
  }
  return pieces;
}

export function getPlacementPreview(
  board: BoardGrid,
  piece: Piece,
  anchorR: number,
  anchorC: number
): PlacementPreview {
  const valid = canPlaceMatrix(board, piece.matrix, anchorR, anchorC);
  const cells: { r: number; c: number }[] = [];

  for (let r = 0; r < piece.matrix.length; r++) {
    for (let c = 0; c < piece.matrix[0].length; c++) {
      if (!piece.matrix[r][c]) continue;
      const br = anchorR + r;
      const bc = anchorC + c;
      if (br >= 0 && br < BOARD_SIZE && bc >= 0 && bc < BOARD_SIZE) {
        cells.push({ r: br, c: bc });
      }
    }
  }

  if (!valid) {
    return {
      valid: false,
      cells,
      willClearRows: [],
      willClearCols: [],
      willTriggerSpecials: [],
    };
  }

  // Simulate board to highlight rows/cols that will break
  const sim = cloneBoard(board);
  for (const { r, c } of cells) {
    sim[r][c] = { id: 'preview', color: piece.color, special: piece.special };
  }

  const willClearRows: number[] = [];
  const willClearCols: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (sim[r].every((cell) => cell !== null)) willClearRows.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (sim[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) willClearCols.push(c);
  }

  const willTriggerSpecials: { r: number; c: number; special: SpecialType }[] = [];
  const seen = new Set<string>();
  for (const r of willClearRows) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = sim[r][c];
      if (cell?.special && !seen.has(`${r},${c}`)) {
        seen.add(`${r},${c}`);
        willTriggerSpecials.push({ r, c, special: cell.special });
      }
    }
  }
  for (const c of willClearCols) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const cell = sim[r][c];
      if (cell?.special && !seen.has(`${r},${c}`)) {
        seen.add(`${r},${c}`);
        willTriggerSpecials.push({ r, c, special: cell.special });
      }
    }
  }

  return {
    valid: true,
    cells,
    willClearRows,
    willClearCols,
    willTriggerSpecials,
  };
}

// Flood-fill same-color connected cluster from a set of placed cells
function findLargestColorCluster(
  board: BoardGrid,
  seedCoords: { r: number; c: number }[],
  color: TileColor
): { r: number; c: number }[] {
  const visited = new Set<string>();
  let bestCluster: { r: number; c: number }[] = [];

  for (const start of seedCoords) {
    const startKey = `${start.r},${start.c}`;
    if (visited.has(startKey)) continue;
    const cell = board[start.r][start.c];
    if (!cell || cell.color !== color) continue;

    const queue = [start];
    const cluster: { r: number; c: number }[] = [];
    visited.add(startKey);

    while (queue.length > 0) {
      const curr = queue.shift()!;
      cluster.push(curr);
      const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = curr.r + dr;
        const nc = curr.c + dc;
        const nKey = `${nr},${nc}`;
        if (
          nr >= 0 &&
          nr < BOARD_SIZE &&
          nc >= 0 &&
          nc < BOARD_SIZE &&
          !visited.has(nKey)
        ) {
          const neighbor = board[nr][nc];
          if (neighbor && neighbor.color === color) {
            visited.add(nKey);
            queue.push({ r: nr, c: nc });
          }
        }
      }
    }

    if (cluster.length > bestCluster.length) {
      bestCluster = cluster;
    }
  }

  return bestCluster;
}

export function resolvePlacement(params: {
  board: BoardGrid;
  piece: Piece;
  anchorR: number;
  anchorC: number;
  relics: RelicId[];
  prevCombo: number;
  remainingMovesAfter: number;
  bossModifier: BossModifierId;
  rng: () => number;
}): { nextBoard: BoardGrid; breakdown: MoveBreakdown; nextCombo: number } {
  const {
    board,
    piece,
    anchorR,
    anchorC,
    relics,
    prevCombo,
    remainingMovesAfter,
    bossModifier,
    rng,
  } = params;

  const hasRelic = (id: RelicId) => relics.includes(id);
  const nextBoard = cloneBoard(board);
  const placedCoords: { r: number; c: number }[] = [];

  for (let r = 0; r < piece.matrix.length; r++) {
    for (let c = 0; c < piece.matrix[0].length; c++) {
      if (!piece.matrix[r][c]) continue;
      const br = anchorR + r;
      const bc = anchorC + c;
      nextBoard[br][bc] = {
        id: nextUid('tile'),
        color: piece.color,
        special: piece.special && placedCoords.length === 0 ? piece.special : undefined,
        justPlaced: true,
      };
      placedCoords.push({ r: br, c: bc });
    }
  }

  const placedCells = placedCoords.length;

  // 1. Check full rows & columns
  const rowsCleared: number[] = [];
  const colsCleared: number[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    if (nextBoard[r].every((cell) => cell !== null)) rowsCleared.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (nextBoard[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) colsCleared.push(c);
  }

  const linesCleared = rowsCleared.length + colsCleared.length;
  const toClear = new Map<string, { r: number; c: number; forceShatterIce: boolean }>();

  const markCell = (r: number, c: number, forceShatterIce: boolean) => {
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
    if (!nextBoard[r][c]) return;
    const key = `${r},${c}`;
    const prev = toClear.get(key);
    toClear.set(key, {
      r,
      c,
      forceShatterIce: Boolean(prev?.forceShatterIce || forceShatterIce),
    });
  };

  for (const r of rowsCleared) {
    for (let c = 0; c < BOARD_SIZE; c++) markCell(r, c, false);
  }
  for (const c of colsCleared) {
    for (let r = 0; r < BOARD_SIZE; r++) markCell(r, c, false);
  }

  // 2. Chain-trigger specials inside cleared cells!
  const specialTriggered: SpecialType[] = [];
  const processedSpecials = new Set<string>();
  let expanded = true;

  while (expanded) {
    expanded = false;
    for (const [key, entry] of Array.from(toClear.entries())) {
      if (processedSpecials.has(key)) continue;
      const cell = nextBoard[entry.r][entry.c];
      if (!cell?.special) continue;

      processedSpecials.add(key);
      specialTriggered.push(cell.special);
      expanded = true;

      if (cell.special === 'bomb') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            markCell(entry.r + dr, entry.c + dc, true);
          }
        }
      } else if (cell.special === 'laser_h') {
        for (let cc = 0; cc < BOARD_SIZE; cc++) {
          markCell(entry.r, cc, true);
        }
      } else if (cell.special === 'laser_v') {
        for (let rr = 0; rr < BOARD_SIZE; rr++) {
          markCell(rr, entry.c, true);
        }
      } else if (cell.special === 'prism') {
        // Find most abundant color currently on board and blast ALL of it!
        const counts: Record<TileColor, number> = {
          ruby: 0,
          sapphire: 0,
          emerald: 0,
          amber: 0,
          amethyst: 0,
        };
        for (let rr = 0; rr < BOARD_SIZE; rr++) {
          for (let cc = 0; cc < BOARD_SIZE; cc++) {
            const candidate = nextBoard[rr][cc];
            if (candidate && !(rr === entry.r && cc === entry.c)) {
              counts[candidate.color] += 1;
            }
          }
        }
        let targetColor: TileColor = cell.color;
        let maxC = -1;
        for (const col of TILE_COLORS) {
          if (counts[col] > maxC) {
            maxC = counts[col];
            targetColor = col;
          }
        }
        for (let rr = 0; rr < BOARD_SIZE; rr++) {
          for (let cc = 0; cc < BOARD_SIZE; cc++) {
            if (nextBoard[rr][cc]?.color === targetColor) {
              markCell(rr, cc, true);
            }
          }
        }
      }
    }
  }

  // 3. Apply clear / ice cracks and gather stats
  const clearedVisuals: ClearedCellVisual[] = [];
  const colorCounts: Record<TileColor, number> = {
    ruby: 0,
    sapphire: 0,
    emerald: 0,
    amber: 0,
    amethyst: 0,
  };
  let iceAffected = 0;
  let edgeCellsCleared = 0;

  for (const { r, c, forceShatterIce } of toClear.values()) {
    const cell = nextBoard[r][c];
    if (!cell) continue;

    if (cell.ice && cell.ice > 0 && !forceShatterIce) {
      // Crack ice layer
      iceAffected += 1;
      nextBoard[r][c] = { ...cell, ice: cell.ice - 1, justUpgraded: true };
      clearedVisuals.push({ r, c, color: cell.color, wasIceCrack: true });
    } else {
      if (cell.ice && cell.ice > 0) iceAffected += 1;
      colorCounts[cell.color] += 1;
      if (r === 0 || r === BOARD_SIZE - 1 || c === 0 || c === BOARD_SIZE - 1) {
        edgeCellsCleared += 1;
      }
      clearedVisuals.push({ r, c, color: cell.color, special: cell.special });
      nextBoard[r][c] = null;
    }
  }

  const cellsCleared = clearedVisuals.filter((v) => !v.wasIceCrack).length;

  // 4. Color Surge (Royal Match style special crystal creation!)
  let colorSurgeSpawned: { r: number; c: number; special: SpecialType } | undefined;

  if (linesCleared === 0) {
    // Check if placed cells formed a 5+ same-color connected cluster -> forge a special tile!
    const cluster = findLargestColorCluster(nextBoard, placedCoords, piece.color);
    if (cluster.length >= 5) {
      const target = placedCoords.find((p) => nextBoard[p.r][p.c] && !nextBoard[p.r][p.c]?.special);
      if (target && nextBoard[target.r][target.c]) {
        const forged: SpecialType =
          cluster.length >= 8
            ? 'prism'
            : cluster.length >= 6
            ? rng() < 0.5
              ? 'laser_h'
              : 'laser_v'
            : 'bomb';
        nextBoard[target.r][target.c] = {
          ...nextBoard[target.r][target.c]!,
          special: forged,
          justUpgraded: true,
        };
        colorSurgeSpawned = { r: target.r, c: target.c, special: forged };
      }
    }
  } else if (linesCleared >= 2) {
    // Reward multi-line clears by crystallizing a special tile on a surviving tile (or Bomb Engineer relic)
    const candidates: { r: number; c: number }[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = nextBoard[r][c];
        if (cell && !cell.special) candidates.push({ r, c });
      }
    }
    if (candidates.length > 0) {
      const chosen = candidates[Math.floor(rng() * candidates.length)];
      const forged: SpecialType =
        linesCleared >= 3
          ? 'prism'
          : hasRelic('bomb_engineer')
          ? 'bomb'
          : rng() < 0.55
          ? 'bomb'
          : rng() < 0.5
          ? 'laser_h'
          : 'laser_v';
      nextBoard[chosen.r][chosen.c] = {
        ...nextBoard[chosen.r][chosen.c]!,
        special: forged,
        justUpgraded: true,
      };
      colorSurgeSpawned = { r: chosen.r, c: chosen.c, special: forged };
    }
  }

  // 5. Scoring & Balatro-Style Relic Synergy Engine
  const nextCombo = linesCleared > 0 || specialTriggered.length > 0 ? prevCombo + 1 : 0;
  let basePoints = placedCells * 10;
  let multiplier = 1.0;
  let goldEarned = 0;
  const relicTriggers: RelicTriggerEvent[] = [];

  if (linesCleared > 0 || cellsCleared > 0) {
    // Base line & tile points
    basePoints += cellsCleared * 16 + linesCleared * 70 + iceAffected * 45;

    // Multi-line scaling
    if (linesCleared === 2) multiplier += 0.8;
    if (linesCleared === 3) multiplier += 1.8;
    if (linesCleared >= 4) multiplier += 3.2;

    // Cross clear natural bonus (both row and col)
    if (rowsCleared.length > 0 && colsCleared.length > 0) {
      multiplier += 0.6;
    }

    // Combo streak natural bonus
    if (nextCombo >= 2) {
      multiplier += (nextCombo - 1) * 0.45;
    }

    // Special detonation bonus
    if (specialTriggered.length > 0) {
      basePoints += specialTriggered.length * 90;
      multiplier += specialTriggered.length * 0.5;
    }

    // Boss intrinsic bonuses
    if (bossModifier === 'LOCKED_SLOT_ONE') {
      basePoints = Math.round(basePoints * 1.25);
    }
    if (bossModifier === 'HEAVY_WEIGHT') {
      multiplier += 0.5;
    }

    // Board full-clear miracle bonus!
    const remainingTiles = nextBoard.flat().filter(Boolean).length;
    if (remainingTiles === 0) {
      basePoints += 600;
      multiplier *= 2.0;
      goldEarned += 3;
    }
  } else if (colorSurgeSpawned) {
    // Small reward for forging a special crystal via 5+ color fusion
    basePoints += 65;
  }

  // Apply Relics in order (emits trigger events for UI animations!)
  if (hasRelic('minimalist') && placedCells <= 3) {
    goldEarned += 1;
    if (linesCleared > 0) multiplier += 0.6;
    relicTriggers.push({
      relicId: 'minimalist',
      relicName: RELIC_MAP.minimalist.name,
      effectText: linesCleared > 0 ? '+1 Altın · +0.6×' : '+1 Altın',
    });
  }

  if (linesCleared > 0 || cellsCleared > 0) {
    if (hasRelic('ruby_furnace') && colorCounts.ruby > 0) {
      const addPts = colorCounts.ruby * 25;
      const addMult = Number((colorCounts.ruby * 0.2).toFixed(1));
      basePoints += addPts;
      multiplier += addMult;
      relicTriggers.push({
        relicId: 'ruby_furnace',
        relicName: RELIC_MAP.ruby_furnace.name,
        effectText: `+${addPts} · +${addMult}×`,
      });
    }

    if (hasRelic('sapphire_tide') && colorCounts.sapphire > 0) {
      const addPts = colorCounts.sapphire * 25;
      const addMult = Number((colorCounts.sapphire * 0.2).toFixed(1));
      basePoints += addPts;
      multiplier += addMult;
      relicTriggers.push({
        relicId: 'sapphire_tide',
        relicName: RELIC_MAP.sapphire_tide.name,
        effectText: `+${addPts} · +${addMult}×`,
      });
    }

    if (hasRelic('emerald_bloom') && colorCounts.emerald > 0) {
      const addPts = colorCounts.emerald * 25;
      const addMult = Number((colorCounts.emerald * 0.2).toFixed(1));
      basePoints += addPts;
      multiplier += addMult;
      relicTriggers.push({
        relicId: 'emerald_bloom',
        relicName: RELIC_MAP.emerald_bloom.name,
        effectText: `+${addPts} · +${addMult}×`,
      });
    }

    if (hasRelic('architect_compass') && edgeCellsCleared > 0) {
      const addPts = edgeCellsCleared * 15;
      basePoints += addPts;
      goldEarned += 1;
      relicTriggers.push({
        relicId: 'architect_compass',
        relicName: RELIC_MAP.architect_compass.name,
        effectText: `+${addPts} · +1 Altın`,
      });
    }

    if (hasRelic('ice_breaker') && iceAffected > 0) {
      const addPts = iceAffected * 120;
      const addMult = Number((iceAffected * 0.7).toFixed(1));
      basePoints += addPts;
      multiplier += addMult;
      relicTriggers.push({
        relicId: 'ice_breaker',
        relicName: RELIC_MAP.ice_breaker.name,
        effectText: `+${addPts} · +${addMult}×`,
      });
    }

    if (hasRelic('combo_reactor') && nextCombo >= 2) {
      const addMult = Number(((nextCombo - 1) * 0.8).toFixed(1));
      multiplier += addMult;
      relicTriggers.push({
        relicId: 'combo_reactor',
        relicName: RELIC_MAP.combo_reactor.name,
        effectText: `+${addMult}× Seri`,
      });
    }

    if (hasRelic('bomb_engineer') && linesCleared >= 2) {
      basePoints += 150;
      relicTriggers.push({
        relicId: 'bomb_engineer',
        relicName: RELIC_MAP.bomb_engineer.name,
        effectText: '+150 · Bomba Üretildi',
      });
    }

    // Multiplicative Relics (The true Balatro exponential thrill!)
    if (hasRelic('cross_lens') && rowsCleared.length > 0 && colsCleared.length > 0) {
      multiplier *= 2.2;
      relicTriggers.push({
        relicId: 'cross_lens',
        relicName: RELIC_MAP.cross_lens.name,
        effectText: '×2.2 Kesişim',
      });
    }

    const maxSingleColor = Math.max(...Object.values(colorCounts));
    if (hasRelic('monochrome_master') && maxSingleColor >= 5) {
      multiplier *= 2.5;
      relicTriggers.push({
        relicId: 'monochrome_master',
        relicName: RELIC_MAP.monochrome_master.name,
        effectText: '×2.5 Tek Renk',
      });
    }

    if (hasRelic('titan_appetite') && placedCells >= 5) {
      multiplier *= 1.8;
      relicTriggers.push({
        relicId: 'titan_appetite',
        relicName: RELIC_MAP.titan_appetite.name,
        effectText: '×1.8 Ağır Blok',
      });
    }

    const distinctColors = TILE_COLORS.filter((col) => colorCounts[col] > 0).length;
    if (hasRelic('prism_resonance') && distinctColors >= 4) {
      basePoints += 400;
      multiplier *= 1.8;
      relicTriggers.push({
        relicId: 'prism_resonance',
        relicName: RELIC_MAP.prism_resonance.name,
        effectText: '+400 · ×1.8 Rezonans',
      });
    }

    if (hasRelic('chain_amplifier') && specialTriggered.length > 0) {
      const factor = Math.pow(2.0, Math.min(3, specialTriggered.length));
      multiplier *= factor;
      relicTriggers.push({
        relicId: 'chain_amplifier',
        relicName: RELIC_MAP.chain_amplifier.name,
        effectText: `×${factor.toFixed(1)} Zincir`,
      });
    }

    if (hasRelic('last_breath') && remainingMovesAfter <= 3 && remainingMovesAfter >= 0) {
      multiplier *= 2.4;
      relicTriggers.push({
        relicId: 'last_breath',
        relicName: RELIC_MAP.last_breath.name,
        effectText: '×2.4 Son Nefes',
      });
    }
  }

  multiplier = Number(multiplier.toFixed(2));
  const totalPoints = Math.round(basePoints * multiplier);

  // Dominant color for visual flavor & share history
  let dominantColor: TileColor | undefined;
  let maxColorN = 0;
  for (const col of TILE_COLORS) {
    if (colorCounts[col] > maxColorN) {
      maxColorN = colorCounts[col];
      dominantColor = col;
    }
  }

  let callout = '';
  if (nextBoard.flat().filter(Boolean).length === 0 && linesCleared > 0) {
    callout = 'KUSURSUZ TEMİZLİK!';
  } else if (specialTriggered.includes('prism')) {
    callout = 'PRİZMA PATLAMASI!';
  } else if (rowsCleared.length > 0 && colsCleared.length > 0) {
    callout = `ÇİFT KESİŞİM! ×${multiplier}`;
  } else if (linesCleared >= 3) {
    callout = `${linesCleared} HAT ZİNCİRİ!`;
  } else if (linesCleared === 2) {
    callout = 'ÇİFTE KIRILIM!';
  } else if (nextCombo >= 3) {
    callout = `${nextCombo}× KOMBO SERİSİ!`;
  } else if (colorSurgeSpawned) {
    callout =
      colorSurgeSpawned.special === 'prism'
        ? 'PRİZMA KRİSTALİ OLUŞTU!'
        : colorSurgeSpawned.special === 'bomb'
        ? 'BOMBA OLUŞTU!'
        : 'LAZER OLUŞTU!';
  } else if (linesCleared === 1) {
    callout = nextCombo === 2 ? '2× KOMBO!' : 'HAT TEMİZLENDİ';
  }

  let historySymbol = '⬛';
  if (specialTriggered.includes('prism')) historySymbol = '💎';
  else if (specialTriggered.length > 0 || linesCleared >= 2) historySymbol = '💥';
  else if (dominantColor) historySymbol = TILE_PALETTE[dominantColor].emoji;

  return {
    nextBoard,
    nextCombo,
    breakdown: {
      placedCells,
      linesCleared,
      rowsCleared,
      colsCleared,
      cellsCleared,
      specialTriggered,
      colorSurgeSpawned,
      dominantColor,
      basePoints,
      multiplier,
      totalPoints,
      goldEarned,
      comboStreak: nextCombo,
      relicTriggers,
      clearedVisuals,
      callout,
      historySymbol,
    },
  };
}

export function applyBossFrostPulse(board: BoardGrid, rng: () => number): { board: BoardGrid; target?: { r: number; c: number } } {
  const next = cloneBoard(board);
  const candidates: { r: number; c: number }[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = next[r][c];
      if (cell && !cell.ice) candidates.push({ r, c });
    }
  }
  if (candidates.length === 0) return { board: next };
  const chosen = candidates[Math.floor(rng() * candidates.length)];
  next[chosen.r][chosen.c] = { ...next[chosen.r][chosen.c]!, ice: 1, justUpgraded: true };
  return { board: next, target: chosen };
}

export function rollShopRelics(owned: RelicId[], rng: () => number, count = 3): RelicId[] {
  const available = RELICS.filter((r) => !owned.includes(r.id));
  const picked: RelicId[] = [];
  const pool = [...available];
  while (picked.length < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool[idx].id);
    pool.splice(idx, 1);
  }
  return picked;
}
