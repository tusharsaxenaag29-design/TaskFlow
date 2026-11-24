import { prisma } from '../config/prisma.js';

export const listLabels = async (req, res, next) => {
  try {
    const projectId = req.projectId;

    const labels = await prisma.label.findMany({
      where: { projectId },
      orderBy: { name: 'asc' }
    });

    res.status(200).json(labels);
  } catch (err) {
    next(err);
  }
};

export const createLabel = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const { name, color } = req.body;

    const existing = await prisma.label.findUnique({
      where: {
        projectId_name: {
          projectId,
          name
        }
      }
    });

    if (existing) {
      return res.status(409).json({
        error: 'Conflict',
        details: ['A label with this name already exists in this project']
      });
    }

    const label = await prisma.label.create({
      data: {
        name,
        color,
        projectId
      }
    });

    res.status(201).json(label);
  } catch (err) {
    next(err);
  }
};
