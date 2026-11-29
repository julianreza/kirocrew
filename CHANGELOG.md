# Changelog

## Unreleased

### Added

- Customers Directory now has a Plan filter, an Inactive Only toggle, and an inactive count badge.
- `GET /api/customers` supports plan and active filters and returns active and inactive counts.

- The Orders Directory has a **Flagged Only** toggle and a badge with the total flagged order count.
- `GET /api/orders` exposes the exact flagged count for all orders visible to the caller in `summary.flaggedCount`, independent of list filters.

### Fixed

- `POST /api/customers` returns HTTP 400 for invalid email addresses and invalid or negative spend.

- `POST /api/orders` returns HTTP 400 for amounts that fail to round to a positive integer within the database column's range.
