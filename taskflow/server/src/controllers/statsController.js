import * as statsService from '../services/statsService.js';

export const getStats = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const stats = await statsService.getProjectStats(projectId);
    res.status(200).json(stats);
  } catch (err) {
    next(err);
  }
};
