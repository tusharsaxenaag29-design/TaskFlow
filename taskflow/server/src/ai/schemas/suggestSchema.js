export const suggestSchema = (allowedLabels = []) => {
  const labelEnum = allowedLabels.length > 0 ? allowedLabels : ['Bug', 'Feature', 'Docs'];

  return {
    type: 'object',
    additionalProperties: false,
    required: ['priority', 'labels', 'reason'],
    properties: {
      priority: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
      labels: {
        type: 'array',
        items: { type: 'string', enum: labelEnum }
      },
      reason: { type: 'string' }
    }
  };
};
