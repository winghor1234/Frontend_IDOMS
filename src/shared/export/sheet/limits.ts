/**
 * Where an export stops being instant and starts being something to warn about.
 *
 * Measured, not guessed. exceljs holds the whole workbook as a JS object graph, and at the shapes
 * this feature produces: 425 000 cells ≈ 1.2 s and ≈700 MB; 848 000 ≈ 2.6 s; 1.7M ≈ 5.6 s and
 * ≈1.4 GB. 750 000 is the point past which a person would notice and want to have been told.
 *
 * It is a WARNING, not a limit. Export stays enabled above it — someone exporting a whole
 * table on purpose should not be told no by a threshold, they should be told what to expect.
 */
export const EXPORT_WARN_CELLS = 750_000
