/** Flattens the tree in display order; each item carries its full path. */
export const flattenCategories = (nodes, parents = []) => nodes.flatMap((node) => {
  const path = [...parents, node.name];
  return [{ id: node.id, name: node.name, path }, ...flattenCategories(node.children, path)];
});

export const PATH_SEPARATOR = ' / ';
