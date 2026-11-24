export const taskDraftSchema = (allowedLabels = []) => {
  const labelEnum = allowedLabels.length > 0 ? allowedLabels : ['Bug', 'Feature', 'Docs'];

  return {
    type: 'object',
    additionalProperties: false,
    required: ['title', 'description', 'priority', 'assigneeName', 'dueDate', 'labels'],
    properties: {
      title: { type: 'string' },
      description: { type: ['string', 'null'] },
      priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
      assigneeName: { type: ['string', 'null'] },
      dueDate: { type: ['string', 'null'], description: 'YYYY-MM-DD' },
      labels: {
        type: 'array',
        items: { type: 'string', enum: labelEnum }
      }
    }
  };
};
