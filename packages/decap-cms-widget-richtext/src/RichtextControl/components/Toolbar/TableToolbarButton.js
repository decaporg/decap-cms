import PropTypes from 'prop-types';
import styled from '@emotion/styled';
import { Dropdown, DropdownButton, DropdownItem } from 'decap-cms-ui-default';
import { useEditorRef, useEditorSelector } from 'platejs/react';

import ToolbarButton from './ToolbarButton';
import {
  deleteTable,
  deleteTableColumn,
  deleteTableRow,
  getTableCell,
  insertTable,
  insertTableColumn,
  insertTableRow,
} from '../../tableHandler';

const ToolbarDropdownWrapper = styled.div`
  display: inline-block;
  position: relative;
`;

const tableOptions = {
  insertRowAbove: editor => insertTableRow(editor, { before: true }),
  insertRowBelow: editor => insertTableRow(editor),
  insertColumnLeft: editor => insertTableColumn(editor, { before: true }),
  insertColumnRight: editor => insertTableColumn(editor),
  deleteRow: editor => deleteTableRow(editor),
  deleteColumn: editor => deleteTableColumn(editor),
  deleteTable: editor => deleteTable(editor),
};

function TableToolbarButton({ disabled, t }) {
  const editor = useEditorRef();
  const isInCell = useEditorSelector(editor => !!getTableCell(editor), []);
  const label = t('editor.editorWidgets.markdown.table');

  function handleClick(change) {
    change(editor);
    editor.tf.focus();
  }

  if (disabled || !isInCell) {
    return (
      <ToolbarButton
        type="table"
        label={label}
        icon="table"
        onClick={() => handleClick(insertTable)}
        disabled={disabled}
      />
    );
  }

  return (
    <ToolbarDropdownWrapper>
      <Dropdown
        dropdownWidth="max-content"
        dropdownTopOverlap="36px"
        renderButton={() => (
          <DropdownButton>
            <ToolbarButton type="table" label={label} icon="table" isActive />
          </DropdownButton>
        )}
      >
        {Object.keys(tableOptions).map(option => (
          <DropdownItem
            key={option}
            label={t(`editor.editorWidgets.tableOptions.${option}`)}
            onMouseDown={e => e.preventDefault()}
            onClick={() => handleClick(tableOptions[option])}
          />
        ))}
      </Dropdown>
    </ToolbarDropdownWrapper>
  );
}

TableToolbarButton.propTypes = {
  disabled: PropTypes.bool,
  t: PropTypes.func.isRequired,
};

export default TableToolbarButton;
