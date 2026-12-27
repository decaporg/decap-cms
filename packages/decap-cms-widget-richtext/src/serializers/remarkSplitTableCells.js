import flatMap from 'lodash/flatMap';
import last from 'lodash/last';

/**
 * If a backtick in a table row has no closing one, Remark reads the cells after
 * it as text of the same cell. A pipe that is escaped in the source has a text
 * node of its own, which is shorter than its source.
 */
export default function remarkSplitTableCells() {
  function isSourceText({ type, value, position }) {
    return type === 'text' && position?.end.column - position?.start.column === value.length;
  }

  function splitCell(cell) {
    const cells = [[]];
    cell.children.forEach(child => {
      if (!isSourceText(child)) {
        last(cells).push(child);
        return;
      }
      child.value.split(/\s*\|\s*/).forEach((value, index) => {
        if (index > 0) cells.push([]);
        if (value) last(cells).push({ ...child, value });
      });
    });
    return cells.map(children => ({ ...cell, children }));
  }

  function transform(node) {
    if (!node.children) return node;
    const children =
      node.type === 'tableRow' ? flatMap(node.children, splitCell) : node.children.map(transform);
    return { ...node, children };
  }

  return transform;
}
