# Changelog

## Unreleased

### Added

- The Orders Directory has a **Flagged Only** toggle and a badge with the total flagged order count.
- `GET /api/orders` exposes the exact flagged count for all orders visible to the caller in `summary.flaggedCount`, independent of list filters.

### Fixed

- `POST /api/orders` returns HTTP 400 for amounts that fail to round to a positive integer within the database column's range.
