# Orders API

An order record contains `id`, `customer`, `email`, `service`, `date`, `amount` (an integer), and `status`. The supported statuses are `Completed`, `Pending`, `Processing`, and `Flagged`.

## GET /api/orders

Returns HTTP 200 with `data`, an array of order records sorted newest first, and `summary.flaggedCount`, the exact number of orders with status `Flagged` visible to the caller.

| Query parameter | Effect |
| --- | --- |
| `status` | Filters `data` by an exact supported status. Unrecognized values are ignored. |
| `q` | Searches order IDs, customer names, email addresses, and services case-insensitively. |

Both parameters affect only `data`. A search with zero matches can still return a positive flagged count.

```json
{
  "data": [],
  "summary": { "flaggedCount": 3 }
}
```

If the database returns a null count without a query error, the endpoint returns HTTP 500 with error code `COUNT_UNAVAILABLE`.

## POST /api/orders

Send a JSON object with the following fields.

| Field | Requirement |
| --- | --- |
| `customer`, `email`, `service` | Required strings that must be non-empty after trimming. |
| `amount` | Required number or numeric string. The server converts it with `Number` and rounds with `Math.round`. The rounded integer must be between 1 and 2,147,483,647 inclusive. |
| `id` | Optional string. Defaults to a generated order ID. |
| `date` | Optional string. Defaults to today's date in the server's US English date format. |
| `status` | Optional supported status. Missing or unrecognized values default to `Completed`. |

For example, `"amount": "12.5"` is stored as `13`, and `"amount": 0.49` returns HTTP 400. Malformed JSON, a non-object body, and invalid required fields also return HTTP 400.

A successful request returns HTTP 201 with `data` (the created order record), `customer` (the associated customer record or `null`), and `activity` (the generated activity record).

## Orders Directory

Select **Flagged Only** to show only flagged orders that match the active search. Select it again to restore **All** statuses. The badge beside the directory title shows the total flagged count across filters and searches. It refreshes after order status changes or deletions, including when returning from Overview. Until the directory receives a valid summary, the badge counts flagged orders from the loaded rows.

# Customers API

## GET /api/customers

Returns HTTP 200 with `data` sorted by spent in descending order and
`summary: { activeCount, inactiveCount }`. Both counts cover all customers
visible to the caller, regardless of the filters applied to `data`.

| Query parameter | Effect |
| --- | --- |
| `q` | Searches names, email addresses, and plans case-insensitively. |
| `plan` | Matches `Enterprise`, `Growth`, or `Starter` exactly. |
| `active` | Matches active customers with `true` or inactive customers with `false`. |

Filters are optional and combine with one another. Invalid `plan` or `active`
values return HTTP 400.

## POST /api/customers

Send a JSON object with a nonempty `name` and a valid `email`. The optional
`spent` field defaults to zero and must be a finite, non-negative JSON number.
Its rounded value must fit a signed 32-bit integer. Invalid input returns
HTTP 400 with an `error` message. Success returns HTTP 201 with `data` and
`activity`.

## Customers Directory

Use **Plan** and **Inactive Only** together with search. The inactive badge
shows the total across filters and refreshes after a status change or deletion.
