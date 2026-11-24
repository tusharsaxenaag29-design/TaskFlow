export const logActivity = async (tx, { projectId, userId, action, details }) => {
  return tx.activity.create({
    data: {
      projectId,
      userId,
      action,
      details
    }
  });
};
