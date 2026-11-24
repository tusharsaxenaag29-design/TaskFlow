import { useCallback } from 'react';
import { useProjectStore } from '../store/projectStore.js';

export function useBoardDnd() {
  const moveTaskOptimistic = useProjectStore((s) => s.moveTaskOptimistic);

  const onDragEnd = useCallback(
    (result) => {
      const { destination, source, draggableId } = result;

      // Dropped outside a valid droppable
      if (!destination) return;

      // Dropped in exact same column and position
      if (
        destination.droppableId === source.droppableId &&
        destination.index === source.index
      ) {
        return;
      }

      const taskId = parseInt(draggableId.replace('task-', ''), 10);
      const sourceColId = parseInt(source.droppableId.replace('col-', ''), 10);
      const destColId = parseInt(destination.droppableId.replace('col-', ''), 10);

      moveTaskOptimistic(taskId, sourceColId, destColId, source.index, destination.index);
    },
    [moveTaskOptimistic]
  );

  return { onDragEnd };
}
