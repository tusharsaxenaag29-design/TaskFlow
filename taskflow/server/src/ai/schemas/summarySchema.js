export const summarySchema = () => {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['headline', 'done', 'inProgress', 'overdue', 'risks', 'nextSteps'],
    properties: {
      headline: { type: 'string' },
      done: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['taskId', 'text'],
          properties: {
            taskId: { type: 'integer' },
            text: { type: 'string' }
          }
        }
      },
      inProgress: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['taskId', 'text'],
          properties: {
            taskId: { type: 'integer' },
            text: { type: 'string' }
          }
        }
      },
      overdue: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['taskId', 'text'],
          properties: {
            taskId: { type: 'integer' },
            text: { type: 'string' }
          }
        }
      },
      risks: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['taskId', 'text'],
          properties: {
            taskId: { type: ['integer', 'null'] },
            text: { type: 'string' }
          }
        }
      },
      nextSteps: {
        type: 'array',
        items: { type: 'string' }
      }
    }
  };
};
