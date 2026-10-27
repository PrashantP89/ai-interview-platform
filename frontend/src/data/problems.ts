export type Problem = {
  id: string
  title: string
  description: string
  category: 'Backend' | 'Full-stack'
  recommendedMinutes: number
  frameworks: string[]
  availableFrameworks?: string[]
}

export const problems: Problem[] = [
  {
    id: 'orders-api',
    availableFrameworks: ['ASP.NET Core'],
    title: 'Fix the Orders API',
    description:
      'Debug a failing endpoint and add the tests that prove your fix.',
    category: 'Backend',
    recommendedMinutes: 45,
    frameworks: ['Node.js', 'Django', 'ASP.NET Core'],
  },
  {
    id: 'duplicate-payments',
    title: 'Duplicate payment requests',
    description:
      'Handle repeated requests without creating duplicate payments.',
    category: 'Full-stack',
    recommendedMinutes: 45,
    frameworks: ['Node.js', 'Django', 'ASP.NET Core'],
  },
  {
    id: 'product-search',
    title: 'Improve product search',
    description:
      'Find the bottleneck and introduce reliable pagination.',
    category: 'Full-stack',
    recommendedMinutes: 45,
    frameworks: ['Node.js', 'Django', 'ASP.NET Core'],
  },
  {
    id: 'task-creation',
    title: 'Fix task creation',
    description:
      'Validate, save, and display tasks across the frontend and API.',
    category: 'Full-stack',
    recommendedMinutes: 45,
    frameworks: ['Node.js', 'Django', 'ASP.NET Core'],
  },
]
