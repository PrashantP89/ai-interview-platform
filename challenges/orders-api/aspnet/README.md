# Fix the Orders API

An order endpoint accepts invalid quantities. Investigate the
implementation, fix the behavior, and add regression tests.

## Requirements

- Reject zero or negative quantities with HTTP 400.
- Return HTTP 404 when the product does not exist.
- Return HTTP 201 and the created order for valid requests.
- Rejected requests must not create an order.
- Preserve existing successful behavior.

Products 1 and 2 exist in the exercise's in-memory catalog.

## Run tests locally

Requires the .NET 10 SDK.

    dotnet test

The starter includes failing behavior for you to investigate.
Use the test output to understand and verify your changes.

## Scope

Data is stored in memory. A database is not required.
Idempotency is an optional improvement, not a graded requirement.