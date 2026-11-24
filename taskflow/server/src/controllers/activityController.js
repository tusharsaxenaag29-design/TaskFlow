import { prisma } from '../config/prisma.js';

export const listActivity = async (req, res, next) => {
  try {
    const projectId = req.projectId;
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const skip = (page - 1) * limit;

    const [total, activities] = await prisma.$transaction([
      prisma.activity.count({ where: { projectId } }),
      prisma.activity.findMany({
        where: { projectId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true, email: true, avatarColor: true } }
        }
      })
    ]);

    res.status(200).json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      activities
    });
  } catch (err) {
    next(err);
  }
};
