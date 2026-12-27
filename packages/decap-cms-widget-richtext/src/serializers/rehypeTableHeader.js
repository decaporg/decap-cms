/**
 * The editor renders no header cells, and `rehype-remark` puts an empty header
 * row into a table without them. The first copied row is the header.
 */
export default function rehypeTableHeader() {
  function transform(node) {
    if (node.tagName === 'table' && node.properties.dataSlateNode) {
      const header = { type: 'element', tagName: 'thead', properties: {}, children: [] };
      return { ...node, children: [header, ...node.children] };
    }
    return node.children ? { ...node, children: node.children.map(transform) } : node;
  }

  return transform;
}
