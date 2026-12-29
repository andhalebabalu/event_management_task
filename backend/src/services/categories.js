import { UniqueConstraintError } from 'sequelize';
import { Category } from '../models/index.js';
import { invalid } from '../utils/httpError.js';

const loadAll = () => Category.findAll({ attributes: ['id', 'name', 'parentId'], order: [['name', 'ASC']], raw: true });

/** Builds the whole tree from one query in linear time, however deep it goes. */
export const getCategoryTree = async () => {
  const nodes = new Map((await loadAll()).map((row) => [row.id, { ...row, children: [] }]));
  const roots = [];
  for (const node of nodes.values()) {
    (nodes.get(node.parentId)?.children ?? roots).push(node);
  }
  return roots;
};

/** Returns a function giving the names from the top level down to a category. */
export const getPathResolver = async () => {
  const byId = new Map((await loadAll()).map((row) => [row.id, row]));
  return (id) => {
    const path = [];
    for (let node = byId.get(id); node; node = byId.get(node.parentId)) path.unshift(node.name);
    return path;
  };
};

export const createCategory = async ({ name, parentId }) => {
  if (parentId && !(await Category.findByPk(parentId))) {
    throw invalid([{ field: 'parentId', message: 'The parent category does not exist.' }]);
  }
  try {
    const { id } = await Category.create({ name, parentId });
    return { id, name, parentId };
  } catch (err) {
    if (err instanceof UniqueConstraintError) {
      throw invalid([{ field: 'name', message: `"${name}" already exists at this level.` }]);
    }
    throw err;
  }
};
