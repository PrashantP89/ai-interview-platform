export type Challenge = {
  problemId: string
  framework: string
  title: string
  summary: string
  requirements: string[]
  acceptanceCriteria: string[]
}

export const ordersApiChallenge: Challenge = {
  problemId: 'orders-api',
  framework: 'ASP.NET Core',
  title: 'Fix the Orders API',
  summary:
    'An order endpoint accepts invalid quantities. Investigate the code, fix validation, and add regression tests.',
  requirements: [
    'Reject an order when its quantity is zero or negative.',
    'Return a not-found response when the product does not exist.',
    'Preserve successful order creation for valid requests.',
    'Add tests that demonstrate the required behavior.',
  ],
  acceptanceCriteria: [
    'Quantity of 0 returns HTTP 400.',
    'Negative quantity returns HTTP 400.',
    'A missing product returns HTTP 404.',
    'A valid order returns HTTP 201 and the created order.',
    'Rejected requests do not create an order.',
  ],
}
